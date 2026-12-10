import {createHmac,randomBytes} from 'node:crypto';
import {fail} from './core.mjs';
import {equal,string,email,digits,phoneNumber,graphVersion,remoteJson,providerError} from './integration-platform.mjs';
export function channelConfig(provider,b){
 if(provider==='whatsapp')return {phoneId:digits(b.phoneId),graphVersion:graphVersion(b.graphVersion),token:string(b.token),appSecret:string(b.appSecret),verifyToken:string(b.verifyToken,200),testRecipient:phoneNumber(b.testRecipient)};
 if(provider==='instagram')return {accountId:digits(b.accountId),graphVersion:graphVersion(b.graphVersion),token:string(b.token),appSecret:string(b.appSecret),verifyToken:string(b.verifyToken,200),testRecipient:digits(b.testRecipient)};
 if(provider==='telegram'){const token=string(b.token);if(!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token))fail(400,'Invalid bot token');return {token,testRecipient:digits(b.testRecipient),verifyToken:randomBytes(32).toString('hex')};}
 if(provider==='email'){const c={token:string(b.token),from:email(b.from),testRecipient:email(b.testRecipient),inboundAddress:b.inboundAddress?email(b.inboundAddress):'',webhookSecret:b.webhookSecret?string(b.webhookSecret,512):''};if((c.inboundAddress||c.webhookSecret)&&(!c.inboundAddress||!/^whsec_[A-Za-z0-9+/=]+$/.test(c.webhookSecret)))fail(400,'Inbound email requires address and signing secret');return c;}
 fail(400,'Unsupported channel');
}
const bearer=c=>({Authorization:'Bearer '+c.token});
const json=c=>({...bearer(c),'Content-Type':'application/json'});
const metaRoot=(p,c)=>'https://'+(p==='instagram'?'graph.instagram.com':'graph.facebook.com')+'/'+c.graphVersion+'/';
const telegram=(c,method)=>'https://api.telegram.org/bot'+c.token+'/'+method;
async function tg(c,method,body,fetcher,write=false){const r=await remoteJson(telegram(c,method),{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,fetcher,write});if(!r?.ok)throw providerError('Telegram operation rejected');return r.result;}
export async function probeChannel(provider,c,fetcher=fetch){
 if(provider==='telegram'){const r=await tg(c,'getMe',null,fetcher);if(!r?.is_bot||!r.id)throw providerError('Bot identity not verified');return {identity:String(r.id),label:r.username||'Telegram bot'};}
 if(provider==='whatsapp'||provider==='instagram'){const expected=provider==='whatsapp'?c.phoneId:c.accountId;const path=expected+'?fields='+ (provider==='whatsapp'?'id,display_phone_number,verified_name':'id,username');const r=await remoteJson(metaRoot(provider,c)+path,{headers:bearer(c),fetcher});if(String(r?.id)!==expected)throw providerError('Account identity not verified');return {identity:expected,label:r.verified_name||r.username||r.display_phone_number||provider};}
 // Send-only Resend keys cannot necessarily list domains. Only an actual accepted test send verifies them.
 if(provider==='email')return {identity:c.from,label:c.from,status:'send-test-required'};
 fail(400,'Unknown channel');
}
export async function configureTelegram(c,callback,fetcher=fetch){return tg(c,'setWebhook',{url:callback,secret_token:c.verifyToken,allowed_updates:['message']},fetcher,true);}
export function verifyWebhook(provider,c,headers,raw){
 if(provider==='telegram')return equal(headers['x-telegram-bot-api-secret-token'],c.verifyToken);
 if(provider==='whatsapp'||provider==='instagram')return equal(headers['x-hub-signature-256'],'sha256='+createHmac('sha256',c.appSecret).update(raw).digest('hex'));
 return false;
}
export function normalizeInbound(provider,c,payload){
 const result=[],push=(remoteId,sender,text,timestamp)=>{if(typeof remoteId!=='string'||!remoteId||remoteId.length>300||typeof text!=='string'||!text.trim()||text.length>4096||!Number.isFinite(timestamp)||timestamp<Date.now()-86400000||timestamp>Date.now()+60000)return;result.push({remoteId,sender,text:text.trim(),timestamp});};
 if(provider==='telegram'){const m=payload.message;if(Number.isSafeInteger(payload.update_id)&&m?.chat?.type==='private'&&String(m.chat.id)===c.testRecipient&&String(m.from?.id)===c.testRecipient)push(String(payload.update_id),String(m.chat.id),m.text,Number(m.date)*1000);}
 if(provider==='whatsapp'&&payload.object==='whatsapp_business_account')for(const e of payload.entry||[])for(const change of e.changes||[]){const v=change.value;if(String(v?.metadata?.phone_number_id)!==c.phoneId)continue;for(const m of v.messages||[])if(m.type==='text'&&m.from===c.testRecipient.slice(1))push(m.id,'+'+m.from,m.text?.body,Number(m.timestamp)*1000);}
 if(provider==='instagram'&&payload.object==='instagram')for(const e of payload.entry||[]){if(String(e.id)!==c.accountId)continue;for(const m of e.messaging||[])if(String(m.sender?.id)===c.testRecipient&&String(m.recipient?.id)===c.accountId&&!m.message?.is_echo)push(m.message?.mid,c.testRecipient,m.message?.text,Number(m.timestamp));}
 return result;
}
export function whatsappStatuses(c,payload){
 const rows=[];if(payload.object!=='whatsapp_business_account')return rows;
 for(const e of payload.entry||[])for(const ch of e.changes||[]){const v=ch.value;if(String(v?.metadata?.phone_number_id)!==c.phoneId)continue;for(const s of v.statuses||[])if(typeof s.id==='string'&&s.recipient_id===c.testRecipient.slice(1)&&['sent','delivered','read','failed'].includes(s.status))rows.push({remoteId:s.id,status:s.status,at:Number(s.timestamp)*1000});}
 return rows;
}
export async function sendChannel(provider,c,{recipient,text,subject='Beauty CRM test',template,jobId},fetcher=fetch){
 if(recipient!==c.testRecipient)fail(403,'Only configured test recipient is allowed');if(typeof text!=='string'||!text.trim()||text.length>4000)fail(400,'Invalid message');
 if(provider==='telegram'){const r=await tg(c,'sendMessage',{chat_id:recipient,text},fetcher,true);if(!r?.message_id)throw providerError('Telegram send outcome unknown',{uncertain:true});return String(r.message_id);}
 if(provider==='email'){const r=await remoteJson('https://api.resend.com/emails',{method:'POST',headers:{...json(c),'Idempotency-Key':jobId},body:JSON.stringify({from:c.from,to:[recipient],subject:string(subject,150),text}),write:true,fetcher});if(!r?.id)throw providerError('Email send outcome unknown',{uncertain:true});return r.id;}
 if(provider==='whatsapp'){const payload={messaging_product:'whatsapp',to:recipient.slice(1),type:'text',text:{body:text}};if(template){if(!/^[a-z0-9_]{1,100}$/.test(template.name)||!['it','en','ru','uk','en_US','en_GB'].includes(template.language))fail(400,'Invalid template');delete payload.text;payload.type='template';payload.template={name:template.name,language:{code:template.language},...(template.parameters?.length?{components:[{type:'body',parameters:template.parameters.map(t=>({type:'text',text:string(t,500)}))}]}:{})};}
  const r=await remoteJson(metaRoot(provider,c)+c.phoneId+'/messages',{method:'POST',headers:json(c),body:JSON.stringify(payload),write:true,fetcher});if(!r?.messages?.[0]?.id)throw providerError('WhatsApp send outcome unknown',{uncertain:true});return r.messages[0].id;}
 if(provider==='instagram'){const r=await remoteJson(metaRoot(provider,c)+c.accountId+'/messages',{method:'POST',headers:json(c),body:JSON.stringify({recipient:{id:recipient},message:{text}}),write:true,fetcher});if(!r?.message_id)throw providerError('Instagram send outcome unknown',{uncertain:true});return r.message_id;}
 fail(400,'Unsupported channel');
}
