import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedHandler,makeDemoAuth,memoryStore} from './shared-server.mjs';
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
const plus=(n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
function setup(){const store=memoryStore(),auth=makeDemoAuth('a'.repeat(48),'fictional-test-password-2026'),dispatch=createSharedHandler({store,auth});const api=(path,body,opts={})=>dispatch({business:'salon',path,method:body===undefined?'GET':'POST',body,language:'en',ip:'test',...opts});return {api,store,auth}}
test('shared demo protects staff, validates origin, and publishes changes to a separate client session',async()=>{
 const {api}=setup();assert.equal((await api('workspace/cms')).status,401);assert.equal((await api('workspace/login',{username:'demo',password:'wrong'})).status,401);
 const login=await api('workspace/login',{username:'demo',password:'fictional-test-password-2026'});assert.equal(login.status,200);assert.ok(login.cookie);
 const opts={session:login.cookie};assert.equal((await api('workspace/cms',undefined,opts)).status,200);
 const offer={op:'offer-save',title:{it:'Shared offer',en:'Shared offer'},body:{it:'Demo'},serviceId:3,price:31,start:date,end:plus(20),published:true};
 assert.equal((await api('workspace/cms-action',offer,{...opts,sameOrigin:false})).status,400);
 assert.equal((await api('workspace/cms-action',offer)).status,401);
 assert.equal((await api('workspace/cms-action',offer,opts)).status,200);
 const publicData=await api('cms-public');assert.equal(publicData.body.offers[0].title.en,'Shared offer');assert.equal((await api('catalog')).body.find(x=>x.id===3).providers[0].price,31);
 assert.equal((await api('cms-public',undefined,{business:'nails'})).body.offers.length,0);
 assert.equal((await api('workspace/cms',undefined,{session:login.cookie+'bad'})).status,401);
});
test('shared portal consumes one-time invitations and isolates customer identities',async()=>{
 const {api}=setup();assert.equal((await api('experience?customerId=1')).status,401);
 const login=await api('workspace/login',{username:'demo',password:'fictional-test-password-2026'});
 const invite=await api('workspace/portal-invite',{customerId:1},{session:login.cookie});assert.equal(invite.status,200);
 const client=await api('experience-login',{code:invite.body.code});assert.equal(client.status,200);assert.ok(client.clientCookie);
 assert.equal((await api('experience-login',{code:invite.body.code})).status,401);
 const p=await api('experience?customerId=2',undefined,{clientSession:client.clientCookie});assert.equal(p.status,200);assert.equal(p.body.profile.id,1);assert.deepEqual(p.body.profiles.map(x=>x.id),[1]);
 assert.equal((await api('workspace/snapshot',undefined,{session:client.clientCookie})).status,401);
 const a=await api('experience-action',{op:'lead-add',category:'face',goal:'Demo request',customerId:2},{clientSession:client.clientCookie});assert.equal(a.status,200);
 const staff=await api('workspace/growth',undefined,{session:login.cookie});assert.equal(staff.body.leads[0].customerId,1);
});
test('atomic shared booking prevents overlapping appointments under concurrent requests',async()=>{
 const {api}=setup();let day;for(let i=7;i<14;i++){const d=plus(i);if(new Date(d+'T12:00:00Z').getUTCDay()===1){day=d;break}}
 const slots=await api('slots?serviceId=3&providerId=1&date='+day);assert.equal(slots.status,200);assert.ok(slots.body.length);
 const b={serviceId:3,providerId:1,date:day,time:slots.body[0],name:'Fictional client',phone:'+39000000000',email:'demo@example.invalid'};
 const result=await Promise.all([api('book',{...b,requestId:'same-slot-1'}),api('book',{...b,requestId:'same-slot-2'})]);assert.deepEqual(result.map(x=>x.status).sort(),[200,409]);
 assert.equal((await api('book',{...b,phone:'+393333333333',requestId:'real-phone'})).status,400);
});
