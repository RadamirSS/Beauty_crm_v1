import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDemoRuntime} from './demo-adapter.js';
import {webcrypto} from 'node:crypto';
const messages=JSON.parse(readFileSync(new URL('../site/messages.json',import.meta.url),'utf8'));
function harness(language='it',pathname='/studio/',state=new Map(),search=''){state.set('beauty-language',language);const window={async fetch(url){if(url==='/studio/messages.json')return new Response(JSON.stringify(messages));throw Error('Unexpected network request: '+url)}};const context={window,document:{addEventListener(){}},location:{origin:'https://demo.invalid',pathname,search},localStorage:{getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)},crypto:webcrypto,Response,URL,URLSearchParams,Intl,Date};installDemoRuntime(context);return async(path,body)=>{const response=await window.fetch('/studio/api/'+path,body===undefined?{}:{body:JSON.stringify(body)});return {status:response.status,data:await response.json()}}}
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
function add(d,n){const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)}
const date=Array.from({length:7},(_,i)=>add(today,i+7)).find(d=>new Date(d+'T12:00:00Z').getUTCDay()===1);
const query='serviceId=1&providerId=1&date='+date;
test('public catalog and working hours reflect selected business mode',async()=>{const api=harness();let x=await api('catalog');assert.equal(x.data.length,4);assert.equal(x.data[0].providers.length,1);await api('workspace/mode',{mode:'salon'});x=await api('catalog');assert.equal(x.data[0].providers.length,3);assert.equal((await api('profile')).data.providers.length,3)});
test('calendar excludes lunch and closing overruns; booking blocks overlap, cancellation releases time',async()=>{const api=harness();const slots=(await api('slots?'+query)).data;assert.ok(slots.includes('10:00'));assert.ok(!slots.includes('12:00'));assert.ok(!slots.includes('17:00'));const b={serviceId:1,providerId:1,date,time:'10:00',name:'Private example',phone:'+39000000000',requestId:'test-booking-1',expectedPriceCents:7500};const booked=await api('book',b);assert.equal(booked.status,200);assert.equal(booked.data.customer,'Private example');assert.ok((await api('workspace/snapshot')).data.customers.some(c=>c.id===booked.data.customerId&&c.firstName==='Private'));assert.equal((await api('book',b)).data.id,booked.data.id);assert.equal((await api('book',{...b,time:'10:15',requestId:'test-booking-2'})).status,409);assert.ok(!(await api('slots?'+query)).data.includes('10:00'));assert.equal((await api('manage',{token:booked.data.manageToken,action:'cancel'})).status,200);assert.ok((await api('slots?'+query)).data.includes('10:00'))});
test('calendar returns explicit states; integration list contains no connected accounts',async()=>{const api=harness();const days=(await api('booking-days?serviceId=1&providerId=1&from='+date)).data.days;assert.equal(days.length,7);assert.equal(days[6].status,'closed');const x=(await api('workspace/integration-list',{})).data;assert.equal(x.enabled,false);assert.equal(x.connections.length,0);assert.ok(Array.isArray(x.jobs));assert.equal((await api('workspace/integration-connect',{token:'not-a-real-secret'})).status,409)});
test('manual blocks and waitlist priority update demo snapshot',async()=>{const api=harness();assert.equal((await api('workspace/block-add',{providerId:1,date,start:'09:00',end:'11:00'})).status,200);assert.ok(!(await api('slots?'+query)).data.includes('10:00'));await api('workspace/waitlist-add',{customerId:1,serviceId:1,providerId:1,date,priority:3});const row=(await api('workspace/snapshot')).data.waitlist[0];await api('workspace/waitlist-update',{id:row.id,priority:5});assert.equal((await api('workspace/snapshot')).data.waitlist[0].priority,5)});

test('chat booking uses the same availability and snapshot',async()=>{const api=harness(),send=message=>api('chat',{session:'demo-test',message});assert.equal((await send('PRENOTA')).data.step,'service');assert.equal((await send('1')).data.step,'date');const time=(await send(date)).data.choices[0].value;assert.equal((await send(time)).data.step,'confirm');assert.match((await send('SI')).data.reply,/confermata/);assert.ok(!(await api('slots?'+query)).data.includes(time));assert.ok((await api('workspace/snapshot')).data.appointments.some(a=>a.start===date+' '+time+':00'))});

test('all four languages localize the fixture service, dynamic chat and demo errors',async()=>{for(const lang of ['it','en','ru','uk']){const api=harness(lang),catalog=(await api('catalog')).data;const expected=messages['Extension ciglia classiche'][lang]||'Extension ciglia classiche';assert.equal(catalog[0].translations[lang].name,expected);assert.ok(catalog[0].translations[lang].description);const chat=(await api('chat',{session:'x',message:({it:'PRENOTA',en:'BOOK',ru:'ЗАПИСЬ',uk:'ЗАПИС'})[lang]})).data;assert.equal(chat.reply,messages['Scegli il trattamento (DEMO).'][lang]||'Scegli il trattamento (DEMO).');assert.equal(chat.choices[0].label,expected);const unsupported=await api('workspace/integration-connect',{});assert.equal(unsupported.status,409);assert.equal(unsupported.data.error,messages['Funzione non collegata · Demo only / visual preview'][lang]||'Funzione non collegata · Demo only / visual preview')}});
test('solo snapshot excludes other professionals and filters date range',async()=>{const api=harness();let snapshot=(await api('workspace/snapshot')).data;assert.ok(snapshot.appointments.every(x=>x.providerId===1));await api('workspace/mode',{mode:'salon'});snapshot=(await api('workspace/snapshot')).data;assert.ok(snapshot.appointments.some(x=>x.providerId===2));assert.equal((await api('workspace/snapshot?from=2099-01-01&to=2099-01-02')).data.appointments.length,0)});
test('service options enforce buffers, custom price and translated catalog',async()=>{const api=harness('ru');const options={id:1,before:15,after:15,prices:{1:'90'},translations:{ru:{name:'Тестовая процедура',description:'Описание'}}};assert.equal((await api('workspace/service-options',options)).status,200);const service=(await api('catalog')).data[0];assert.equal(service.providers[0].price,90);assert.equal(service.translations.ru.name,'Тестовая процедура');const times=(await api('slots?'+query)).data;assert.ok(!times.includes('09:00'));assert.ok(!times.includes('11:30'));assert.ok(times.includes('09:15'));});
test('customer edits persist and CMS draft does not publish until requested',async()=>{const api=harness();await api('workspace/customer-edit',{id:1,firstName:'Test',lastName:'Client',phone:'+39000000000',email:'test@example.invalid'});await api('workspace/customer-note',{id:1,notes:'Demo note'});let snapshot=(await api('workspace/snapshot')).data;assert.equal(snapshot.customers.find(x=>x.id===1).firstName,'Test');assert.equal(snapshot.customers.find(x=>x.id===1).notes,'Demo note');let site={...snapshot.site,name:'New demo studio'};assert.equal((await api('workspace/site-save',{site})).status,200);assert.equal((await api('site-content')).data.site.name,'Studio Sofia');assert.equal((await api('workspace/site-preview')).data.site.name,'New demo studio');assert.equal((await api('workspace/site-publish',{site})).status,200);assert.equal((await api('site-content')).data.site.name,'New demo studio')});

test('booking validates contact and does not create appointments on malformed request',async()=>{const api=harness('ru');const x=await api('book',{serviceId:1,providerId:1,date,time:'10:00',name:'',phone:'',requestId:'invalid'});assert.equal(x.status,409);assert.equal(x.data.error,messages['Inserisci nome e telefono di prova.'].ru)});
test('service assignment changes are reflected in staff configuration',async()=>{const api=harness();await api('workspace/assign',{serviceId:1,providerId:2,enabled:false});const snap=(await api('workspace/snapshot')).data;assert.ok(!snap.providers.find(x=>x.id===2).services.includes(1));assert.ok(!snap.services.find(x=>x.id===1).providers.includes(2));});

test('nail and salon websites use separate customer records and matching CRM snapshots',async()=>{const store=new Map(),nails=harness('ru','/nails/',store),salon=harness('ru','/salon/',store),nailCRM=harness('ru','/studio/workspace/',store,'?business=nails'),salonCRM=harness('ru','/studio/workspace/',store,'?business=salon');const n=(await nails('catalog')).data,s=(await salon('catalog')).data;assert.equal(n.length,6);assert.equal(s.length,8);assert.ok(n.every(x=>x.providers.length===1));assert.equal(s.find(x=>x.id===3).providers.length,2);const slots=(await nails('slots?serviceId=2&providerId=1&date='+date)).data;const b=await nails('book',{serviceId:2,providerId:1,date,time:slots[0],name:'Nails test',phone:'+39000000000',requestId:'nails-test'});assert.equal(b.status,200);assert.ok((await nailCRM('workspace/snapshot')).data.appointments.some(a=>a.customer==='Nails test'));assert.ok(!(await salonCRM('workspace/snapshot')).data.appointments.some(a=>a.customer==='Nails test'));assert.equal((await salon('slots?serviceId=3&providerId=4&date='+date)).data.length,0);assert.ok((await salon('slots?serviceId=3&providerId=4&date='+add(date,1))).data.length>0)});
test('salon gift preview creates a simulated request only, validates amount and excludes other business',async()=>{const store=new Map(),salon=harness('en','/salon/',store),nails=harness('en','/nails/',store);const data={amount:150,recipient:'Demo recipient',email:'demo@example.invalid',message:'Enjoy!'};assert.equal((await salon('gift-request',{...data,amount:1})).status,409);assert.equal((await nails('gift-request',data)).status,409);const gift=await salon('gift-request',data);assert.equal(gift.status,200);assert.match(gift.data.id,/^AURA-/);assert.equal(gift.data.status,'requested');assert.equal(gift.data.email,undefined);const snap=(await salon('workspace/snapshot')).data;assert.equal(snap.giftRequests.length,1);assert.equal(snap.giftRequests[0].amount,150);assert.ok(snap.outbox.some(x=>x.kind==='gift-request'));assert.equal((await nails('workspace/snapshot')).data.giftRequests.length,0)});

test('client portal and CRM share plans, leads and fictional profiles; private staff actions are rejected on public API',async()=>{
 const store=new Map(),web=harness('en','/salon/',store),crm=harness('en','/studio/workspace/',store,'?business=salon'),nails=harness('en','/nails/',store);
 const a=await web('experience?customerId=1');assert.equal(a.status,200);assert.equal(a.data.profile.id,1);assert.equal(a.data.memberships[0].remaining,5);
 assert.equal((await nails('experience?customerId=1')).status,409);
 assert.equal((await web('experience-action',{op:'lead-add',customerId:1,category:'face',goal:'Learn about care options'})).status,200);
 const s=(await crm('workspace/growth')).data;assert.equal(s.leads.length,1);assert.equal(s.leads[0].status,'new');
 assert.equal((await crm('workspace/growth-action',{op:'lead-status',id:s.leads[0].id,status:'contacted'})).status,200);
 assert.equal((await web('experience-action',{op:'gift-issue',customerId:1,id:'fake',expiry:date})).status,409);
 assert.equal((await web('experience-action',{op:'lead-add',customerId:999,category:'face',goal:'test'})).status,409);
 assert.equal((await web('experience?customerId=2')).data.memberships.length,0);
});
test('packages redeem only matching completed appointments once; loyalty awards paid visits once',async()=>{
 const store=new Map(),api=harness('en','/salon/',store),act=(op,b)=>api('workspace/growth-action',{op,...b});
 let s=(await api('workspace/growth')).data;
 const a=s.appointments.find(x=>x.customerId===1),p=await act('package-save',{name:'Demo package',serviceId:a.serviceId,visits:2,price:100});assert.equal(p.status,200);
 const m=await act('package-issue',{packageId:p.data.id,customerId:a.customerId});assert.equal(m.status,200);
 assert.equal((await act('package-redeem',{id:m.data.id,appointmentId:a.id})).status,409);
 await api('workspace/appointment-status',{id:a.id,status:'completed'});
 assert.equal((await act('package-redeem',{id:m.data.id,appointmentId:a.id})).status,200);
 assert.equal((await act('package-redeem',{id:m.data.id,appointmentId:a.id})).status,409);
 assert.equal((await act('loyalty-award',{appointmentId:a.id})).status,409);
 const key='beauty-showroom-v2-salon',state=JSON.parse(store.get(key));state.appointments.find(x=>x.id===a.id).paidCents=12000;store.set(key,JSON.stringify(state));
 assert.equal((await act('loyalty-award',{appointmentId:a.id})).status,200);
 assert.equal((await act('loyalty-award',{appointmentId:a.id})).status,409);
 assert.equal((await api('experience?customerId=1')).data.points,120);
 assert.equal((await act('loyalty-redeem',{customerId:1})).status,200);
 assert.equal((await api('experience?customerId=1')).data.points,20);
 assert.equal((await act('loyalty-redeem',{customerId:1})).status,409);
 assert.equal((await api('workspace/snapshot')).data.advanced.memberships.find(x=>x.id===m.data.id).remaining,1);
});
test('gift issue and partial redemption preserve balance; expired and excess payments blocked',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b});
 const gift=(await api('gift-request',{amount:100,recipient:'Demo',email:'demo@example.invalid'})).data;
 assert.equal((await act('gift-redeem',{id:gift.id,amount:20})).status,409);
 assert.equal((await act('gift-issue',{id:gift.id,expiry:add(today,-1)})).status,409);
 assert.equal((await act('gift-issue',{id:gift.id,expiry:add(today,30)})).status,200);
 assert.equal((await act('gift-redeem',{id:gift.id,amount:30})).status,200);
 assert.equal((await act('gift-redeem',{id:gift.id,amount:71})).status,409);
 assert.equal((await api('workspace/growth')).data.gifts[0].balanceCents,7000);
 assert.equal((await act('gift-redeem',{id:gift.id,amount:70})).status,200);
 assert.equal((await api('workspace/growth')).data.gifts[0].status,'redeemed');
});
test('event capacity and unique check-in; academy enrollment and lesson progress persist',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b}),pub=(op,b)=>api('experience-action',{op,...b});
 await act('event-add',{title:'Small class',date:add(today,2),capacity:1,price:0});
 let s=(await api('workspace/growth')).data,e=s.events.find(x=>x.title==='Small class');
 const reg=await pub('event-register',{id:e.id,customerId:1});assert.equal(reg.status,200);
 assert.equal((await pub('event-register',{id:e.id,customerId:2})).status,409);
 assert.equal((await act('event-checkin',{code:reg.data.code})).status,200);
 assert.equal((await act('event-checkin',{code:reg.data.code})).status,409);
 const c=s.courses[0];assert.equal((await pub('course-enroll',{id:c.id,customerId:1})).status,200);
 assert.equal((await pub('course-enroll',{id:c.id,customerId:1})).status,409);
 const en=(await api('experience?customerId=1')).data.enrollments[0];
 assert.equal((await pub('lesson-complete',{id:en.id,customerId:2,lesson:0})).status,409);
 assert.equal((await pub('lesson-complete',{id:en.id,customerId:1,lesson:0})).status,200);
 assert.equal((await pub('lesson-complete',{id:en.id,customerId:1,lesson:0})).status,200);
 assert.deepEqual((await api('experience?customerId=1')).data.enrollments[0].completed,[0]);
});
test('content approval and marketing consent gate queues; privacy record is not erasure',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b});
 assert.equal((await act('content-add',{channel:'Instagram',title:'Demo',body:'Draft text',date:today})).status,200);
 let s=(await api('workspace/growth')).data,id=s.editorial[0].id;
 assert.equal((await act('content-queue',{id})).status,409);
 assert.equal((await act('content-approve',{id})).status,200);
 assert.equal((await act('content-queue',{id})).status,200);
 assert.equal((await act('followup-queue',{customerId:1,kind:'review',date:today})).status,409);
 await api('workspace/customer-details',{id:1,marketingConsent:true});
 assert.equal((await act('followup-queue',{customerId:1,kind:'review',date:today})).status,200);
 assert.equal((await act('followup-queue',{customerId:1,kind:'review',date:today})).status,409);
 assert.equal((await act('privacy-add',{customerId:1,type:'erasure'})).status,200);
 s=(await api('workspace/growth')).data;assert.equal(s.jobs[0].status,'queued_demo');assert.equal(s.editorial[0].status,'queued_demo');
 assert.equal((await act('privacy-review',{id:s.privacy[0].id})).status,200);
 assert.ok((await api('workspace/growth')).data.customers.some(c=>c.id===1));
});

test('CMS promotion is reflected in public catalog and new appointment price, unpublish and archived service remove it',async()=>{
 const store=new Map(),crm=harness('en','/studio/workspace/',store,'?business=salon'),web=harness('en','/salon/',store),nails=harness('en','/nails/',store),act=(op,b)=>crm('workspace/cms-action',{op,...b});
 const title={it:'Promo demo',en:'Demo offer',ru:'Демо акция',uk:'Демо акція'};
 const o=await act('offer-save',{title,body:{it:'Test',en:'Test description'},serviceId:3,price:29,start:today,end:add(today,30),published:true,image:'/studio/images/nail-detail.jpg'});assert.equal(o.status,200);
 assert.equal((await web('cms-public')).data.offers[0].title.en,'Demo offer');
 assert.equal((await web('catalog')).data.find(x=>x.id===3).providers[0].price,29);
 assert.equal((await nails('cms-public')).data.offers.length,0);
 const collision=await act('offer-save',{title,serviceId:3,price:20,start:today,end:add(today,7),published:true});assert.equal(collision.status,409);
 const slots=(await web('slots?serviceId=3&providerId=1&date='+date)).data;
 const b=await web('book',{serviceId:3,providerId:1,date,time:slots[0],name:'Promo Client',phone:'+39000000000',requestId:'promo-test',expectedPriceCents:2900});assert.equal(b.status,200);assert.equal(b.data.agreedCents,2900);
 assert.equal((await act('offer-publish',{id:o.data.id,published:false})).status,200);
 assert.equal((await web('cms-public')).data.offers.length,0);assert.equal((await web('catalog')).data.find(x=>x.id===3).providers[0].price,45);
 assert.equal((await crm('workspace/snapshot')).data.appointments.find(x=>x.id===b.data.id).agreedCents,2900);
 assert.equal((await act('offer-publish',{id:o.data.id,published:true})).status,200);
 await crm('workspace/service-options',{id:3,archived:true});assert.equal((await web('cms-public')).data.offers.length,0);assert.ok(!(await web('catalog')).data.some(x=>x.id===3));
});
test('CMS page, hero, gift denominations, event and course publishing share one business state',async()=>{
 const store=new Map(),crm=harness('en','/studio/workspace/',store,'?business=salon'),web=harness('en','/salon/',store),act=(op,b)=>crm('workspace/cms-action',{op,...b});
 assert.equal((await act('hero-save',{title:{it:'Nuovo',en:'New homepage'},body:{it:'Test'},image:'/studio/images/salon-hero.jpg'})).status,200);
 assert.equal((await act('hero-save',{title:{it:'Bad'},image:'javascript:alert(1)'})).status,409);
 assert.equal((await act('page-save',{key:'events',visible:false,title:{it:'Eventi'},body:{en:'Private page'}})).status,200);
 assert.equal((await act('gift-config',{amounts:'25,75,125'})).status,200);
 const event=await act('event-save',{title:{it:'Evento',en:'Event'},date:add(today,5),capacity:2,price:0,published:true});assert.equal(event.status,200);
 const course=await act('course-save',{title:{it:'Corso',en:'Course'},lessons:'First\nSecond',price:99,published:true});assert.equal(course.status,200);
 let p=(await web('cms-public')).data;assert.equal(p.hero.title.en,'New homepage');assert.equal(p.pages.events.visible,false);assert.deepEqual(p.giftAmounts,[25,75,125]);assert.ok(p.events.some(x=>x.id===event.data.id));assert.ok(p.courses.some(x=>x.id===course.data.id));
 assert.equal((await web('gift-request',{amount:50,recipient:'Demo',email:'demo@example.invalid'})).status,409);
 assert.equal((await web('gift-request',{amount:25,recipient:'Demo',email:'demo@example.invalid'})).status,200);
 assert.equal((await web('workspace/cms-action',{op:'gift-config',amounts:'1'})).status,409);
 assert.equal((await act('event-save',{id:event.data.id,title:{it:'Evento'},date:add(today,5),capacity:2,price:0,published:false})).status,200);
 p=(await web('cms-public')).data;assert.ok(!p.events.some(x=>x.id===event.data.id));
});

test('consent-gated client photos, care notes and measurements are scoped to one fictional profile',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b});
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uQAAAAASUVORK5CYII=';
 const photo={customerId:1,phase:'before',image,date:today,caption:'Illustration only'};
 assert.equal((await act('photo-add',photo)).status,409);
 await api('workspace/customer-details',{id:1,photoConsent:true});
 assert.equal((await act('photo-add',photo)).status,200);
 assert.equal((await act('advice-add',{customerId:1,title:'Example care',body:'Approved sample instruction'})).status,200);
 assert.equal((await act('measurement-add',{customerId:1,label:'Demo parameter',value:10,date:today,note:'Fictional'})).status,200);
 let p=(await api('experience?customerId=1')).data;assert.equal(p.photos.length,1);assert.equal(p.advice.length,1);assert.equal(p.measurements.length,1);
 assert.equal((await api('experience?customerId=2')).data.photos.length,0);
 await api('workspace/customer-details',{id:1,photoConsent:false});assert.equal((await api('experience?customerId=1')).data.photos.length,0);
});
test('academy material, quiz, certificate and event verification lifecycle',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b}),pub=(op,b)=>api('experience-action',{op,customerId:1,...b});
 const s=(await api('workspace/growth')).data,c=s.courses[0],e=s.events[0];
 assert.equal((await act('lesson-material',{courseId:c.id,lesson:0,text:'Sample course lesson',video:'https://example.invalid/video'})).status,200);
 assert.equal((await act('quiz-save',{courseId:c.id,question:'Question?',option1:'A',option2:'B',option3:'C',correct:1})).status,200);
 assert.equal((await pub('course-enroll',{id:c.id})).status,200);let p=(await api('experience?customerId=1')).data;
 assert.equal(p.materials[0].text,'Sample course lesson');assert.equal(p.quizzes[0].correct,undefined);
 assert.equal((await pub('course-certificate',{courseId:c.id})).status,409);
 for(let i=0;i<c.lessons.length;i++)assert.equal((await pub('lesson-complete',{id:p.enrollments[0].id,lesson:i})).status,200);
 assert.equal((await pub('quiz-answer',{courseId:c.id,answer:0})).data.passed,false);
 assert.equal((await pub('course-certificate',{courseId:c.id})).status,409);
 assert.equal((await pub('quiz-answer',{courseId:c.id,answer:1})).data.passed,true);
 const cert=await pub('course-certificate',{courseId:c.id});assert.equal(cert.status,200);assert.equal((await pub('course-certificate',{courseId:c.id})).data.id,cert.data.id);
 const reg=await pub('event-register',{id:e.id});assert.equal(reg.status,200);
 const verify=await api('verify-code?type=event&code='+reg.data.verifyToken);assert.equal(verify.data.status,'registered');assert.equal(verify.data.customerId,undefined);
 assert.equal((await act('event-checkin',{code:reg.data.verifyToken})).status,200);assert.equal((await pub('event-feedback',{eventId:e.id,rating:5,note:'Sample'})).status,200);
 assert.equal((await pub('event-feedback',{eventId:e.id,rating:5,note:'Duplicate'})).status,409);
 assert.equal((await api('verify-code?type=event&code='+reg.data.verifyToken)).data.status,'attended');
});
test('scheduled demo followup rechecks withdrawn consent and gift QR verification has no personal fields',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/growth-action',{op,...b});
 await api('workspace/customer-details',{id:1,marketingConsent:true});
 assert.equal((await act('followup-queue',{customerId:1,kind:'review',date:today})).status,200);
 await api('workspace/customer-details',{id:1,marketingConsent:false});
 assert.equal((await act('followup-run',{})).data.sent,0);
 assert.equal((await api('workspace/growth')).data.jobs[0].status,'cancelled');
 const gift=(await api('gift-request',{amount:100,recipient:'Fictional',email:'demo@example.invalid'})).data;
 await act('gift-issue',{id:gift.id,expiry:add(today,30)});const g=(await api('workspace/growth')).data.gifts[0];
 const v=(await api('verify-code?type=gift&code='+g.verifyToken)).data;assert.equal(v.status,'issued');assert.equal(v.balanceCents,10000);assert.equal(v.recipient,undefined);assert.equal(v.email,undefined);
});

test('demo checkout shares payments and entitlements; declines and repeat request do not create new orders',async()=>{
 const store=new Map(),web=harness('en','/salon/',store),staff=harness('en','/studio/workspace/',store,'?business=salon'),pub=(op,b)=>web('experience-action',{customerId:1,op,...b});
 const body={kind:'gift',ref:'100',requestId:'gift-1',outcome:'decline'};
 assert.equal((await pub('demo-pay',body)).data.status,'declined_demo');
 assert.equal((await staff('workspace/growth')).data.gifts.length,0);
 const paid=await pub('demo-pay',{...body,requestId:'gift-2',outcome:'success'});assert.equal(paid.status,200);assert.equal(paid.data.amountCents,10000);
 assert.equal((await pub('demo-pay',{...body,requestId:'gift-2',outcome:'success'})).data.id,paid.data.id);
 let s=(await staff('workspace/growth')).data;assert.equal(s.gifts.length,1);assert.equal(s.demo.payments.length,2);
 assert.equal((await web('experience?customerId=2')).data.demo.payments.length,0);
 assert.equal((await pub('demo-pay',{kind:'package',ref:s.packages[0].id,requestId:'pack-1',outcome:'success'})).status,200);
 assert.equal((await web('experience?customerId=1')).data.memberships.length,2);
 await staff('workspace/growth-action',{op:'gift-issue',id:s.gifts[0].id,expiry:add(today,30)});
 assert.equal((await staff('workspace/growth-action',{op:'demo-deliver-gift',id:s.gifts[0].id})).status,200);
 assert.equal((await staff('workspace/growth-action',{op:'demo-deliver-gift',id:s.gifts[0].id})).status,409);
});
test('webinar, assistant handoff, media approval and channel test are interactive and persist',async()=>{
 const store=new Map(),web=harness('en','/salon/',store),staff=harness('en','/studio/workspace/',store,'?business=salon'),pub=(op,b)=>web('experience-action',{customerId:1,op,...b}),act=(op,b)=>staff('workspace/growth-action',{op,...b});
 const w=(await web('experience?customerId=1')).data.demo.webinars[0];
 assert.equal((await pub('demo-webinar-join',{id:w.id})).status,409);
 assert.equal((await pub('demo-webinar-register',{id:w.id})).status,200);
 assert.equal((await pub('demo-webinar-join',{id:w.id})).status,200);
 assert.equal((await act('demo-knowledge-save',{topic:'prices',language:'en',answer:'Example price policy'})).status,200);
 assert.equal((await pub('demo-assistant',{topic:'prices',language:'en'})).data.answer,'Example price policy');
 assert.equal((await pub('demo-handoff',{question:'Example question'})).status,200);
 let d=(await staff('workspace/growth')).data.demo;
 assert.equal(d.webinarSeats[0].joined,true);
 assert.equal((await act('demo-handoff-answer',{id:d.handoffs[0].id,answer:'Example response'})).status,200);
 assert.equal((await web('experience?customerId=1')).data.demo.handoffs[0].answer,'Example response');
 assert.equal((await pub('demo-connect',{channel:'Stripe',connected:true})).status,409);
 assert.equal((await act('demo-connect',{channel:'Stripe',connected:true})).status,200);
 assert.equal((await act('demo-test-channel',{channel:'Stripe'})).status,200);
 assert.equal((await act('demo-media-create',{title:'Example',body:'First scene\nSecond scene',language:'en',channel:'Instagram'})).status,200);
 d=(await staff('workspace/growth')).data.demo;
 assert.equal(d.media[0].captions.length,2);assert.equal(d.connections[0].tests,1);
 assert.equal((await act('demo-media-publish',{id:d.media[0].id})).status,409);
 assert.equal((await act('demo-media-approve',{id:d.media[0].id})).status,200);
 assert.equal((await act('demo-media-publish',{id:d.media[0].id})).status,200);
 assert.equal((await staff('workspace/growth')).data.demo.media[0].status,'published_demo');
 assert.equal((await act('demo-backup',{})).status,200);
 d=(await staff('workspace/growth')).data.demo;
 assert.equal((await act('demo-backup-verify',{id:d.backups[0].id})).status,200);
});

test('discounts compute percentage and fixed reductions without stacking; lowest effective price is booked',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/cms-action',{op,...b}),base={title:{it:'Discount'},serviceId:3,start:today,end:add(today,30),published:true};
 const p=await act('offer-save',{...base,kind:'discount',method:'percent',value:20});assert.equal(p.status,200);
 assert.equal((await api('catalog')).data.find(x=>x.id===3).providers[0].price,36);
 const o=await act('offer-save',{...base,price:40});assert.equal(o.status,200);
 assert.equal((await api('catalog')).data.find(x=>x.id===3).providers[0].price,36);
 assert.equal((await act('offer-save',{...base,kind:'discount',method:'amount',value:10})).status,409);
 assert.equal((await act('offer-save',{...base,id:p.data.id,kind:'discount',method:'amount',value:10})).status,200);
 assert.equal((await api('catalog')).data.find(x=>x.id===3).providers[0].price,35);
 const slots=(await api('slots?serviceId=3&providerId=1&date='+date)).data;
 const b=await api('book',{serviceId:3,providerId:1,date,time:slots[0],name:'Discount Client',phone:'+39000000000',requestId:'discount-test',expectedPriceCents:3500});assert.equal(b.status,200);assert.equal(b.data.agreedCents,3500);
 assert.equal((await act('offer-publish',{id:p.data.id,published:false})).status,200);
 assert.equal((await api('catalog')).data.find(x=>x.id===3).providers[0].price,40);
});
test('service complexes publish as a single qualified booking with summed durations, buffers and separate business state',async()=>{
 const store=new Map(),api=harness('en','/salon/',store),nails=harness('en','/nails/',store),act=(op,b)=>api('workspace/cms-action',{op,...b});
 const body={title:{ru:'Праздничный комплекс'},body:{ru:'Маникюр и педикюр'},componentIds:[3,4],price:70,published:true};
 assert.equal((await act('bundle-save',{...body,componentIds:[1,3]})).status,409);
 const result=await act('bundle-save',body);assert.equal(result.status,200);const serviceId=result.data.serviceId;
 const svc=(await api('catalog')).data.find(x=>x.id===serviceId);assert.equal(svc.duration,130);assert.deepEqual(svc.providers.map(p=>p.id),[1,4]);assert.equal(svc.providers[0].price,70);
 assert.ok((await api('cms-public')).data.bundles.some(x=>x.serviceId===serviceId));assert.ok(!(await nails('catalog')).data.some(x=>x.id===serviceId));
 assert.deepEqual((await api('slots?serviceId='+serviceId+'&providerId=2&date='+date)).data,[]);
 const slots=(await api('slots?serviceId='+serviceId+'&providerId=1&date='+date)).data;assert.ok(slots.length);
 const b=await api('book',{serviceId,providerId:1,date,time:slots[0],name:'Bundle Client',phone:'+39000000000',requestId:'bundle-test',expectedPriceCents:7000});assert.equal(b.status,200);assert.equal(b.data.duration,130);assert.equal(b.data.agreedCents,7000);
 assert.equal((await act('bundle-publish',{id:result.data.id,published:false})).status,200);assert.ok(!(await api('catalog')).data.some(x=>x.id===serviceId));
 assert.equal((await act('bundle-publish',{id:result.data.id,published:true})).status,200);
 await api('workspace/service-options',{id:3,archived:true});assert.ok(!(await api('catalog')).data.some(x=>x.id===serviceId));assert.ok(!(await api('cms-public')).data.bundles.some(x=>x.serviceId===serviceId));
});

test('local operations persist across independent workspace views, with validated inventory, money and conversation updates',async()=>{
 const store=new Map(),api=harness('en','/studio/workspace/',store,'?business=salon'),other=harness('en','/studio/workspace/',store,'?business=salon');
 const stock=await api('workspace/stock-save',{name:'Polish',unit:'pcs',minimum:2});assert.equal(stock.status,200);
 assert.equal((await api('workspace/stock-move',{id:stock.data.id,delta:8,note:'Restock'})).status,200);
 assert.equal((await api('workspace/stock-move',{id:stock.data.id,delta:-9})).status,409);
 assert.equal((await other('workspace/snapshot')).data.advanced.stock.find(x=>x.id===stock.data.id).quantity,8);
 const conv=await api('workspace/conversation-create',{customerId:1});assert.equal(conv.status,200);
 assert.equal((await api('workspace/conversation-send',{id:conv.data.id,text:'Your appointment is confirmed'})).status,200);
 assert.equal((await other('workspace/snapshot')).data.advanced.inbox[0].messages[0].text,'Your appointment is confirmed');
 const a=(await api('workspace/snapshot')).data.appointments[0],entry={appointmentId:a.id,requestId:'payment-1',amount:5,type:'payment',method:'cash',date:today};
 assert.equal((await api('workspace/ledger-entry',entry)).status,200);assert.equal((await api('workspace/ledger-entry',entry)).status,200);
 assert.equal((await api('workspace/expense',{date:today,amount:12.50,description:'Supplies'})).status,200);
 const snapshot=(await other('workspace/snapshot')).data;assert.equal(snapshot.appointments.find(x=>x.id===a.id).paidCents,500);assert.equal(snapshot.expenses[0].amount,1250);
 assert.equal(snapshot.advanced.ledger.length,1);assert.ok(snapshot.customers.every(c=>c.lastName!=='Demo'));
 assert.equal((await api('workspace/sandbox-channel',{channel:'WhatsApp',op:'connect'})).status,200);
 assert.equal((await api('workspace/sandbox-channel',{channel:'WhatsApp',op:'test'})).status,200);
 assert.equal((await other('workspace/sandbox-channels')).data.connections[0].tests,1);
});
test('new service in CRM is immediately bookable on website and booking persists in CRM',async()=>{
 const store=new Map(),crm=harness('en','/studio/workspace/',store,'?business=nails'),web=harness('en','/nails/',store);
 const created=await crm('workspace/service-save',{name:'Summer nails',category:'Mani',description:'Care and color',duration:45,price:39,providerIds:[1]});assert.equal(created.status,200);
 const service=(await web('catalog')).data.find(s=>s.id===created.data.id);assert.equal(service.name,'Summer nails');assert.equal(service.providers[0].price,39);
 const slots=(await web('slots?serviceId='+service.id+'&providerId=1&date='+date)).data;assert.ok(slots.length);
 const result=await web('book',{serviceId:service.id,providerId:1,date,time:slots[0],name:'Test Client',phone:'+39000000000',requestId:'summer',expectedPriceCents:3900});assert.equal(result.status,200);
 assert.ok((await crm('workspace/snapshot')).data.appointments.some(a=>a.id===result.data.id&&a.serviceId===service.id&&a.agreedCents===3900));
});

test('team complexes reserve all distinct parallel staff, reject conflicts, and release every allocation on cancellation',async()=>{
 const api=harness('en','/salon/'),act=(op,b)=>api('workspace/cms-action',{op,...b}),q=(serviceId,providerId)=>'slots?serviceId='+serviceId+'&providerId='+providerId+'&date='+date;
 const base={title:{en:'Hair and nails'},languages:['en'],componentIds:[1,3],price:90,published:true,mode:'parallel'};
 const made=await act('bundle-save',base);assert.equal(made.status,200);const serviceId=made.data.serviceId;
 const svc=(await api('catalog')).data.find(x=>x.id===serviceId);assert.equal(svc.duration,65);assert.equal(svc.bundleMode,'parallel');assert.deepEqual(svc.providers.map(x=>x.id),[2]);
 const start=(await api(q(serviceId,2))).data[0];assert.ok(start);
 const b={serviceId,providerId:2,date,time:start,name:'Team Client',phone:'+39000000000',requestId:'team-test',expectedPriceCents:9000};
 const booked=await api('book',b);assert.equal(booked.status,200);assert.equal(booked.data.allocations.length,2);assert.equal(new Set(booked.data.allocations.map(x=>x.providerId)).size,2);assert.equal(booked.data.allocations[0].start,booked.data.allocations[1].start);assert.equal(booked.data.agreedCents,9000);
 for(const x of booked.data.allocations)assert.ok(!(await api(q(x.serviceId,x.providerId))).data.includes(start));
 assert.equal((await api('workspace/snapshot')).data.appointments.filter(x=>x.id===booked.data.id).length,1);
 assert.equal((await api('book',{...b,requestId:'conflict'})).status,409);
 assert.equal((await api('manage',{token:booked.data.manageToken,action:'cancel'})).status,200);
 for(const x of booked.data.allocations)assert.ok((await api(q(x.serviceId,x.providerId))).data.includes(start));
 const sequential=await act('bundle-save',{...base,mode:'sequential',title:{en:'Hair then nails'}});assert.equal(sequential.status,200);
 const seq=(await api('catalog')).data.find(x=>x.id===sequential.data.serviceId);assert.equal(seq.duration,130);
 const t=(await api(q(seq.id,2))).data[0];const booking=await api('book',{...b,serviceId:seq.id,time:t,requestId:'sequential'});assert.equal(booking.status,200);assert.ok(booking.data.allocations[0].end<booking.data.allocations[1].start);
});
test('individual master cannot create a multi-provider reservation and publication languages remain explicit',async()=>{
 const api=harness('ru','/nails/');const x=await api('workspace/cms-action',{op:'bundle-save',title:{ru:'Маникюр и педикюр'},body:{ru:'Уход'},languages:['ru'],componentIds:[1,4],mode:'parallel',price:70,published:true});assert.equal(x.status,200);
 const c=(await api('workspace/cms')).data.bundles.find(v=>v.id===x.data.id);assert.equal(c.mode,'single');assert.deepEqual(c.languages,['ru']);const v=(await api('catalog')).data.find(v=>v.id===x.data.serviceId);assert.equal(v.duration,115);assert.equal(v.bundleMode,'single');
});
test('membership lifecycle is complete and archival does not erase existing entitlements',async()=>{
 const api=harness('en','/salon/'),save=await api('workspace/package-save',{name:'Five visits',serviceId:3,visits:5,price:180,validityDays:30,published:true});
 assert.equal(save.status,200);const pid=save.data.id;assert.ok((await api('cms-public')).data.packages.some(p=>p.id===pid));
 const issued=await api('workspace/package-issue',{packageId:pid,customerId:2});assert.equal(issued.status,200);const id=issued.data.id;
 const membership=()=>api('workspace/snapshot').then(r=>r.data.advanced.memberships.find(m=>m.id===id));assert.equal((await membership()).remaining,5);assert.ok((await membership()).expiry);
 assert.equal((await api('workspace/package-status',{id,status:'paused'})).status,200);assert.equal((await membership()).status,'paused');
 assert.equal((await api('workspace/package-extend',{id,expiry:add(today,60)})).status,200);assert.equal((await membership()).expiry,add(today,60));
 assert.equal((await api('workspace/package-status',{id,status:'active'})).status,200);
 assert.equal((await api('workspace/package-archive',{id:pid,archived:true})).status,200);assert.ok(!(await api('cms-public')).data.packages.some(p=>p.id===pid));
 assert.equal((await api('workspace/package-issue',{packageId:pid,customerId:2})).status,409);assert.equal((await membership()).remaining,5);
 assert.equal((await api('workspace/package-status',{id,status:'cancelled'})).status,200);assert.equal((await api('workspace/package-status',{id,status:'active'})).status,409);assert.ok((await membership()).history.length>=4);
});

test('assistant preview is read-only, explicit apply is idempotent and scope is isolated',async()=>{
 const state=new Map(),api=harness('en','/studio/workspace/',state,'?business=nails'),salon=harness('en','/studio/workspace/',state,'?business=salon');
 const c=(await api('workspace/chatgpt-context',{})).data,service=c.services[0],before=service.price;
 const plan={version:1,operations:[{kind:'service',id:service.id,price:before+3}]};
 const r=await api('workspace/chatgpt-preview',{plan});assert.equal(r.status,200);assert.equal(r.data.status,'draft');
 assert.equal((await api('workspace/chatgpt-context',{})).data.services[0].price,before);
 assert.equal((await api('workspace/chatgpt-apply',{id:r.data.id,confirmed:false})).status,409);
 assert.equal((await salon('workspace/chatgpt-apply',{id:r.data.id,confirmed:true})).status,409);
 assert.equal((await api('workspace/chatgpt-apply',{id:r.data.id,confirmed:true})).data.status,'done');
 assert.equal((await api('workspace/chatgpt-context',{})).data.services.find(x=>x.id===service.id).price,before+3);
 assert.equal((await api('workspace/chatgpt-apply',{id:r.data.id,confirmed:true})).data.status,'done');
 assert.equal((await api('workspace/chatgpt-preview',{plan:{version:1,operations:[{kind:'delete',id:service.id}]}})).status,409);
 const pending=await api('workspace/chatgpt-preview',{plan:{version:1,operations:[{kind:'service',id:service.id,price:before+9}]}});
 await api('workspace/rules',{reminder24:false});
 assert.equal((await api('workspace/chatgpt-apply',{id:pending.data.id,confirmed:true})).status,409);
});
test('assistant publishes approved demo homepage without exposing personal data',async()=>{
 const state=new Map(),api=harness('en','/studio/workspace/',state,'?business=nails'),pub=harness('en','/nails/',state);
 const context=(await api('workspace/chatgpt-context',{})).data;
 assert.ok(!JSON.stringify(context).includes('demo@example.invalid'));
 const plan={version:1,operations:[{kind:'hero',language:'en',title:'A new editorial headline',body:'A fictional example'}]};
 const r=await api('workspace/chatgpt-preview',{plan});assert.equal(r.status,200);
 assert.notEqual((await pub('cms-public')).data.hero.title.en,'A new editorial headline');
 assert.equal((await api('workspace/chatgpt-apply',{id:r.data.id,confirmed:true})).status,200);
 assert.equal((await pub('cms-public')).data.hero.title.en,'A new editorial headline');
});

// Regression: Italy has crossed midnight while UTC is still on the previous day.
test('business day follows Europe/Rome midnight in winter and summer',async()=>{
 const {businessDay}=await import('./presentation-model.js');
 assert.equal(businessDay(0,new Date('2026-12-13T23:15:00Z')),'2026-12-14');
 assert.equal(businessDay(-1,new Date('2026-12-13T23:15:00Z')),'2026-12-13');
 assert.equal(businessDay(1,new Date('2026-07-13T22:15:00Z')),'2026-07-15');
 assert.equal(businessDay(0,new Date('2026-12-13T22:15:00Z')),'2026-12-13');
});
