import {randomBytes,createCipheriv,createDecipheriv,randomUUID} from 'node:crypto';
import {fail} from './core.mjs';
export const providers=Object.freeze([
  {id:'easy-local',name:'Easy!Appointments — locale',mode:'booking',fields:['key']},
  {id:'easy-external',name:'Easy!Appointments — esterno',mode:'booking',fields:['key']},
  {id:'simplybook',name:'SimplyBook.me',mode:'probe',fields:['company','key']},
  {id:'setmore',name:'Setmore',mode:'probe',fields:['key']},
  {id:'other',name:'Altra CRM / Bumpix',mode:'planned',fields:[]}
]);
function keyBytes(hex){if(!/^[a-f0-9]{64}$/i.test(hex||''))fail(503,'Configura CONNECTOR_ENCRYPTION_KEY sul server.');return Buffer.from(hex,'hex');}
export function seal(value,hex){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',keyBytes(hex),iv);
  c.setAAD(Buffer.from('beauty-crm-connector-v1'));
  const encrypted=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);
  return {version:1,iv:iv.toString('hex'),tag:c.getAuthTag().toString('hex'),data:encrypted.toString('base64')};
}
export function unseal(value,hex){
  if(value.version!==1)throw Error('Unsupported credential version');
  const c=createDecipheriv('aes-256-gcm',keyBytes(hex),Buffer.from(value.iv,'hex'));
  c.setAAD(Buffer.from('beauty-crm-connector-v1'));c.setAuthTag(Buffer.from(value.tag,'hex'));
  return JSON.parse(Buffer.concat([c.update(Buffer.from(value.data,'base64')),c.final()]).toString('utf8'));
}
export function externalBase(env){
  if(!env.EA_EXTERNAL_TEST_URL)fail(400,'Endpoint esterno non abilitato dall’amministratore.');
  let u;try{u=new URL(env.EA_EXTERNAL_TEST_URL);}catch{fail(400,'Endpoint esterno non valido.');}
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!u.pathname.replace(/\/$/,'').endsWith('/index.php/api/v1'))fail(400,'Endpoint HTTPS API non valido.');
  return u.href.replace(/\/$/,'');
}
export function configuration(input,env){
  const id=String(input.provider||''),p=providers.find(x=>x.id===id);
  if(!p||p.mode==='planned')fail(400,'Connettore non disponibile.');
  const key=String(input.key||'').trim();
  if(!key||key.length>2048||/[\r\n]/.test(key))fail(400,'Chiave non valida.');
  if(id==='easy-local')return {id,key,base:(env.EA_URL||'http://crm/index.php/api/v1').replace(/\/$/,'')};
  if(id==='easy-external')return {id,key,base:externalBase(env)};
  if(id==='simplybook'){const company=String(input.company||'').trim();if(!/^[a-zA-Z0-9_-]{1,100}$/.test(company))fail(400,'Nome azienda non valido.');return {id,key,company};}
  return {id,key};
}
export async function requestJson(url,options={},fetcher=fetch){
  let r;try{r=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(10000)});}catch{fail(502,'CRM non raggiungibile o reindirizzamento non consentito.');}
  if(!r.ok){if(r.status===401||r.status===403)fail(422,'Credenziali o permessi non validi.');fail(502,'Richiesta CRM rifiutata ('+r.status+').');}
  try{return await r.json();}catch{fail(502,'Risposta CRM non valida.');}
}
function collection(value){if(Array.isArray(value))return value;if(value&&typeof value==='object')return Object.values(value);fail(502,'Catalogo CRM non valido.');}
export async function probe(c,fetcher=fetch){
  if(c.id.startsWith('easy-')){
    const headers={Authorization:'Bearer '+c.key,Accept:'application/json'};
    const s=await requestJson(c.base+'/services?length=1',{headers},fetcher);
    const p=await requestJson(c.base+'/providers?length=1',{headers},fetcher);
    if(!Array.isArray(s)||!Array.isArray(p))fail(502,'API Easy!Appointments incompatibile.');
    return {provider:c.id,verified:['authentication','services','providers'],sampleServices:s.length,sampleProviders:p.length,mode:'booking-adapter',writesVerified:false};
  }
  if(c.id==='simplybook'){
    const root='https://user-api.simplybook.me';
    async function rpc(url,method,params,headers={}){
      const x=await requestJson(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({jsonrpc:'2.0',id:randomUUID(),method,params})},fetcher);
      if(x.error||!Object.hasOwn(x,'result'))fail(422,'SimplyBook.me: accesso o metodo non consentito.');return x.result;
    }
    const token=await rpc(root+'/login','getToken',[c.company,c.key]);
    if(typeof token!=='string'||!token)fail(422,'Token SimplyBook.me non valido.');
    const headers={'X-Company-Login':c.company,'X-Token':token};
    const s=collection(await rpc(root+'/','getEventList',[],headers));
    const p=collection(await rpc(root+'/','getUnitList',[],headers));
    return {provider:c.id,verified:['authentication','services','providers'],sampleServices:s.length,sampleProviders:p.length,mode:'read-only-probe',writesVerified:false};
  }
  if(c.id==='setmore'){
    const root='https://developer.setmore.com/api/v2';
    const token=await requestJson(root+'/o/oauth2/token?'+new URLSearchParams({refreshToken:c.key}),{},fetcher);
    const access=token?.data?.token?.access_token;
    if(typeof access!=='string'||!access)fail(422,'Token Setmore non valido.');
    const s=await requestJson(root+'/services',{headers:{Authorization:'Bearer '+access}},fetcher);
    if(!Array.isArray(s.data))fail(502,'Catalogo Setmore non valido.');
    return {provider:c.id,verified:['authentication','services'],sampleServices:s.data.length,mode:'read-only-probe',writesVerified:false};
  }
  fail(400,'Connettore non disponibile.');
}
export function canChangeSource(state){return !Object.keys(state.requests||{}).length&&!Object.keys(state.bookings||{}).length&&!(state.waitlist||[]).length;}
