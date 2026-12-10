import {soloProvider,changeMode} from './business-mode.mjs';
import {waitStatus} from './waitlist-policy.mjs';
import {randomUUID} from 'node:crypto';
import {makeBusinessModules} from './business-modules.mjs';
import {makeVisitCheckout} from './visit-checkout.mjs';
import {normalizeWorkPlan,assertScheduleCompatible} from './work-schedule.mjs';
import {fail,phone,localDay} from './core.mjs';
import {cleanText,cleanSite,defaultSite,statuses,amountCents} from './workspace-store.mjs';
const id=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<1)fail(400,'Invalid ID');return n;};
const day=v=>{const s=String(v||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T00:00:00Z'))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)fail(400,'Invalid date');return s;};
const name=x=>[x.firstName,x.lastName].filter(Boolean).join(' ');
const interval=(s,e)=>Math.max(0,(Date.parse(String(e).replace(' ','T'))-Date.parse(String(s).replace(' ','T')))/60000);
export function createWorkspace({store,ea,all,book,move,slots,activeId,state,ownerInfo,probeAction,jobs}){
 const advanced=makeBusinessModules({store,ea,all,book,move,state});
 const checkout=makeVisitCheckout({store,ea,jobs});
 async function snapshot(q){
  const from=day(q.get('from')||localDay()),to=day(q.get('to')||from);
  if(to<from||(Date.parse(to)-Date.parse(from))/86400000>62)fail(400,'Date range must be at most 63 days');
  const prior=new Date(from+'T12:00:00Z');prior.setUTCDate(prior.getUTCDate()-1);const after=new Date(to+'T12:00:00Z');after.setUTCDate(after.getUTCDate()+1);const previous=prior.toISOString().slice(0,10),following=after.toISOString().slice(0,10);
  const [appointments,customers,services,providers]=await Promise.all([all('appointments','from='+encodeURIComponent(previous)+'&till='+encodeURIComponent(following)),all('customers'),all('services'),all('providers')]);
  const customerMap=new Map(customers.map(c=>[Number(c.id),c]));const serviceMap=new Map(services.map(s=>[Number(s.id),s]));
  const rows=appointments.filter(a=>a.start<following+' 00:00:00'&&a.end>from+' 00:00:00').map(a=>{
   const m=store.get('appointment',a.id,{}),s=serviceMap.get(Number(a.serviceId)),c=customerMap.get(Number(a.customerId));
   return {id:a.id,start:a.start,end:a.end,providerId:a.providerId,serviceId:a.serviceId,customerId:a.customerId,locationId:m.locationId??store.get('provider',a.providerId,{})?.locationId??'',customer:name(c||{}),service:m.serviceName||s?.name||'',status:m.status||'confirmed',source:m.source||'unknown',agreedCents:m.agreedCents??null,paidCents:m.paidCents||0,duration:interval(a.start,a.end),checkedOut:!!store.get('visit-checkout',a.id)};
  });
  const selected=new Set(rows.map(a=>String(a.id)));
  const cancelled=store.list('cancelled').filter(a=>a.start<following+' 00:00:00'&&a.end>from+' 00:00:00'&&!selected.has(a.id));
  const solo=soloProvider(store,providers);
  const resultRows=[...rows,...cancelled].sort((a,b)=>a.start.localeCompare(b.start));
  return {business:{id:'studio',mode:store.mode(),soloProviderId:solo,source:activeId()},appointments:resultRows,customers:customers.map(c=>({id:c.id,firstName:c.firstName,lastName:c.lastName,phone:c.phone,email:c.email,...store.get('customer',c.id,{notes:''})})),services:services.map(s=>({id:s.id,name:s.name,description:s.description,duration:s.duration,price:s.price,currency:s.currency,...store.get('service',s.id,{category:''}),providers:providers.filter(p=>p.services?.map(Number).includes(Number(s.id))).map(p=>p.id)})),providers:providers.map(p=>({id:p.id,name:name(p),firstName:p.firstName,lastName:p.lastName,email:p.email,phone:p.phone,locationId:store.get('provider',p.id,{}).locationId||'',timezone:p.timezone,services:p.services||[],workingPlan:p.settings?.workingPlan||{},workingPlanExceptions:p.settings?.workingPlanExceptions||{}})),waitlist:state.waitlist.map(w=>{const c=customerMap.get(Number(w.customerId))||customers.find(c=>{try{return phone(c.phone)===w.phone;}catch{return false;}});return {id:w.id,date:w.date,serviceId:w.serviceId,providerId:w.providerId,customerId:c?.id||null,customer:c?name(c):w.phone,phone:w.phone,priority:w.priority??3,status:waitStatus(w),offered:w.offered,offerTime:w.offerTime||null,offerExpires:w.offerExpires||null,createdAt:w.createdAt||null};}),outbox:state.outbox.map(({id,kind,at,text,channel})=>({id,kind,at,text,channel})),expenses:store.list('expense').filter(e=>e.date>=from&&e.date<=to),site:store.get('site','draft',defaultSite),published:!!store.get('site','published'),rules:store.get('automation','rules',{reminder24:true,reminder2:true,waitlist:true}),integration:ownerInfo(),advanced:{...advanced.metadata(),ledger:store.list('ledger').filter(x=>x.date>=from&&x.date<=to)}};
 }
 async function action(p,b,actor='owner'){
  if(p==='provider-save'&&store.mode()==='solo'){const staff=await all('providers'),solo=soloProvider(store,staff);if(solo&&Number(b.id)!==solo)fail(409,'Switch to salon mode to manage additional professionals');}
  const extra=await advanced.action(p,b,actor);if(extra!==undefined)return extra;
  if(p==='rules'){const rules={reminder24:b.reminder24===true,reminder2:b.reminder2===true,waitlist:b.waitlist===true,review:b.review===true,rebook:b.rebook===true,inactive:b.inactive===true};return store.put('automation','rules',rules);}
  if(p==='mode')return changeMode(store,all,b);
  if(p==='site-save'||p==='site-publish'){const draft=cleanSite(b.site);store.put('site','draft',draft);if(p==='site-publish'){for(const key of [draft.logoId,...draft.gallery].filter(Boolean))if(!store.get('site-asset',key))fail(400,'Unknown image');const previous=store.get('site','published');if(previous)store.put('site-version',randomUUID(),{site:previous,created:new Date().toISOString()});store.put('site','published',draft);}return {ok:true};}
  if(p==='book-series'){
   if(!Array.isArray(b.items)||!b.items.length||b.items.length>12||!/^[-a-zA-Z0-9_]{16,60}$/.test(String(b.requestId||'')))fail(400,'Invalid series');
   const results=[];for(const [i,item]of b.items.entries()){try{const r=await book({...b,...item,requestId:b.requestId+'-'+i},'master');results.push({index:i,id:r.id,start:r.start,status:r.status});}catch(e){results.push({index:i,status:'failed',error:e.message});break;}}return {results,complete:results.length===b.items.length&&results.every(r=>r.status==='confirmed')};
  }
  if(p==='book'){const r=await book(b,'master');const a=await ea('appointments/'+id(r.id));const s=await ea('services/'+id(a.serviceId));const old=store.get('appointment',r.id);if(!old)store.put('appointment',r.id,{status:'confirmed',source:'master',agreedCents:amountCents(s.price),paidCents:0});return {id:r.id,start:r.start,status:r.status};}
  if(p==='move'||p==='cancel'){
   const n=id(b.id),a=await ea('appointments/'+n),m=store.get('appointment',n,{});
   if(p==='cancel'){const c=await ea('customers/'+id(a.customerId)),s=await ea('services/'+id(a.serviceId));const r=await move({id:n,action:'cancel'});store.put('cancelled',n,{start:a.start,end:a.end,customerId:a.customerId,serviceId:a.serviceId,providerId:a.providerId,customer:name(c),service:s.name,status:'cancelled',source:m.source||'unknown',agreedCents:m.agreedCents??null,paidCents:m.paidCents||0});return {id:r.id,status:r.status};}
   const r=await move({id:n,action:'move',date:b.date,time:b.time});return {id:r.id,start:r.start,status:r.status};
  }
  if(p==='visit-context'){const n=id(b.id),a=await ea('appointments/'+n);if(!a?.id||Number(a.id)!==n)fail(404,'Appointment not found');const m=store.get('appointment',n,{});return {id:n,agreedCents:m.agreedCents??null,paidCents:m.paidCents||0,status:m.status||'confirmed',checkedOut:!!store.get('visit-checkout',n)};}
  if(p==='visit-checkout')return checkout.complete(b,actor);
  if(p==='visit-details'){const receipt=store.get('visit-checkout',id(b.id));if(!receipt)fail(404,'Checkout not found');const m=store.get('appointment',id(b.id),{});const {actor:recordedBy,entryIds,...details}=receipt;return {...details,currentPaidCents:m.paidCents??receipt.paid,currentBalanceCents:Math.max(0,receipt.total-(m.paidCents??receipt.paid))};}
  if(p==='payment')fail(409,'Use the idempotent payment ledger');
  if(p==='appointment-status'){
   const n=id(b.id),appointment=await ea('appointments/'+n);const m=store.get('appointment',n,{status:'confirmed',source:'unknown',agreedCents:null,paidCents:0});
   if(p==='appointment-status'){if(store.get('visit-checkout',n)&&b.status!=='completed')fail(409,'Checked-out visit cannot be reopened; use accounting corrections');if(!statuses.includes(b.status))fail(400,'Invalid status');if(b.status!=='confirmed'&&Date.parse(appointment.start.replace(' ','T'))>Date.now())fail(409,'Visit has not started');m.status=b.status;}else{if(store.list('ledger').some(e=>Number(e.appointmentId)===n))fail(409,'Use the payment ledger');m.paidCents=amountCents(b.amount);}
   store.put('appointment',n,m);if(p==='appointment-status'&&m.status==='completed')jobs?.followups(appointment,m,store.get('automation','rules',{}));return {ok:true};
  }
  if(p==='service-save'){
   const data={name:cleanText(b.name,100),description:cleanText(b.description||'',1000),duration:Number(b.duration),price:amountCents(b.price)/100,currency:'EUR'};
   if(!data.name||!Number.isInteger(data.duration)||data.duration<5||data.duration>720)fail(400,'Invalid service');
   const n=b.id?id(b.id):null;
   let target=null,staff=[];if(store.mode()==='solo'){staff=await all('providers');const solo=soloProvider(store,staff);target=solo?new Set([solo]):null;staff=staff.filter(p=>Number(p.id)===solo);}else if(b.providerIds!==undefined){if(!Array.isArray(b.providerIds)||b.providerIds.length>200)fail(400,'Invalid professionals');target=new Set(b.providerIds.map(id));staff=await all('providers');if([...target].some(pid=>!staff.some(p=>Number(p.id)===pid)))fail(400,'Unknown professional');}
   const s=n?await ea('services/'+n,'PUT',data):await ea('services','POST',{...data,availabilitiesType:'flexible',attendantsNumber:1,slotInterval:15});
   const sid=id(s?.id||n);store.put('service',sid,{...store.get('service',sid,{}),category:cleanText(b.category||'',100)});const assignmentErrors=[];if(target)for(const p of staff){const assigned=new Set((p.services||[]).map(Number));if(assigned.has(sid)===target.has(Number(p.id)))continue;if(target.has(Number(p.id)))assigned.add(sid);else assigned.delete(sid);try{await ea('providers/'+p.id,'PUT',{services:[...assigned]});}catch{assignmentErrors.push(Number(p.id));}}return {id:sid,assignmentErrors};
  }
  if(p==='assign'){
   const n=id(b.providerId),s=id(b.serviceId);await ea('services/'+s);const provider=await ea('providers/'+n);
   const services=new Set((provider.services||[]).map(Number));if(b.enabled===true)services.add(s);else services.delete(s);
   await ea('providers/'+n,'PUT',{services:[...services]});return {ok:true};
  }
  if(p==='schedule-save'){
   const n=id(b.providerId);const provider=await ea('providers/'+n);
   const plan=normalizeWorkPlan(b.plan);
   assertScheduleCompatible(plan,await all('appointments'),n,store,provider.settings?.workingPlanExceptions||{});
   await ea('providers/'+n,'PUT',{settings:{workingPlan:plan}});return {ok:true};
  }
  if(p==='customer-note'){
   const n=id(b.id);await ea('customers/'+n);store.put('customer',n,{...store.get('customer',n,{}),notes:cleanText(b.notes||'',2000)});return {ok:true};
  }
  if(p==='customer-create'){
   const firstName=cleanText(b.firstName,80),lastName=cleanText(b.lastName||'',80),ph=phone(b.phone),email=cleanText(b.email||'',150).toLowerCase();
   if(!firstName||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Invalid customer');
   const existing=await all('customers');if(existing.some(c=>{let same=false;try{same=phone(c.phone)===ph;}catch{}return same||!!email&&String(c.email||'').toLowerCase()===email;}))fail(409,'Customer already exists');
   const c=await ea('customers','POST',{firstName,lastName,phone:ph,email,timezone:'Europe/Rome',language:'italian'});return {id:c.id};
  }
  if(p==='expense'){const n=amountCents(b.amount);if(!n)fail(400,'Amount required');const description=cleanText(b.description,200);if(!description)fail(400,'Description required');store.addExpense(n,description,day(b.date));return {ok:true};}
  if(p==='integration-probe')return probeAction(b);
  fail(404,'Unknown workspace action');
 }
 return {snapshot,action};
}
