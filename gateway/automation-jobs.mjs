import {createHash} from 'node:crypto';
export function createJobs(store){
 const hash=v=>createHash('sha256').update(v).digest('hex');
 function enqueue({key,kind,bookingId=null,customerId=null,text,due=new Date().toISOString(),consentRequired=false}){
  const id=hash(key);if(store.get('job',id))return id;
  store.put('job',id,{kind,bookingId,customerId,text,due,consentRequired,status:'pending',attempts:0,channel:'simulation',created:new Date().toISOString()});return id;
 }
 function followups(a,m,rules){
  if(m.status!=='completed')return;const customerId=a.customerId;
  if(!store.get('customer',customerId,{})?.marketingConsent)return;
  const base=new Date().getTime();for(const [kind,hours]of [['review',3],['rebook',21*24],['inactive',60*24]])if(rules[kind]===true)enqueue({key:'followup:'+kind+':'+a.id,kind,bookingId:a.id,customerId,text:kind,due:new Date(base+hours*3600000).toISOString(),consentRequired:true});
 }
 function run(at=new Date()){
  for(const j of store.list('job')){
   if(!['pending','retry'].includes(j.status)||Date.parse(j.due)>+at)continue;
   if(j.consentRequired&&!store.get('customer',j.customerId,{})?.marketingConsent){store.put('job',j.id,{...j,status:'suppressed',reason:'Consent not available'});continue;}
   if(j.consentRequired&&store.get('appointment',j.bookingId,{})?.status!=='completed'){store.put('job',j.id,{...j,status:'suppressed',reason:'Appointment status changed'});continue;}
   if(j.consentRequired&&['rebook','inactive'].includes(j.kind)){const moreRecent=store.list('appointment').some(a=>String(a.customerId)===String(j.customerId)&&a.createdAt>j.created&&a.status!=='cancelled');if(moreRecent){store.put('job',j.id,{...j,status:'suppressed',reason:'Customer has another booking'});continue;}}
   const tpl=store.list('template').find(t=>t.channel==='simulation'&&t.event===j.kind);
   // No real delivery. Persist the final local delivery status, separate from a real provider receipt.
   store.put('job',j.id,{...j,text:tpl?.body||j.text,status:'simulated',attempts:j.attempts+1,finished:at.toISOString()});
  }
 }
 function invalidate(bookingId,reason){for(const j of store.list('job'))if(String(j.bookingId)===String(bookingId)&&['pending','retry'].includes(j.status))store.put('job',j.id,{...j,status:'suppressed',reason});}
 return {enqueue,followups,run,invalidate};
}
