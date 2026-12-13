import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {installDemoRuntime} from './demo-adapter.js';
import {readFileSync} from 'node:fs';
const dictionary=JSON.parse(readFileSync(new URL('../site/messages.json',import.meta.url),'utf8'));
const validBusiness=new Set(['legacy','nails','salon']);
const publicReads=new Set(['catalog','profile','site-content','cms-public','slots','booking-days','experience','health']);
const publicWrites=new Set(['book','manage','waitlist','gift-request','chat','experience-action']);
const staffReads=new Set(['workspace/session','workspace/snapshot','workspace/cms','workspace/growth','workspace/site-preview','workspace/integration-list','workspace/mcp-status','workspace/integration-digest-status','workspace/visit-attention']);
const bytes=x=>Buffer.byteLength(x,'utf8');
const maxState=2_500_000;
const fail=(status,error)=>({status,body:{error}});
const hash=x=>createHash('sha256').update(String(x)).digest();
const equals=(a,b)=>timingSafeEqual(hash(a),hash(b));
export function makeDemoAuth(secret,password){
 if(typeof secret!=='string'||secret.length<32||typeof password!=='string'||password.length<16)throw Error('Shared demo credentials not configured');
 const sign=value=>createHmac('sha256',secret).update(value).digest('base64url');
 return {
  login:(user,pwd)=>equals(user,'demo')&&equals(pwd,password),
  issue:()=>{const value=Buffer.from(JSON.stringify({role:'owner',exp:Date.now()+8*3600_000,version:1})).toString('base64url');return value+'.'+sign(value)},
  valid:cookie=>{try{const [v,s,extra]=String(cookie||'').split('.');if(!v||!s||extra||!equals(s,sign(v)))return false;const p=JSON.parse(Buffer.from(v,'base64url').toString('utf8'));return p.role==='owner'&&p.version===1&&p.exp>Date.now()}catch{return false}}
 };
}
export function memoryStore(){
 const map=new Map(),rates=new Map();
 return {async get(key){return map.get(key)??null},async cas(key,old,value){if((map.get(key)??null)!==old)return false;map.set(key,value);return true},async rate(key){const n=(rates.get(key)||0)+1;rates.set(key,n);return n}};
}
export function redisStore(url,token,namespace){
 const u=new URL(url);if(u.protocol!=='https:'||!u.hostname.endsWith('.upstash.io')||!token||! /^[A-Za-z0-9_-]{1,60}$/.test(namespace))throw Error('Invalid shared demo database configuration');
 async function command(...args){const res=await fetch(u.origin,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(6000),cache:'no-store'});const x=await res.json();if(!res.ok||x.error)throw Error('Shared demo storage unavailable');return x.result}
 const prefix='beauty-demo:'+namespace+':';
 const casScript="local v=redis.call('GET',KEYS[1]); if (v or '') ~= ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2]); return 1";
 const rateScript="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n";
 return {get:key=>command('GET',prefix+key),cas:async(key,old,value)=>Number(await command('EVAL',casScript,1,prefix+key,old??'',value))===1,rate:key=>command('EVAL',rateScript,1,prefix+'rate:'+key)};
}
function invoke({business,language,pathname,path,method,body,raw}){
 const key=business==='legacy'?'beauty-showroom-v1':'beauty-showroom-v2-'+business;
 const map=new Map([['beauty-language',language]]);if(raw!==null){JSON.parse(raw);map.set(key,raw)}
 const loc={origin:'https://demo.invalid',pathname,search:'?business='+business,href:'https://demo.invalid'+pathname+'?business='+business};
 const win={fetch:async p=>{if(p!=='/studio/messages.json')throw Error('No external runtime requests');return Response.json(dictionary)}};
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v))};
 const runtime=installDemoRuntime({window:win,location:loc,localStorage:storage,server:true});
 return {run:async()=>{const response=await runtime.fetch('/studio/api/'+path,{method,body:method==='POST'?JSON.stringify(body):undefined});return {status:response.status,body:await response.json(),state:map.get(key)}}};
}
export function createSharedHandler({store,auth}){
 return async function dispatch({business,path,method='GET',body={},language='it',session='',ip='unknown',sameOrigin=true}){
  if(!validBusiness.has(business)||typeof path!=='string'||path.length>500||! /^[a-z0-9/-]+(?:\?.*)?$/i.test(path))return fail(400,'Invalid request');
  if(!['GET','POST'].includes(method))return fail(405,'Method not allowed');
  const route=path.split('?')[0],staff=route.startsWith('workspace/'),logged=auth.valid(session);
  if(method==='POST'&&(!sameOrigin||!body||typeof body!=='object'||Array.isArray(body)||bytes(JSON.stringify(body))>480000))return fail(400,'Invalid request');
  if(!['it','en','ru','uk'].includes(language))language='it';
  try{
   const count=await store.rate(hash(ip).toString('hex').slice(0,32)+':'+(route==='workspace/login'?'login':method));
   if(count>(route==='workspace/login'?8:method==='POST'?40:300))return fail(429,'Too many requests');
   if(route==='workspace/login'){if(method!=='POST'||!auth.login(body.username,body.password))return fail(401,'Invalid login');return {status:200,body:{username:'demo',role:'owner',csrf:'showroom-only',checkoutEnabled:true,pages:['overview','calendar','waitlist','clients','services','team','website','messages','automation','finance','inventory','packages','analytics','integrations','chatgpt','settings',...(business==='salon'?['experience','cms']:business==='nails'?['cms']:[])]},cookie:auth.issue()}}
   if(route==='workspace/logout'){if(method!=='POST')return fail(405,'Method not allowed');return {status:200,body:{ok:true},clearCookie:true}}
   if(staff&&!logged)return fail(401,'Login required');
   if(!staff&&!(method==='GET'?publicReads.has(route):publicWrites.has(route)))return fail(404,'Unknown route');
   if(staff&&method==='GET'&&!staffReads.has(route))return fail(405,'Method not allowed');
   if(staff&&method==='POST'&&['workspace/session','workspace/snapshot','workspace/cms','workspace/growth','workspace/site-preview'].includes(route))return fail(405,'Method not allowed');
   // The public showroom never collects actual contact data: only fictional addresses are accepted.
   if(!staff&&method==='POST'&&['book','gift-request','waitlist','chat'].includes(route)){
    const email=String(body.email||'');if(email&&!/^[^@\s]+@(?:[^@\s]+\.)?invalid$/i.test(email))return fail(400,'Use a fictional .invalid email');
    const phone=String(body.phone||'').replace(/[\s()-]/g,'');if(phone&&!/^\+(?:39|1)0{7,12}\d{0,2}$/.test(phone))return fail(400,'Use a fictional phone such as +39000000000');
   }
   if(!staff&&route==='experience-action'&&!([1,2,3,4].includes(Number(body.customerId))))return fail(403,'Fictional demo profiles only');
   if(!staff&&route==='experience'&&new URLSearchParams(path.split('?')[1]).has('customerId')&&![1,2,3,4].includes(Number(new URLSearchParams(path.split('?')[1]).get('customerId'))))return fail(403,'Fictional demo profiles only');
   const pathname=staff?'/studio/workspace/':business==='legacy'?'/studio/':'/'+business+'/';
   for(let retry=0;retry<5;retry++){
    const raw=await store.get(business),runtime=invoke({business,language,pathname,path,method,body,raw}),out=await runtime.run();
    if(out.status>=400)return {status:out.status,body:out.body};
    if(raw===out.state)return {status:out.status,body:out.body};
    if(bytes(out.state)>maxState)return fail(409,'Demo storage limit reached');
    if(await store.cas(business,raw,out.state))return {status:out.status,body:out.body};
   }
   return fail(409,'Concurrent update; please retry');
  }catch(e){return fail(503,'Shared demo storage unavailable')}
 };
}
