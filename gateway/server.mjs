import {attentionRows} from './visit-attention.mjs';
import {priority,waitStatus,offerWaitlist} from './waitlist-policy.mjs';
import {soloProvider} from './business-mode.mjs';
import {singleFlight} from './read-flight.mjs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {translator} from './i18n-core.js';
const messages=JSON.parse(await fs.readFile(new URL('./messages.json',import.meta.url)));
const translators=new Map(['it','en','ru','uk'].map(lang=>[lang,translator(messages,lang)]));
const localeContext=new AsyncLocalStorage();
const requestCache=new AsyncLocalStorage();
// Booking-only native metadata cache; availability and customer data are never shared/cached.
// All supported metadata mutations pass through this single writer and invalidate it.
const bookingMetadata=new Map();let metadataGeneration=0;
import http from 'node:http';
import fs from 'node:fs/promises';
import {randomUUID,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {PilotError,fail,phone,localDay,validDay,validWallTime,normalizeBooking,safeCatalog,serial,reminderDue} from './core.mjs';
import {providers,configuration,probe,seal,unseal,canChangeSource,externalBase} from './connectors.mjs';
import './edge.mjs';
import {openWorkspace} from './workspace-store.mjs';
import {createWorkspace} from './workspace.mjs';
import {createAuth} from './workspace-auth.mjs';
import {createJobs} from './automation-jobs.mjs';
import {classifyDemo,instagramAdapter} from './messaging-adapters.mjs';
import {connectedServices} from './connected-services.mjs';
import {createIntegrationHub} from './integration-hub.mjs';
import {createAnalytics,createMcpHandler,toolDescriptors} from './mcp-analytics.mjs';
import {createSetupAssistant} from './chatgpt-setup.mjs';
import {overlap,wall,wallString,intervalFor,capacityAvailable,workingIntervalAllowed,normalizePlanTimes} from './booking-constraints.mjs';
import {workingDay} from './work-schedule.mjs';
const env=process.env, statePath=env.STATE_PATH||'/data/state.json', connectorPath=statePath+'.connector';
const localBase=(env.EA_URL||'http://crm/index.php/api/v1').replace(/\/$/,'');
let active={id:'easy-local',base:localBase,key:env.EA_API_KEY||''};
try{
  const saved=unseal(JSON.parse(await fs.readFile(connectorPath,'utf8')),env.CONNECTOR_ENCRYPTION_KEY);
  if(!['easy-local','easy-external'].includes(saved.id)||!saved.key||saved.base!==(saved.id==='easy-local'?localBase:externalBase(env)))throw Error('Connector configuration mismatch');
  active=saved;
}catch(e){if(e.code!=='ENOENT')throw Error('Cannot read saved CRM connection; restore configuration before startup.');}
const empty=()=>({requests:{},bookings:{},waitlist:[],outbox:[],chats:{},metaSeen:{}});
let state;
try{state=JSON.parse(await fs.readFile(statePath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;state=empty();}
const lock=serial();
const flight=singleFlight();
const read=(key,fn)=>flight(key,()=>lock(fn));
const workspaceStore=openWorkspace(statePath+'.workspace.sqlite');
const jobs=createJobs(workspaceStore);
const instagram=instagramAdapter(env,workspaceStore);
async function save(){await fs.writeFile(statePath+'.tmp',JSON.stringify(state),{mode:0o600});await fs.rename(statePath+'.tmp',statePath);}
const revision=await fs.readFile(new URL('./REVISION',import.meta.url),'utf8').catch(()=> 'local');
const digest=s=>createHash('sha256').update(s).digest('hex');
const now=()=>new Date();
function safeEqual(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);}
async function ea(path,method='GET',body){
  const cache=requestCache.getStore(),cacheable=method==='GET'&&/^(services|providers)(?:\/|\?|$)/.test(path);
  if(method!=='GET'){cache?.clear();if(/^(services|providers)(?:\/|\?|$)/.test(path)){bookingMetadata.clear();metadataGeneration++;}}
  const generation=metadataGeneration;
  if(cacheable&&cache?.has(path))return structuredClone(cache.get(path));
  const shared=cache?.booking&&cacheable&&bookingMetadata.get(path);if(shared&&shared.until>performance.now())return structuredClone(shared.data);
  if(!active.key)fail(503,'Configura il collegamento CRM nel pannello titolare.');
  let r;try{r=await fetch(active.base+'/'+path,{method,redirect:'error',headers:{Authorization:'Bearer '+active.key,Accept:'application/json','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});}catch{fail(503,'CRM non raggiungibile.');}
  if(!r.ok){if(r.status===404)fail(404,'Elemento non trovato nel CRM.');fail(502,'Il CRM ha rifiutato la richiesta ('+r.status+').');}
  if(r.status===204)return null;
  try{const data=await r.json();if(cacheable){cache?.set(path,data);if(cache?.booking&&generation===metadataGeneration)bookingMetadata.set(path,{data,until:performance.now()+5000});}return data;}catch{fail(502,'Risposta CRM non valida. Completa l’installazione.');}
}
async function all(resource,query=''){
  const result=[];
  for(let page=1;page<=100;page++){const rows=await ea(resource+'?'+query+(query?'&':'')+'page='+page+'&length=100');if(!Array.isArray(rows))fail(502,'Risposta CRM non valida.');result.push(...rows);if(rows.length<100)return result;}
  fail(502,'Limite di paginazione del prototipo.');
}
async function catalog(){const [rawServices,rawProviders]=await Promise.all([all('services'),all('providers')]);for(const p of rawProviders)requestCache.getStore()?.set('providers/'+p.id,p);const solo=soloProvider(workspaceStore,rawProviders);return safeCatalog(rawServices,solo?rawProviders.filter(p=>Number(p.id)===solo):rawProviders).filter(s=>!workspaceStore.get('service',s.id,{}).archived).map(s=>{const m=workspaceStore.get('service',s.id,{}),resource=m.resourceId&&workspaceStore.get('resource',m.resourceId);const providers=s.providers.map(p=>{const loc=workspaceStore.get('provider',p.id,{}).locationId||'',location=loc?workspaceStore.get('location',loc)?.name||'':'';return {...p,locationId:loc,location,price:m.prices?.[p.id]===undefined?s.price:m.prices[p.id]/100};}).filter(p=>!resource?.locationId||p.locationId===resource.locationId);return {...s,providers,translations:m.translations||{},photo:m.photo||'',depositCents:m.deposit||0};}).filter(s=>s.providers.length);}
async function selection(serviceId,providerId){
  const s=(await catalog()).find(x=>x.id===Number(serviceId)&&x.providers.some(p=>p.id===Number(providerId)));
  if(!s)fail(400,'Servizio o operatore non disponibile.');
  return {...s,price:s.providers.find(p=>p.id===Number(providerId)).price??s.price};
}
async function slots(serviceId,providerId,date){
  date=validDay(date);const horizon=workspaceStore.get('business','settings',{bookingDays:60}).bookingDays;const last=new Date(localDay()+'T00:00:00Z');last.setUTCDate(last.getUTCDate()+horizon);if(date>last.toISOString().slice(0,10))fail(400,'Outside booking window');await selection(serviceId,providerId);
  const a=await ea('availabilities?'+new URLSearchParams({serviceId,providerId,date}));
  if(!Array.isArray(a))fail(502,'Orari CRM non validi.');if(!a.length)return [];
  const meta=workspaceStore.get('service',serviceId,{}),service=await selection(serviceId,providerId);
  const check=await constraints({serviceId,providerId,date,duration:service.duration,before:meta.before||0,after:meta.after||0,resourceId:meta.resourceId||''});
  const free=t=>check(date+' '+t+':00');
  return a.filter(t=>{if(typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))return false;try{validWallTime(date,t);}catch{return false;}return new Date(date+'T'+t+':00')>now()&&free(t);});
}
async function constraints({serviceId,providerId,date,duration,before=0,after=0,resourceId='',excludeId=null}){
 const provider=await ea('providers/'+Number(providerId));const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];const weekday=weekdays[new Date(date+'T12:00:00Z').getUTCDay()];
 const exceptions=provider.settings?.workingPlanExceptions;let plan=provider.settings?.workingPlan?.[weekday];
 if(exceptions&&typeof exceptions==='object'&&!Array.isArray(exceptions)&&Object.hasOwn(exceptions,date))plan=exceptions[date];
 // For exception structures not understood, the native availability remains the stricter first check.
 const working=normalizePlanTimes(plan),resource=resourceId?workspaceStore.get('resource',resourceId):null;
 if(resourceId&&!resource)fail(409,'Resource unavailable');
 const providerLocation=workspaceStore.get('provider',providerId,{}).locationId||'';if(resource?.locationId&&providerLocation!==resource.locationId)fail(409,'Resource belongs to another location');
 const [appointments,blocks,busy]=await Promise.all([all('appointments','date='+encodeURIComponent(date)),all('unavailabilities'),connected.busy(providerId,date)]);
 const integrationBusy=integrationHub.busy(providerId,date);
 const mapped=appointments.filter(a=>String(a.id)!==String(excludeId)).map(a=>{const m=workspaceStore.get('appointment',a.id,{}),sm=workspaceStore.get('service',a.serviceId,{});return {providerId:a.providerId,resourceId:m.resourceId??sm.resourceId??'',start:wall(a.start)-(m.before??sm.before??0)*60000,end:wall(a.end)+(m.after??sm.after??0)*60000};});
 return start=>{const candidate=intervalFor(start,duration,before,after);if(!workingIntervalAllowed(candidate,date,working))return false;
  if(mapped.some(a=>Number(a.providerId)===Number(providerId)&&overlap(candidate,a)))return false;
  if(blocks.some(a=>Number(a.providerId)===Number(providerId)&&overlap(candidate,{start:wall(a.start),end:wall(a.end)})))return false;
  if([...busy,...integrationBusy].some(a=>overlap(candidate,{start:Date.parse(a.start),end:Date.parse(a.end)})))return false;
  return !resource||capacityAvailable(candidate,mapped.filter(a=>a.resourceId===resourceId),resource.capacity);};
}
async function resizeAppointment(b){const id=Number(b.id),minutes=Number(b.duration);if(!Number.isSafeInteger(id)||id<1||!Number.isInteger(minutes)||minutes<5||minutes>720)fail(400,'Invalid duration');const a=await ea('appointments/'+id);if(wall(a.start)<=Date.now())fail(409,'Appointment already started');const m=workspaceStore.get('appointment',id,{}),sm=workspaceStore.get('service',a.serviceId,{});const check=await constraints({serviceId:a.serviceId,providerId:a.providerId,date:a.start.slice(0,10),duration:minutes,before:m.before??sm.before??0,after:m.after??sm.after??0,resourceId:m.resourceId??sm.resourceId??'',excludeId:id});if(!check(a.start))fail(409,'Requested duration conflicts with availability');const end=wallString(new Date(wall(a.start)+minutes*60000));const row=await ea('appointments/'+id,'PUT',{end});notify('changed',String(id),'Durata appuntamento aggiornata');await save();return {id:row.id,end:row.end};}
function notify(kind,id,text,key=randomUUID()){const eventId=digest(key);if(state.outbox.some(x=>x.id===eventId))return;jobs.enqueue({key,kind,bookingId:id,text});state.outbox.push({id:eventId,kind,bookingId:id,at:now().toISOString(),text,channel:'simulation'});if(state.outbox.length>500)state.outbox.shift();integrationHub.notification(kind,state.bookings[String(id)],text,key);}
function publicBooking(b){return {id:b.id,service:b.service,start:b.start,manageToken:b.token,status:b.status};}
async function book(raw,source='site'){
  if(requestCache.getStore())requestCache.getStore().booking=true;
  const b=normalizeBooking(raw), key=String(raw.requestId||'');
  if(!/^[a-zA-Z0-9_-]{16,100}$/.test(key))fail(400,'Richiesta non valida.');
  const fingerprint=digest(JSON.stringify(b));
  const existing=state.requests[key]||workspaceStore.get('booking-request',key);
  if(existing){if(existing.fingerprint!==fingerprint)fail(409,'Richiesta già utilizzata.');if(existing.id)return publicBooking(state.bookings[existing.id]);fail(409,'Esito precedente incerto: controlla il CRM prima di riprovare.');}
  const s=await selection(b.serviceId,b.providerId);if(raw.expectedPriceCents!==undefined&&Number(raw.expectedPriceCents)!==Math.round(s.price*100))fail(409,'Price changed; confirm the new price');
  const [available,customerRows]=await Promise.all([slots(b.serviceId,b.providerId,b.date),all('customers','q='+encodeURIComponent(b.phone))]);if(!available.includes(b.time))fail(409,'Orario non più disponibile.');
  // Resolve exact phone; never update an existing customer using anonymous input.
  const matches=customerRows.filter(c=>{try{return phone(c.phone)===b.phone;}catch{return false;}});
  if(matches.length>1)fail(409,'Contatta lo studio: più schede con questo telefono.');
  let customer=matches[0];
  if(customer&&b.email&&customer.email&&customer.email.toLowerCase()!==b.email)fail(409,'Contatta lo studio per verificare i dati.');
  if(!customer&&b.email){const em=(await all('customers','q='+encodeURIComponent(b.email))).find(c=>String(c.email||'').toLowerCase()===b.email);if(em)fail(409,'Contatta lo studio per verificare i dati.');}
  if(!customer){const parts=b.name.split(/\s+/);customer=await ea('customers','POST',{firstName:parts.shift(),lastName:parts.join(' '),email:b.email,phone:b.phone,timezone:'Europe/Rome',language:'italian'});}
  // Full resource/buffer/schedule validation above and the write are in one exclusive gateway operation.
  // Recheck the live authoritative engine immediately before committing; no security check is skipped.
  const latest=await slots(b.serviceId,b.providerId,b.date);if(!latest.includes(b.time))fail(409,'Orario non più disponibile.');
  state.requests[key]={fingerprint,status:'pending'};
  // Durable intent before the remote write, without rewriting the full historical JSON checkpoint.
  workspaceStore.put('booking-request',key,state.requests[key]);
  const a=await ea('appointments','POST',{start:b.date+' '+b.time+':00',serviceId:b.serviceId,providerId:b.providerId,customerId:customer.id,notes:'Beauty pilot '+source+' / '+key});
  if(!a?.id||!a.start)fail(502,'Esito incerto: controlla il CRM.');
  const row={id:String(a.id),token:randomUUID(),service:s.name,serviceId:b.serviceId,providerId:b.providerId,phone:b.phone,start:a.start,reminders:b.reminders,status:'confirmed',sent:[]};
  state.bookings[row.id]=row;state.requests[key]={fingerprint,id:row.id,status:'done'};
  workspaceStore.put('appointment',row.id,{status:'confirmed',source,agreedCents:Math.round(s.price*100),paidCents:0,customerId:customer.id,createdAt:now().toISOString(),resourceId:workspaceStore.get('service',s.id,{})?.resourceId||'',before:workspaceStore.get('service',s.id,{}).before||0,after:workspaceStore.get('service',s.id,{}).after||0,locationId:workspaceStore.get('provider',b.providerId,{}).locationId||'',serviceName:s.name});
  for(const w of state.waitlist)if(w.phone===b.phone&&w.date===b.date&&Number(w.serviceId)===b.serviceId&&Number(w.providerId)===b.providerId&&!['cancelled','booked'].includes(waitStatus(w))){w.status='booked';w.bookingId=row.id;w.offered=true;}
  notify('confirmation',row.id,'Prenotazione confermata: '+s.name+' · '+a.start,'confirmation:'+key);await save();workspaceStore.remove('booking-request',key);
  return publicBooking(row);
}
function getManaged(token){const b=Object.values(state.bookings).find(x=>x.token===token);if(!b)fail(404,'Prenotazione non trovata.');return b;}
async function refresh(b){try{const a=await ea('appointments/'+encodeURIComponent(b.id));if(a.start!==b.start){b.start=a.start;b.sent=[];notify('changed',b.id,'Appuntamento spostato nel CRM: '+b.start);}return a;}catch(e){if(e.status!==404)throw e;if(b.status!=='cancelled'){const meta=workspaceStore.get('appointment',b.id,{});workspaceStore.put('appointment',b.id,{...meta,status:'cancelled'});jobs.invalidate(b.id,'Appointment cancelled');b.status='cancelled';notify('cancelled',b.id,'Appuntamento annullato nel CRM.');}return null;}}
async function manage(input){
  const b=getManaged(input.token);
  const a=await refresh(b);await save();
  if(!a)fail(409,'Appuntamento già annullato.');
  if(new Date(b.start.replace(' ','T'))<=now())fail(409,'Appuntamento passato.');
  if(input.action==='cancel'){
    const c=await ea('customers/'+Number(a.customerId));const meta=workspaceStore.get('appointment',b.id,{});
    await ea('appointments/'+b.id,'DELETE');
    workspaceStore.put('cancelled',b.id,{start:a.start,end:a.end,customerId:a.customerId,serviceId:a.serviceId,providerId:a.providerId,customer:[c.firstName,c.lastName].filter(Boolean).join(' '),service:b.service,status:'cancelled',source:meta.source||'unknown',agreedCents:meta.agreedCents??null,paidCents:meta.paidCents||0});
    workspaceStore.put('appointment',b.id,{...meta,status:'cancelled'});jobs.invalidate(b.id,'Appointment cancelled');b.status='cancelled';notify('cancelled',b.id,'Appuntamento annullato.');await save();return publicBooking(b);
  }
  if(input.action!=='move')fail(400,'Azione non valida.');
  const date=validDay(input.date),time=String(input.time||'');
  if(!(await slots(b.serviceId,b.providerId,date)).includes(time))fail(409,'Orario non disponibile.');
  const s=await selection(b.serviceId,b.providerId);
  // Preserve the booked duration. If it differs from current availability duration, fail closed.
  const originalMinutes=(Date.parse(a.end.replace(' ','T'))-Date.parse(a.start.replace(' ','T')))/60000;
  const meta=workspaceStore.get('appointment',b.id,{});
  const check=await constraints({serviceId:b.serviceId,providerId:b.providerId,date,duration:originalMinutes,before:meta.before||0,after:meta.after||0,resourceId:meta.resourceId||'',excludeId:b.id});if(!check(date+' '+time+':00'))fail(409,'Orario non disponibile.');
  // Compute end as local wall time, not UTC; daytime pilot only.
  const d=new Date(date+'T'+time+':00');d.setMinutes(d.getMinutes()+originalMinutes);
  const end=localDay(d)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+':00';
  const moved=await ea('appointments/'+b.id,'PUT',{start:date+' '+time+':00',end});
  jobs.invalidate(b.id,'Appointment rescheduled');b.start=moved.start;b.sent=[];notify('changed',b.id,'Nuovo orario: '+b.start);await save();return publicBooking(b);
}
async function joinWaitlist(raw){
  const serviceId=Number(raw.serviceId),providerId=Number(raw.providerId),date=validDay(raw.date);
  await selection(serviceId,providerId);
  const p=phone(raw.phone);if(raw.consent!==true)fail(400,'Conferma la richiesta di avviso.');
  const old=state.waitlist.find(w=>w.phone===p&&w.date===date&&w.serviceId===serviceId&&w.providerId===providerId&&['pending','offered'].includes(waitStatus(w)));
  if(old)return {id:old.id};
  if(state.waitlist.filter(w=>['pending','offered'].includes(waitStatus(w))&&w.date>=localDay()).length>=200||state.waitlist.length>=5000)fail(409,'Lista demo piena.');
  const matches=(await all('customers','q='+encodeURIComponent(p))).filter(c=>{try{return phone(c.phone)===p;}catch{return false;}});const customerId=matches.length===1?matches[0].id:null;const w={id:randomUUID(),phone:p,date,serviceId,providerId,customerId,priority:customerId?priority(workspaceStore.get('customer',customerId,{})?.waitPriority??3):3,createdAt:now().toISOString(),status:'pending',offered:false};state.waitlist.push(w);await save();return {id:w.id};
}
async function tick(at=now()){
  if(!Number.isFinite(+at))fail(400,'Data non valida.');
  const rules=workspaceStore.get('automation','rules',{reminder24:true,reminder2:true,waitlist:true});
  for(const b of Object.values(state.bookings)){if(b.status==='cancelled')continue;const a=await refresh(b);if(!a||!b.reminders)continue;for(const h of [24,2])if(rules['reminder'+h]!==false&&!b.sent.includes(h)&&reminderDue(b.start,at,h)){notify('reminder-'+h,b.id,'Promemoria: '+b.service+' · '+b.start,'reminder:'+h+':'+b.id+':'+b.start);b.sent.push(h);}}
  if(rules.waitlist)await offerWaitlist(state.waitlist,{at:+at,today:localDay(at),slots:async w=>{try{return await slots(w.serviceId,w.providerId,w.date);}catch(e){if(e instanceof PilotError&&[400,404,409].includes(e.status))return [];throw e;}},notify:w=>notify('waitlist',null,'Disponibilità per richiesta '+w.id.slice(0,8)+': '+w.date+' '+w.offerTime+' (da riconfermare; simulazione)','waitlist:'+w.id+':'+w.offerCount)});
  jobs.run(at);await save();
}
function menu(){return 'Ciao! Scrivi PRENOTA per scegliere un trattamento, oppure RESET per ricominciare.';}
async function chat(id,message,number,source){
  let input=String(message||'').trim();for(const command of ['PRENOTA','SPOSTA','ANNULLA','LISTA','SI','NO','Reset'])if([command,...Object.values(messages[command]||{})].some(v=>v.toLowerCase()===input.toLowerCase())){input=command.toUpperCase();break;}if(input.length>300)fail(400,'Messaggio troppo lungo.');
  let c=state.chats[id]||{step:'home'};
  if(c.number&&c.number!==number)fail(403,'Numero diverso: avvia una nuova sessione.');
  const last=c.last;
  let reply;
  if(/^reset$/i.test(input)){c={step:'home'};reply=menu();}
  else if(/^annulla$/i.test(input)&&last){c.step='cancel-confirm';reply='Annullare l’ultimo appuntamento? Scrivi SI.';}
  else if(c.step==='cancel-confirm'&&/^s[iì]$/i.test(input)&&last){await manage({token:last,action:'cancel'});c={step:'home',last:null};reply='Appuntamento annullato.';}
  else if(/^sposta$/i.test(input)&&last){c.step='move-date';reply='Nuova data (AAAA-MM-GG).';}
  else if(c.step==='move-date'&&last){const b=getManaged(last);c.date=validDay(input);c.times=await slots(b.serviceId,b.providerId,c.date);c.step='move-time';reply=c.times.length?'Nuovi orari: '+c.times.join(' · ')+' — scrivi HH:MM.':'Nessun orario. Scrivi SPOSTA per riprovare.';}
  else if(c.step==='move-time'&&last){if(!c.times.includes(input))reply='Scegli un orario mostrato.';else{c.time=input;c.step='move-confirm';reply='Confermi lo spostamento? Scrivi SI.';}}
  else if(c.step==='move-confirm'&&/^s[iì]$/i.test(input)&&last){const b=await manage({token:last,action:'move',date:c.date,time:c.time});c={step:'home',last};reply='Appuntamento spostato: '+b.start;}
  else if(/^prenota$/i.test(input)){
    const list=(await catalog()).map(({id,name,price,currency,providers})=>({id,name,price,currency,providers}));c={step:'service',choices:list};reply=list.length?'Scegli il servizio (numero):\n'+list.map((s,i)=>(i+1)+'. '+s.name+' · '+s.price+' '+s.currency).join('\n'):'Nessun servizio configurato.';
  }else if(c.step==='service'){
    const s=c.choices[Number(input)-1];if(!s)reply='Scegli un numero dalla lista.';else{c.serviceId=s.id;c.providers=s.providers;if(s.providers.length===1){c.providerId=s.providers[0].id;c.step='date';reply='Indica la data (AAAA-MM-GG).';}else{c.step='provider';reply='Scegli operatore:\n'+s.providers.map((p,i)=>(i+1)+'. '+p.name+(p.location?' · '+p.location:'')+' · '+p.price+' '+s.currency).join('\n');}}
  }else if(c.step==='provider'){
    const p=c.providers[Number(input)-1];if(!p)reply='Scegli un numero dalla lista.';else{c.providerId=p.id;c.step='date';reply='Indica la data (AAAA-MM-GG).';}
  }else if(c.step==='date'){
    c.date=validDay(input);c.times=await slots(c.serviceId,c.providerId,c.date);
    if(!c.times.length){c.step='wait';reply='Nessun orario. Scrivi LISTA per avviso simulato, oppure PRENOTA per un’altra data.';}else{c.step='time';reply='Orari disponibili:\n'+c.times.join(' · ')+'\nScrivi HH:MM.';}
  }else if(c.step==='wait'&&/^lista$/i.test(input)){
    await joinWaitlist({...c,phone:number,consent:true});c={step:'home'};reply='Richiesta inserita nella lista di attesa (avviso simulato).';
  }else if(c.step==='time'){
    if(!c.times.includes(input))reply='Scegli un orario mostrato.';else{c.time=input;c.step='name';reply='Come ti chiami?';}
  }else if(c.step==='name'){
    c.name=input;c.step='reminder';reply='Vuoi i promemoria simulati? Scrivi SI o NO.';
  }else if(c.step==='reminder'&&/^(s[iì]|no)$/i.test(input)){
    c.reminders=/^s[iì]$/i.test(input);c.step='confirm';const chosen=await selection(c.serviceId,c.providerId);c.expectedPriceCents=Math.round(chosen.price*100);reply='Confermi '+c.date+' alle '+c.time+' · '+chosen.price+' '+chosen.currency+'? Scrivi SI oppure RESET. Usa solo dati di prova.';
  }else if(c.step==='confirm'&&/^s[iì]$/i.test(input)){
    c.requestId=c.requestId||randomUUID();state.chats[id]=c;await save();
    const b=await book({...c,phone:number,email:'',reminders:c.reminders===true},source);
    c={step:'home',last:b.manageToken};reply='Prenotazione confermata: '+b.service+' · '+b.start+'. Codice: '+b.id+'. Scrivi SPOSTA o ANNULLA per gestirla.';
  }else reply=menu();
  c.number=number;if(c.last===undefined&&last)c.last=last;state.chats[id]=c;await save();return {reply,step:c.step,choices:c.step==='service'?c.choices.map((s,i)=>({value:String(i+1),label:s.name})):c.step==='provider'?c.providers.map((p,i)=>({value:String(i+1),label:p.name})):c.step==='time'||c.step==='move-time'?c.times.map(t=>({value:t,label:t})):[]};
}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});const lang=localeContext.getStore()||'it';if(lang==='raw'){res.end(JSON.stringify(data));return;}const t=translators.get(lang)||translators.get('it');
const localize=(v,key)=>typeof v==='string'&&['reply','text','error','service','name','description','label','kind'].includes(key)?t(v):Array.isArray(v)?v.map(x=>localize(x,key)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,localize(x,k)])):v;res.end(JSON.stringify(localize(data,'')));}
async function rawBody(req){let chunks=[],size=0;const max=req.url.startsWith('/api/workspace/')?524288:65536;for await(const chunk of req){size+=chunk.length;if(size>max)fail(413,'Richiesta troppo grande.');chunks.push(chunk);}return Buffer.concat(chunks);}
function parse(raw){try{return JSON.parse(raw.toString());}catch{fail(400,'JSON non valido.');}}
function bodyObject(raw){const b=parse(raw);if(!b||Array.isArray(b)||typeof b!=='object')fail(400,'JSON non valido.');return b;}
function ownerAuth(req){
  if(!/^[a-f0-9]{64}$/i.test(env.OWNER_TOKEN||''))fail(503,'Configura OWNER_TOKEN sul server.');
  if(!safeEqual(req.headers.authorization,'Bearer '+env.OWNER_TOKEN))fail(401,'Accesso titolare richiesto.');
}
function ownerInfo(){return {active:active.id,configured:!!active.key,externalEnabled:!!env.EA_EXTERNAL_TEST_URL,canSwitch:canChangeSource(state),providers};}
async function ownerAction(p,b){
  const c=configuration(b,env);
  if(p==='/api/owner/probe')return probe(c);
  if(p!=='/api/owner/activate')fail(404,'Non trovato.');
  if(!c.id.startsWith('easy-'))fail(409,'Solo verifica in lettura: prenotazioni non abilitate.');
  if(b.confirmDemo!==true)fail(400,'Conferma ambiente demo isolato.');
  const switching=c.id!==active.id||c.base!==active.base;
  if(switching&&!canChangeSource(state))fail(409,'Cambio CRM bloccato: esistono prenotazioni o richieste da riconciliare.');
  // No automatic migration or fallback. A switch is only allowed before the pilot has any data.
  if(switching){
    if(!active.key)fail(409,'Collega prima il CRM attuale per verificare che sia vuoto.');
    const existing=await ea('appointments?length=1');
    if(!Array.isArray(existing)||existing.length)fail(409,'Il CRM attuale contiene appuntamenti.');
  }
  const result=await probe(c);
  const sealed=seal(c,env.CONNECTOR_ENCRYPTION_KEY);
  await fs.writeFile(connectorPath+'.tmp',JSON.stringify(sealed),{mode:0o600});
  await fs.rename(connectorPath+'.tmp',connectorPath);
  active=c;bookingMetadata.clear();metadataGeneration++;
  if(switching){state.chats={};await save();}
  return {...result,active:active.id};
}
async function workspaceManage(b){let row=state.bookings[String(b.id)];if(!row){const a=await ea('appointments/'+Number(b.id));const s=await ea('services/'+a.serviceId);row={id:String(a.id),token:randomUUID(),service:s.name,serviceId:a.serviceId,providerId:a.providerId,start:a.start,status:'confirmed',sent:[]};state.bookings[row.id]=row;}return manage({...b,token:row.token});}
const workspace=createWorkspace({store:workspaceStore,ea,all,book,move:workspaceManage,slots,activeId:()=>active.id,state,ownerInfo,probeAction:b=>probe(configuration(b,env)),jobs});
const workspaceAuth=createAuth(workspaceStore,env,ea);
const connected=connectedServices({store:workspaceStore,env,ea});
const integrationHub=createIntegrationHub({store:workspaceStore,env,ea,all,chat,lock,getBooking:id=>state.bookings[String(id)],getChatStep:id=>state.chats[id]?.step,getAnalytics:(name,args)=>analytics.call(name,args)});
function sitePayload(kind){const data=workspaceStore.get('site',kind);if(data){data.logo=data.logoId?workspaceStore.get('site-asset',data.logoId)?.image||'':'';data.galleryImages=(data.gallery||[]).map(id=>workspaceStore.get('site-asset',id)).filter(Boolean).map(a=>({label:a.label,image:a.image}));}return data;}
const analytics=createAnalytics({store:workspaceStore,snapshot:workspace.snapshot,catalog,slots,all,lock});
const mcp=createMcpHandler({env,store:workspaceStore,analytics,readBody:rawBody});
const setupAssistant=createSetupAssistant({store:workspaceStore,all,action:workspace.action});
async function api(req,res){
  try{
    const u=new URL(req.url,'http://localhost'), p=u.pathname,m=req.method;
    if(p==='/mcp'||p==='/.well-known/oauth-protected-resource'||p==='/.well-known/oauth-protected-resource/mcp')return await mcp.handle(req,res,u);
    if(m==='GET'&&p==='/api/site-content')return send(res,200,{site:sitePayload('published')});
    let actor=null;
    if(p.startsWith('/api/workspace/')&&p!=='/api/workspace/login'){actor=workspaceAuth.session(req);if(m==='GET'&&/^\/api\/workspace\/integration-oauth-(google|outlook)$/.test(p)){let destination='/studio/workspace/';try{const result=await integrationHub.oauthFinish(p.endsWith('google')?'google':'outlook',actor,u.searchParams);destination+='?calendarConnected='+encodeURIComponent(result.id);}catch{destination+='?calendarError=1';}res.writeHead(303,{Location:destination+'#integrations','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end();}if(m==='GET'&&p==='/api/workspace/session')return send(res,200,workspaceAuth.info(actor));if(m==='GET'&&p==='/api/workspace/site-preview'){if(actor.role!=='owner')fail(403,'Insufficient permissions');return send(res,200,{site:sitePayload('draft')});}if(m==='GET'&&p==='/api/workspace/visit-attention'){if(!['owner','manager','reception','provider'].includes(actor.role))fail(403,'Insufficient permissions');const to=localDay(),d=new Date(to+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-30);const from=d.toISOString().slice(0,10);return send(res,200,await read('attention:'+actor.role+':'+actor.providerId+':'+actor.checkoutEnabled+':'+to,async()=>{const snap=workspaceAuth.filterSnapshot(actor,await workspace.snapshot(new URLSearchParams({from,to})));return {rows:attentionRows(snap.appointments,now(),actor.role==='owner'||actor.checkoutEnabled===true)};}));}if(m==='GET'&&p==='/api/workspace/snapshot')return send(res,200,await read('snapshot:'+actor.role+':'+actor.providerId+':'+u.search,async()=>workspaceAuth.filterSnapshot(actor,await workspace.snapshot(u.searchParams))));if(m==='POST')workspaceAuth.csrf(req,actor);}
    if(m==='GET'&&p==='/api/health')return send(res,200,{ok:true,revision,crmConfigured:!!active.key,metaMode:env.META_MODE||'off',simulation:true});
    if(p.startsWith('/api/owner/')){ownerAuth(req);if(m==='GET'&&p==='/api/owner/status')return send(res,200,ownerInfo());}
    if(m==='GET'&&p==='/api/booking-days'){const serviceId=Number(u.searchParams.get('serviceId')),providerId=Number(u.searchParams.get('providerId')),from=validDay(u.searchParams.get('from')||localDay()),horizon=workspaceStore.get('business','settings',{bookingDays:60}).bookingDays;await read('booking-days-selection:'+serviceId+':'+providerId,()=>selection(serviceId,providerId));const provider=await ea('providers/'+providerId);const last=new Date(localDay()+'T00:00:00Z');last.setUTCDate(last.getUTCDate()+horizon);const end=last.toISOString().slice(0,10),days=[];for(let i=0;i<7;i++){const d=new Date(from+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);const date=d.toISOString().slice(0,10);if(date>end)break;const plan=workingDay(provider.settings?.workingPlan,date,provider.settings?.workingPlanExceptions||{});try{const times=await read('booking-days-slots:'+serviceId+':'+providerId+':'+date,()=>slots(serviceId,providerId,date));const count=times.length;days.push({date,available:count>0,count,working:!!plan,status:count?'available':plan?'full':'closed'});}catch(e){if(e.status===400||e.status===403)throw e;days.push({date,available:false,count:null,working:!!plan,status:'unverified'});}}return send(res,200,{days,today:localDay(),last:end,timezone:'Europe/Rome'});}
    if(m==='GET'&&p==='/api/catalog')return send(res,200,await read('catalog',catalog));
    if(m==='GET'&&p==='/api/slots')return send(res,200,await read('slots:'+u.search,()=>slots(u.searchParams.get('serviceId'),u.searchParams.get('providerId'),u.searchParams.get('date'))));
    if(p==='/api/outbox'||p==='/api/tick')ownerAuth(req);
    if(m==='GET'&&p==='/api/outbox')return send(res,200,state.outbox);
    if(m==='GET'&&p==='/api/profile')return send(res,200,await lock(async()=>{const providers=await all('providers'),solo=soloProvider(workspaceStore,providers);return {name:(await ea('settings/company_name')).value,timezone:'Europe/Rome',mode:workspaceStore.mode(),providers:(solo?providers.filter(p=>Number(p.id)===solo):providers).map(p=>({id:p.id,name:[p.firstName,p.lastName].filter(Boolean).join(' '),workingPlan:p.settings?.workingPlan||{},workingPlanExceptions:p.settings?.workingPlanExceptions||{}}))};}));
    if(m==='GET'&&p==='/api/owner/dashboard')return send(res,200,await lock(async()=>({appointments:await all('appointments'),customers:await all('customers'),catalog:await catalog(),waitlist:state.waitlist,outbox:state.outbox,providers:(await all('providers')).map(p=>({id:p.id,name:p.firstName+' '+p.lastName,workingPlan:p.settings?.workingPlan}))})));
    if(m!=='POST')fail(404,'Non trovato.');
    if(req.headers.origin&&![new URL(env.PUBLIC_BASE_URL||'http://localhost:8080').origin,'http://localhost:8080','http://localhost:8081'].includes(req.headers.origin))fail(403,'Origine non consentita.');
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'JSON richiesto.');
    const b=bodyObject(await rawBody(req));
    if(p.startsWith('/api/workspace/chatgpt-')){if(actor?.role!=='owner')fail(403,'Insufficient permissions');const op=p.slice('/api/workspace/chatgpt-'.length);if(op==='analytics')return send(res,200,await analytics.call(b.name,b.arguments||{}));if(op==='tools')return send(res,200,{tools:toolDescriptors.map(({name,description,inputSchema,annotations})=>({name,description,inputSchema,annotations}))});return send(res,200,await lock(async()=>{if(op==='context')return setupAssistant.context(actor);if(op==='preview')return setupAssistant.preview(b.plan,actor);if(op==='apply')return setupAssistant.apply(b,actor);fail(404,'Unknown ChatGPT action');}));}
    if(p==='/api/workspace/mcp-status'||p==='/api/workspace/mcp-toggle'){if(actor?.role!=='owner')fail(403,'Insufficient permissions');return send(res,200,p.endsWith('status')?mcp.status():mcp.toggle(b));}
    if(p.startsWith('/api/workspace/integration-')&&p!=='/api/workspace/integration-probe'){if(actor.role!=='owner')fail(403,'Insufficient permissions');return send(res,200,await integrationHub.action(p.slice('/api/workspace/'.length),b,actor));}
    const result=await lock(async()=>{
      if(p==='/api/workspace/login')return workspaceAuth.login(req,res,b);
      if(p==='/api/workspace/logout')return workspaceAuth.logout(req,res,actor);
      if(p.startsWith('/api/workspace/')){const action=p.slice('/api/workspace/'.length);await workspaceAuth.authorize(actor,action,b);if(action==='waitlist-add'){if(b.consent!==true)fail(400,'Confirm client requested notification');const c=await ea('customers/'+Number(b.customerId));if(!c?.id||Number(c.id)!==Number(b.customerId))fail(404,'Customer not found');const pr=priority(b.priority);const r=await joinWaitlist({...b,phone:c.phone,consent:true});const w=state.waitlist.find(w=>w.id===r.id);w.customerId=c.id;w.priority=pr;await save();return r;}if(action==='waitlist-update'){const w=state.waitlist.find(x=>x.id===b.id);if(!w)fail(404,'Waitlist entry not found');if(['booked','cancelled'].includes(waitStatus(w)))fail(409,'Waitlist entry is closed');const pr=b.priority===undefined?w.priority:priority(b.priority);if(b.status!==undefined&&!['pending','cancelled'].includes(b.status))fail(400,'Invalid waitlist transition');w.priority=pr;if(b.status!==undefined){w.status=b.status;w.offered=false;delete w.offerExpires;delete w.offerTime;}await save();return {ok:true};}if(action==='customer-priority'){const c=await ea('customers/'+Number(b.id));if(!c?.id||Number(c.id)!==Number(b.id))fail(404,'Customer not found');workspaceStore.put('customer',c.id,{...workspaceStore.get('customer',c.id,{}),waitPriority:priority(b.priority)});return {ok:true};}if(action==='messaging-status')return instagram.status();if(action==='ai-test'){if(b.confirmDemo!==true)fail(400,'Confirm fictional test message');return classifyDemo(env,b.text);}if(action==='instagram-test-reply')return instagram.reply(b);if(action==='resize')return resizeAppointment(b);if(action==='jobs-run'){await tick(b.at?new Date(b.at):now());return {ok:true};}if(action==='connector-probe'||action==='connector-activate')return ownerAction(action==='connector-probe'?'/api/owner/probe':'/api/owner/activate',b);if(action.startsWith('external-')||action.startsWith('stripe-')){const result=await connected.action(action,b);if(result===undefined)fail(404,'Unknown integration action');return result;}if(action==='account-save'){const result=await workspaceAuth.accountSave(b);workspaceStore.put('audit',randomUUID(),{action,actor:actor.username,at:now().toISOString()});return result;}const result=await workspace.action(action,b,actor.username);if(!['customer-history','customer-export','site-asset-read','integration-probe'].includes(action))workspaceStore.put('audit',randomUUID(),{action,actor:actor.username,at:now().toISOString()});return result;}
      if(p==='/api/owner/automation'){await tick(b.at?new Date(b.at):now());return {ok:true,outbox:state.outbox};}
      if(p==='/api/owner/service'){const id=Number(b.id);if(!Number.isSafeInteger(id)||!b.name||!(Number(b.duration)>0)||!(Number(b.price)>=0))fail(400,'Dati servizio non validi.');return ea('services/'+id,'PUT',{name:String(b.name).slice(0,100),duration:Number(b.duration),price:Number(b.price),currency:'EUR'});}
      if(p==='/api/owner/book')return book(b,'master');
      if(p==='/api/owner/manage')return workspaceManage(b);
      if(p.startsWith('/api/owner/'))return ownerAction(p,b);
      if(p==='/api/book')return book(b);
      if(p==='/api/manage')return manage(b);
      if(p==='/api/waitlist')return joinWaitlist(b);
      if(p==='/api/tick'){await tick();return {ok:true};}
      if(p==='/api/chat'){if(!/^[a-zA-Z0-9_-]{16,100}$/.test(String(b.session)))fail(400,'Sessione non valida.');return chat('sim:'+b.session,b.message,phone(b.phone),'simulator');}
      fail(404,'Non trovato.');
    });
    send(res,200,result);
  }catch(e){send(res,e instanceof PilotError?e.status:e.safeMessage?502:500,{error:e instanceof PilotError?e.message:e.safeMessage||'Errore interno. Controlla il CRM.'});}
}
function metaReady(){return env.INTEGRATION_PLATFORM!=='test'&&env.META_MODE==='test'&&/^\d+$/.test(env.META_PHONE_ID||'')&&/^v\d+\.\d+$/.test(env.META_GRAPH_VERSION||'')&&env.META_ACCESS_TOKEN&&env.META_APP_SECRET&&env.META_VERIFY_TOKEN&&/^\+[1-9]\d{7,14}$/.test(env.META_TEST_RECIPIENT||'');}
async function replyMeta(to,text){
  const r=await fetch('https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/'+env.META_PHONE_ID+'/messages',{method:'POST',headers:{Authorization:'Bearer '+env.META_ACCESS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to,type:'text',text:{body:text.slice(0,4096)}}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Meta send failed: '+r.status);
}
async function webhook(req,res){
  try{
    const u=new URL(req.url,'http://localhost');
    if(env.INTEGRATION_PLATFORM==='test'&&/^\/integrations\/webhook\/[a-zA-Z0-9_-]{1,160}$/.test(u.pathname)){const connection=u.pathname.split('/').at(-1);if(req.method==='GET'){if(!integrationHub.verify(connection,u.searchParams))return send(res,403,{error:'verification'});res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end(u.searchParams.get('hub.challenge')||'');}if(req.method!=='POST')return send(res,405,{error:'method'});return send(res,200,integrationHub.ingest(connection,req.headers,await rawBody(req)));}
    if(env.INTEGRATION_PLATFORM==='test'&&/^\/integrations\/calendar\/[a-zA-Z0-9_-]{1,160}\/[a-zA-Z0-9_-]{43}\.ics$/.test(u.pathname)&&req.method==='GET'){const [, , ,connection,token]=u.pathname.split('/');const body=await lock(()=>integrationHub.feed.render(connection,token.slice(0,-4)));res.writeHead(200,{'Content-Type':'text/calendar; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end(body);}
    if(u.pathname==='/instagram-webhook'){if(env.INTEGRATION_PLATFORM==='test'||!instagram.ready())return send(res,404,{error:'disabled'});if(req.method==='GET'){if(!instagram.verify(u.searchParams))return send(res,403,{error:'verification'});res.writeHead(200,{'Content-Type':'text/plain'});return res.end(u.searchParams.get('hub.challenge')||'');}if(req.method!=='POST')return send(res,405,{error:'method'});const raw=await rawBody(req);return send(res,200,await lock(()=>instagram.ingest(raw,req.headers['x-hub-signature-256'])));}
    if(u.pathname!=='/webhook'||!metaReady())return send(res,404,{error:'disabled'});
    if(req.method==='GET'){
      if(u.searchParams.get('hub.mode')==='subscribe'&&safeEqual(u.searchParams.get('hub.verify_token'),env.META_VERIFY_TOKEN)){res.writeHead(200,{'Content-Type':'text/plain'});return res.end(u.searchParams.get('hub.challenge')||'');}return send(res,403,{error:'verification'});
    }
    if(req.method!=='POST')return send(res,405,{error:'method'});
    const raw=await rawBody(req);
    if(!safeEqual(req.headers['x-hub-signature-256'],'sha256='+createHmac('sha256',env.META_APP_SECRET).update(raw).digest('hex')))return send(res,403,{error:'signature'});
    const payload=bodyObject(raw), allowed=env.META_TEST_RECIPIENT.slice(1);
    // Persist message IDs before reply. No automatic retry of uncertain bookings.
    await lock(async()=>{for(const entry of payload.entry||[])for(const change of entry.changes||[]){
      if(change.value?.metadata?.phone_number_id!==env.META_PHONE_ID)continue;
      for(const msg of change.value?.messages||[]){
        if(msg.from!==allowed||msg.type!=='text'||typeof msg.id!=='string'||state.metaSeen[msg.id])continue;
        state.metaSeen[msg.id]=true;await save();let text;const convId='meta-test-'+allowed;const conversation=workspaceStore.get('conversation',convId,{customerId:null,customer:'Meta test',channel:'whatsapp-test',status:'open',messages:[]});conversation.messages.push({id:msg.id,text:String(msg.text?.body||'').slice(0,1500),direction:'inbound',delivery:'received',at:now().toISOString()});workspaceStore.put('conversation',convId,conversation);
        if(conversation.status==='human'||conversation.status==='closed')continue;
        try{text=(await chat('meta:'+allowed,msg.text?.body,'+'+allowed,'meta-test')).reply;}catch(e){text=e instanceof PilotError?e.message:'Errore, contatta lo studio.';}
        await replyMeta(allowed,text);conversation.messages.push({id:randomUUID(),text,direction:'outbound',delivery:'sent',at:now().toISOString()});conversation.messages=conversation.messages.slice(-500);workspaceStore.put('conversation',convId,conversation);
      }
    }});
    send(res,200,{ok:true});
  }catch(e){send(res,e instanceof PilotError?e.status:500,{error:'webhook processing failed'});}
}
http.createServer((req,res)=>localeContext.run(/^\/api\/(workspace\/|site-content(?:\?|$))/.test(req.url)?'raw':String(req.headers['x-beauty-language']||'it'),()=>requestCache.run(new Map(),()=>api(req,res)))).listen(3000,'0.0.0.0');
http.createServer(webhook).listen(3001,'0.0.0.0');
setInterval(()=>{integrationHub.run().catch(()=>console.warn('Integration worker failed'));},2000).unref();
setInterval(()=>{if(active.key)lock(tick).catch(()=>console.warn('CRM reconciliation failed'));},60000).unref();
