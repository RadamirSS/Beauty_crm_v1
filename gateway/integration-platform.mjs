import {randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import {fail} from './core.mjs';
import {seal,unseal} from './connectors.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
export const equal=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length>0&&x.length===y.length&&timingSafeEqual(x,y);};
export const string=(v,max=2048)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\r\n]/.test(v))fail(400,'Invalid integration field');return v.trim();};
export const email=v=>{const s=string(v,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))fail(400,'Invalid email');return s;};
export const id=v=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,160}$/.test(v))fail(400,'Invalid identifier');return v;};
export const digits=v=>{const s=string(v,40);if(!/^\d+$/.test(s))fail(400,'Invalid account identifier');return s;};
export const phoneNumber=v=>{const s=string(v,20);if(!/^\+[1-9]\d{7,14}$/.test(s))fail(400,'International phone required');return s;};
export const graphVersion=v=>{const s=string(v,15);if(!/^v\d+\.\d+$/.test(s))fail(400,'Graph version required');return s;};
export const nowISO=()=>new Date().toISOString();
export const catalog=Object.freeze([
 {id:'whatsapp',group:'messaging',name:'WhatsApp Business',fields:['phoneId','graphVersion','token','appSecret','verifyToken','testRecipient'],capabilities:['inbound-text','outbound-text','templates','delivery-status'],stage:'test'},
 {id:'instagram',group:'messaging',name:'Instagram Direct',fields:['accountId','graphVersion','token','appSecret','verifyToken','testRecipient'],capabilities:['inbound-text','outbound-text'],stage:'test'},
 {id:'telegram',group:'messaging',name:'Telegram Bot',fields:['token','testRecipient'],capabilities:['inbound-text','outbound-text'],stage:'test'},
 {id:'email',group:'messaging',name:'Email (Resend)',fields:['token','from','testRecipient','inboundAddress','webhookSecret'],capabilities:['outbound-email','inbound-email','delivery-status'],stage:'test'},
 {id:'google',group:'calendar',name:'Google Calendar',fields:[],capabilities:['oauth','busy','event-export'],stage:'test'},
 {id:'outlook',group:'calendar',name:'Microsoft Outlook',fields:[],capabilities:['oauth','busy'],stage:'test'},
 {id:'ics',group:'calendar',name:'iCalendar / ICS',fields:[],capabilities:['private-export'],stage:'test'},
 {id:'icloud',group:'calendar',name:'Apple Calendar / iCloud',fields:['url','username','password'],capabilities:['caldav-freebusy-probe'],stage:'test'},
 {id:'caldav',group:'calendar',name:'CalDAV / Nextcloud',fields:['url','username','password'],capabilities:['caldav-freebusy-probe'],stage:'test'},
 {id:'ics-import',group:'calendar',name:'External ICS feed',fields:['url'],capabilities:['utc-nonrecurring-import-probe'],stage:'test'},
 {id:'easy-local',group:'crm',name:'Easy!Appointments',fields:[],capabilities:['primary'],stage:'existing'},
 {id:'easy-external',group:'crm',name:'Easy!Appointments external',fields:[],capabilities:['existing-connector'],stage:'existing'},
 {id:'setmore',group:'crm',name:'Setmore',fields:[],capabilities:['sandbox-booking','catalog'],stage:'existing'},
 {id:'simplybook',group:'crm',name:'SimplyBook.me',fields:[],capabilities:['sandbox-booking','catalog'],stage:'existing'},
 {id:'altegio',group:'crm',name:'Altegio',fields:[],capabilities:[],stage:'planned'},
 {id:'bumpix',group:'crm',name:'Bumpix',fields:[],capabilities:[],stage:'planned'},
 {id:'fresha',group:'crm',name:'Fresha',fields:[],capabilities:[],stage:'planned'},
 {id:'booksy',group:'crm',name:'Booksy',fields:[],capabilities:[],stage:'planned'},
 {id:'treatwell',group:'crm',name:'Treatwell',fields:[],capabilities:[],stage:'planned'},
 {id:'stripe',group:'payment',name:'Stripe',fields:[],capabilities:['sandbox-checkout'],stage:'existing'},
 {id:'ai',group:'automation',name:'AI receptionist',fields:[],capabilities:['test-intent-bridge','deterministic-confirmation'],stage:'existing'}
]);
export function registry(store,key){
 function descriptor(provider){const d=catalog.find(x=>x.id===provider);if(!d)fail(400,'Unknown integration');return d;}
 function read(connection){id(connection);const row=store.get('ip-connection',connection);if(!row)fail(404,'Connection not found');return {...row,id:connection};}
 function secret(connection){const row=read(connection),cipher=store.get('ip-secret',connection);if(!cipher)fail(409,'Connection is disconnected');return {row,config:unseal(cipher,key)};}
 function save(provider,config,meta={},connection=randomUUID()){
  const d=descriptor(provider);if(d.stage!=='test')fail(409,'Integration not configurable here');
  const existing=store.get('ip-connection',connection);if(existing&&existing.provider!==provider)fail(409,'Connection provider cannot change');
  const version=randomUUID();const row={provider,version,status:'configured',label:string(meta.label||d.name,100),providerId:meta.providerId??null,created:existing?.created||nowISO(),updated:nowISO()};
  store.transaction(()=>{store.put('ip-secret',connection,seal(config,key));store.put('ip-connection',connection,row);});
  return {...row,id:connection};
 }
 function mark(connection,version,patch){const row=read(connection);if(row.version!==version)return false;const {id:unused,...rest}=row;store.put('ip-connection',connection,{...rest,...patch,updated:nowISO()});return true;}
 function disconnect(connection){const row=read(connection);store.transaction(()=>{store.remove('ip-secret',connection);mark(connection,row.version,{version:randomUUID(),status:'disconnected'});});return {ok:true};}
 return {descriptor,read,secret,save,mark,disconnect,list:()=>store.list('ip-connection')};
}
// A single process worker owns this queue. Never repeat an ambiguous non-idempotent remote write.
export function durableQueue(store,{clock=()=>Date.now(),maxAttempts=4}={}){
 function enqueue({key,kind,connection,version,payload,due=clock()}){
  const jobId=sha(JSON.stringify([kind,connection,version,key]));
  const previous=store.get('ip-job',jobId);if(previous){if(JSON.stringify(previous.payload)!==JSON.stringify(payload))fail(409,'Integration request payload changed');return jobId;}
  store.put('ip-job',jobId,{kind,connection,version,payload,status:'pending',attempts:0,due,created:clock()});return jobId;
 }
 function recover(){for(const j of store.list('ip-job'))if(j.status==='processing')store.put('ip-job',j.id,{...j,status:'uncertain',reason:'Interrupted operation; reconcile before retry'});}
 function cancel(connection){for(const j of store.list('ip-job'))if(j.connection===connection&&['pending','retry'].includes(j.status))store.put('ip-job',j.id,{...j,status:'suppressed',reason:'Disconnected'});}
 let running=false;
 async function run(handler,limit=20){
  if(running)return 0;running=true;let n=0;
  try{const rows=store.list('ip-job').filter(j=>['pending','retry'].includes(j.status)&&j.due<=clock()).sort((a,b)=>a.due-b.due||a.created-b.created).slice(0,limit);
   for(const j of rows){const row=store.get('ip-job',j.id);if(!['pending','retry'].includes(row?.status))continue;const started={...row,attempts:row.attempts+1,status:'processing',started:clock()};store.put('ip-job',j.id,started);
    try{const result=await handler({...started,id:j.id});store.put('ip-job',j.id,{...started,status:result?.status||'done',result:result?.result??null,finished:clock()});}
    catch(e){const retry=e.retryable===true&&started.attempts<maxAttempts;store.put('ip-job',j.id,{...started,status:retry?'retry':e.uncertain?'uncertain':'failed',reason:e.safeMessage||'Integration operation failed',due:clock()+Math.min(300000,1000*2**started.attempts),finished:clock()});}n++;
   }return n;
  }finally{running=false;}
 }
 function summary(){return store.list('ip-job').slice(0,100).map(({id,kind,connection,status,attempts,created,finished,reason,result})=>({id,kind,connection,status,attempts,created,finished,reason,result:typeof result==='object'&&result!==null?Object.fromEntries(Object.entries(result).filter(([k])=>['remoteId','eventId','status','intervals','from','to'].includes(k))):typeof result==='string'?result:undefined}));}
 return {enqueue,recover,cancel,run,summary};
}
export function providerError(message,{retryable=false,uncertain=false}={}){return Object.assign(new Error(message),{safeMessage:message,retryable,uncertain});}
export async function remoteJson(url,{method='GET',headers={},body,write=false,fetcher=fetch}={}){
 let response;try{response=await fetcher(url,{method,headers,body,redirect:'error',signal:AbortSignal.timeout(10000)});}catch{throw providerError('Provider connection failed',{retryable:!write,uncertain:write});}
 if(!response.ok){const s=response.status;throw providerError('Provider HTTP '+s,{retryable:!write&&(s===429||s>=500),uncertain:write&&s>=500});}
 if(response.status===204)return null;
 try{if(!response.body?.getReader)return await response.json();const reader=response.body.getReader(),chunks=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000){await reader.cancel();throw Error('Response limit');}chunks.push(value);}}finally{reader.releaseLock();}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw providerError('Invalid or oversized provider response',{retryable:!write,uncertain:write});}
}
