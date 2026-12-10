import {randomUUID,createHash} from 'node:crypto';
import {fail,localDay} from './core.mjs';
import {amountCents,cleanText} from './workspace-store.mjs';
const methods=['cash','card','bank','other'];
const cents=(v,label)=>{if(!Number.isSafeInteger(v)||v<0||v>999999999)fail(400,'Invalid '+label);return v;};
export function calculateCheckout(meta,b){
 const paid=cents(meta.paidCents??0,'recorded payment');const known=meta.agreedCents!==null&&meta.agreedCents!==undefined;
 const base=known?cents(meta.agreedCents,'agreed price'):amountCents(b.base);
 if(b.expectedAgreedCents!==(known?base:null)||b.expectedPaidCents!==paid)fail(409,'Visit price or payments changed; reopen the visit');
 if(!Array.isArray(b.extras)||b.extras.length>20)fail(400,'Invalid extra services');
 const extras=b.extras.map(x=>{const name=cleanText(x.name,100),amount=amountCents(x.amount);if(!name||!amount)fail(400,'Extra service requires name and price');return {name,amount};});
 const gross=cents(base+extras.reduce((n,x)=>n+x.amount,0),'total'),discount=amountCents(b.discount??'0'),tip=amountCents(b.tip??'0'),payment=amountCents(b.payment??'0');
 if(discount>gross)fail(400,'Discount exceeds service total');
 const total=gross-discount;if(total<paid)fail(409,'Total below recorded payments; refund separately first');
 if(payment>total-paid)fail(409,'Payment exceeds balance; record extra money explicitly as a tip');
 if((payment||tip)&&!methods.includes(b.method))fail(400,'Select payment method');
 if(tip&&payment!==total-paid)fail(400,'Settle the service balance before recording a tip');
 return {base,extras,gross,discount,total,previouslyPaid:paid,payment,tip,paid:paid+payment,balance:total-paid-payment,received:payment+tip,method:payment||tip?b.method:null};
}
export function makeVisitCheckout({store,ea,jobs,clock=()=>new Date()}){
 async function complete(b,actor){
  const n=Number(b.id),requestId=String(b.requestId||'');if(!Number.isSafeInteger(n)||n<1||!/^[a-zA-Z0-9_-]{16,100}$/.test(requestId))fail(400,'Invalid checkout request');
  const fingerprint=createHash('sha256').update(JSON.stringify([n,b.expectedAgreedCents,b.expectedPaidCents,b.base,b.extras,b.discount,b.payment,b.tip,b.method,b.note||''])).digest('hex');
  const replay=()=>{const r=store.get('checkout-request',requestId);if(!r)return null;if(r.fingerprint!==fingerprint)fail(409,'Checkout request already used');return r.result;};
  const prior=replay();if(prior)return prior;
  const a=await ea('appointments/'+n);if(!a?.id||Number(a.id)!==n)fail(404,'Appointment not found');
  const at=clock();if(!Number.isFinite(+at)||Date.parse(String(a.start).replace(' ','T'))>+at)fail(409,'Visit has not started');
  const date=localDay(at),note=cleanText(b.note||'',200);
  return store.transaction(()=>{
   const again=replay();if(again)return again;
   const meta=store.get('appointment',n,{status:'confirmed',source:'unknown',agreedCents:null,paidCents:0});
   if(store.get('cancelled',n)||['cancelled','no_show'].includes(meta.status))fail(409,'Cancelled or missed visit cannot be checked out');
   if(store.get('visit-checkout',n))fail(409,'Visit already checked out; use payment ledger for remaining balance');
   const total=calculateCheckout(meta,b);
   if(total.received&&total.method==='cash'&&store.get('cash-close',date))fail(409,'Cash day is closed; reopen via accounting procedure');
   const entryIds=[];for(const [type,amount]of [['payment',total.payment],['tip',total.tip]])if(amount){const id=randomUUID();store.put('ledger',id,{appointmentId:n,type,amount,method:total.method,date,note,checkoutRequest:requestId});entryIds.push(id);}
   const receipt={...total,appointmentId:n,entryIds,date,at:at.toISOString(),note,actor};
   const updated={...meta,originalAgreedCents:meta.agreedCents??null,agreedCents:total.total,paidCents:total.paid,status:'completed',checkoutAt:receipt.at};
   store.put('appointment',n,updated);store.put('visit-checkout',n,receipt);store.put('checkout-request',requestId,{fingerprint,result:receipt});
   jobs?.followups(a,updated,store.get('automation','rules',{}));
   return receipt;
  });
 }
 return {complete};
}
