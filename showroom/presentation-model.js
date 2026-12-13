/* Interactive sandbox workflows. Never calls a payment, AI, messaging or publishing provider. */
// Business dates use the same Europe/Rome civil day as booking and CMS.
export function businessDay(offset=0,now=new Date()){
 const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now);
 const d=new Date(local+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);
}
const day=businessDay;
const txt=(x,n=300)=>String(x??'').trim().slice(0,n);
const id=()=>crypto.randomUUID();
const fail=()=>{throw Error('Invalid demo action')};
const find=(xs,k)=>{const x=xs.find(x=>String(x.id)===String(k));if(!x)fail();return x};
const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
export const demoChannels=['WhatsApp','Instagram','Telegram','Email','Google Calendar','Stripe','ChatGPT','SimplyBook.me','Setmore','Facebook','TikTok','YouTube'];
export function demoInit(g){
 g.demo??={payments:[],webinars:[{id:'web1',title:'Beauty masterclass',date:day(7),capacity:20,published:true,agenda:['Welcome','Demonstration','Questions']}],webinarSeats:[],knowledge:[],handoffs:[],media:[],connections:[],deliveries:[],campaigns:[{id:'campaign1',name:'Beauty Open Day',channel:'Instagram',spend:6000,impressions:2400,clicks:128,leads:16,bookings:6,revenue:36000}],backups:[]};
 return g.demo;
}
const topicKeys=['prices','hours','booking','offers','aftercare'];
export function demoPublic(s,g,cid){
 const d=demoInit(g);
 return {webinars:d.webinars.filter(w=>w.published).map(w=>({...w,available:w.capacity-d.webinarSeats.filter(x=>x.webinarId===w.id).length})),seats:d.webinarSeats.filter(x=>x.customerId===cid),payments:d.payments.filter(x=>x.customerId===cid),knowledge:d.knowledge.filter(x=>x.published),handoffs:d.handoffs.filter(x=>x.customerId===cid),packages:g.packages.filter(x=>!x.archived&&x.published!==false&&s.services.some(v=>v.id===x.serviceId&&!v.archived)),giftAmounts:s.cms?.giftAmounts||[50,100,150,200]};
}
export function demoAction(s,g,op,b,publicMode,act){
 const d=demoInit(g),publicOps=['demo-pay','demo-webinar-register','demo-webinar-join','demo-assistant','demo-handoff'];
 if(publicMode&&!publicOps.includes(op))fail();
 const customer=()=>{const c=find(s.customers,b.customerId);if(publicMode&&c.sampleProfile!==true)fail();return c};
 switch(op){
 case 'demo-pay':{
  const c=customer(),kind=b.kind,ref=txt(b.ref,80),requestId=txt(b.requestId,80);if(!requestId||!['gift','package','course','event'].includes(kind))fail();
  const prior=d.payments.find(p=>p.requestId===requestId);if(prior){if(prior.customerId!==c.id||prior.kind!==kind||prior.ref!==ref)fail();return prior}
  let amount,title,source;
  if(kind==='gift'){amount=Number(ref)*100;if(!(s.cms?.giftAmounts||[50,100,150,200]).includes(Number(ref)))fail();title='Gift card'}
  else{source=find(kind==='package'?g.packages:kind==='course'?g.courses:g.events,ref);if(kind==='package'?(source.archived||source.published===false):!source.published)fail();if(kind==='event'&&(source.date<day(0)||g.registrations.filter(x=>x.eventId===source.id).length>=source.capacity))fail();if(kind==='course'&&g.enrollments.some(x=>x.courseId===source.id&&x.customerId===c.id)||kind==='event'&&g.registrations.some(x=>x.eventId===source.id&&x.customerId===c.id))fail();amount=source.priceCents;title=source.title||source.name}
  if(!Number.isSafeInteger(amount)||amount<0||amount>10000000)fail();
  const p={id:'PAY-'+id().slice(0,8).toUpperCase(),requestId,customerId:c.id,kind,ref,title,amountCents:amount,status:b.outcome==='decline'?'declined_demo':'paid_demo',date:day(0)};
  if(p.status==='paid_demo'){
   if(kind==='gift'){const x={id:'AURA-'+id().slice(0,8).toUpperCase(),amount:amount/100,recipient:c.firstName+' '+c.lastName,email:'demo@example.invalid',message:'',status:'requested',design:'classic',deliveryDate:day(0),paymentId:p.id,createdAt:new Date().toISOString()};s.giftRequests??=[];s.giftRequests.push(x);p.entitlement=x.id}
   else{const result=act(kind==='package'?'package-issue':kind==='course'?'course-enroll':'event-register',{customerId:c.id,...(kind==='package'?{packageId:ref}:{id:ref})},false);p.entitlement=result.id||result.code||ref}
  }
  d.payments.push(p);return p;
 }
 case 'demo-deliver-gift':{const gift=find(s.giftRequests||[],b.id);if(gift.status!=='issued'||gift.expiry<day(0)||gift.deliveryDate&&gift.deliveryDate>day(0)||d.deliveries.some(x=>x.giftId===gift.id))fail();d.deliveries.push({giftId:gift.id,at:new Date().toISOString(),channel:'Email',status:'delivered_demo'});return {ok:true}}
 case 'demo-webinar-save':{const title=txt(b.title,120),date=txt(b.date,10),capacity=Number(b.capacity),agenda=txt(b.agenda,600).split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12);if(!title||!validDate(date)||!Number.isInteger(capacity)||capacity<1||capacity>500||!agenda.length)fail();d.webinars.push({id:id(),title,date,capacity,agenda,published:b.published===true||b.published==='true'});break}
 case 'demo-webinar-register':{const c=customer(),w=find(d.webinars,b.id);if(!w.published||w.date<day(0)||d.webinarSeats.some(x=>x.webinarId===w.id&&x.customerId===c.id)||d.webinarSeats.filter(x=>x.webinarId===w.id).length>=w.capacity)fail();d.webinarSeats.push({id:id(),webinarId:w.id,customerId:c.id,joined:false});break}
 case 'demo-webinar-join':{const c=customer(),w=find(d.webinars,b.id),seat=d.webinarSeats.find(x=>x.webinarId===w.id&&x.customerId===c.id);if(!seat||!w.published)fail();seat.joined=true;break}
 case 'demo-knowledge-save':{const topic=txt(b.topic,30),lang=txt(b.language,2),answer=txt(b.answer,1200);if(!topicKeys.includes(topic)||!['it','en','ru','uk','fr','de','es'].includes(lang)||!answer)fail();d.knowledge=d.knowledge.filter(x=>x.topic!==topic||x.language!==lang);d.knowledge.push({topic,language:lang,answer,published:true});break}
 case 'demo-assistant':{const topic=txt(b.topic,30),lang=txt(b.language,2);if(!topicKeys.includes(topic))fail();return {topic,answer:d.knowledge.find(x=>x.topic===topic&&x.language===lang&&x.published)?.answer||'',source:d.knowledge.some(x=>x.topic===topic&&x.language===lang&&x.published)?'knowledge':'catalog',simulation:true}}
 case 'demo-handoff':{const c=customer(),question=txt(b.question,300);if(!question)fail();d.handoffs.push({id:id(),customerId:c.id,question,status:'new',answer:''});break}
 case 'demo-handoff-answer':{const x=find(d.handoffs,b.id),answer=txt(b.answer,1000);if(!answer)fail();x.answer=answer;x.status='answered';break}
 case 'demo-media-create':{const title=txt(b.title,120),body=txt(b.body,1500),channel=txt(b.channel,30),lang=txt(b.language,2);if(!title||!body||!['Instagram','Facebook','TikTok','YouTube','Newsletter','Blog'].includes(channel)||!['it','en','ru','uk','fr','de','es'].includes(lang))fail();const lines=body.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12);d.media.push({id:id(),title,body,channel,language:lang,status:'draft',captions:lines.map((text,i)=>({from:i*4,to:(i+1)*4,text})),translations:{[lang]:body}});break}
 case 'demo-media-translate':{const x=find(d.media,b.id),lang=txt(b.language,2),body=txt(b.body,1500);if(!['it','en','ru','uk','fr','de','es'].includes(lang)||!body||x.status==='published_demo')fail();x.translations[lang]=body;break}
 case 'demo-media-approve':{const x=find(d.media,b.id);if(x.status!=='draft')fail();x.status='approved';break}
 case 'demo-media-publish':{const x=find(d.media,b.id);if(x.status!=='approved')fail();x.status='published_demo';x.publishedAt=new Date().toISOString();break}
 case 'demo-connect':{const channel=txt(b.channel,40);if(!demoChannels.includes(channel))fail();let x=d.connections.find(x=>x.channel===channel);if(!x){x={channel,connected:false,tests:0};d.connections.push(x)}x.connected=b.connected===true;break}
 case 'demo-test-channel':{const x=d.connections.find(x=>x.channel===b.channel&&x.connected);if(!x)fail();x.tests++;x.lastTest=new Date().toISOString();d.deliveries.push({channel:x.channel,status:'delivered_demo',at:x.lastTest});break}
 case 'demo-campaign':{const name=txt(b.name,100),channel=txt(b.channel,30),vals=['spend','impressions','clicks','leads','bookings','revenue'].map(k=>Number(b[k]));if(!name||!demoChannels.includes(channel)||vals.some(x=>!Number.isSafeInteger(x)||x<0||x>100000000)||vals[2]>vals[1]||vals[3]>vals[2]||vals[4]>vals[3])fail();d.campaigns.push({id:id(),name,channel,spend:vals[0],impressions:vals[1],clicks:vals[2],leads:vals[3],bookings:vals[4],revenue:vals[5]});break}
 case 'demo-backup':{const data={services:s.services.length,appointments:s.appointments.length,customers:s.customers.length,offers:s.cms?.offers.length||0,packages:g.packages.length,events:g.events.length,courses:g.courses.length};d.backups.push({id:id(),at:new Date().toISOString(),counts:data,verified:false});break}
 case 'demo-backup-verify':{find(d.backups,b.id).verified=true;break}
 default:fail();
 }
 return {ok:true};
}
