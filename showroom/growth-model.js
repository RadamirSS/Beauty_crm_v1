import {demoInit,demoAction,demoPublic} from './presentation-model.js';
/* Deterministic showroom business modules. No production authorization or external delivery. */
export function growthInit(s){
 const date=(n=0)=>{const d=new Date();d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 s.growth??={leads:[],packages:[],memberships:[],measurements:[],loyalty:[],events:[],registrations:[],courses:[],enrollments:[],editorial:[],tasks:[],jobs:[],privacy:[],settings:{pointsPerEuro:1,rewardPoints:100},audit:[]};
 const g=s.growth;demoInit(g);
 g.photos??=[];g.advice??=[];g.referrals??=[];g.families??=[];g.lessonMaterials??=[];g.quizzes??=[];g.quizResults??=[];g.certificates??=[];g.eventFeedback??=[];
 if(!g.seeded&&s.site.name==='MAISON AURA'){
  g.packages=[{id:'p1',name:'Rituale viso · 5',serviceId:5,visits:5,priceCents:35000}];
  g.memberships=[{id:'m1',packageId:'p1',name:'Rituale viso · 5',customerId:1,serviceId:5,total:5,remaining:5,redeemed:[]}];
  g.events=[{id:'e1',title:'Beauty Open Day',date:date(14),capacity:12,priceCents:0,published:true}];
  g.courses=[{id:'c1',title:'Nail Art Essentials',description:'Nail Art · Tecniche e colore',lessons:['Preparazione','Colore','Finitura'],priceCents:9000,published:true}];
  g.tasks=[{id:'t1',customerId:1,title:'Follow-up',done:false}];
 }
 g.seeded=true;
 return g;
}
export function growthAction(s,op,b,publicMode=false){
 const g=growthInit(s),err=()=>{throw Error('Invalid demo action')},id=()=>crypto.randomUUID(),date=()=>new Date().toISOString().slice(0,10),str=(v,n=160)=>String(v??'').trim().slice(0,n),required=(v,n)=>{const x=str(v,n);if(!x)err();return x},int=(v,min,max)=>{const x=Number(v);if(!Number.isSafeInteger(x)||x<min||x>max)err();return x},cents=v=>int(Math.round(Number(v)*100),0,10000000),find=(rows,id)=>{const x=rows.find(x=>String(x.id)===String(id));if(!x)err();return x},client=()=>find(s.customers,b.customerId),service=()=>find(s.services,b.serviceId),validDate=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)err();return v};
 const points=customerId=>g.loyalty.filter(x=>x.customerId===customerId).reduce((a,x)=>a+x.delta,0);
 const audit=()=>g.audit.push({id:id(),op,at:new Date().toISOString()});
 if(op.startsWith('demo-')){const result=demoAction(s,g,op,b,publicMode,(op,b,p)=>growthAction(s,op,b,p));audit();return result;}
 const allowed=['lead-add','event-register','course-enroll','lesson-complete','quiz-answer','course-certificate','event-feedback'];
 if(publicMode&&!allowed.includes(op))err();
 let result={ok:true};
 switch(op){
 case 'lead-add':{const category=required(b.category,80);if(!['hair','nails','face','consultation'].includes(category))err();const x={id:id(),category,goal:required(b.goal,300),customerId:client().id,status:'new',source:'website',created:date()};g.leads.push(x);result={id:x.id};break;}
 case 'lead-status':{const x=find(g.leads,b.id);if(!['new','contacted','booked','closed'].includes(b.status))err();x.status=b.status;break;}
 case 'task-add':g.tasks.push({id:id(),customerId:client().id,title:required(b.title,160),done:false});break;
 case 'task-done':find(g.tasks,b.id).done=true;break;
 case 'package-save':{const svc=service(),v={id:b.id||id(),name:required(b.name,100),serviceId:svc.id,visits:int(b.visits,1,100),priceCents:cents(b.price)};if(b.id)find(g.packages,b.id);g.packages=g.packages.filter(x=>x.id!==v.id);g.packages.push(v);result={id:v.id};break;}
 case 'package-issue':{const p=find(g.packages,b.packageId),c=client();const x={id:id(),packageId:p.id,name:p.name,customerId:c.id,serviceId:p.serviceId,total:p.visits,remaining:p.visits,redeemed:[]};g.memberships.push(x);result={id:x.id};break;}
 case 'package-redeem':{const m=find(g.memberships,b.id),a=find(s.appointments,b.appointmentId);if(m.remaining<1||a.status!=='completed'||a.customerId!==m.customerId||a.serviceId!==m.serviceId||g.memberships.some(x=>x.redeemed.includes(a.id)))err();m.redeemed.push(a.id);m.remaining--;break;}
 case 'measurement-add':{const c=client(),label=required(b.label,60),value=Number(b.value);if(!Number.isFinite(value)||value<0||value>10000)err();g.measurements.push({id:id(),customerId:c.id,label,value,date:validDate(b.date),note:str(b.note,300)});break;}
 case 'loyalty-config':g.settings.pointsPerEuro=int(b.pointsPerEuro,1,10);g.settings.rewardPoints=int(b.rewardPoints,10,10000);break;
 case 'loyalty-award':{const a=find(s.appointments,b.appointmentId);if(a.status!=='completed'||!Number.isSafeInteger(a.paidCents)||a.paidCents<=0||g.loyalty.some(x=>x.appointmentId===a.id))err();const delta=Math.floor(a.paidCents/100*g.settings.pointsPerEuro);if(delta<=0)err();g.loyalty.push({id:id(),customerId:a.customerId,appointmentId:a.id,delta,date:date(),kind:'visit'});break;}
 case 'loyalty-redeem':{const c=client(),n=g.settings.rewardPoints;if(points(c.id)<n)err();g.loyalty.push({id:id(),customerId:c.id,delta:-n,date:date(),kind:'reward'});break;}
 case 'gift-issue':{const x=find(s.giftRequests||[],b.id);if(x.status!=='requested')err();x.status='issued';x.verifyToken=crypto.randomUUID();x.balanceCents=int(Number(x.amount)*100,1,10000000);x.expiry=validDate(b.expiry);if(x.expiry<date())err();break;}
 case 'gift-redeem':{const x=find(s.giftRequests||[],b.id),n=cents(b.amount);if(x.status!=='issued'||x.expiry<date()||n<1||n>x.balanceCents)err();x.balanceCents-=n;if(!x.balanceCents)x.status='redeemed';(x.redemptions??=[]).push({id:id(),amountCents:n,date:date()});break;}
 case 'event-add':{g.events.push({id:id(),title:required(b.title,120),date:validDate(b.date),capacity:int(b.capacity,1,500),priceCents:cents(b.price),published:true});break;}
 case 'event-register':{const e=find(g.events,b.id),c=client();if(!e.published||e.date<date()||g.registrations.filter(x=>x.eventId===e.id).length>=e.capacity||g.registrations.some(x=>x.eventId===e.id&&x.customerId===c.id))err();const x={id:id(),eventId:e.id,customerId:c.id,code:'EV-'+id().slice(0,8).toUpperCase(),verifyToken:id(),checkedIn:false};g.registrations.push(x);result={code:x.code,verifyToken:x.verifyToken};break;}
 case 'event-checkin':{const value=str(b.code);const x=g.registrations.find(x=>x.code===value.toUpperCase()||x.verifyToken===value);if(!x||x.checkedIn)err();x.checkedIn=true;break;}
 case 'course-add':{const lessons=required(b.lessons,500).split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);if(!lessons.length)err();g.courses.push({id:id(),title:required(b.title,120),description:str(b.description,300),lessons,priceCents:cents(b.price),published:true});break;}
 case 'course-enroll':{const c=find(g.courses,b.id),u=client();if(!c.published||g.enrollments.some(x=>x.courseId===c.id&&x.customerId===u.id))err();g.enrollments.push({id:id(),courseId:c.id,customerId:u.id,completed:[]});break;}
 case 'lesson-complete':{const u=client(),e=find(g.enrollments,b.id);if(e.customerId!==u.id)err();const c=find(g.courses,e.courseId),n=int(b.lesson,0,c.lessons.length-1);if(!e.completed.includes(n))e.completed.push(n);break;}
 case 'content-add':{const channel=required(b.channel,30);if(!['Instagram','Facebook','TikTok','YouTube','Newsletter','Blog'].includes(channel))err();g.editorial.push({id:id(),channel,title:required(b.title,120),body:required(b.body,1500),date:validDate(b.date),status:'draft'});break;}
 case 'content-approve':{const x=find(g.editorial,b.id);if(x.status!=='draft')err();x.status='approved';break;}
 case 'content-queue':{const x=find(g.editorial,b.id);if(x.status!=='approved')err();x.status='queued_demo';break;}
 case 'followup-queue':{const c=client(),kind=required(b.kind,40);if(!['review','rebook','inactive','birthday','promotion','postcare'].includes(kind))err();if(c.marketingConsent!==true)err();if(g.jobs.some(x=>x.customerId===c.id&&x.kind===kind&&x.status==='queued_demo'))err();g.jobs.push({id:id(),customerId:c.id,kind,due:validDate(b.date),status:'queued_demo'});break;}
 case 'privacy-add':g.privacy.push({id:id(),customerId:client().id,type:required(b.type,40),status:'open',date:date()});break;
 case 'privacy-review':find(g.privacy,b.id).status='reviewed';break;

 case 'photo-add':{const c=client(),image=String(b.image||''),phase=required(b.phase,20);if(c.photoConsent!==true||!['before','after'].includes(phase)||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>420000||g.photos.length>=12)err();g.photos.push({id:id(),customerId:c.id,phase,image,date:validDate(b.date),caption:str(b.caption,160)});break;}
 case 'photo-remove':{find(g.photos,b.id);g.photos=g.photos.filter(x=>x.id!==b.id);break;}
 case 'advice-add':{const c=client();g.advice.push({id:id(),customerId:c.id,title:required(b.title,120),body:required(b.body,1500),date:date()});break;}
 case 'loyalty-referral':{const referrer=client(),referred=find(s.customers,b.referredId),a=find(s.appointments,b.appointmentId);if(referrer.id===referred.id||a.customerId!==referred.id||a.status!=='completed'||a.paidCents<=0||g.referrals.some(x=>x.referredId===referred.id)||s.appointments.some(x=>x.customerId===referred.id&&x.status==='completed'&&x.start<a.start))err();const bonus=int(s.cms?.loyalty?.referralBonus||50,1,1000);g.referrals.push({id:id(),customerId:referrer.id,referredId:referred.id,appointmentId:a.id,bonus,date:date()});g.loyalty.push({id:id(),customerId:referrer.id,delta:bonus,date:date(),kind:'referral'});break;}
 case 'family-add':{const c=client(),other=find(s.customers,b.memberId);if(c.id===other.id||c.marketingConsent!==true||other.marketingConsent!==true||g.families.some(x=>x.members.includes(c.id)||x.members.includes(other.id)))err();g.families.push({id:id(),name:required(b.name,80),members:[c.id,other.id]});break;}
 case 'lesson-material':{const c=find(g.courses,b.courseId),lesson=int(b.lesson,0,c.lessons.length-1),url=str(b.video,500);if(url&&!/^https:\/\/[^\s]+$/i.test(url))err();g.lessonMaterials=g.lessonMaterials.filter(x=>x.courseId!==c.id||x.lesson!==lesson);g.lessonMaterials.push({courseId:c.id,lesson,text:required(b.text,3000),video:url});break;}
 case 'quiz-save':{const c=find(g.courses,b.courseId);if(g.certificates.some(x=>x.courseId===c.id))err();const question=required(b.question,250),options=[required(b.option1,150),required(b.option2,150),required(b.option3,150)],correct=int(b.correct,0,2);g.quizzes=g.quizzes.filter(x=>x.courseId!==c.id);g.quizzes.push({courseId:c.id,question,options,correct});g.quizResults=g.quizResults.filter(x=>x.courseId!==c.id);break;}
 case 'quiz-answer':{const c=find(g.courses,b.courseId),u=client(),q=g.quizzes.find(x=>x.courseId===c.id),e=g.enrollments.find(x=>x.courseId===c.id&&x.customerId===u.id);if(!q||!e||e.completed.length!==c.lessons.length)err();const passed=int(b.answer,0,2)===q.correct;const previous=g.quizResults.find(x=>x.courseId===c.id&&x.customerId===u.id);if(!previous?.passed){g.quizResults=g.quizResults.filter(x=>x.courseId!==c.id||x.customerId!==u.id);g.quizResults.push({courseId:c.id,customerId:u.id,passed});}result={passed:passed||previous?.passed===true};break;}
 case 'course-certificate':{const u=client(),c=find(g.courses,b.courseId),e=g.enrollments.find(x=>x.courseId===c.id&&x.customerId===u.id);if(!e||e.completed.length!==c.lessons.length||g.quizzes.some(x=>x.courseId===c.id)&&!g.quizResults.some(x=>x.courseId===c.id&&x.customerId===u.id&&x.passed))err();let cert=g.certificates.find(x=>x.courseId===c.id&&x.customerId===u.id);if(!cert){cert={id:'ACA-'+id().slice(0,8).toUpperCase(),courseId:c.id,customerId:u.id,date:date()};g.certificates.push(cert)}result=cert;break;}
 case 'event-feedback':{const u=client(),e=find(g.events,b.eventId),reg=g.registrations.find(x=>x.eventId===e.id&&x.customerId===u.id&&x.checkedIn);if(!reg||g.eventFeedback.some(x=>x.eventId===e.id&&x.customerId===u.id))err();g.eventFeedback.push({eventId:e.id,customerId:u.id,rating:int(b.rating,1,5),note:str(b.note,500),date:date()});break;}
 case 'followup-run':{let sent=0;for(const x of g.jobs){if(x.status!=='queued_demo'||x.due>date())continue;const c=s.customers.find(c=>c.id===x.customerId);if(c?.marketingConsent!==true){x.status='cancelled';continue;}x.status='delivered_demo';s.outbox.push({id:id(),kind:x.kind,at:new Date().toISOString(),text:'Simulation · '+x.kind,channel:'simulation'});sent++;}result={sent};break;}

 default:err();
 }
 audit();return result;
}
export function growthPublic(s,customerId){
 const g=growthInit(s),c=s.customers.find(x=>x.id===Number(customerId)),cid=c?.id;
 // All users and records in this showroom are fictional. This selection is not authentication.
 const demo=!!(c&&c.sampleProfile===true);const enrolled=demo?g.enrollments.filter(x=>x.customerId===cid):[];const points=demo?g.loyalty.filter(x=>x.customerId===cid).reduce((a,x)=>a+x.delta,0):0;
 return {demo:demoPublic(s,g,demo?cid:null),tier:demo?(s.cms?.loyalty?.tiers||[]).filter(x=>points>=x.points).at(-1)?.name||'Silver':null,photos:demo&&c.photoConsent===true?g.photos.filter(x=>x.customerId===cid):[],advice:demo?g.advice.filter(x=>x.customerId===cid):[],materials:g.lessonMaterials.filter(x=>enrolled.some(e=>e.courseId===x.courseId)),quizzes:g.quizzes.filter(x=>enrolled.some(e=>e.courseId===x.courseId)).map(({courseId,question,options})=>({courseId,question,options})),quizResults:demo?g.quizResults.filter(x=>x.customerId===cid):[],certificates:demo?g.certificates.filter(x=>x.customerId===cid):[],feedback:demo?g.eventFeedback.filter(x=>x.customerId===cid):[],profiles:s.customers.filter(x=>x.sampleProfile===true).map(x=>({id:x.id,name:x.firstName+' '+x.lastName})),profile:c&&c.sampleProfile===true?{id:cid,name:c.firstName+' '+c.lastName}:null,appointments:c&&c.sampleProfile===true?s.appointments.filter(x=>x.customerId===cid).map(({id,serviceId,start,status})=>({id,serviceId,start,status})):[],services:s.services.map(({id,name,translations})=>({id,name,translations})),memberships:c&&c.sampleProfile===true?g.memberships.filter(x=>x.customerId===cid):[],measurements:c&&c.sampleProfile===true?g.measurements.filter(x=>x.customerId===cid):[],points:c&&c.sampleProfile===true?g.loyalty.filter(x=>x.customerId===cid).reduce((a,x)=>a+x.delta,0):0,events:g.events.filter(e=>e.published).map(e=>({...e,available:e.capacity-g.registrations.filter(x=>x.eventId===e.id).length})),registrations:c&&c.sampleProfile===true?g.registrations.filter(x=>x.customerId===cid):[],courses:g.courses.filter(x=>x.published),enrollments:c&&c.sampleProfile===true?g.enrollments.filter(x=>x.customerId===cid):[]};
}
