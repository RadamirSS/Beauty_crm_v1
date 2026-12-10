import {randomUUID,createHash} from 'node:crypto';
import {fail} from './core.mjs';
import {seal,unseal} from './connectors.mjs';
import {registry,durableQueue,catalog,string,id,equal,providerError,nowISO} from './integration-platform.mjs';
import {channelConfig,probeChannel,configureTelegram,verifyWebhook,normalizeInbound,whatsappStatuses,sendChannel} from './integration-channels.mjs';
import {calendarOAuth,publicOrigin,privateCalendarFeed} from './integration-calendars.mjs';
import {crmAdapter,validateMapping} from './integration-crm.mjs';
import {legacyCalendarConfig,fetchLegacyBusy} from './integration-ical.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const channelIds=['whatsapp','instagram','telegram','email'];
const calendarIds=['google','outlook'];
const legacyCalendars=['icloud','caldav','ics-import'];
const ensureDemo=b=>{if(b.confirmDemo!==true)fail(400,'Confirm isolated test account and fictional data');};
const text=v=>{if(typeof v!=='string'||!v.trim()||v.length>4000)fail(400,'Message required');return v.trim();};
export function createIntegrationHub({store,env,ea,all,chat,lock,getBooking,fetcher=fetch}){
 const enabled=()=>env.INTEGRATION_PLATFORM==='test';
 const reg=registry(store,env.CONNECTOR_ENCRYPTION_KEY),queue=durableQueue(store),cal=calendarOAuth({store,env,registry:reg,fetcher}),feed=privateCalendarFeed({store,registry:reg,ea,all});
 queue.recover();
 const callback=connection=>publicOrigin(env)+'/integrations/webhook/'+id(connection);
 const conversationId=(connection,sender)=>'integration-'+hash(connection+':'+sender);
 const safeConnection=row=>({id:row.id,provider:row.provider,status:row.status,label:row.label,providerId:row.providerId,updated:row.updated,lastSync:row.lastSync||null,identity:row.identity||null});
 const guard=()=>{if(!enabled())fail(409,'Integration platform disabled by operator');};
 const testConfig=connection=>{const x=reg.secret(connection);if(x.row.status==='disconnected')fail(409,'Disconnected');return x;};
 function list(){return {enabled:enabled(),catalog,connections:reg.list().map(safeConnection),jobs:queue.summary(),delivery:store.list('ip-delivery').filter(x=>x.jobId).slice(0,100).map(({jobId,connection,status,at})=>({jobId,connection,status,at})),oauth:{google:!!(env.GOOGLE_OAUTH_CLIENT_ID&&env.GOOGLE_OAUTH_CLIENT_SECRET),outlook:!!(env.OUTLOOK_OAUTH_CLIENT_ID&&env.OUTLOOK_OAUTH_CLIENT_SECRET)}};}
 async function providerId(v){const n=Number(v);if(!Number.isSafeInteger(n)||n<1||!(await lock(()=>ea('providers/'+n)))?.id)fail(400,'Select a professional');return n;}
 function addMessage(cid,base,message){const conv=store.get('conversation',cid,base);if(!conv.messages.some(m=>m.id===message.id)){conv.messages=[...conv.messages,message].slice(-500);if(message.direction==='inbound')conv.lastInbound=Math.max(conv.lastInbound||0,message.timestamp||0);store.put('conversation',cid,conv);}return conv;}
 function enqueueSend(row,config,b,key=randomUUID()){const cid=conversationId(row.id,config.testRecipient),conv=store.get('conversation',cid);
  if(['whatsapp','instagram','telegram'].includes(row.provider)&&(!conv||conv.status==='closed'))fail(409,'Start a verified test conversation first');
  if(['whatsapp','instagram'].includes(row.provider)&&!b.template&&Date.now()-(conv.lastInbound||0)>=86400000)fail(409,'Outside the 24-hour messaging window');
  if(b.template&&(row.provider!=='whatsapp'||b.confirmTemplate!==true))fail(400,'Confirm approved test template and opt-in');
  return queue.enqueue({key,kind:'send',connection:row.id,version:row.version,payload:{recipient:config.testRecipient,text:text(b.text),subject:b.subject||'Beauty CRM test',template:b.template||null,cid,auto:b.auto===true}});
 }
 async function action(p,b,actor){
  if(actor.role!=='owner')fail(403,'Insufficient permissions');
  if(p==='integration-list')return list();guard();
  if(p==='integration-configure'){ensureDemo(b);if(!channelIds.includes(b.provider))fail(400,'Unsupported channel');const config=channelConfig(b.provider,b);for(const r of reg.list()){if(r.provider!==b.provider||r.status==='disconnected')continue;const current=reg.secret(r.id).config;const identity=b.provider==='whatsapp'?'phoneId':b.provider==='instagram'?'accountId':b.provider==='telegram'?'token':'from';if(current[identity]===config[identity])fail(409,'This channel is already connected');}const row=reg.save(b.provider,config,{label:b.label||undefined});return safeConnection(row);}
  if(p==='integration-check'){const {row,config}=testConfig(b.connection);if(!channelIds.includes(row.provider))fail(400,'Unsupported probe');try{const r=await probeChannel(row.provider,config,fetcher);if(reg.list().some(x=>x.id!==row.id&&x.provider===row.provider&&x.status!=='disconnected'&&x.identity===r.identity))fail(409,'This provider account is already connected');reg.mark(row.id,row.version,{status:r.status||'identity-verified',identity:r.identity,label:r.label});return r;}catch(e){reg.mark(row.id,row.version,{status:'connection-error'});throw e;}}
  if(p==='integration-webhook'){const {row,config}=testConfig(b.connection);if(!['whatsapp','instagram','telegram'].includes(row.provider))fail(400,'No webhook for provider');return {url:callback(row.id)};}
  if(p==='integration-register-telegram'){ensureDemo(b);const {row,config}=testConfig(b.connection);if(row.provider!=='telegram'||row.status!=='identity-verified')fail(409,'Verify bot first');await configureTelegram(config,callback(row.id),fetcher);reg.mark(row.id,row.version,{status:'webhook-registered'});return {ok:true};}
  if(p==='integration-send'){ensureDemo(b);const {row,config}=testConfig(b.connection);if(!channelIds.includes(row.provider))fail(400,'Invalid channel');if(!['identity-verified','webhook-registered','inbound-verified','send-verified','send-test-required'].includes(row.status))fail(409,'Verify connection first');return {jobId:enqueueSend(row,config,b)};}
  if(p==='integration-reminder-policy'){ensureDemo(b);const {row}=testConfig(b.connection);if(row.provider!=='whatsapp')fail(400,'WhatsApp required');const templates={};for(const event of ['confirmation','changed','cancelled','reminder-24','reminder-2']){const t=b.templates?.[event];if(!t)continue;if(!/^[a-z0-9_]{1,100}$/.test(t.name)||!['it','en','ru','uk','en_US','en_GB'].includes(t.language)||![0,1,2].includes(t.parameterCount))fail(400,'Invalid approved template');templates[event]=t;}store.put('ip-reminder-policy',row.id,{enabled:b.enabled===true,version:row.version,templates});return {ok:true};}
  if(p==='integration-calendar-policy'){ensureDemo(b);const {row}=testConfig(b.connection);if(!calendarIds.includes(row.provider))fail(400,'Invalid calendar');if(b.block===true){if(row.status!=='busy-verified'||!store.get('ip-busy',row.id)||Date.now()-store.get('ip-busy',row.id).at>180000)fail(409,'Refresh calendar first');if(reg.list().some(r=>r.id!==row.id&&r.providerId===row.providerId&&r.provider==='google'&&store.get('ip-calendar-policy',r.id)?.block)&&row.provider==='google')fail(409,'Use one Google blocking connection per professional');}store.put('ip-calendar-policy',row.id,{block:b.block===true,version:row.version});return {ok:true};}
  if(p==='integration-disconnect'){const row=reg.read(b.connection);if(store.list('ip-job').some(j=>j.connection===row.id&&j.status==='processing'))fail(409,'An operation is still in progress');queue.cancel(row.id);store.remove('ip-busy',row.id);store.remove('ip-calendar-policy',row.id);store.remove('ip-reminder-policy',row.id);return reg.disconnect(row.id);}
  if(p==='integration-legacy-calendar'){ensureDemo(b);if(!legacyCalendars.includes(b.provider))fail(400,'Unsupported calendar');const config=legacyCalendarConfig(b.provider,b,env),row=reg.save(b.provider,config,{providerId:await providerId(b.providerId)});return safeConnection(row);}
  if(p==='integration-oauth-start'){ensureDemo(b);return cal.start(b.provider,actor,await providerId(b.providerId));}
  if(p==='integration-calendars')return {calendars:await cal.calendars(b.connection)};
  if(p==='integration-calendar-select'){if(store.get('ip-calendar-policy',b.connection)?.block)fail(409,'Disable booking overlay before changing calendars');return cal.selectCalendars(b.connection,b.calendars);}
  if(p==='integration-calendar-refresh'){const {row}=testConfig(b.connection);if(!calendarIds.includes(row.provider)&&!legacyCalendars.includes(row.provider))fail(400,'Invalid calendar');const from=new Date(Date.now()-86400000).toISOString(),to=new Date(Date.now()+30*86400000).toISOString();return {jobId:queue.enqueue({key:randomUUID(),kind:'calendar-refresh',connection:row.id,version:row.version,payload:{from,to}})};}
  if(p==='integration-google-test-event'){ensureDemo(b);const {row}=testConfig(b.connection);if(row.provider!=='google')fail(400,'Google connection required');if(store.get('ip-calendar-policy',row.id)?.block)fail(409,'Use a separate non-blocking test calendar for exported events');const reference=id(b.reference),calendarId=string(b.calendarId,512),start=string(b.start,40),end=string(b.end,40);return {jobId:queue.enqueue({key:randomUUID(),kind:'google-event',connection:row.id,version:row.version,payload:{calendarId,reference,start,end,cancel:b.cancel===true}})};}
  if(p==='integration-ics-create'){ensureDemo(b);const origin=publicOrigin(env),x=feed.create(await providerId(b.providerId));return {id:x.id,url:origin+'/integrations/calendar/'+x.id+'/'+x.token+'.ics'};}
  if(p==='integration-crm-map'){ensureDemo(b);if(!['setmore','simplybook'].includes(b.provider))fail(400,'Unsupported CRM');const secret=store.get('integration-secret',b.provider);if(!secret)fail(409,'Use existing test connector first');const cfg=unseal(secret,env.CONNECTOR_ENCRYPTION_KEY),remote=await crmAdapter(b.provider,cfg,fetcher).catalog();if(remote.accountId!==cfg.accountId)fail(409,'External account changed');const local=await lock(async()=>({services:await all('services'),providers:await all('providers')}));const mapped=validateMapping(remote,local,b.mapping||{});if(b.save===true)store.put('ip-crm-map',b.provider,{accountId:remote.accountId,mapping:mapped,updated:nowISO()});return {remote,local:{services:local.services.map(({id,name})=>({id,name})),providers:local.providers.map(({id,firstName,lastName})=>({id,name:[firstName,lastName].join(' ')}))},mapping:mapped};}
  if(p==='integration-altegio-probe'){ensureDemo(b);return crmAdapter('altegio',b,fetcher).probe();}
  fail(404,'Unknown integration operation');
 }
 async function oauthFinish(provider,actor,query){guard();if(actor.role!=='owner')fail(403,'Insufficient permissions');return cal.finish(provider,actor,query);}
 function verify(connection,query){guard();const {row,config}=testConfig(connection);return ['whatsapp','instagram'].includes(row.provider)&&query.get('hub.mode')==='subscribe'&&equal(query.get('hub.verify_token'),config.verifyToken);}
 function ingest(connection,headers,raw){guard();const {row,config}=testConfig(connection);if(!['identity-verified','webhook-registered','inbound-verified','send-verified','send-test-required'].includes(row.status))fail(409,'Verify connection first');if(!verifyWebhook(row.provider,config,headers,raw))fail(403,'Invalid webhook signature');let payload;try{payload=JSON.parse(raw.toString());}catch{fail(400,'Invalid webhook body');}if(!payload||typeof payload!=='object'||Array.isArray(payload))fail(400,'Invalid webhook object');
  const events=normalizeInbound(row.provider,config,payload),statuses=row.provider==='whatsapp'?whatsappStatuses(config,payload):[];
  store.transaction(()=>{for(const m of events)queue.enqueue({key:m.remoteId,kind:'inbound',connection:row.id,version:row.version,payload:m});for(const s of statuses){const key=hash(row.id+':'+s.remoteId),record=store.get('ip-delivery',key,{});const order={sent:1,delivered:2,read:3};if(!record.status||s.status==='failed'&&record.status==='sent'||(order[s.status]||0)>(order[record.status]||0))store.put('ip-delivery',key,{...record,status:s.status,at:s.at});}});
  return {accepted:events.length,statuses:statuses.length};
 }
 async function worker(j){let x;try{x=testConfig(j.connection);}catch{return {status:'suppressed'};}const {row,config}=x;if(row.version!==j.version||!enabled())return {status:'suppressed'};
  if(j.kind==='calendar-refresh'){if(legacyCalendars.includes(row.provider)){const intervals=await fetchLegacyBusy(row.provider,config,env,{...j.payload,fetcher});reg.mark(row.id,row.version,{status:'busy-probe-verified',lastSync:nowISO()});return {result:{intervals:intervals.length,from:j.payload.from,to:j.payload.to}};}return {result:await cal.refresh(row.id,j.payload.from,j.payload.to)};}
  if(j.kind==='google-event')return {result:await cal.exportGoogle(row.id,j.payload)};
  if(j.kind==='inbound'){const m=j.payload,cid=conversationId(row.id,m.sender),base={customerId:null,customer:row.label+' · test',channel:row.provider+'-test',status:row.provider==='whatsapp'?'open':'human',messages:[]};let conv=addMessage(cid,base,{id:m.remoteId,text:m.text,direction:'inbound',delivery:'received',at:new Date(m.timestamp).toISOString(),timestamp:m.timestamp});reg.mark(row.id,row.version,{status:'inbound-verified'});if(conv.status!=='open'||row.provider!=='whatsapp')return {result:'Inbox / human handoff'};
   // Existing booking state machine is authoritative. Only the authenticated allowlisted WhatsApp phone enters it.
   let reply;try{reply=(await lock(()=>chat('integration:'+row.id+':'+m.sender,m.text,m.sender,'whatsapp-test'))).reply;}catch{reply='Test request could not be completed. Please contact the studio.';}
   const latest=store.get('conversation',cid);if(latest?.status!=='open')return {result:'Human handoff'};
   const current=reg.secret(row.id);if(current.row.version!==row.version)return {status:'suppressed'};
   enqueueSend(row,config,{text:reply,auto:true},'reply:'+m.remoteId);return {result:'Reply queued'};
  }
  if(j.kind==='notification'){const m=j.payload,policy=store.get('ip-reminder-policy',row.id),b=getBooking?.(m.bookingId);if(!policy?.enabled||policy.version!==row.version||!b||b.phone!==config.testRecipient||!b.reminders||b.start!==m.start||((m.event==='cancelled')!==(b.status==='cancelled'))||store.get('appointment',b.id,{})?.source!=='whatsapp-test')return {status:'suppressed'};
   const template=policy.templates[m.event];if(!template)return {status:'suppressed'};const parameters=[b.service,b.start].slice(0,template.parameterCount);const remoteId=await sendChannel('whatsapp',config,{recipient:config.testRecipient,text:m.text,template:{name:template.name,language:template.language,parameters},jobId:j.id},fetcher);const key=hash(row.id+':'+remoteId),prior=store.get('ip-delivery',key,{});store.put('ip-delivery',key,{...prior,connection:row.id,jobId:j.id,status:prior.status||'accepted',at:prior.at||Date.now()});return {result:{remoteId}};
  }
  if(j.kind==='send'){const m=j.payload,conv=store.get('conversation',m.cid);
   if(row.provider!=='email'&&(!conv||conv.status==='closed'))return {status:'suppressed'};
   if(['whatsapp','instagram'].includes(row.provider)&&!m.template&&Date.now()-(conv?.lastInbound||0)>=86400000)return {status:'suppressed'};
   if(m.auto&&conv?.status!=='open')return {status:'suppressed'};
   const remoteId=await sendChannel(row.provider,config,{...m,jobId:j.id},fetcher);
   const cid=m.cid,base={customerId:null,customer:row.label+' · test',channel:row.provider+'-test',status:'human',messages:[]};addMessage(cid,base,{id:j.id,remoteId,text:m.text,direction:'outbound',delivery:'accepted',at:nowISO()});
   const key=hash(row.id+':'+remoteId),prior=store.get('ip-delivery',key,{});store.put('ip-delivery',key,{...prior,connection:row.id,jobId:j.id,status:prior.status||'accepted',at:prior.at||Date.now()});reg.mark(row.id,row.version,{status:'send-verified'});return {result:{remoteId}};
  }
  throw providerError('Unknown integration job');
 }
 let lastRefresh=0;
 async function run(){if(!enabled())return 0;const now=Date.now();if(now-lastRefresh>=60000){lastRefresh=now;for(const row of reg.list()){const policy=store.get('ip-calendar-policy',row.id);if(!policy?.block||policy.version!==row.version||row.status==='disconnected')continue;queue.enqueue({key:'refresh:'+Math.floor(now/60000),kind:'calendar-refresh',connection:row.id,version:row.version,payload:{from:new Date(now-86400000).toISOString(),to:new Date(now+30*86400000).toISOString()}});}}return queue.run(worker,10);}
 function notification(event,booking,text,key){if(!enabled()||!booking?.reminders||store.get('appointment',booking.id,{})?.source!=='whatsapp-test')return;for(const row of reg.list()){if(row.provider!=='whatsapp'||row.status==='disconnected')continue;const policy=store.get('ip-reminder-policy',row.id);if(!policy?.enabled||policy.version!==row.version||!policy.templates[event])continue;let c;try{c=reg.secret(row.id).config;}catch{continue;}if(c.testRecipient!==booking.phone)continue;queue.enqueue({key,kind:'notification',connection:row.id,version:row.version,payload:{bookingId:booking.id,start:booking.start,event,text}});}}
 function busy(providerId,date){if(!enabled())return [];const start=new Date(date+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);const rows=[];for(const row of reg.list()){if(!calendarIds.includes(row.provider)||row.providerId!==Number(providerId)||row.status==='disconnected')continue;const config=store.get('ip-calendar-policy',row.id);if(!config?.block||config.version!==row.version)continue;const cache=store.get('ip-busy',row.id);if(!cache||Date.now()-cache.at>180000||Date.parse(cache.from)>+start||Date.parse(cache.to)<+end)fail(503,'External calendar not fresh; booking temporarily unavailable');rows.push(...cache.intervals);}return rows;}
 // Calendar overlay deliberately remains off until end-to-end account testing. No public availability change by default.
 return {action,oauthFinish,verify,ingest,run,list,feed,busy,notification};
}
