import test from 'node:test';
import assert from 'node:assert/strict';
import {openWorkspace} from './workspace-store.mjs';
import {createWorkspace} from './workspace.mjs';
function setup(){const store=openWorkspace(':memory:'),calls=[];
 const resources={appointments:[{id:1,start:'2026-12-09 10:00:00',end:'2026-12-09 11:00:00',serviceId:2,providerId:3,customerId:4}],services:[{id:2,name:'Lash',duration:60,price:50,currency:'EUR'}],providers:[{id:3,firstName:'Sofia',services:[2],settings:{}}],customers:[{id:4,firstName:'Demo',phone:'+39000000000'}]};
 const ea=async(path,method='GET',body)=>{calls.push({path,method,body});const [resource,id]=path.split('/');if(method==='PUT')return {id:Number(id),...body};if(method==='POST')return {id:5,...body};return resources[resource].find(x=>x.id===Number(id));};
 const w=createWorkspace({store,ea,all:async k=>resources[k],book:async()=>({id:1,start:resources.appointments[0].start,status:'confirmed'}),move:async()=>({id:1,status:'cancelled'}),activeId:()=> 'easy-local',state:{waitlist:[],outbox:[]},ownerInfo:()=>({providers:[]}),probeAction:async()=>({})});return {w,store,calls};}
test('snapshot uses real CRM data and does not invent historic price',async()=>{const {w,store}=setup();const v=await w.snapshot(new URLSearchParams({from:'2026-12-09',to:'2026-12-09'}));assert.equal(v.appointments[0].agreedCents,null);assert.equal(v.appointments[0].customer,'Demo');assert.equal(v.appointments[0].duration,60);store.close();});
test('service creation calls CRM and stores category',async()=>{const {w,store,calls}=setup();const r=await w.action('service-save',{name:'Brow',duration:45,price:'42.50',category:'Brows'});assert.equal(r.id,5);assert.equal(calls[0].body.price,42.5);assert.equal(store.get('service',5).category,'Brows');store.close();});
test('provider assignment preserves existing services',async()=>{const {w,store,calls}=setup();await w.action('assign',{providerId:3,serviceId:2,enabled:false});assert.deepEqual(calls.at(-1).body.services,[]);store.close();});
test('rules persisted and invalid actions rejected',async()=>{const {w,store}=setup();await w.action('rules',{reminder24:true,reminder2:false,waitlist:true});assert.equal(store.get('automation','rules').reminder2,false);await assert.rejects(w.action('fake',{}));store.close();});
