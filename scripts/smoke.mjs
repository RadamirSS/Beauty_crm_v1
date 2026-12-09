// Read-only smoke test against the running demo.
const base=process.env.BEAUTY_BASE_URL||'http://localhost:8080';
async function check(path){const r=await fetch(new URL(path,base));if(!r.ok)throw Error(path+' returned '+r.status);return r;}
for(const p of ['/studio/','/studio/prenota.html','/studio/chat.html','/studio/lab.html'])await check(p);
const health=await (await check('/studio/api/health')).json();if(!health.crmConfigured)throw Error('EA_API_KEY missing');
const c=await (await check('/studio/api/catalog')).json();if(!c.length)throw Error('No eligible configured service');
const s=c[0],date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
await check('/studio/api/slots?'+new URLSearchParams({serviceId:s.id,providerId:s.providers[0].id,date}));
for(const p of ['/config.php','/application/config/database.php','/storage/logs/']){const r=await fetch(new URL(p,base));if(r.status!==403&&r.status!==404)throw Error('Sensitive path exposed: '+p);}
console.log('Read-only smoke checks passed. Booking writes still require manual E2E.');
