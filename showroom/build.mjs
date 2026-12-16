import {mkdir,cp,readFile,writeFile,rm,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {buildPublicSites} from './public-sites.mjs';
import {localeBundle} from './locale-bundles.mjs';
import {salesContact} from './presentation/commercial-utils.mjs';
import {supportedLanguages} from '../site/i18n-core.js';
import {gzipSync} from 'node:zlib';
const output='showroom-dist';
await rm(output,{recursive:true,force:true});
await mkdir(output+'/studio/workspace',{recursive:true});
const files=['index.html','prenota.html','chat.html','chat.js','style.css','client.js','landing.js','booking.js','i18n.js','i18n-core.js','extra-locales.js','messages.json','images','public-sites.css','public-sites.js','growth.css','growth-ui.js','growth-public.js','cms-ui.js','cms-public.js','verify-public.js'];
for(const name of files)await cp('site/'+name,output+'/studio/'+name,{recursive:true});
const dictionary=JSON.parse(await readFile('site/messages.json','utf8')),localeSizes={};await mkdir(output+'/studio/locales',{recursive:true});for(const lang of supportedLanguages){const body=JSON.stringify(localeBundle(dictionary,lang));localeSizes[lang]={bytes:Buffer.byteLength(body),gzip:gzipSync(body).length};await writeFile(output+'/studio/locales/'+lang+'.json',body);}console.log('STAGE3 LOCALE PAYLOAD '+JSON.stringify(localeSizes));
for(const name of ['index.html','workspace.css','stage2-labels.js'])await cp('site/workspace/'+name,output+'/studio/workspace/'+name);
execFileSync('npm',['ci','--prefix','workspace-ui'],{stdio:'inherit'});
execFileSync('npm',['run','build','--prefix','workspace-ui'],{stdio:'inherit'});
await cp('workspace-ui/dist/workspace.bundle.js',output+'/studio/workspace/workspace.bundle.js');
execFileSync('workspace-ui/node_modules/.bin/esbuild',['site/qr.js','--bundle','--format=esm','--target=es2020','--outfile='+output+'/studio/qr.js'],{stdio:'inherit',env:{...process.env,NODE_PATH:process.cwd()+'/workspace-ui/node_modules'}});
execFileSync('workspace-ui/node_modules/.bin/esbuild',['showroom/browser-entry.mjs','--bundle','--format=iife','--minify','--target=es2020','--define:BEAUTY_SHARED='+JSON.stringify(process.env.BEAUTY_SHARED_DEMO==='1'),'--outfile='+output+'/studio/demo-adapter.js'],{stdio:'inherit'});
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
await cp('showroom/client-portal.html',output+'/salon/portal.html');
await cp('showroom/verify-code.html',output+'/salon/verify.html');
await writeFile(output+'/salon/manifest.webmanifest',JSON.stringify({name:'Maison Aura Client Area',short_name:'Maison Aura',id:'/salon/portal.html',start_url:'/salon/portal.html',scope:'/salon/',display:'standalone',background_color:'#f8f7f1',theme_color:'#33574a',icons:[{src:'/studio/images/salon-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}));
await cp('showroom/demo-center.html',output+'/index.html');
await mkdir(output+'/presentation',{recursive:true});
for(const f of ["platform.html","individual.html","business.html","booking.html","operations.html","sales.html","automation.html","client.html","demos.html","custom.html","contact.html","presentation.css","presentation.js","commercial-utils.mjs","brand.svg"])await cp('showroom/presentation/'+f,output+'/presentation/'+f);
const publicContacts=salesContact({email:process.env.BEAUTY_PUBLIC_SALES_EMAIL,whatsapp:process.env.BEAUTY_PUBLIC_SALES_WHATSAPP});if((process.env.BEAUTY_PUBLIC_SALES_EMAIL&&!publicContacts.email)||(process.env.BEAUTY_PUBLIC_SALES_WHATSAPP&&!publicContacts.whatsapp))throw Error('Invalid public sales contact configuration');await writeFile(output+'/presentation/sales-contact.js','export default '+JSON.stringify(publicContacts)+';\n');
// Render the same vector controls on every commercial page, without relying on
// platform emoji fonts. Keep the source labels intact for the seven-language dictionary.
const arrow='<svg class="ui-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h13m-5-5 5 5-5 5"/></svg>';
const chevron='<svg class="ui-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
const channelPaths=[
 '<path d="M20 11.5a8 8 0 0 1-8 8 8 8 0 0 1-3.5-.8L4 20l1.2-4A8 8 0 1 1 20 11.5Z"/><path d="M9 10h6m-6 3h4"/>',
 '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/><path d="M16.5 7.5h.01"/>',
 '<path d="m3 11 18-7-5 16-5-6-4-1-4-2Zm8 3 6-6"/>',
 '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M4 10h16m-11 5h2m3 0h2"/>',
 '<path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3Zm7 13v5m-2.5-2.5h5"/>',
 '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
 '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
 '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'
];
const channelIcon=i=>'<svg class="channel-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+channelPaths[i]+'</svg>';
for(const name of ['index.html',...['platform','individual','business','booking','operations','sales','automation','client','demos','custom','contact'].map(k=>'presentation/'+k+'.html')]){
 const path=output+'/'+name;
 let html=await readFile(path,'utf8');
 html=html.replace('</head>','<link rel="preload" as="style" href="/presentation/fonts/manrope/index.css"><link rel="preload" as="style" href="/presentation/fonts/eb-garamond/index.css"></head>');
 html=html.replace(/<span aria-hidden="true">\s*↗\s*<\/span>/g,arrow)
  .replace(/<span aria-hidden="true">\s*⌄\s*<\/span>/g,chevron)
  .replace(/(<button[^>]*data-journey-next[^>]*>[\s\S]*?)\s*→<\/button>/g,'$1'+arrow+'</button>')
  .replace(/<a class="demo-open"([^>]*)>([^<]+)(<svg[\s\S]*?<\/svg>)<\/a>/g,'<a class="demo-open"$1><span class="cta-label">$2</span>$3</a>')
  .replace(/<meta name="theme-color" content="[^"]*"/,'<meta name="theme-color" content="#F6F3ED"')
  .replace('<body data-presentation-page=','<body data-design-revision="commercial-stage3-v1" data-presentation-page=')
  .replace('href="/presentation/presentation.css"','href="/presentation/presentation.css?v=commercial-stage3-v1"')
  .replace('src="/presentation/presentation.js"','src="/presentation/presentation.js?v=commercial-stage3-v1"');
 html=html.replace(/(<button[^>]*data-integration="(\d+)"[^>]*>)<span class="node-dot"><\/span>/g,(_,tag,i)=>tag+channelIcon(Number(i)));
 // Contact has its own compact control; FAQ stays in the closing section/footer.
 const contactUrl=name==='presentation/contact.html'?'#contacts':'/presentation/contact.html#contacts';
 const phone='<svg class="contact-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 5.9 5.9l1.3-1.3a2 2 0 0 1 2.1-.4c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/></svg>';
 html=html.replace('<div class="header-actions">','<div class="header-actions"><a class="header-contact" href="'+contactUrl+'" aria-label="Contatti" title="Contatti">'+phone+'<span>Contatti</span></a>');
 html=html.replace(/<a href="\/presentation\/contact\.html"><span class="nav-index">11<\/span><span>FAQ e contatti<\/span>[\s\S]*?<\/a>/g,'');
 // All links leaving the homepage preserve the overview in its existing tab.
 // Actual product demos always open independently, even on deeper presentation pages.
 html=html.replace(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g,(tag,href)=>{
  const product=/^\/(?:nails|salon|studio)\//.test(href);
  const leavingHome=name==='index.html'&&/^\/presentation\/[^#?]+\.html(?:[?#].*)?$/.test(href);
  if(!product&&!leavingHome||/\btarget=/.test(tag))return tag;
  return tag.slice(0,-1)+' target="_blank" rel="noopener noreferrer">';
 });
 // Remove purely decorative numbering from commercial navigation and cards.
 html=html.replace(/<span class="(?:nav-index|feature-number|card-index)">\d+<\/span>/g,'');
 // Present real feature previews as accessible zoom controls rather than tiny static thumbnails.
 html=html.replace(/(<article class="feature feature-\d+">[\s\S]*?<\/div>)(<img class="product-image"[^>]+>)(<\/article>)/g,
  '$1<button type="button" class="feature-preview zoom-image" aria-label="Ingrandisci anteprima">$2</button>$3');
 await writeFile(path,html);
}
// Pin open-font packages and serve their CSS, WOFF2 assets and license locally.
execFileSync('npm',['install','--prefix','workspace-ui','--no-save','--package-lock=false','--ignore-scripts','--no-audit','--no-fund','@fontsource-variable/manrope@5.2.4','@fontsource-variable/eb-garamond@5.2.4'],{stdio:'inherit'});
for(const font of ['manrope','eb-garamond']){
 const src='workspace-ui/node_modules/@fontsource-variable/'+font,dest=output+'/presentation/fonts/'+font;
 await mkdir(dest,{recursive:true});
 for(const name of ['index.css','files','LICENSE'])await cp(src+'/'+name,dest+'/'+name,{recursive:true});
}
// Use locally hosted editorial fonts for the client sites and CRM. Version the
// changed assets to avoid a mixed cached design on returning mobile visitors.
for(const name of ['studio/public-sites.css','studio/workspace/workspace.css']){
 const path=output+'/'+name,original=await readFile(path,'utf8');
 await writeFile(path,'@import url("/presentation/fonts/manrope/index.css");\n'+(name.includes('public-sites')?'@import url("/presentation/fonts/eb-garamond/index.css");\n':'')+original);
}
const atelierArrow=arrow.replace('class="ui-arrow"','class="atelier-arrow"');
for(const [biz,keys] of [['nails',['index','prenota','explore','offers','bundles']],['salon',['index','prenota','explore','offers','bundles','events','academy','consultation','loyalty','packages']]]){
 for(const page of keys){
  const path=output+'/'+biz+'/'+page+'.html';let html=await readFile(path,'utf8');
  html=html.replace(/<(span|b) aria-hidden="true">\s*↗\s*<\/\1>/g,atelierArrow)
   .replace('href="/studio/public-sites.css"','href="/studio/public-sites.css?v=commercial-stage3-v1"')
   .replace('src="/studio/public-sites.js"','src="/studio/public-sites.js?v=commercial-stage3-v1"')
   .replace(/<meta name="theme-color" content="[^"]*"/,'<meta name="theme-color" content="#F6F3ED"');
  await writeFile(path,html);
 }
}
const workspacePath=output+'/studio/workspace/index.html';
await writeFile(workspacePath,(await readFile(workspacePath,'utf8')).replace('href="workspace.css"','href="workspace.css?v=commercial-stage3-v1"').replace('src="workspace.bundle.js"','src="workspace.bundle.js?v=commercial-stage3-v1"'));
await mkdir(output+'/presentation/media',{recursive:true});
for(const id of ["nails","salon","solo","solo-calendar","solo-cms","solo-promo","team","promo","cms","portal","growth","tools","checkout","chat","calendar","packages","finance","book","academy","events","clients","bundles","mobile-site","services","team-schedule","discounts","loyalty","og-it","og-en","og-ru","og-uk","og-fr","og-de","og-es"])await cp(output+'/studio/images/studio.jpg',output+'/presentation/media/'+id+'.jpg');

await access(output+'/studio/workspace/workspace.bundle.js');
// Verify no generated customer page links point to missing local static files.
for(const name of [...["presentation/platform.html","presentation/individual.html","presentation/business.html","presentation/booking.html","presentation/operations.html","presentation/sales.html","presentation/automation.html","presentation/client.html","presentation/demos.html","presentation/custom.html","presentation/contact.html"],'index.html','studio/index.html','studio/prenota.html','studio/chat.html','studio/workspace/index.html','nails/index.html','nails/prenota.html','salon/index.html','salon/prenota.html','salon/portal.html','salon/explore.html','salon/offers.html','salon/bundles.html','salon/events.html','salon/academy.html','salon/consultation.html','salon/loyalty.html','salon/packages.html','nails/explore.html','nails/offers.html','nails/bundles.html','salon/verify.html']){
 const html=await readFile(output+'/'+name,'utf8');for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
 const value=m[1];if(/^(?:https?:|data:|mailto:|tel:|#)/.test(value))continue;const url=new URL(value,'https://showroom.invalid/'+name);let path=url.pathname;if(path.endsWith('/'))path+='index.html';await access(output+path);
 }
}
const artifactSizes={};for(const path of ['studio/messages.json','studio/workspace/workspace.bundle.js','studio/demo-adapter.js','presentation/presentation.css','studio/public-sites.css']){const body=await readFile(output+'/'+path);artifactSizes[path]={bytes:body.length,gzip:gzipSync(body).length};}await mkdir(output+'/presentation/qa',{recursive:true});await writeFile(output+'/presentation/qa/assets.json',JSON.stringify({revision:'commercial-stage3-v1',localeSizes,artifactSizes,commit:process.env.VERCEL_GIT_COMMIT_SHA||null},null,2));console.log('STAGE3 ASSET SIZES '+JSON.stringify(artifactSizes));console.log('Beauty showroom built: isolated static output');
