import {growthInit} from './growth-model.js';
/* Shared business content model for the isolated showroom. Public read models exclude private records. */
const cmsLanguages=['it','en','ru','uk','fr','de','es'];
const cmsText=(v,n=240)=>String(v??'').trim().slice(0,n);
export const cmsDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const cmsToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
const cmsImage=v=>{v=String(v||'');if(!v)return '';if(/^\/studio\/images\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(v)||/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<420000)return v;throw Error('Invalid image');};
const chosenLanguages=b=>{const xs=Array.isArray(b.languages)?[...new Set(b.languages)].filter(l=>cmsLanguages.includes(l)):cmsLanguages.filter(l=>b.title?.[l]);return xs.length?xs:['it']};
const cmsCopy=(v,limit)=>Object.fromEntries(cmsLanguages.map(l=>[l,cmsText(v?.[l],limit)]));
const cmsSections=['services','offers','team','gallery','about','faq','contact','portal','events','academy','consultation','loyalty','gifts','chat','packages','bundles','checkout','webinars','assistant'];
export function cmsInit(s,business){
 if(!s.cms){s.cms={version:1,revision:0,offers:[],pages:{},assets:[],giftDesigns:['classic','gold','rose'],giftAmounts:[50,100,150,200],audit:[]};}
 const c=s.cms;for(const k of cmsSections){if(c.pages[k]===undefined)c.pages[k]={visible:business==='salon'||['services','offers','bundles','gallery','about','faq','contact','chat'].includes(k),title:{},body:{},image:''};}
 c.bundles??=[];
 if(!c.bundleMigration){const old=business==='salon'&&s.services.find(x=>x.id===8&&x.name==='Rituale mani e piedi');if(old)c.bundles.push({id:'bundle-ritual',serviceId:8,componentIds:[3,4],title:{it:old.name,en:'Hand & foot ritual',ru:'Ритуал для рук и ног',uk:'Ритуал для рук і ніг',fr:'Rituel mains et pieds',de:'Hand- und Fußritual',es:'Ritual de manos y pies'},body:{it:old.description,en:'Semi-permanent manicure and aesthetic pedicure.',ru:'Маникюр с покрытием и эстетический педикюр.',uk:'Манікюр з покриттям та естетичний педикюр.',fr:'Manucure semi-permanente et pédicure esthétique.',de:'Maniküre mit Gel-Lack und kosmetische Pediküre.',es:'Manicura semipermanente y pedicura estética.'},image:old.photo,priceCents:7900,published:true});c.bundleMigration=true;}
 syncBundles(s);
 c.order??=cmsSections.slice();for(const k of cmsSections)if(!c.order.includes(k))c.order.push(k);
 c.hero??={image:'',title:{},body:{},button:{}};
 c.contact??={address:'',email:'',phone:'',show:false};
 c.loyalty??={enabled:true,tiers:[{name:'Silver',points:0},{name:'Gold',points:250},{name:'Platinum',points:750}],referralBonus:50};
 return c;
}
// Bundle modes: solo/single provider, sequential team, or concurrent team.
function bundleComponents(s,ids){return ids.map(id=>s.services.find(x=>x.id===id&&!x.bundleId&&!x.archived)).filter(Boolean)}
function bundleDuration(xs){return xs.reduce((sum,x)=>sum+Number(x.duration)+Number(x.before||0)+Number(x.after||0),0)}
function bundleProviders(xs){return xs.length?xs[0].providers.filter(p=>xs.every(x=>x.providers.includes(p))):[]}
export function bundleMode(b){return ['parallel','sequential'].includes(b?.mode)?b.mode:'single'}
export function bundleLength(xs,mode){return mode==='parallel'?Math.max(0,...xs.map(x=>bundleDuration([x]))):bundleDuration(xs)}
export function bundleCandidates(xs,mode){return mode==='single'?bundleProviders(xs):xs[0]?.providers||[]}
export function possibleTeam(xs,mode){if(!xs.length)return false;if(mode==='single')return !!bundleProviders(xs).length;if(mode==='sequential')return xs.every(x=>x.providers.length);const walk=(i,used)=>i===xs.length||xs[i].providers.some(p=>!used.includes(p)&&walk(i+1,[...used,p]));return walk(0,[])}
export function syncBundles(s){
 for(const b of s.cms?.bundles||[]){
  const xs=bundleComponents(s,b.componentIds),mode=s.mode==='solo'?'single':bundleMode(b),duration=bundleLength(xs,mode),providers=bundleCandidates(xs,mode),available=xs.length===b.componentIds.length&&xs.length>=2&&duration<=720&&possibleTeam(xs,mode);
  let v=s.services.find(x=>x.id===b.serviceId);
  const fields={id:b.serviceId,bundleId:b.id,bundleMode:mode,componentIds:b.componentIds,name:b.title.it,description:b.body.it||Object.values(b.body).find(Boolean)||'',category:'Complessi di servizi',duration:available?duration:(v?.duration||Math.max(5,duration)),price:b.priceCents/100,currency:'EUR',photo:b.image||xs[0]?.photo||'',translations:Object.fromEntries(cmsLanguages.map(l=>[l,{name:b.title[l]||b.title.it,description:b.body[l]||b.body.it||Object.values(b.body).find(Boolean)||''}])),providers:available?providers:[],prices:{},before:0,after:0,archived:!b.published||!available};
  if(v)Object.assign(v,fields);else s.services.push(fields);
 }
 for(const p of s.providers)p.services=s.services.filter(x=>x.providers.includes(p.id)&&!x.archived).map(x=>x.id);
}
export function cmsAction(s,business,op,b){
 const c=cmsInit(s,business),g=growthInit(s),err=()=>{throw Error('Invalid demo action')},id=()=>crypto.randomUUID(),num=(v,lo,hi)=>{const n=Number(v);if(!Number.isFinite(n)||n<lo||n>hi)err();return n},get=(list,id)=>{const x=list.find(x=>String(x.id)===String(id));if(!x)err();return x},titles=b=>{const x=cmsCopy(b.title,120);if(!Object.values(x).some(Boolean))err();x.it||=Object.values(x).find(Boolean);return x},newRecord=(old,v)=>({...old,...v,id:old?.id||id()});
 let result={ok:true};
 switch(op){
 case 'hero-save':c.hero={languages:chosenLanguages(b),title:cmsCopy(b.title,180),body:cmsCopy(b.body,800),button:cmsCopy(b.button,80),image:cmsImage(b.image)};for(const target of [s.site,s.draftSite].filter(Boolean))for(const l of cmsLanguages){(target.content[l]??={headline:'',intro:'',about:'',faq:[]}).headline=c.hero.title[l];(target.content[l]??={headline:'',intro:'',about:'',faq:[]}).intro=c.hero.body[l];}break;
 case 'page-save':{const k=b.key;if(!cmsSections.includes(k))err();c.pages[k]={visible:b.visible===true,languages:chosenLanguages(b),title:cmsCopy(b.title,120),body:cmsCopy(b.body,1000),image:cmsImage(b.image)};const legacy={about:'about',gallery:'portfolio',faq:'faq'}[k];if(legacy)for(const target of [s.site,s.draftSite].filter(Boolean))target.sections[legacy]=c.pages[k].visible;break;}
 case 'page-order':{if(!Array.isArray(b.order)||b.order.length!==cmsSections.length||new Set(b.order).size!==cmsSections.length||b.order.some(k=>!cmsSections.includes(k)))err();c.order=b.order;break;}
 case 'contact-save':c.contact={address:cmsText(b.address,200),email:cmsText(b.email,150),phone:cmsText(b.phone,40),show:b.show===true};for(const target of [s.site,s.draftSite].filter(Boolean))target.contact={...target.contact,address:c.contact.address,email:c.contact.email,phone:c.contact.phone};break;
 case 'offer-save':{const old=b.id?get(c.offers,b.id):null,svc=get(s.services,b.serviceId),start=String(b.start||''),end=String(b.end||'');if(!cmsDate(start)||!cmsDate(end)||start>end||svc.archived)err();const kind=b.kind==='discount'?'discount':'offer',method=kind==='discount'&&b.method==='percent'?'percent':kind==='discount'&&b.method==='amount'?'amount':'price';const value=method==='percent'?num(b.value,1,100):method==='amount'?Math.round(num(b.value,.01,100000)*100):0;const priceCents=method==='price'?Math.round(num(b.price,0,100000)*100):0;if(b.published===true&&c.offers.some(o=>o.id!==old?.id&&o.published&&(o.kind||'offer')===kind&&o.serviceId===svc.id&&o.start<=end&&o.end>=start))err();const x=newRecord(old,{title:titles(b),languages:chosenLanguages(b),body:cmsCopy(b.body,1000),image:cmsImage(b.image),serviceId:svc.id,start,end,published:b.published===true,priceCents,kind,method,value});c.offers=c.offers.filter(o=>o.id!==x.id);c.offers.push(x);result={id:x.id};break;}
 case 'offer-publish':{const x=get(c.offers,b.id);if(b.published===true&&c.offers.some(o=>o.id!==x.id&&o.published&&(o.kind||'offer')===(x.kind||'offer')&&o.serviceId===x.serviceId&&o.start<=x.end&&o.end>=x.start))err();x.published=b.published===true;break;}
 case 'bundle-save':{
  const old=b.id?get(c.bundles,b.id):null,componentIds=Array.isArray(b.componentIds)?[...new Set(b.componentIds.map(Number))]:[],xs=bundleComponents(s,componentIds);
  const mode=business==='salon'&&s.mode==='salon'?bundleMode(b):'single';if(xs.length!==componentIds.length||xs.length<2||xs.length>8||bundleLength(xs,mode)>720||!possibleTeam(xs,mode))err();
  const x=newRecord(old,{serviceId:old?.serviceId||Math.max(Date.now(),...s.services.map(v=>v.id+1)),componentIds,mode,title:titles(b),languages:chosenLanguages(b),body:cmsCopy(b.body,1000),image:cmsImage(b.image),priceCents:Math.round(num(b.price,0,100000)*100),published:b.published===true});
  c.bundles=c.bundles.filter(v=>v.id!==x.id);c.bundles.push(x);syncBundles(s);result={id:x.id,serviceId:x.serviceId};break;
 }
 case 'bundle-publish':{const x=get(c.bundles,b.id);x.published=b.published===true;syncBundles(s);break;}
 case 'event-save':{const old=b.id?get(g.events,b.id):null,title=titles(b),date=String(b.date),capacity=num(b.capacity,1,500);if(!cmsDate(date)||!Number.isInteger(capacity)||old&&capacity<g.registrations.filter(x=>x.eventId===old.id).length)err();const x=newRecord(old,{title:title.it,languages:chosenLanguages(b),translations:title,description:cmsCopy(b.body,1000),image:cmsImage(b.image),date,capacity,priceCents:Math.round(num(b.price,0,100000)*100),published:b.published===true});g.events=g.events.filter(o=>o.id!==x.id);g.events.push(x);result={id:x.id};break;}
 case 'course-save':{const old=b.id?get(g.courses,b.id):null,title=titles(b),lessons=String(b.lessons||'').split('\n').map(x=>cmsText(x,180)).filter(Boolean).slice(0,30);if(!lessons.length||old&&g.enrollments.some(x=>x.courseId===old.id)&&JSON.stringify(old.lessons)!==JSON.stringify(lessons))err();const x=newRecord(old,{title:title.it,translations:title,description:cmsText(b.body?.it,1000),descriptions:cmsCopy(b.body,1000),image:cmsImage(b.image),lessons,priceCents:Math.round(num(b.price,0,100000)*100),published:b.published===true});g.courses=g.courses.filter(o=>o.id!==x.id);g.courses.push(x);result={id:x.id};break;}
 case 'gallery-add':{const x={id:id(),image:cmsImage(b.image),title:titles(b)};if(!x.image||c.assets.length>=12)err();c.assets.push(x);break;}
 case 'gallery-remove':get(c.assets,b.id);c.assets=c.assets.filter(x=>x.id!==b.id);break;
 case 'gift-config':{const amounts=String(b.amounts).split(',').map(x=>Number(x.trim()));if(!amounts.length||amounts.length>8||new Set(amounts).size!==amounts.length||amounts.some(x=>!Number.isInteger(x)||x<10||x>1000))err();c.giftAmounts=amounts;break;}
 default:err();
 }
 c.revision++;c.audit.push({at:new Date().toISOString(),op});c.audit=c.audit.slice(-100);return result;
}
export function cmsPublic(s,business){
 const c=cmsInit(s,business),g=growthInit(s),d=cmsToday();
 return {revision:c.revision,hero:c.hero,contact:c.contact,pages:c.pages,order:c.order,assets:c.assets,giftAmounts:c.giftAmounts,giftDesigns:c.giftDesigns,loyalty:{...c.loyalty,pointsPerEuro:g.settings.pointsPerEuro,rewardPoints:g.settings.rewardPoints},bundles:c.bundles.filter(x=>x.published&&s.services.some(v=>v.id===x.serviceId&&!v.archived)),offers:c.offers.filter(x=>x.published&&x.start<=d&&x.end>=d&&s.services.some(v=>v.id===x.serviceId&&!v.archived)),events:g.events.filter(x=>x.published&&x.date>=d).map(x=>({...x,available:x.capacity-g.registrations.filter(r=>r.eventId===x.id).length})),courses:g.courses.filter(x=>x.published),packages:g.packages.filter(x=>!x.archived&&x.published!==false&&s.services.some(v=>v.id===x.serviceId&&!v.archived)).map(({id,name,serviceId,visits,priceCents,description,validityDays})=>({id,name,serviceId,visits,priceCents,description,validityDays}))};
}
export function cmsPrice(s,serviceId,base){const d=cmsToday(),offers=(s.cms?.offers||[]).filter(x=>x.published&&x.serviceId===serviceId&&x.start<=d&&x.end>=d);return Math.max(0,Math.min(base,...offers.map(x=>x.method==='percent'?Math.round(base*(100-x.value)/100):x.method==='amount'?base-x.value:x.priceCents)));}
