import {randomBytes,createHash,scryptSync,timingSafeEqual} from 'node:crypto';
import {fail} from './core.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const eq=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);};
const roles=['manager','reception','provider','accountant'];
const roleActions={
 manager:new Set(['waitlist-add','waitlist-update','customer-priority','book','book-series','resize','move','cancel','appointment-status','customer-create','customer-edit','customer-note','customer-details','customer-history','customer-photo','customer-photo-delete','service-save','service-options','assign','schedule-save','block-add','block-remove','provider-save','location-save','resource-save','stock-save','stock-move','package-save','package-issue','package-redeem','conversation-create','conversation-send','conversation-status','rules','template-save']),
 reception:new Set(['waitlist-add','waitlist-update','customer-priority','book','book-series','move','cancel','appointment-status','customer-create','customer-edit','customer-note','conversation-create','conversation-send','conversation-status']),
 provider:new Set(['appointment-status']),
 accountant:new Set(['ledger-entry','expense','commission-save','cash-close'])
};
const pages={owner:null,manager:['overview','calendar','clients','services','team','messages','waitlist','automation','inventory','packages','analytics'],reception:['overview','calendar','clients','messages','waitlist'],provider:['calendar'],accountant:['finance','analytics']};
export function createAuth(store,env,ea){
 const attempts=new Map();const key='beauty_workspace_session';
 const cookies=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(x=>x.trim().split('=')).filter(x=>x.length===2));
 function session(req){const token=cookies(req)[key];if(!/^[a-f0-9]{64}$/.test(token||''))fail(401,'Login required');const id=hash(token),record=store.get('session',id);if(!record||record.expires<Date.now()){if(record)store.remove('session',id);fail(401,'Session expired');}
  if(record.role==='owner'&&record.version!==hash(String(env.ADMIN_USER)+'\0'+String(env.ADMIN_PASSWORD)))fail(401,'Owner credentials changed');
  if(record.role!=='owner'){const a=store.get('account',record.username);if(!a||a.disabled||a.version!==record.version)fail(401,'Account changed');}
  return {...record,id};
 }
 function cookie(res,token,secure,maxAge){res.setHeader('Set-Cookie',key+'='+token+'; Path=/studio/api/workspace/; HttpOnly; SameSite='+(env.INTEGRATION_PLATFORM==='test'?'Lax':'Strict')+'; Max-Age='+maxAge+(secure?'; Secure':''));}
 function secure(req){return String(req.headers['x-forwarded-proto']||'').split(',')[0].trim()==='https'||String(env.PUBLIC_BASE_URL||'').startsWith('https://')&&!/^localhost(?::|$)|^127\.0\.0\.1(?::|$)/.test(req.headers.host||'');}
 function login(req,res,b){
  const u=String(b.username||'').toLowerCase(),password=String(b.password||'');
  if(!/^[a-z0-9_.-]{1,60}$/.test(u)||password.length>200)fail(401,'Invalid credentials');
  const minute=Date.now(),ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress||'local').slice(0,100);
  for(const [k,v]of attempts)if(minute-v.at>600000)attempts.delete(k);
  for(const k of ['user:'+u,'ip:'+ip,'global']){const hit=attempts.get(k)||{at:minute,count:0};if(++hit.count>(k==='global'?100:10))fail(429,'Too many login attempts');attempts.set(k,hit);}
  let a;const isOwner=env.ADMIN_USER&&env.ADMIN_PASSWORD&&eq(u,String(env.ADMIN_USER).toLowerCase())&&eq(password,env.ADMIN_PASSWORD);
  if(isOwner)a={role:'owner',providerId:null,version:hash(String(env.ADMIN_USER)+'\0'+String(env.ADMIN_PASSWORD))};
  else{const candidate=store.get('account',u);const salt=candidate?.salt||'00000000000000000000000000000000';const derived=scryptSync(password,salt,32).toString('hex');if(!candidate||candidate.disabled||!eq(derived,candidate.hash))fail(401,'Invalid credentials');a=candidate;}
  // Successful logins must not exhaust the failed-attempt budget.
  attempts.delete('user:'+u);attempts.delete('ip:'+ip);
  const token=randomBytes(32).toString('hex'),csrf=randomBytes(24).toString('hex');
  for(const row of store.list('session'))if(row.expires<Date.now())store.remove('session',row.id);
  const old=cookies(req)[key];if(/^[a-f0-9]{64}$/.test(old||''))store.remove('session',hash(old));
  store.put('session',hash(token),{username:u,role:a.role,providerId:a.providerId||null,checkoutEnabled:a.role==='owner'||a.checkoutEnabled===true,version:a.version,csrf,expires:Date.now()+8*3600000});
  cookie(res,token,secure(req),28800);return {username:u,role:a.role,csrf,pages:pages[a.role],checkoutEnabled:a.role==='owner'||a.checkoutEnabled===true};
 }
 function info(a){return {username:a.username,role:a.role,csrf:a.csrf,pages:pages[a.role],checkoutEnabled:a.role==='owner'||a.checkoutEnabled===true};}
 function csrf(req,a){if(!eq(req.headers['x-beauty-csrf'],a.csrf))fail(403,'Invalid CSRF token');}
 function logout(req,res,a){store.remove('session',a.id);cookie(res,'',secure(req),0);return {ok:true};}
 async function authorize(a,action,b){if(a.role==='owner')return;
  const checkoutAction=['visit-context','visit-checkout','visit-details'].includes(action);
  if(checkoutAction){if(!['manager','reception','provider'].includes(a.role)||a.checkoutEnabled!==true)fail(403,'Visit payment permission required');}else if(!roleActions[a.role]?.has(action))fail(403,'Insufficient permissions');
  if(a.role==='provider'){const id=Number(b.id);if(!Number.isSafeInteger(id)||id<1)fail(400,'Invalid appointment ID');const ap=await ea('appointments/'+id);if(!ap?.id||Number(ap.providerId)!==Number(a.providerId))fail(403,'Appointment outside your scope');}
 }
 function filterSnapshot(a,s){
  if(a.role==='owner')return {...s,accounts:store.list('account').map(({id,role,providerId,disabled,checkoutEnabled})=>({id,role,providerId,disabled,checkoutEnabled:checkoutEnabled===true}))};
  const emptyAdvanced={locations:[],resources:[],stock:[],stockMoves:[],packages:[],memberships:[],ledger:[],commissions:[],templates:[],inbox:[],audit:[],jobs:[],privacy:[],blocks:[],settings:{bookingDays:60},cmsAssets:[],siteVersions:[],integrations:[],vendorBookings:[],stripe:[],cashClose:[]};
  const clean={...s,integration:{providers:[]},site:{name:s.site.name},published:false,accounts:[],advanced:{...emptyAdvanced},expenses:[],outbox:[],waitlist:[]};
  if(a.role==='manager'){return {...clean,advanced:{...s.advanced,ledger:[],commissions:[],audit:[],privacy:[],cmsAssets:[],siteVersions:[],integrations:[],vendorBookings:[],stripe:[],cashClose:[]},expenses:[],outbox:s.outbox,waitlist:s.waitlist,appointments:s.appointments.map(x=>({...x,paidCents:null,agreedCents:null})),customers:s.customers.map(({marketingConsent,photoConsent,consentAt,...c})=>c)};}
  if(a.role==='reception')return {...clean,waitlist:s.waitlist,advanced:{...emptyAdvanced,inbox:s.advanced.inbox},appointments:s.appointments.map(x=>({...x,paidCents:null,agreedCents:null})),customers:s.customers.map(({marketingConsent,photoConsent,consentAt,...c})=>c)};
  if(a.role==='provider'){return {...clean,customers:[],providers:s.providers.filter(p=>Number(p.id)===Number(a.providerId)).map(({email,phone,...p})=>p),services:s.services.filter(p=>p.providers.map(Number).includes(Number(a.providerId))),appointments:s.appointments.filter(x=>Number(x.providerId)===Number(a.providerId)).map(x=>({...x,paidCents:null,agreedCents:null}))};}
  if(a.role==='accountant'){return {...clean,customers:[],providers:s.providers.map(({email,phone,workingPlan,...p})=>p),appointments:s.appointments.map(x=>({...x,customer:'',customerId:null})),expenses:s.expenses,advanced:{...emptyAdvanced,ledger:s.advanced.ledger,commissions:s.advanced.commissions,cashClose:s.advanced.cashClose}};}
  fail(403,'Unknown role');
 }
 async function accountSave(b){
  const u=String(b.username||'').toLowerCase();if(!/^[a-z0-9_.-]{3,60}$/.test(u)||u===String(env.ADMIN_USER||'').toLowerCase()||!roles.includes(b.role))fail(400,'Invalid account');
  const old=store.get('account',u),password=String(b.password||''),demo=env.INTEGRATION_PLATFORM==='test'&&env.BEAUTY_DEMO_SHORT_PASSWORDS==='1';if((!old||password)&&!(demo?/^[A-Za-z0-9]{6,7}$/.test(password):/^[\x20-\x7e]{12,128}$/.test(password)))fail(400,demo?'Demo password must have 6–7 letters or digits':'Password must have 12–128 characters');
  let providerId=null;if(b.role==='provider'){providerId=Number(b.providerId);if(!Number.isSafeInteger(providerId)||providerId<1||!(await ea('providers/'+providerId))?.id)fail(400,'Provider required');}
  const salt=password?randomBytes(16).toString('hex'):old.salt,derived=password?scryptSync(password,salt,32).toString('hex'):old.hash;
  store.put('account',u,{role:b.role,providerId,disabled:b.disabled===true,checkoutEnabled:['manager','reception','provider'].includes(b.role)&&(b.checkoutEnabled===undefined?old?.checkoutEnabled===true:b.checkoutEnabled===true),salt,hash:derived,version:randomBytes(16).toString('hex')});return {username:u};
 }
 return {login,session,info,csrf,logout,authorize,filterSnapshot,accountSave};
}
