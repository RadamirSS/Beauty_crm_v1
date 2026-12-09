// Run only on a fresh isolated demo installation: node scripts/seed.mjs
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
const env=Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(x=>/^[A-Z_]+=/.test(x)).map(x=>[x.slice(0,x.indexOf('=')),x.slice(x.indexOf('=')+1)]));
if(!env.EA_API_KEY)throw Error('Set EA_API_KEY in .env');
const base=new URL('/index.php/api/v1/',env.BEAUTY_BASE_URL||'http://localhost:8080');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Local demo only');
async function req(path,method='GET',data){const r=await fetch(new URL(path,base),{method,headers:{Authorization:'Bearer '+env.EA_API_KEY,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});if(!r.ok)throw Error(method+' '+path+' returned '+r.status+'; inspect CRM');return r.status===204?null:r.json();}
const current=await req('services?length=100'),providers=await req('providers?length=100');
if(current.length||providers.length)throw Error('Seed requires empty services AND providers. Configure manually if installer created defaults; never delete existing data automatically.');
const seeds=[['Extension classiche',90,60],['Volume 2D–3D',120,75],['Laminazione ciglia',60,45],['Refill extension',60,40],['Rimozione extension',30,20]];
const created=[];for(const [name,duration,price] of seeds)created.push(await req('services','POST',{name,duration,price,currency:'EUR',description:'Servizio dimostrativo',availabilitiesType:'flexible',attendantsNumber:1}));
const work={start:'09:00',end:'18:00',breaks:[{start:'13:00',end:'14:00'}]};
await req('providers','POST',{firstName:'Sofia',lastName:'Demo',email:'sofia@example.invalid',timezone:'Europe/Rome',language:'italian',services:created.map(s=>s.id),settings:{username:'sofia-demo',password:randomBytes(24).toString('hex'),notifications:false,workingPlan:{monday:work,tuesday:work,wednesday:work,thursday:work,friday:work,saturday:work,sunday:null}}});
for(const [name,value] of Object.entries({require_first_name:'1',require_last_name:'0',require_email:'0',require_phone_number:'1',require_address:'0',require_city:'0',require_zip_code:'0',require_notes:'0',default_timezone:'Europe/Rome',default_language:'italian'}))await req('settings/'+name,'PUT',{value});
console.log('Demo catalog created. Verify settings and hours in CRM; log in with installer admin.');
