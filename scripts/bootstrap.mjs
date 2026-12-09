import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
const envPath='.env';
const env=Object.fromEntries(fs.readFileSync(envPath,'utf8').split('\n').filter(x=>/^[A-Z_]+=/.test(x)).map(x=>[x.slice(0,x.indexOf('=')),x.slice(x.indexOf('=')+1)]));
const base='http://localhost:'+(env.BEAUTY_PORT||8080);
const accessPath='.local/access.json';
fs.mkdirSync('.local',{recursive:true,mode:0o700});
const access=fs.existsSync(accessPath)?JSON.parse(fs.readFileSync(accessPath)): {username:'sofia',password:randomBytes(18).toString('base64url'),edgeUsername:'demo-master',edgePassword:randomBytes(18).toString('base64url')};
fs.writeFileSync(accessPath,JSON.stringify(access,null,2),{mode:0o600});
const page=await fetch(base+'/index.php/installation');const html=await page.text();
if(html.includes('installation')){
 const cookies=page.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
 const csrf=cookies.match(/csrf_cookie=([^;]+)/)?.[1];
 const form=new URLSearchParams({csrf_token:csrf||'', 'admin[first_name]':'Sofia','admin[last_name]':'Rossi','admin[email]':'sofia@example.invalid','admin[username]':access.username,'admin[password]':access.password,'admin[language]':'italian','company[company_name]':'Studio Sofia · Lash & Brow','company[company_email]':'studio@example.invalid','company[company_link]':base+'/studio/'});
 const r=await fetch(base+'/index.php/installation/perform',{method:'POST',headers:{Cookie:cookies,'Content-Type':'application/x-www-form-urlencoded'},body:form});const x=await r.json();if(!x.success)throw Error(JSON.stringify(x));
}
const headers={Authorization:'Basic '+Buffer.from(access.username+':'+access.password).toString('base64'),'Content-Type':'application/json'};
async function req(p,m='GET',b){const r=await fetch(base+'/index.php/api/v1/'+p,{method:m,headers,body:b===undefined?undefined:JSON.stringify(b)});if(!r.ok)throw Error(p+' '+r.status+' '+await r.text());return r.status===204?null:r.json();}
const key=env.EA_API_KEY||randomBytes(32).toString('hex');
for(const [name,value] of Object.entries({company_name:'Studio Sofia · Lash & Brow',company_email:'studio@example.invalid',company_link:base+'/studio/',default_timezone:'Europe/Rome',default_language:'italian',require_first_name:'1',require_last_name:'0',require_email:'0',require_phone_number:'1',require_address:'0',require_city:'0',require_zip_code:'0',require_notes:'0',customer_notifications:'0',disable_booking:'1'}))await req('settings/'+name,'PUT',{value});
execFileSync('docker',['compose','exec','-T','db','sh','-c','exec mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'],{input:"UPDATE ea_settings SET value='"+key+"' WHERE name='api_token';",stdio:['pipe','pipe','pipe']});
if(!env.EA_API_KEY)fs.writeFileSync(envPath,fs.readFileSync(envPath,'utf8').replace(/^EA_API_KEY=.*$/m,'EA_API_KEY='+key),{mode:0o600});
for(const [k,v] of Object.entries({ADMIN_USER:access.edgeUsername,ADMIN_PASSWORD:access.edgePassword}))if(!env[k])fs.appendFileSync(envPath,'\n'+k+'='+v+'\n');
if(!fs.existsSync('.local/seeded')){
 const services=await req('services?length=100'),providers=await req('providers?length=100');
 if(services.length!==1||services[0].name!=='Service'||providers.length!==1||providers[0].firstName!=='Jane')throw Error('Fresh installer defaults expected; refusing to replace existing data');
 const seeds=[['Extension classiche',90,65,'Un effetto naturale, definito e leggero.'],['Volume 2D–3D',120,85,'Volume morbido, disegnato sul tuo sguardo.'],['Laminazione ciglia',60,50,'Curvatura e nutrimento per le tue ciglia.'],['Refill extension',60,45,'Il tuo sguardo, sempre impeccabile.'],['Brow styling',45,35,'Disegno, definizione e armonia.'],['Rimozione extension',30,20,'Rimozione delicata e trattamento nutriente.']];
 const created=[];for(const [name,duration,price,description] of seeds)created.push(await req('services','POST',{name,duration,price,currency:'EUR',description,availabilitiesType:'flexible',attendantsNumber:1,slotInterval:15}));
 const work={start:'09:00',end:'18:00',breaks:[{start:'13:00',end:'14:00'}]};const workingPlan=Object.fromEntries(['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(d=>[d,d==='sunday'?null:work]));
 await req('providers/'+providers[0].id,'PUT',{firstName:'Sofia',lastName:'Rossi',email:'sofia@example.invalid',phone:'+390000000100',timezone:'Europe/Rome',language:'italian',services:created.map(s=>s.id),settings:{workingPlan,notifications:false}});
 await req('services/'+services[0].id,'DELETE');
 for(const c of await req('customers?length=100'))if(c.email==='james@example.org')await req('customers/'+c.id,'DELETE');
 const customers=[];for(const [i,name] of ['Giulia Bianchi','Anna Moretti','Elena Conti','Maria Demo','Natalia Test'].entries())customers.push(await req('customers','POST',{firstName:name.split(' ')[0],lastName:name.split(' ')[1],phone:'+39000000020'+i,email:'cliente'+i+'@example.invalid',timezone:'Europe/Rome',language:'italian'}));
 for(const offset of [-14,-7,-3,1,2,3,5,7]){const d=new Date();d.setDate(d.getDate()+offset);if(d.getDay()===0)d.setDate(d.getDate()+1);const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(d);await req('appointments','POST',{start:date+' 10:00:00',serviceId:created[0].id,providerId:providers[0].id,customerId:customers[(offset+14)%customers.length].id,notes:'Appuntamento dimostrativo · dati fittizi'});}
 fs.writeFileSync('.local/seeded',new Date().toISOString());
}
console.log('CRM initialized; fictional studio, services, provider schedule, customers and appointments seeded. Access details: .local/access.json');
