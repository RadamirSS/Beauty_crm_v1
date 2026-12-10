import {randomUUID} from 'node:crypto';
import {fail} from './core.mjs';
import {seal,unseal,requestJson} from './connectors.mjs';
import {setmoreAdapter,simplyBookAdapter} from './vendor-adapters.mjs';
import {wallString} from './booking-constraints.mjs';
const text=(v,max=2048)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\r\n]/.test(v))fail(400,'Invalid integration field');return v.trim();};
const safeId=v=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,160}$/.test(v))fail(400,'Invalid identifier');return v;};
export function connectedServices({store,env,ea,fetcher=fetch}){
 function config(id){const row=store.get('integration-secret',id);return row?unseal(row,env.CONNECTOR_ENCRYPTION_KEY):null;}
 function save(id,value,status){store.transaction(()=>{store.put('integration-secret',id,seal(value,env.CONNECTOR_ENCRYPTION_KEY));store.put('integration-config',id,{status,updated:new Date().toISOString()});});}
 function vendor(id,c){if(id==='setmore')return setmoreAdapter(c,fetcher);if(id==='simplybook')return simplyBookAdapter(c,fetcher);fail(400,'Unsupported vendor');}
 async function googleBusy(c,date){
  const token=await requestJson('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,client_secret:c.clientSecret,refresh_token:c.refreshToken,grant_type:'refresh_token'})},fetcher);
  if(!token.access_token)fail(422,'Google authorization failed');
  const start=new Date(date+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);
  const x=await requestJson('https://www.googleapis.com/calendar/v3/freeBusy',{method:'POST',headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'},body:JSON.stringify({timeMin:start.toISOString(),timeMax:end.toISOString(),timeZone:'Europe/Rome',items:[{id:c.calendarId}]})},fetcher);const calendar=x.calendars?.[c.calendarId];if(!calendar||calendar.errors?.length||!Array.isArray(calendar.busy))fail(502,'Google calendar unavailable');return calendar.busy;
 }
 async function busy(providerId,date){const c=config('google-'+Number(providerId));return c?.enabled?googleBusy(c,date):[];}
 async function stripe(path,c,method='GET',body,idem){return requestJson('https://api.stripe.com/v1/'+path,{method,headers:{Authorization:'Bearer '+c.key,...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idem?{'Idempotency-Key':idem}:{})},body},fetcher);}
 async function action(p,b){
  if(p==='external-connect'){
   const id=b.provider;if(!['setmore','simplybook','google','stripe'].includes(id))fail(400,'Invalid integration');
   if(id==='google'){const providerId=Number(b.providerId);if(!Number.isSafeInteger(providerId)||providerId<1||!(await ea('providers/'+providerId))?.id)fail(400,'Provider required');const c={clientId:text(b.clientId),clientSecret:text(b.clientSecret),refreshToken:text(b.refreshToken),calendarId:text(b.calendarId,320),enabled:b.enabled===true};const date=new Date().toISOString().slice(0,10);await googleBusy(c,date);save('google-'+providerId,c,c.enabled?'busy-enabled':'verified-read');return {ok:true,status:c.enabled?'busy-enabled':'verified-read'};}
   if(id==='stripe'){const key=text(b.key);if(!/^sk_test_[A-Za-z0-9]+$/.test(key))fail(400,'Only Stripe test keys allowed');const c={key};const account=await stripe('account',c);if(!account.id)fail(422,'Account verification failed');c.accountId=account.id;save(id,c,'test-verified');return {ok:true,status:'test-verified'};}
   if(b.confirmDemo!==true)fail(400,'Confirm isolated test account');const c={key:text(b.key),...(id==='simplybook'?{company:text(b.company,100),username:text(b.username,100),password:text(b.password)}:{})};if(id==='simplybook'&&!/^[a-zA-Z0-9_-]+$/.test(c.company))fail(400,'Invalid company');
   const a=vendor(id,c),cat=await a.catalog();const existing=store.list('vendor-booking').filter(x=>x.provider===id&&x.status!=='cancelled');const previous=config(id);if(existing.length&&previous?.accountId!==cat.accountId)fail(409,'Cancel or reconcile previous test bookings before changing account');c.accountId=cat.accountId;save(id,c,'catalog-verified');return {ok:true,services:cat.services,providers:cat.providers,status:'catalog-verified'};
  }
  if(p==='external-disconnect'){const id=text(b.id,100);if(!/^(google-\d+|setmore|simplybook|stripe)$/.test(id))fail(400,'Invalid integration');if(store.list('vendor-booking').some(x=>x.provider===id&&x.status!=='cancelled'))fail(409,'Unresolved test booking');store.remove('integration-secret',id);store.remove('integration-config',id);return {ok:true};}
  if(p==='external-catalog'||p==='external-slots'||p==='external-test-book'||p==='external-test-move'||p==='external-test-cancel'){
   const id=b.provider;if(!['setmore','simplybook'].includes(id))fail(400,'Unsupported vendor');const c=config(id);if(!c)fail(409,'Connect the test account first');const a=vendor(id,c);
   if(p==='external-catalog')return a.catalog();
   const date=String(b.date||'');if(p!=='external-test-cancel'&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))))fail(400,'Invalid date');
   if(p==='external-slots')return {slots:await a.availability({serviceId:safeId(b.serviceId),providerId:safeId(b.providerId),date})};
   if(b.confirmDemo!==true)fail(400,'Confirm isolated test account and fictional data');
   if(p==='external-test-cancel'){const row=store.get('vendor-booking',safeId(b.id));if(!row||row.provider!==id||row.accountId!==c.accountId||row.status!=='confirmed')fail(409,'Test booking not available');await a.cancel(row.remoteId);store.put('vendor-booking',b.id,{...row,status:'cancelled'});return {ok:true};}
   const requestId=b.requestId===undefined?randomUUID():safeId(b.requestId);const requestKey=id+':'+requestId;const fingerprint=JSON.stringify([p,b.id||null,b.serviceId||null,b.providerId||null,date,b.start]);const request=store.get('vendor-request',requestKey);if(request){if(request.fingerprint!==fingerprint)fail(409,'Request already used');if(request.status==='done')return request.result;fail(409,'Previous operation outcome uncertain; reconcile with provider');}
   const previous=p==='external-test-move'?store.get('vendor-booking',safeId(b.id)):null;
   if(p==='external-test-move'&&(!previous||previous.provider!==id||previous.accountId!==c.accountId||previous.status!=='confirmed'))fail(409,'Test booking not available');
   const serviceId=previous?.serviceId||safeId(b.serviceId),providerId=previous?.providerId||safeId(b.providerId),cat=await a.catalog();if(cat.accountId!==c.accountId)fail(409,'External account changed');
   const svc=cat.services.find(s=>String(s.id)===serviceId);if(!svc||!Number.isFinite(svc.duration)||svc.duration<1)fail(400,'Service not available');
   const slots=await a.availability({serviceId,providerId,date});const start=String(b.start||''),slot=slots.find(t=>t.start===start);if(!slot)fail(409,'Slot not available');
   const d=new Date(start);if(!Number.isFinite(+d))fail(400,'Invalid start');const end=slot.end||wallString(new Date(+d+svc.duration*60000)).replace(' ','T');
   
   let bookingId=previous?b.id:randomUUID(),customerId=previous?.customerId;
   store.put('vendor-request',requestKey,{fingerprint,status:'pending',bookingId,created:new Date().toISOString()});
   if(!previous){const customer=await a.createCustomer({firstName:'Beauty',lastName:'Integration Test',phone:'+390000000000',email:'beauty-test-'+bookingId+'@example.invalid'});customerId=String(customer?.id||'');if(!customerId)fail(502,'Customer creation uncertain');}
   const record={provider:id,accountId:c.accountId,serviceId,providerId,customerId,start,end,status:'pending',remoteId:previous?.remoteId||null};store.put('vendor-booking',bookingId,record);
   const payload={serviceId,providerId,customerId,start,end,reference:bookingId};const r=previous?await a.reschedule(previous.remoteId,payload):await a.createBooking(payload);
   const remoteId=String(r?.id??r?.booking?.id??r?.booking_id??previous?.remoteId??'');if(!remoteId||r?.require_confirm===true)fail(502,'External booking outcome requires reconciliation');const verified=await a.getBooking(remoteId);if(!verified||typeof verified!=='object')fail(502,'External booking could not be verified');const readId=verified.id??verified.booking_id??verified.booking?.id;if(readId===undefined||String(readId)!==remoteId)fail(502,'External booking identity could not be verified');const result={id:bookingId,status:'confirmed',start};store.transaction(()=>{store.put('vendor-booking',bookingId,{...record,status:'confirmed',remoteId});store.put('vendor-request',requestKey,{fingerprint,status:'done',bookingId,result});});return result;
  }
  if(p==='stripe-checkout'){
   const c=config('stripe');if(!c)fail(409,'Connect Stripe test account first');const n=Number(b.appointmentId),a=await ea('appointments/'+n);if(!a?.id)fail(404,'Appointment not found');
   const meta=store.get('appointment',n,{}),service=store.get('service',a.serviceId,{}),amount=Number(service.deposit||0);if(!Number.isSafeInteger(amount)||amount<50||meta.agreedCents===null||meta.agreedCents===undefined||amount>meta.agreedCents)fail(409,'Valid deposit and agreed price required');
   const previous=store.get('stripe-checkout',n);if(previous?.url)return {url:previous.url,id:previous.sessionId,status:'test'};const base=new URL(env.PUBLIC_BASE_URL||'http://localhost:8081');if(!['http:','https:'].includes(base.protocol))fail(400,'Invalid public URL');
   const body=new URLSearchParams({mode:'payment','line_items[0][price_data][currency]':'eur','line_items[0][price_data][product_data][name]':'Beauty CRM test deposit','line_items[0][price_data][unit_amount]':String(amount),'line_items[0][quantity]':'1',success_url:base.origin+'/studio/demo.html?stripe=test-success',cancel_url:base.origin+'/studio/demo.html?stripe=test-cancel',client_reference_id:String(n),'metadata[beauty_test]':'true'});
   const x=await stripe('checkout/sessions',c,'POST',body,'beauty-test-deposit-'+c.accountId+'-'+n);if(x.livemode!==false||!x.id||!x.url||new URL(x.url).hostname!=='checkout.stripe.com')fail(502,'Unexpected Stripe response');store.put('stripe-checkout',n,{sessionId:x.id,url:x.url,amount,status:'test-pending',accountId:c.accountId});return {id:x.id,url:x.url,status:'test'};
  }
  if(p==='stripe-reconcile'){const c=config('stripe'),n=Number(b.appointmentId),old=store.get('stripe-checkout',n);if(!c||!old||c.accountId!==old.accountId)fail(404,'Test checkout not found');const x=await stripe('checkout/sessions/'+safeId(old.sessionId),c);if(x.livemode!==false||x.amount_total!==old.amount||x.currency!=='eur'||x.client_reference_id!==String(n))fail(502,'Stripe session mismatch');const status=x.payment_status==='paid'?'test-paid':x.status==='expired'?'test-expired':'test-pending';store.put('stripe-checkout',n,{...old,status});return {status};}
  return undefined;
 }
 return {action,busy};
}
