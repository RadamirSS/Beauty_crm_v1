// Explicitly destructive to a new fictional appointment only. Requires isolated demo.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
if(process.env.CONFIRM_DEMO!=='yes')throw Error('Set CONFIRM_DEMO=yes only on isolated demo CRM.');
const base=new URL(process.env.BEAUTY_BASE_URL||'http://localhost:8080');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Local demo only');
async function req(path,data){const r=await fetch(new URL('/studio/api/'+path,base),{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const b=await r.json();return {status:r.status,body:b};}
async function ok(path,data){const r=await req(path,data);assert.equal(r.status,200,JSON.stringify(r.body));return r.body;}
const catalog=await ok('catalog');assert.ok(catalog.length);
const s=catalog[0],providerId=s.providers[0].id,serviceId=s.id;
let date,time;
for(let i=1;i<=14&&!time;i++){const d=new Date();d.setDate(d.getDate()+i);date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(d);const times=await ok('slots?'+new URLSearchParams({serviceId,providerId,date}));time=times[0];}
assert.ok(time,'No free slots in next 14 days');
const request={serviceId,providerId,date,time,name:'Test Demo',phone:'+390000000001',email:'',reminders:false,requestId:randomUUID()};
const slotQuery='slots?'+new URLSearchParams({serviceId,providerId,date});
const a=await ok('book',request);
try{
  const repeat=await ok('book',request);assert.equal(repeat.id,a.id);
  assert.ok(!(await ok(slotQuery)).includes(time),'Booked slot still available');
  const overlap=await req('book',{...request,requestId:randomUUID()});assert.equal(overlap.status,409);
}finally{await ok('manage',{token:a.manageToken,action:'cancel'});}
assert.ok((await ok(slotQuery)).includes(time),'Cancelled slot not released');
console.log('Gateway create / idempotency / conflict / cancel / slot release passed. Fictional customer remains for manual cleanup. Cross-channel atomicity and real Meta still require tests.');
