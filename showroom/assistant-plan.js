// Deterministic, bounded setup engine for fictional showroom data only.
// This is not a language model or a substitute for the authenticated gateway.
import {cmsAction} from './cms-model.js';
import {growthAction} from './growth-model.js';
const days=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const langs=['it','en','ru','uk','fr','de','es'];
const err=m=>{throw Error(m)};
const only=(v,ks)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!ks.includes(k)))err('Invalid or unsupported assistant fields')};
const num=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)err('Invalid assistant number');return v};
const integer=(v,min,max)=>{num(v,min,max);if(!Number.isInteger(v))err('Whole number required');return v};
const str=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)err('Required assistant text missing or too long');return v.trim()};
const time=v=>{if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))err('Invalid time');return v};
const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)err('Invalid date');return v};
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
const get=(rows,id)=>{if(!Number.isSafeInteger(id))err('Choose an existing numeric ID');const x=rows.find(x=>x.id===id);if(!x)err('Unknown ID');return x};
const next=rows=>Math.max(0,...rows.map(x=>Number(x.id)||0))+1;
const live=a=>!['cancelled','no_show'].includes(a.status);
const overlap=(a,b,c,d)=>a<d&&b>c;
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
const dayKey=d=>['sunday',...days.slice(0,6)][new Date(d+'T12:00:00Z').getUTCDay()];
function providerRows(s,id){return s.appointments.filter(live).flatMap(a=>{
 if(Array.isArray(a.allocations)&&a.allocations.length)return a.allocations.filter(x=>Number(x.providerId)===id).map(x=>({start:x.start||a.start,end:x.end||a.end}));
 return Number(a.providerId)===id?[a]:[];
})}
function normalizePlan(plan){only(plan,days);if(days.some(d=>!Object.hasOwn(plan,d)))err('All seven weekdays are required');return Object.fromEntries(days.map(d=>{
 const v=plan[d];if(v===null)return [d,null];only(v,['start','end','breaks']);const start=time(v.start),end=time(v.end);
 if(start>=end||!Array.isArray(v.breaks)||v.breaks.length>8)err('Invalid working hours');
 const breaks=v.breaks.map(b=>{only(b,['start','end']);const a=time(b.start),z=time(b.end);if(a<start||z>end||a>=z)err('Break outside working hours');return {start:a,end:z}}).sort((a,b)=>a.start.localeCompare(b.start));
 if(breaks.some((b,i)=>i>0&&breaks[i-1].end>b.start))err('Overlapping breaks');return [d,{start,end,breaks}];
 }))}
function checkSchedule(s,p,plan){
 for(const a of providerRows(s,p.id)){if(typeof a.start!=='string'||typeof a.end!=='string'||a.start.slice(0,10)<today())continue;
 const d=a.start.slice(0,10),w=Object.hasOwn(p.workingPlanExceptions||{},d)?p.workingPlanExceptions[d]:plan[dayKey(d)];
 const st=a.start.slice(11,16),en=a.end.slice(11,16);
 if(!w||a.end.slice(0,10)!==d||st<w.start||en>w.end||(w.breaks||[]).some(b=>overlap(st,en,b.start,b.end)))err('Existing appointments conflict with proposed hours');
 }}
export function assistantContext(s){return {version:1,demo:true,timezone:'Europe/Rome',business:{name:s.site.name,mode:s.mode,soloProviderId:s.soloProviderId},services:s.services.filter(x=>!x.archived&&!x.bundleId).map(({id,name,description,duration,price,category,providers})=>({id,name,description,duration,price,category,providers})),professionals:s.providers.filter(p=>s.mode==='salon'||p.id===s.soloProviderId).map(({id,name,workingPlan,services})=>({id,name,workingPlan,services})),rules:{...s.rules},website:{hero:s.cms?.hero||{},pages:Object.fromEntries(Object.entries(s.cms?.pages||{}).map(([k,p])=>[k,{title:p.title||{},body:p.body||{},visible:p.visible}]))},summary:{appointments:s.appointments.filter(live).length,waitlist:s.waitlist?.filter(x=>!['booked','cancelled'].includes(x.status)).length||0,packages:s.growth?.packages?.filter(x=>!x.archived).length||0},supportedOperations:['service','schedule','block','reminders','hero','site-page','offer','package']}}
const fingerprint=s=>JSON.stringify([s.mode,s.soloProviderId,s.services,s.providers,s.appointments,s.blocks,s.rules,s.cms,s.growth?.packages,s.site,s.draftSite]);
function simulate(source,business,plan){
 only(plan,['version','operations']);if(plan.version!==1||!Array.isArray(plan.operations)||!plan.operations.length||plan.operations.length>12)err('Expected version 1 with 1–12 supported operations');
 const s=structuredClone(source),steps=[],staff=id=>{const p=get(s.providers,id);if(s.mode==='solo'&&p.id!==s.soloProviderId)err('Choose the active professional');return p};
 const step=(label,details)=>steps.push({label,details});
 for(const op of plan.operations){
  switch(op?.kind){
  case 'service':{
   only(op,['kind','id','name','description','category','duration','price','providerId','ref']);
   const prev=op.id===undefined?null:get(s.services,op.id);if(prev?.archived||prev?.bundleId)err('Choose an active individual service');
   const name=str(op.name??prev?.name,100),price=num(op.price??prev?.price,0,100000),duration=integer(op.duration??prev?.duration,5,720);
   if(!prev&&s.services.some(x=>x.name.toLowerCase()===name.toLowerCase()))err('Service already exists');
   if(prev&&duration!==prev.duration&&s.appointments.some(a=>live(a)&&a.serviceId===prev.id&&a.start>=today()))err('Future appointments exist; review duration in the service editor');
   if(prev){const before={name:prev.name,price:prev.price,duration:prev.duration};Object.assign(prev,{name,price,duration,description:op.description===undefined?prev.description:String(op.description).slice(0,300),category:op.category===undefined?prev.category:String(op.category).slice(0,100)});step(name,{before,after:{name,price,duration},note:'Existing provider-specific prices remain unchanged'});}
   else{const p=staff(op.providerId??s.soloProviderId);s.services.push({id:next(s.services),name,price,duration,description:String(op.description||'').slice(0,300),category:String(op.category||'Beauty').slice(0,100),currency:'EUR',providers:[p.id],prices:{},translations:{},before:0,after:0});step(name,{create:{name,price,duration,provider:p.name}});}break;
  }
  case 'schedule':{
   only(op,['kind','providerId','plan']);const p=staff(op.providerId),plan=normalizePlan(op.plan);checkSchedule(s,p,plan);step(p.name,{before:p.workingPlan,after:plan});p.workingPlan=plan;break;
  }
  case 'block':{
   only(op,['kind','providerId','date','start','end','allDay']);const p=staff(op.providerId),d=date(op.date),start=op.allDay===true?'00:00':time(op.start),end=op.allDay===true?'23:59':time(op.end);
   if(d<today()||start>=end)err('Choose a valid future interval');
   if(providerRows(s,p.id).some(a=>overlap(a.start,a.end,d+' '+start+':00',d+' '+end+':00'))||s.blocks.some(b=>Number(b.providerId)===p.id&&b.date===d&&overlap(b.start,b.end,start,end)))err('Existing appointment or block overlaps');
   s.blocks.push({id:next(s.blocks),providerId:p.id,date:d,start,end,notes:'Assistant demo'});step(p.name,{date:d,start,end});break;
  }
  case 'reminders':{
   only(op,['kind','reminder24','reminder2','waitlist']);const keys=Object.keys(op).filter(k=>k!=='kind');if(!keys.length||keys.some(k=>typeof op[k]!=='boolean'))err('Choose reminder settings');const before=Object.fromEntries(keys.map(k=>[k,s.rules[k]!==false]));for(const k of keys)s.rules[k]=op[k];step('Reminders',{before,after:Object.fromEntries(keys.map(k=>[k,op[k]]))});break;
  }
  case 'hero':{
   only(op,['kind','language','title','body']);if(business==='legacy'||!langs.includes(op.language))err('Choose a supported website and language');const h=s.cms.hero,l=op.language,title=str(op.title,180),body=op.body===undefined?h.body[l]||'':str(op.body,800);
   step('Website · '+l,{before:{title:h.title[l]||'',body:h.body[l]||''},after:{title,body},publication:'Demo website'});
   cmsAction(s,business,'hero-save',{...h,languages:[...new Set([...(h.languages||[]),l])],title:{...h.title,[l]:title},body:{...h.body,[l]:body}});break;
  }
  case 'site-page':{
   only(op,['kind','key','language','title','body','visible']);if(business==='legacy'||!langs.includes(op.language)||!Object.hasOwn(s.cms.pages,op.key))err('Choose a supported website page and language');
   const p=s.cms.pages[op.key],l=op.language,title=str(op.title,120),body=op.body===undefined?p.body[l]||'':str(op.body,1000),visible=op.visible===undefined?p.visible:op.visible;
   if(typeof visible!=='boolean')err('Choose page visibility');
   step('Website · '+op.key+' · '+l,{before:{title:p.title[l]||'',body:p.body[l]||'',visible:p.visible},after:{title,body,visible}});
   cmsAction(s,business,'page-save',{...p,key:op.key,visible,languages:[...new Set([...(p.languages||[]),l])],title:{...p.title,[l]:title},body:{...p.body,[l]:body}});break;
  }
  case 'offer':{
   only(op,['kind','serviceId','language','title','price','start','end']);const svc=get(s.services,op.serviceId),l=op.language;if(business==='legacy'||!langs.includes(l)||svc.archived||svc.bundleId)err('Choose a supported website and service');const title=str(op.title,120),price=num(op.price,0,100000),start=date(op.start),end=date(op.end);if(start<today()||end<start)err('Invalid promotion dates');
   cmsAction(s,business,'offer-save',{kind:'offer',serviceId:svc.id,title:{[l]:title},languages:[l],price,start,end,published:false});step(title,{service:svc.name,price,start,end,published:false});break;
  }
  case 'package':{
   only(op,['kind','serviceId','name','visits','price','validityDays']);const svc=get(s.services,op.serviceId),name=str(op.name,100),visits=integer(op.visits,1,100),price=num(op.price,0,100000),validityDays=integer(op.validityDays,0,730);if(svc.archived||svc.bundleId)err('Choose an active individual service');
   growthAction(s,'package-save',{serviceId:svc.id,name,visits,price,validityDays,published:false});step(name,{service:svc.name,visits,price,validityDays,published:false});break;
  }
  default:err('Unsupported operation in the showroom; use the corresponding editor');
 }}
 return {state:s,steps};
}
export function assistantPreview(s,business,plan){const {steps}=simulate(s,business,plan);const d={id:crypto.randomUUID(),expires:Date.now()+900000,status:'draft',fingerprint:fingerprint(s),plan:structuredClone(plan),steps};s.assistantDraft=d;return {id:d.id,expires:d.expires,status:d.status,steps,warning:'Fictional data only. Review before applying.'}}
export function assistantApply(s,business,b){only(b,['id','confirmed']);const d=s.assistantDraft;if(!d||d.id!==b.id||b.confirmed!==true)err('Explicit review required');if(d.status==='done')return {id:d.id,status:'done',results:d.results};if(d.status!=='draft'||d.expires<Date.now()||d.fingerprint!==fingerprint(s))err('Settings changed or draft expired; preview again');const {state,steps}=simulate(s,business,d.plan);const results=steps.map(({label},index)=>({index,label,status:'applied'}));state.assistantDraft={...d,status:'done',results};Object.assign(s,state);return {id:d.id,status:'done',results};}
