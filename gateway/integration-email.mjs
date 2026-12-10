import {createHmac} from 'node:crypto';
import {equal,email,remoteJson,providerError} from './integration-platform.mjs';
export function verifyResend(c,headers,raw,clock=Date.now()){
 const key=c.webhookSecret;if(typeof key!=='string'||!/^whsec_[A-Za-z0-9+/=]+$/.test(key))return false;
 const id=headers['svix-id'],time=headers['svix-timestamp'],signatures=headers['svix-signature'];
 if(typeof id!=='string'||id.length>200||typeof time!=='string'||!/^\d{1,12}$/.test(time)||Math.abs(clock-Number(time)*1000)>300000||typeof signatures!=='string'||signatures.length>2048)return false;
 const expected=createHmac('sha256',Buffer.from(key.slice(6),'base64')).update(id+'.'+time+'.').update(raw).digest('base64');
 return signatures.split(' ').some(s=>s.startsWith('v1,')&&equal(s.slice(3),expected));
}
function address(v){if(typeof v!=='string')return '';const m=/<([^<>]+)>$/.exec(v);try{return email(m?m[1]:v);}catch{return '';}}
export function resendEvent(c,payload){
 const d=payload?.data;if(!d||typeof d.email_id!=='string'||!/^[a-zA-Z0-9_-]{1,160}$/.test(d.email_id))return null;
 if(payload.type==='email.received'){
  if(!c.inboundAddress||address(d.from)!==c.testRecipient||!Array.isArray(d.to)||!d.to.some(t=>address(t)===c.inboundAddress))return null;
  return {kind:'email-inbound',remoteId:d.email_id};
 }
 const statuses={'email.sent':'sent','email.delivered':'delivered','email.bounced':'failed','email.failed':'failed','email.complained':'failed','email.opened':'opened'};
 if(statuses[payload.type]&&Array.isArray(d.to)&&d.to.some(t=>address(t)===c.testRecipient))return {kind:'status',remoteId:d.email_id,status:statuses[payload.type],at:Date.parse(payload.created_at)||Date.now()};
 return null;
}
export async function receiveResend(c,remoteId,fetcher=fetch){
 if(!/^[a-zA-Z0-9_-]{1,160}$/.test(remoteId))throw providerError('Invalid email reference');
 const r=await remoteJson('https://api.resend.com/emails/receiving/'+remoteId+'?html_format=cid',{headers:{Authorization:'Bearer '+c.token},fetcher});
 if(r?.id!==remoteId||address(r.from)!==c.testRecipient||!Array.isArray(r.to)||!r.to.some(t=>address(t)===c.inboundAddress))throw providerError('Inbound email identity mismatch');
 // This is a human-only inbox; email sender identity must never authorize a booking or cancellation.
 const body=typeof r.text==='string'?r.text.slice(0,3500):'[HTML-only email: open in mail provider]';
 return {text:('Subject: '+String(r.subject||'').slice(0,200)+'\n'+body).slice(0,4000)};
}
