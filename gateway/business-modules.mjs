import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {fail,phone,localDay} from './core.mjs';
import {cleanText,amountCents} from './workspace-store.mjs';
import {normalizeWorkPlan,assertScheduleCompatible} from './work-schedule.mjs';
export const integer=(v,min=1,max=1000000000)=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)fail(400,'Invalid number');return n;};
export const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+'T00:00:00Z'))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)fail(400,'Invalid date');return v;};
const time=v=>{if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fail(400,'Invalid time');return v;};
const txt=(v,n=200)=>cleanText(v??'',n);
const required=(v,n=200)=>{const s=txt(v,n);if(!s)fail(400,'Required field');return s;};
const uid=v=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(v))fail(400,'Invalid record ID');return v;};
export function imageData(v){
 if(typeof v!=='string'||v.length>450000)fail(400,'Image exceeds 330 KB');
 const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);if(!m)fail(400,'Only JPEG, PNG and WebP are supported');
 const bytes=Buffer.from(m[2],'base64');const valid=m[1]==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:m[1]==='png'?bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!valid)fail(400,'Invalid image signature');return v;
}
const currencies=['cash','card','bank','other'];
const range=(start,end)=>{if(start>=end)fail(400,'Invalid interval');return {start,end};};
export function makeBusinessModules({store,ea,all,book,move,state}){
 const add=(kind,data)=>{const id=randomUUID();store.put(kind,id,data);return {id,...data};};
 const update=(kind,id,fn)=>{const old=store.get(kind,id);if(!old)fail(404,'Record not found');return store.put(kind,id,fn(old));};
 const exists=async(kind,id)=>{const n=integer(id);const row=await ea(kind+'/'+n);if(!row?.id)fail(404,'Record not found');return row;};
 const metadata=()=>({locations:store.list('location'),resources:store.list('resource'),stock:store.list('stock'),stockMoves:store.list('stock-move').slice(0,100),packages:store.list('package'),memberships:store.list('membership'),ledger:store.list('ledger').slice(0,1000),commissions:store.list('commission'),templates:store.list('template'),inbox:store.list('conversation').map(c=>({...c,messages:(c.messages||[]).slice(-100)})),audit:store.list('audit').slice(0,100),jobs:store.list('job').slice(0,500),privacy:store.list('privacy-request').slice(0,100),blocks:store.list('block'),settings:store.get('business','settings',{bookingDays:60,currency:'EUR',timezone:'Europe/Rome'}),cmsAssets:store.list('site-asset').map(({id,label})=>({id,label})),siteVersions:store.list('site-version').map(({id,created})=>({id,created})),integrations:store.list('integration-config').map(({id,status,updated})=>({id,status,updated})),vendorBookings:store.list('vendor-booking').map(({id,provider,serviceId,providerId,start,status})=>({id,provider,serviceId,providerId,start,status})),stripe:store.list('stripe-checkout').map(({id,status,amount})=>({id,status,amount})),cashClose:store.list('cash-close')});
 async function action(p,b,actor='owner'){
  if(p==='privacy-request'){const c=await exists('customers',b.customerId);if(!['access','correction','erasure','restriction','withdrawal'].includes(b.type))fail(400,'Invalid request');return add('privacy-request',{customerId:c.id,type:b.type,notes:txt(b.notes,500),status:'open',created:new Date().toISOString()});}
  if(p==='privacy-resolve'){return update('privacy-request',uid(b.id),o=>({...o,status:'reviewed',resolution:required(b.resolution,500),reviewed:new Date().toISOString()}));}
  if(p==='customer-edit'){
   const c=await exists('customers',b.id),firstName=required(b.firstName,80),lastName=txt(b.lastName,80),ph=phone(b.phone),email=txt(b.email,150).toLowerCase();
   if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Invalid email');
   if((await all('customers')).some(x=>Number(x.id)!==Number(c.id)&&(String(x.phone||'').replace(/[\s()-]/g,'')===ph||email&&String(x.email||'').toLowerCase()===email)))fail(409,'Customer already exists');
   await ea('customers/'+c.id,'PUT',{firstName,lastName,phone:ph,email});return {id:c.id};
  }
  if(p==='customer-details'){
   const c=await exists('customers',b.id),old=store.get('customer',c.id,{});
   const tags=String(b.tags||'').split(',').map(x=>txt(x,40)).filter(Boolean).slice(0,20);
   return store.transaction(()=>{if(old.photoConsent&&b.photoConsent!==true)for(const p of store.list('customer-photo'))if(Number(p.customerId)===Number(c.id))store.remove('customer-photo',p.id);return store.put('customer',c.id,{...old,tags,marketingConsent:b.marketingConsent===true,photoConsent:b.photoConsent===true,consentAt:new Date().toISOString()});});
  }
  if(p==='customer-photo'){
   const c=await exists('customers',b.id),meta=store.get('customer',c.id,{});
   if(!meta.photoConsent)fail(409,'Photo consent required');
   if(store.list('customer-photo').filter(x=>x.customerId===c.id).length>=12)fail(409,'Photo limit reached');
   const {id}=add('customer-photo',{customerId:c.id,label:required(b.label,100),image:imageData(b.image),created:new Date().toISOString()});return {id};
  }
  if(p==='customer-photo-delete'){const row=store.get('customer-photo',uid(b.id));if(!row)fail(404,'Photo not found');store.remove('customer-photo',b.id);return {ok:true};}
  if(p==='customer-export'){const c=await exists('customers',b.id);return {customer:c,details:store.get('customer',c.id,{}),appointments:(await all('appointments')).filter(a=>Number(a.customerId)===Number(c.id)),photos:store.list('customer-photo').filter(x=>Number(x.customerId)===Number(c.id))};}
  if(p==='customer-history'){const c=await exists('customers',b.id);return {appointments:(await all('appointments')).filter(a=>Number(a.customerId)===Number(c.id)),cancelled:store.list('cancelled').filter(x=>Number(x.customerId)===Number(c.id)),photos:store.list('customer-photo').filter(x=>Number(x.customerId)===Number(c.id))};}
  if(p==='customer-import'){
   if(!Array.isArray(b.rows)||b.rows.length>100)fail(400,'Import up to 100 rows');
   const existing=await all('customers'),results=[];
   for(const [index,r]of b.rows.entries()){try{const firstName=required(r.firstName,80),lastName=txt(r.lastName,80),ph=phone(r.phone),email=txt(r.email,150).toLowerCase();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Invalid email');if(existing.some(c=>String(c.phone||'').replace(/[\s()-]/g,'')===ph||email&&String(c.email||'').toLowerCase()===email))fail(409,'Duplicate');const c=await ea('customers','POST',{firstName,lastName,phone:ph,email,timezone:'Europe/Rome',language:'italian'});existing.push(c);results.push({index,id:c.id});}catch(e){results.push({index,error:e.message});}}
   return {results};
  }
  if(p==='provider-save'){
   const firstName=required(b.firstName,80),lastName=required(b.lastName,80),email=required(b.email,150);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Invalid email');
   const locationId=b.locationId?uid(b.locationId):'';if(locationId&&!store.get('location',locationId))fail(400,'Unknown location');const body={firstName,lastName,email,phone:txt(b.phone,30),timezone:'Europe/Rome',language:'italian'};
   const plan=b.plan===undefined?undefined:normalizeWorkPlan(b.plan);let services;if(b.serviceIds!==undefined){if(!Array.isArray(b.serviceIds)||b.serviceIds.length>200)fail(400,'Invalid services');services=[...new Set(b.serviceIds.map(x=>integer(x)))];const existing=await all('services');if(services.some(id=>!existing.some(s=>Number(s.id)===id)))fail(400,'Unknown service');}
   if(b.id){const c=await exists('providers',b.id);if(plan)assertScheduleCompatible(plan,await all('appointments'),c.id,store,c.settings?.workingPlanExceptions||{});await ea('providers/'+c.id,'PUT',{...body,...(services?{services}:{}),...(plan?{settings:{workingPlan:plan}}:{})});store.put('provider',c.id,{...store.get('provider',c.id,{}),locationId});return {id:c.id};}
   const username='provider_'+randomBytes(8).toString('hex'),password=randomBytes(24).toString('base64url');
   const c=await ea('providers','POST',{...body,services:services||[],settings:{username,password,notifications:false,...(plan?{workingPlan:plan}:{})}});store.put('provider',c.id,{locationId});return {id:c.id};
  }
  if(p==='block-add'){
   const provider=await exists('providers',b.providerId),d=date(b.date),r=range(d+' '+time(b.start)+':00',d+' '+time(b.end)+':00');
   if((await all('appointments')).some(a=>Number(a.providerId)===Number(provider.id)&&a.start<r.end&&a.end>r.start))fail(409,'Existing appointments overlap');
   const notes=txt(b.notes,200),u=await ea('unavailabilities','POST',{...r,providerId:provider.id,notes});if(!u?.id)fail(502,'Uncertain result');
   store.put('block',u.id,{providerId:provider.id,...r,notes});return {id:u.id};
  }
  if(p==='block-remove'){const n=integer(b.id);if(!store.get('block',n))fail(404,'Block not found');await ea('unavailabilities/'+n,'DELETE');store.remove('block',n);return {ok:true};}
  if(p==='location-save'){const row={name:required(b.name,100),address:txt(b.address,250)};return b.id?update('location',uid(b.id),()=>row):add('location',row);}
  if(p==='resource-save'){const locationId=b.locationId?uid(b.locationId):'';if(locationId&&!store.get('location',locationId))fail(400,'Unknown location');const row={name:required(b.name,100),locationId,capacity:integer(b.capacity,1,100)};return b.id?update('resource',uid(b.id),()=>row):add('resource',row);}
  if(p==='service-options'){
   const c=await exists('services',b.id),old=store.get('service',c.id,{}),resourceId=b.resourceId?uid(b.resourceId):'';
   if(resourceId&&!store.get('resource',resourceId))fail(400,'Unknown resource');
   const translations={};for(const l of ['it','en','ru','uk'])translations[l]={name:txt(b.translations?.[l]?.name,100),description:txt(b.translations?.[l]?.description,1000)};
   const before=integer(b.before||0,0,180),after=integer(b.after||0,0,180),prices={};for(const [pid,value]of Object.entries(b.prices||{})){const n=integer(pid);const p=await exists('providers',n);if(!p.services?.map(Number).includes(Number(c.id)))fail(400,'Price provider not assigned');if(value!==''&&value!==null)prices[n]=amountCents(value);}
   const deposit=amountCents(b.deposit||0);if(deposit>Math.round(Number(c.price)*100))fail(400,'Deposit exceeds price');
   return store.put('service',c.id,{...old,archived:b.archived===true,resourceId,translations,deposit,before,after,prices,photo:b.photo?imageData(b.photo):old.photo||''});
  }
  if(p==='stock-save'){const row={name:required(b.name,100),unit:required(b.unit,30),minimum:integer(b.minimum,0),quantity:0};if(b.id)return update('stock',uid(b.id),o=>({...o,...row,quantity:o.quantity}));return add('stock',row);}
  if(p==='stock-move'){
   const id=uid(b.id),delta=integer(b.delta,-1000000,1000000);if(!delta)fail(400,'Quantity required');const old=store.get('stock',id);if(!old||old.quantity+delta<0)fail(409,'Insufficient stock');const note=txt(b.note,200);
   return store.transaction(()=>{const row=store.put('stock',id,{...old,quantity:old.quantity+delta});add('stock-move',{stockId:id,delta,note,at:new Date().toISOString()});return row;});
  }
  if(p==='package-save'){const service=await exists('services',b.serviceId),row={name:required(b.name,100),serviceId:service.id,visits:integer(b.visits,1,100),priceCents:amountCents(b.price)};return b.id?update('package',uid(b.id),()=>row):add('package',row);}
  if(p==='package-issue'){const c=await exists('customers',b.customerId),p=store.get('package',uid(b.packageId));if(!p)fail(404,'Package not found');return add('membership',{customerId:c.id,packageId:b.packageId,name:p.name,serviceId:p.serviceId,total:p.visits,remaining:p.visits,priceCents:p.priceCents});}
  if(p==='package-redeem'){const a=await exists('appointments',b.appointmentId),id=uid(b.id),m=store.get('membership',id);if(!m||m.remaining<1||Number(a.customerId)!==Number(m.customerId)||Number(a.serviceId)!==Number(m.serviceId)||store.get('redemption',a.id)||store.get('appointment',a.id)?.status!=='completed')fail(409,'Package does not match a completed appointment');return store.transaction(()=>{store.put('redemption',a.id,{membershipId:id});return store.put('membership',id,{...m,remaining:m.remaining-1});});}
  if(p==='ledger-entry'){
   const requestId=uid(b.requestId);if(requestId.length<16)fail(400,'Payment request ID required');
   const fingerprint=createHash('sha256').update(JSON.stringify([b.appointmentId,b.type,b.method,b.amount,b.date,b.note||''])).digest('hex');
   const prior=store.get('ledger-request',requestId);if(prior){if(prior.fingerprint!==fingerprint)fail(409,'Payment request already used');return {id:prior.id,...store.get('ledger',prior.id)};}
   const n=integer(b.appointmentId),a=await ea('appointments/'+n).catch(e=>{if(e.status===404)return null;throw e;});const cancelled=store.get('cancelled',n);if(!a&&!cancelled)fail(404,'Appointment not found');
   const type=b.type;if(!['payment','refund'].includes(type)||!currencies.includes(b.method))fail(400,'Invalid payment type');
   if(b.method==='cash'&&store.get('cash-close',date(b.date)))fail(409,'Cash day is closed; choose an open accounting date');
   const amount=amountCents(b.amount);if(!amount)fail(400,'Amount required');const meta=store.get('appointment',n,{status:'confirmed',paidCents:0});const net=Number(meta.paidCents||0)+(type==='refund'?-amount:amount);if(net<0)fail(409,'Refund exceeds recorded payments');if(type==='payment'&&(!Number.isSafeInteger(meta.agreedCents)||net>meta.agreedCents))fail(409,'Payment exceeds agreed price or historical price is unknown');
   return store.transaction(()=>{const entry=add('ledger',{appointmentId:n,type,amount,method:b.method,date:date(b.date),note:txt(b.note,200)});store.put('appointment',n,{...meta,paidCents:net});if(cancelled)store.put('cancelled',n,{...cancelled,paidCents:net});store.put('ledger-request',requestId,{fingerprint,id:entry.id});return entry;});
  }
  if(p==='cash-close'){const d=date(b.date);if(store.get('cash-close',d))fail(409,'Day already closed');const counted=amountCents(b.counted),entries=store.list('ledger').filter(x=>x.date===d&&x.method==='cash'),recorded=entries.reduce((n,x)=>n+(x.type==='refund'?-x.amount:x.amount),0);return store.put('cash-close',d,{date:d,counted,recorded,difference:counted-recorded,notes:txt(b.notes,500)});}
  if(p==='commission-save'){const provider=await exists('providers',b.providerId),rate=integer(b.rate,0,100);return store.put('commission',provider.id,{rate});}
  if(p==='template-save'){const id=b.id?uid(b.id):randomUUID(),channel=b.channel;if(!['simulation','whatsapp','email'].includes(channel))fail(400,'Invalid channel');return {id,...store.put('template',id,{name:required(b.name,100),channel,event:txt(b.event,50),body:required(b.body,1500)})};}
  if(p==='conversation-create'){const c=await exists('customers',b.customerId);return add('conversation',{customerId:c.id,customer:[c.firstName,c.lastName].join(' '),status:'open',channel:'simulation',messages:[]});}
  if(p==='conversation-send'||p==='conversation-status'){
   const id=uid(b.id);return update('conversation',id,o=>{if(p==='conversation-status'){if(!['open','closed','human'].includes(b.status))fail(400,'Invalid conversation status');return {...o,status:b.status};}if(o.status==='closed')fail(409,'Conversation closed');if(o.channel!=='simulation')fail(409,'Live replies require a verified messaging channel');return {...o,messages:[...o.messages,{id:randomUUID(),text:required(b.text,1500),direction:'outbound',delivery:'simulated',at:new Date().toISOString()}].slice(-500)};});
  }
  if(p==='site-asset'){const {id}=add('site-asset',{label:required(b.label,100),image:imageData(b.image)});return {id};}
  if(p==='site-asset-read'){const a=store.get('site-asset',uid(b.id));if(!a)fail(404,'Image not found');return a;}
  if(p==='site-rollback'){const v=store.get('site-version',uid(b.id));if(!v)fail(404,'Version not found');store.put('site','draft',v.site);return {ok:true};}
  if(p==='business-settings'){const bookingDays=integer(b.bookingDays,1,60);return store.put('business','settings',{bookingDays,currency:'EUR',timezone:'Europe/Rome'});}
  return undefined;
 }
 return {metadata,action};
}
