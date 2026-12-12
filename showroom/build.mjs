import {mkdir,cp,readFile,writeFile,rm,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const output='showroom-dist';
await rm(output,{recursive:true,force:true});
await mkdir(output+'/studio/workspace',{recursive:true});
const files=['index.html','prenota.html','chat.html','chat.js','style.css','client.js','landing.js','booking.js','i18n.js','i18n-core.js','messages.json','images'];
for(const name of files)await cp('site/'+name,output+'/studio/'+name,{recursive:true});
for(const name of ['index.html','workspace.css'])await cp('site/workspace/'+name,output+'/studio/workspace/'+name);
execFileSync('npm',['ci','--prefix','workspace-ui'],{stdio:'inherit'});
execFileSync('npm',['run','build','--prefix','workspace-ui'],{stdio:'inherit'});
await cp('workspace-ui/dist/workspace.bundle.js',output+'/studio/workspace/workspace.bundle.js');
await cp('showroom/demo-adapter.js',output+'/studio/demo-adapter.js');
for(const name of ['index.html','prenota.html','chat.html','workspace/index.html']){
 const path=output+'/studio/'+name;
 let html=await readFile(path,'utf8');
 html=html.replace('</head>','<script src="/studio/demo-adapter.js"></script></head>');
 html=html.replace(/href="(?:\/studio\/|\.\.\/)?demo\.html"/g,'href="/"').replace(/href="\/index\.php[^"]*"/g,'href="/"').replace(/href="\/studio\/lab\.html"/g,'href="/studio/workspace/#automation"').replace('>LIVE<','>DEMO<');
 // Never offer real-contact links in the showcase.
 html=html.replace(/href="(?:tel:|mailto:|https:\/\/wa\.me\/)[^"]*"/g,'href="#"');
 await writeFile(path,html);
}
await writeFile(output+'/index.html', '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Beauty CRM · Demo Center</title><link rel="stylesheet" href="/studio/style.css"><style>body{background:#f7f3ed}.showroom{max-width:1080px;margin:auto;padding:clamp(20px,5vw,64px)}.showroom h1{font-size:clamp(40px,7vw,80px);line-height:1}.demo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:16px;margin:32px 0}.demo-card{display:flex;flex-direction:column;justify-content:space-between;min-height:220px;padding:24px;border:1px solid #e0d6ca;background:white;border-radius:20px;text-decoration:none;color:#292536}.demo-card h3{margin:12px 0;font-size:26px}.demo-card p{color:#655e58}.demo-card strong{color:#77513d}.notice{padding:16px;border:1px solid #e0d6ca;border-radius:12px}</style></head><body><main class="showroom"><p class="eyebrow">BEAUTY CRM / INTERACTIVE SHOWROOM</p><h1>Beauty.<br><em>Business.</em></h1><p>Un sito, un calendario e uno spazio di lavoro. Prova il percorso cliente e la gestione dello studio.</p><div class="demo-grid"><a class="demo-card" href="/studio/"><span>01 / WEBSITE</span><h3>Studio Sofia</h3><p>Trattamenti, prezzi, orari e sito cliente.</p><strong>Apri il sito →</strong></a><a class="demo-card" href="/studio/prenota.html"><span>02 / BOOKING</span><h3>Prenotazione online</h3><p>Scegli servizio, professionista, data e orario.</p><strong>Prova la prenotazione →</strong></a><a class="demo-card" href="/studio/workspace/?mode=solo#overview"><span>03 / SOLO</span><h3>Beauty Individual</h3><p>Agenda, clienti, servizi e orari del singolo professionista.</p><strong>Apri la dashboard →</strong></a><a class="demo-card" href="/studio/workspace/?mode=salon#overview"><span>04 / SALON</span><h3>Beauty Business</h3><p>Gestione del team, calendario, clienti e servizi.</p><strong>Apri la dashboard →</strong></a><a class="demo-card" href="/studio/chat.html"><span>05 / CHAT</span><h3>WhatsApp simulator</h3><p>Conversazione e prenotazione sullo stesso calendario demo.</p><strong>Prova la chat →</strong></a></div><p class="notice"><b>DEMO · Solo dati fittizi.</b> Lo stato viene conservato nel browser; non è un CRM di produzione. Non inserire dati personali, password o chiavi API. Nessun messaggio o pagamento reale. / Fictional data only. No live integrations.</p></main></body></html>');
await access(output+'/studio/workspace/workspace.bundle.js');
console.log('Beauty showroom built: isolated static output');
