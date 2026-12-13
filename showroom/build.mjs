import {mkdir,cp,readFile,writeFile,rm,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {buildPublicSites} from './public-sites.mjs';
const output='showroom-dist';
await rm(output,{recursive:true,force:true});
await mkdir(output+'/studio/workspace',{recursive:true});
const files=['index.html','prenota.html','chat.html','chat.js','style.css','client.js','landing.js','booking.js','i18n.js','i18n-core.js','messages.json','images','public-sites.css','public-sites.js'];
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
 if(name==='index.html'){html=html.replace('STUDIO SOFIA · ROMA','STUDIO SOFIA · TORINO').replace('Via delle Rose 18 · Roma · Demo','Torino · Demo');}
 if(name==='chat.html')html=html.replace('Solo ambiente locale','Solo dati dimostrativi');
 // Never offer real-contact links in the showcase.
 html=html.replace(/href="(?:tel:|mailto:|https:\/\/wa\.me\/)[^"]*"/g,'href="#"');
 await writeFile(path,html);
}
await buildPublicSites(output);
await writeFile(output+'/index.html', '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Beauty CRM · Demo Center</title><link rel="stylesheet" href="/studio/style.css"><style>.showroom-header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px clamp(20px,5vw,64px);max-width:1080px;margin:auto}.showroom-header .lang-switch{display:flex;flex-wrap:wrap;gap:6px;position:static}.showroom-header .lang-switch button{min-height:44px;min-width:44px}.demo-card h3,.demo-card p{overflow-wrap:anywhere}body{background:#f7f3ed}.showroom{max-width:1080px;margin:auto;padding:clamp(20px,5vw,64px)}.showroom h1{font-size:clamp(40px,7vw,80px);line-height:1}.demo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:16px;margin:32px 0}.demo-card{display:flex;flex-direction:column;justify-content:space-between;min-height:220px;padding:24px;border:1px solid #e0d6ca;background:white;border-radius:20px;text-decoration:none;color:#292536}.demo-card h3{margin:12px 0;font-size:26px}.demo-card p{color:#655e58}.demo-card strong{color:#77513d}.demo-card.mode-individual{border-color:#d8b8c5;background:linear-gradient(145deg,#fff,#fbf0f3)}.demo-card.mode-business{border-color:#c8c0f1;background:linear-gradient(145deg,#fff,#f1efff)}.demo-card.mode-individual strong,.demo-card.mode-individual>span{color:#875568}.demo-card.mode-business strong,.demo-card.mode-business>span{color:#5140ae}.demo-card .mode-description{font-size:.86rem;line-height:1.55;border-top:1px solid #ded5d2;padding-top:12px;margin:6px 0 16px}.showroom-shared{color:#655e58;max-width:70ch;margin:18px 0 0}.notice{padding:16px;border:1px solid #e0d6ca;border-radius:12px}</style></head><body><header class="showroom-header"><a class="brand" href="/" data-no-translate>Beauty CRM</a><div data-language-host></div></header><main class="showroom"><p class="eyebrow">BEAUTY CRM / INTERACTIVE SHOWROOM</p><h1>Beauty.<br><em>Business.</em></h1><p>Un sito, un calendario e uno spazio di lavoro. Prova il percorso cliente e la gestione dello studio.</p><p class="showroom-shared">Siti e dashboard separati per due attività dimostrative, con lo stesso motore di prenotazione.</p><div class="demo-grid"><a class="demo-card mode-individual" href="/nails/"><span>01 / WEBSITE</span><h3>Sito del nail atelier</h3><p>Manicure, pedicure, listino e prenotazione personale.</p><strong>Apri il sito del professionista →</strong></a><a class="demo-card mode-business" href="/salon/"><span>02 / WEBSITE</span><h3>Sito del salone</h3><p>Capelli, mani, viso, offerte e buoni regalo.</p><strong>Apri il sito del salone →</strong></a><a class="demo-card mode-individual" href="/studio/workspace/?business=nails&mode=solo#overview"><span>03 / SOLO</span><h3>Beauty Individual</h3><p>Agenda, clienti, servizi e orari del singolo professionista.</p><p class="mode-description">La mia giornata · Prossima visita · I miei orari</p><strong>Apri la dashboard →</strong></a><a class="demo-card mode-business" href="/studio/workspace/?business=salon&mode=salon#overview"><span>04 / SALON</span><h3>Beauty Business</h3><p>Gestione del team, calendario, clienti e servizi.</p><p class="mode-description">Team oggi · Agende dei professionisti · Gestione del salone</p><strong>Apri la dashboard →</strong></a><a class="demo-card" href="/studio/chat.html"><span>05 / CHAT</span><h3>WhatsApp simulator</h3><p>Conversazione e prenotazione sullo stesso calendario demo.</p><strong>Prova la chat →</strong></a></div><p class="notice"><b>DEMO · Solo dati fittizi.</b> Lo stato viene conservato nel browser; non è un CRM di produzione. Non inserire dati personali, password o chiavi API. Nessun messaggio o pagamento reale.</p></main><script type="module" src="/studio/i18n.js"></script></body></html>');
await access(output+'/studio/workspace/workspace.bundle.js');
// Verify no generated customer page links point to missing local static files.
for(const name of ['index.html','studio/index.html','studio/prenota.html','studio/chat.html','studio/workspace/index.html','nails/index.html','nails/prenota.html','salon/index.html','salon/prenota.html']){
 const html=await readFile(output+'/'+name,'utf8');for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
 const value=m[1];if(/^(?:https?:|data:|mailto:|tel:|#)/.test(value))continue;const url=new URL(value,'https://showroom.invalid/'+name);let path=url.pathname;if(path.endsWith('/'))path+='index.html';await access(output+path);
 }
}
console.log('Beauty showroom built: isolated static output');
