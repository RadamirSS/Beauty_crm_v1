// Real browser acceptance for the isolated static showroom. No production data or accounts.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {chromium} from '../scripts/qa/node_modules/playwright/index.mjs';
import {capturePresentation} from './presentation/capture.mjs';
import {localizedRow} from '../site/extra-locales.js';
import {supportedLanguages} from '../site/i18n-core.js';
const root=resolve('showroom-dist'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(u.pathname);let file=resolve(root,'.'+pathname);if(!file.startsWith(root+sep)&&file!==root)throw Error('Forbidden');if((await stat(file)).isDirectory())file=resolve(file,'index.html');const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const messages=JSON.parse(await readFile('site/messages.json','utf8')),localeSource=await readFile('site/workspace/locale.js','utf8'),locale=vm.runInNewContext(localeSource.split('export const languages=')[0]+'\nrows;'),languages=supportedLanguages;
const t=(lang,key)=>messages[key]?.[lang]??key,tr=(lang,key)=>localizedRow(locale[key],lang,key);
const require=createRequire(new URL('../scripts/qa/package.json',import.meta.url));
let launch={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
if(process.env.SHOWROOM_SERVERLESS_CHROMIUM==='1'){const pkg=require('@sparticuz/chromium'),chrome=pkg.default??pkg;launch={headless:true,executablePath:await chrome.executablePath(),args:[...chrome.args.filter(x=>!['--single-process','--no-zygote'].includes(x)),'--no-sandbox','--disable-dev-shm-usage']};}
const browser=await chromium.launch(launch);
const errors=[];let pages=0,flows=0;
try{
 await capturePresentation(browser,origin,root);
 const assets=JSON.parse(await readFile(root+'/studio/images/photo-manifest.json','utf8'));assert.equal(assets.length,9);assert.ok(assets.every(a=>a.origin!=='local-development-fallback'&&/^[a-f0-9]{64}$/.test(a.sha256)),'commercial browser QA must use the specified photos');

 // Cross-device regression: presentation header must leave the viewport,
 // dropdowns must not cover the page after scrolling, and workspace modes
 // must use exactly the same design tokens and hero colors.
 const devices=[
  {name:'small phone',width:320,height:568},
  {name:'iPhone SE',width:375,height:667},
  {name:'iPhone 12 Pro',width:390,height:844},
  {name:'recent iPhone Pro',width:402,height:874},
  {name:'large iPhone',width:428,height:926},
  {name:'recent iPhone Pro Max',width:440,height:956},
  {name:'Android phone',width:360,height:800},
  {name:'Android large',width:412,height:915},
  {name:'phone landscape',width:844,height:390},
  {name:'tablet portrait',width:768,height:1024},
  {name:'tablet landscape',width:1024,height:768},
  {name:'desktop',width:1440,height:900},
  {name:'large desktop',width:1920,height:1080}
 ];
 for(const [i,d] of devices.entries()){
  const viewport={width:d.width,height:d.height},mobile=d.width<600||d.height<500;
  const lang=['en','de','fr','ru','it','uk','es'][i%7];
  const ctx=await browser.newContext({viewport,locale:lang,timezoneId:'Europe/Rome',isMobile:mobile,hasTouch:mobile||d.width<=1024,reducedMotion:'reduce'});
  try{
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   const failures=[];p.on('pageerror',e=>failures.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort());
   const fit=async name=>{const dim=await p.evaluate(()=>({w:document.documentElement.clientWidth,s:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)}));assert.ok(dim.s<=dim.w+3,name+' overflow '+dim.s+'/'+dim.w);pages++;};
   for(const route of ['/','/presentation/business.html']){
    await p.goto(origin+route);await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,lang);await p.evaluate(()=>document.fonts.ready);
    await fit(route);
    // Inspect the actual rendered controls, not just stylesheet declarations.
    const design=await p.evaluate(()=>{
     const visible=e=>e.getClientRects().length>0&&!e.closest('[hidden]');
     const ctas=[...document.querySelectorAll('.btn,.demo-open')].filter(visible);
     const dimensions=ctas.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {h:r.height,radius:s.borderRadius,min:s.minHeight,icon:e.querySelector('svg.ui-arrow')!==null,overflow:e.scrollWidth>e.clientWidth+2}});
     const groups=[...document.querySelectorAll('.hero .actions,.product-body .actions')].filter(visible).map(g=>[...g.querySelectorAll(':scope > .btn')].filter(visible).map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}}));
     const arrows=[...document.querySelectorAll('a span[aria-hidden="true"],button span[aria-hidden="true"]')].filter(e=>/[↗⌄]/.test(e.textContent)).length;
     const featurePreviews=[...document.querySelectorAll('.feature-preview')].filter(visible).map(e=>({w:e.getBoundingClientRect().width,card:e.closest('.feature').getBoundingClientRect().width}));
     return {revision:document.body.dataset.designRevision,dimensions,groups,arrows,featurePreviews,hyphens:getComputedStyle(document.querySelector('main h1')).hyphens,channels:document.querySelectorAll('.network-nodes .channel-icon').length};
    });
    assert.equal(design.revision,'commercial-stage3-v1');
    assert.equal(design.arrows,0,'legacy emoji arrows');
    assert.equal(design.hyphens,'none','heading hyphenation must be disabled');
    assert.ok(design.dimensions.length>0&&design.dimensions.every(x=>x.h>=53&&x.radius==='10px'&&!x.overflow),'CTA geometry '+JSON.stringify(design.dimensions));
    assert.ok(design.dimensions.every(x=>x.icon),'all navigation CTAs need a vector icon');
    for(const group of design.groups)if(group.length===2){assert.ok(Math.abs(group[0].w-group[1].w)<=1&&Math.abs(group[0].h-group[1].h)<=1,'unequal paired CTAs '+JSON.stringify(group));}
    if(route==='/'){
     assert.equal(await p.locator('.hero .actions a').nth(1).getAttribute('href'),'#journey');
     assert.equal(await p.locator('.hero .actions a').nth(1).innerText(),t(lang,'Come funziona'));
     assert.equal(await p.locator('.header-contact').getAttribute('aria-label'),t(lang,'Contatti'));
     assert.ok(await p.locator('.header-contact').isVisible(),'header contacts must be visible');
     const headerFit=await p.locator('.header-inner').evaluate(el=>({w:el.clientWidth,s:el.scrollWidth}));assert.ok(headerFit.s<=headerFit.w+3,'header contact overflow '+JSON.stringify(headerFit));
     const targets=await p.locator('a[href^="/nails/"],a[href^="/salon/"],a[href^="/studio/"],a[href^="/presentation/"]').evaluateAll(es=>es.every(a=>a.target==='_blank'&&a.relList.contains('noopener')&&a.relList.contains('noreferrer')));
     assert.ok(targets,'homepage destinations must open a separate safe tab');
     assert.equal(await p.locator('.hero .actions a[target="_blank"]').count(),0,'in-page controls should stay in current tab');
     assert.equal(design.channels,8,'integration icons');
     assert.equal(design.featurePreviews.length,0,'overview must not contain tiny interface screenshots');
     assert.equal(await p.locator('main img').count(),1,'overview should show only the editorial hero photo');
     assert.equal(await p.locator('.feature .feature-icon').count(),8,'capability icons missing');
     assert.equal(await p.locator('main > section').count(),6,'overview must have six concise sections');
     assert.equal(await p.locator('.nav-index,.card-index,.feature-number,.step-label,.network-core,.ecosystem-center').count(),0,'decorative numbering or repeated brand');
     assert.ok(await p.locator('.step-number').evaluateAll(es=>es.every(e=>getComputedStyle(e).whiteSpace==='nowrap')),'step numbers wrap');
     await p.locator('.hero-photo img').evaluate(async im=>{await im.decode();if(im.naturalWidth<500||!im.currentSrc.includes('editorial-care.jpg'))throw Error('new hero missing')});
     await p.evaluate(()=>window.scrollTo(0,0));await p.waitForFunction(()=>scrollY===0);
    }
    const header=p.locator('.topbar');
    assert.equal(await header.evaluate(el=>getComputedStyle(el).position),'relative','header must be in normal flow');
    await p.locator('.nav-menu summary').click();await p.locator('.nav-menu[open] nav').waitFor();
    const menu=await p.locator('.nav-menu nav').evaluate(el=>({bottom:el.getBoundingClientRect().bottom,right:el.getBoundingClientRect().right,left:el.getBoundingClientRect().left,w:innerWidth,h:innerHeight}));
    assert.ok(menu.left>=-2&&menu.right<=menu.w+2&&menu.bottom<=menu.h+2,'dropdown outside viewport '+JSON.stringify(menu));
    await p.evaluate(()=>window.scrollTo(0,600));
    await p.waitForFunction(()=>document.querySelector('.topbar').getBoundingClientRect().bottom<=0&&document.querySelectorAll('.header-menu[open]').length===0);
    await p.evaluate(()=>window.scrollTo(0,0));await p.waitForFunction(()=>scrollY===0);
    await p.locator('.language-menu summary').click();await p.locator('.language-menu[open] .lang-switch').waitFor();assert.equal(await p.locator('.lang-switch button').count(),7);
    await p.keyboard.press('Escape');await p.locator('.language-menu[open]').waitFor({state:'detached'});
   }
   for(const biz of ['nails','salon']){
    await p.goto(origin+'/'+biz+'/');await p.locator('#atelier-catalog .atelier-service').first().waitFor();await p.evaluate(()=>document.fonts.ready);await fit(biz+' editorial site');
    assert.equal(await p.locator('.atelier-header').evaluate(el=>getComputedStyle(el).position),'relative');
    assert.equal(await p.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--paper').trim().toLowerCase()),'#f6f3ed');
    const head=await p.locator('.atelier-header-inner').evaluate(el=>({w:el.clientWidth,s:el.scrollWidth}));assert.ok(head.s<=head.w+3,'public header overflow '+biz+' '+JSON.stringify(head));
    assert.ok(await p.locator('#atelier-catalog .atelier-btn svg.atelier-arrow').count()>0,'public service CTA icon');
   }
   const styles=[];
   for(const [business,mode] of [['salon','salon'],['nails','solo']]){
    await p.goto(origin+'/studio/workspace/?business='+business+'&mode='+mode+'#overview');
    await p.locator('[data-mode-dashboard="'+mode+'"]').waitFor();await fit(mode+' workspace');
    styles.push(await p.evaluate(()=>{const s=getComputedStyle(document.body),hero=getComputedStyle(document.querySelector('.mode-hero'));return {tokens:['--bg','--surface','--ink','--muted','--line','--accent','--accent-hover','--accent-soft','--radius','--success','--shadow'].map(k=>s.getPropertyValue(k).trim()),hero:hero.backgroundImage,sidebar:getComputedStyle(document.querySelector('#sidebar')).backgroundColor}}));
   }
   assert.deepEqual(styles[0],styles[1],'solo and salon visual theme must match');
   assert.equal(await p.locator('.team-day-panel').count(),0,'solo must not expose team management');
   assert.deepEqual(failures,[]);console.log('DEVICE PASS '+d.name+' '+d.width+'x'+d.height+' '+lang+'; scrolling header, menus and unified CRM');
  }catch(e){errors.push('device '+d.name+' '+lang+': '+e.message)}finally{await ctx.close();}
 }

 for(const [browserLocale,expected] of [['fr-FR','fr'],['de-DE','de'],['es-ES','es'],['pl-PL','en'],['ru-RU','ru'],['it-IT','it'],['uk-UA','uk'],['en-US','en']]){
  const context=await browser.newContext({locale:browserLocale,viewport:{width:390,height:844},timezoneId:'Europe/Rome'});
  try{const p=await context.newPage();p.setDefaultTimeout(15000);const failures=[];p.on('pageerror',e=>failures.push(e.message));await context.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort());await p.goto(origin+'/');await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,expected);assert.equal(await p.locator('.hero h1').innerText(),t(expected,'Meno messaggi da gestire. Più tempo per i tuoi clienti.'));await p.locator('.language-menu summary').click();assert.equal(await p.locator('.lang-switch button').count(),7);await p.locator('.language-menu summary').click();
  if(['fr','de','es'].includes(expected)){for(const k of ['platform','individual','business','booking','operations','sales','automation','client','demos','custom','contact']){await p.goto(origin+'/presentation/'+k+'.html');await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,expected);assert.equal(await p.locator('main h1').count(),1);pages++;}for(const [route,selector] of [['/nails/','#atelier-catalog .atelier-service'],['/salon/','#atelier-catalog .atelier-service'],['/studio/prenota.html','#service-options .booking-service-card'],['/studio/chat.html','.chat-actions button'],['/studio/workspace/?business=salon&mode=salon#overview','[data-mode-dashboard="salon"]'],['/studio/workspace/?business=nails&mode=solo#overview','[data-mode-dashboard="solo"]'],['/studio/workspace/?business=salon&mode=salon#cms','[data-cms-tab="offers"]'],['/salon/portal.html','.growth-shell']]){await p.goto(origin+route);await p.locator(selector).first().waitFor();await p.waitForFunction(l=>document.documentElement.lang===l,expected);pages++;}}
  await p.goto(origin+'/');await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,expected);await p.locator('.language-menu summary').click();const chosen=expected==='fr'?'de':'fr';await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),p.locator('.lang-switch button[lang="'+chosen+'"]').click()]);await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,chosen);await p.goto(origin+'/presentation/business.html');await p.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,chosen);assert.equal(await p.evaluate(()=>localStorage.getItem('beauty-language')),chosen);assert.deepEqual(failures,[]);console.log('LANGUAGE PASS '+browserLocale+' -> '+expected+'; saved override '+chosen);pages+=2;
  }catch(e){errors.push('locale '+browserLocale+': '+e.message)}finally{await context.close();}
 }

 for(const lang of languages)for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,locale:lang==='uk'?'uk-UA':lang,timezoneId:'Europe/Rome',isMobile:viewport.width<500,hasTouch:viewport.width<500});
  try{
   const page=await context.newPage();page.setDefaultTimeout(9000);
   // Commercial editors only enable fields for explicitly chosen publishing languages.
   // Exercise the language selector as a user would; sample bundles initially
   // include only the four base languages, not FR/DE/ES.
   const selectPublishingLanguage=async lang=>{
    const choice=page.locator('input[name=publishLanguages][value="'+lang+'"]');
    await choice.waitFor({state:'visible'});
    if(!await choice.isChecked())await choice.check();
    const name={it:'Italiano',en:'English',ru:'Русский',uk:'Українська',fr:'Français',de:'Deutsch',es:'Español'}[lang];
    const tab=page.locator('.cms-language-tabs').getByRole('button',{name,exact:true});
    await tab.click();
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    assert.ok(await page.locator('input[name=title_'+lang+']').isEnabled());
    assert.ok(await page.locator('input[name=title_'+lang+']').isVisible());
   };
   let label=lang+'/'+viewport.width;
   const check=(condition,message)=>{if(!condition)errors.push(label+': '+message)};
   page.on('pageerror',e=>errors.push(label+': '+e.message));
   page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Workspace render failed'))errors.push(label+': '+m.text())});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(label+': HTTP '+r.status()+' '+r.url())});
   await context.route('**/*',route=>route.request().url().startsWith(origin)||route.request().url().startsWith('data:')?route.continue():route.abort());
   const layout=async name=>{pages++;const v=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),lang:document.documentElement.lang}));check(v.lang===lang,name+' wrong lang '+v.lang);check(v.scroll<=v.w+3,name+' horizontal overflow '+v.scroll+'/'+v.w)};
   const rootReady=async()=>page.waitForFunction(l=>document.documentElement.dataset.showroomReady===l&&document.documentElement.lang===l,lang);
   await page.goto(origin+'/');await page.waitForFunction(()=>!!document.documentElement.dataset.showroomReady);await page.locator('.language-menu summary').click();await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator('.lang-switch button[lang="'+lang+'"]').click()]);await rootReady();check(await page.locator('.language-menu[open]').count()===0,'language menu must close');
   check((await page.locator('.hero h1').innerText())===t(lang,'Meno messaggi da gestire. Più tempo per i tuoi clienti.'),'commercial headline not localized');check(await page.locator('.product-feature .actions a').count()===4,'quick access links missing');check(await page.locator('.demo-card').count()===0,'duplicate catalogue on overview');check(await page.locator('.feature').count()===8,'capabilities missing');check(await page.locator('main img').count()===1,'overview imagery is cluttered');await layout('premium root');
   await page.locator('.nav-menu summary').click();check(await page.locator('.nav-menu nav a').count()===10,'presentation navigation missing');const [platformTab]=await Promise.all([context.waitForEvent('page'),page.locator('.nav-menu nav a').first().click()]);await platformTab.waitForFunction(()=>document.documentElement.dataset.showroomReady);check(await platformTab.locator('body').getAttribute('data-presentation-page')==='platform','dedicated platform tab not loaded');check(await page.locator('body').getAttribute('data-presentation-page')==='home','information tab replaced homepage');await platformTab.close();
   await page.goto(origin+'/presentation/platform.html');await rootReady();await layout('platform information page');check(await page.locator('#compare table tbody tr').count()===10,'configuration comparison missing from detail page');await page.locator('.subhero .link').click();await rootReady();check(await page.locator('body').getAttribute('data-presentation-page')==='home','home navigation failed');
   const [demoTab]=await Promise.all([context.waitForEvent('page'),page.locator('.product-feature .actions a[href="/nails/"]').click()]);
   await demoTab.waitForLoadState('domcontentloaded');await demoTab.locator('#atelier-catalog .atelier-service').first().waitFor();check(new URL(demoTab.url()).pathname==='/nails/','demo tab route mismatch');check(await page.locator('body').getAttribute('data-presentation-page')==='home','opening demo replaced homepage');check(await demoTab.evaluate(()=>window.opener===null),'demo tab opener must be isolated');await demoTab.close();
   await page.locator('[data-journey="3"]').click();check(await page.locator('[data-journey-panel="3"]').isVisible()&&await page.locator('[data-journey-panel="0"]').isHidden(),'journey switch failed');await page.locator('[data-journey-prev]').click();check(await page.locator('[data-journey-panel="2"]').isVisible(),'journey previous failed');await page.locator('[data-integration="4"]').click();check(await page.locator('[data-integration-panel="4"]').isVisible(),'integration selector failed');
   await page.goto(origin+'/presentation/demos.html');await rootReady();check(await page.locator('.demo-card').count()===11,'dedicated catalogue incomplete');check(await page.locator('.demo-card details[open]').count()===0,'descriptions should start collapsed');await page.locator('[data-filter="web"]').click();check(await page.locator('.demo-card:visible').count()===2,'web filter failed');check(await page.locator('[data-extra-heading]').isHidden(),'extra module heading should disappear with website filter');await page.locator('[data-filter="all"]').click();check(await page.locator('.demo-card:visible').count()===11,'all filter failed');check(await page.locator('[data-extra-heading]').isVisible(),'extra module heading missing');check(await page.locator('.demo-card[data-tier="core"]').count()===4,'main product count');check((await page.locator('.demo-card').nth(1).locator('h3').innerText())===t(lang,'Sito del salone'),'product name not localized');await page.locator('.demo-card summary').first().click();check(await page.locator('.demo-card details[open]').count()===1,'description did not expand');await layout('expanded product');await page.locator('.demo-card summary').first().click();
   await page.locator('.demo-card .zoom-image').first().click();await page.locator('#image-dialog[open]').waitFor();check(await page.locator('#dialog-image').evaluate(async im=>{await im.decode();return im.naturalWidth>=1000}),'actual preview unavailable');await page.keyboard.press('Escape');check(await page.locator('#image-dialog[open]').count()===0,'image dialog did not close');
   for(const k of ['individual','business','booking','operations','sales','automation','client','demos','custom','contact']){await page.goto(origin+'/presentation/'+k+'.html');await rootReady();check(await page.locator('body').getAttribute('data-presentation-page')===k,'wrong presentation page '+k);check(await page.locator('main h1').count()===1,'missing page heading '+k);check(await page.locator('body').getAttribute('data-design-revision')==='commercial-stage3-v1','design revision missing '+k);check(await page.locator('a span[aria-hidden="true"]').evaluateAll(es=>es.every(e=>!/[↗⌄]/.test(e.textContent))),'legacy arrow '+k);await layout('presentation '+k)}
   await page.goto(origin+'/');await rootReady();check(await page.locator('.hero-photo img').getAttribute('src')==='/studio/images/editorial-care.jpg','editorial hero missing');
   await page.goto(origin+'/studio/');await page.locator('#catalog .service-card').first().waitFor();check((await page.locator('#catalog h3').first().innerText())===t(lang,'Extension ciglia classiche'),'site catalog language');await layout('studio');
   await page.goto(origin+'/presentation/individual.html');await rootReady();check(await page.locator('main a[href*="business=salon"]').count()===0,'individual links must not open salon workspace');
   await page.goto(origin+'/presentation/contact.html');await rootReady();await page.locator('#sample-request').click();check((await page.locator('#request').inputValue())===t(lang,"Vorrei una presentazione di Beauty CRM per la mia attività. Mi interessa semplificare le prenotazioni e la gestione dei clienti."),'sample request localization');const contacts=await page.evaluate(async()=> (await import('/presentation/sales-contact.js')).default);check(await page.locator('#contact-unconfigured').isVisible()===!(contacts.email||contacts.whatsapp),'missing sales contact disclosure');check(await page.locator('#contact-email').isVisible()===!!contacts.email&&await page.locator('#contact-whatsapp').isVisible()===!!contacts.whatsapp,'approved contact visibility');if(contacts.email)check((await page.locator('#contact-email').getAttribute('href')).startsWith('mailto:'+contacts.email+'?'),'email link invalid');if(contacts.whatsapp)check((await page.locator('#contact-whatsapp').getAttribute('href')).startsWith('https://wa.me/'+contacts.whatsapp+'?text='),'WhatsApp link invalid');await page.locator('#request').fill('My own inquiry');await page.locator('#sample-request').click();check((await page.locator('#request').inputValue())==='My own inquiry','sample must not overwrite inquiry');await layout('contact request');
   await page.goto(origin+'/presentation/automation.html');await rootReady();for(const [id,value] of [['bookings','10'],['minutes','6'],['days','20'],['share','50']])await page.locator('#calc-'+id).fill(value);check((await page.locator('#calc-result').textContent())===new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(10),'savings estimate incorrect');await page.locator('#calc-share').fill('0');check((await page.locator('#calc-result').textContent())===new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(0),'zero share must return zero');await layout('savings calculator');await page.goto(origin+'/studio/prenota.html');await page.locator('#service-options .booking-service-card').first().waitFor();await page.locator('#slot-picker .slot-button').first().waitFor();check((await page.locator('#service-options .booking-service-card strong').first().innerText())===t(lang,'Extension ciglia classiche'),'booking catalog language');await layout('booking');
   const chosen=(await page.locator('#slot-picker .slot-button').first().innerText()).slice(0,5);await page.locator('#slot-picker .slot-button').first().click();assert.equal(await page.locator('#time').inputValue(),chosen,'selected time missing from form');await page.locator('#name').fill('Test Client');await page.locator('#phone').fill('+39000000000');await page.locator('#email').fill('test@example.invalid');await page.locator('#submit').click();try{await page.locator('#result').waitFor({state:'visible'})}catch(e){throw Error('Booking not confirmed: '+await page.locator('#status').innerText()+' / '+e.message)};check((await page.locator('#result-text').innerText()).includes(t(lang,'Extension ciglia classiche')),'confirmation language');const record=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('beauty-booking')));check(!!record?.id,'booking confirmation did not persist');flows++;
   await page.goto(origin+'/studio/chat.html');await page.locator('.chat-actions button').first().waitFor();await page.locator('#phone').fill('+39000000001');await page.locator('.chat-actions button').first().click();await page.waitForFunction(x=>document.querySelector('#chat')?.textContent.includes(x),t(lang,'Scegli il trattamento (DEMO).'));await layout('chat');await page.locator('#reset').click();check(await page.locator('.chat-actions button').count()===4,'chat reset must restore initial choices');
   await page.goto(origin+'/studio/workspace/?mode=salon#overview');await page.locator('#main h1').waitFor();check((await page.locator('#main h1').innerText())===tr(lang,'overview'),'CRM overview language');await page.locator('[data-mode-dashboard="salon"]').waitFor();check(await page.locator('body').getAttribute('data-workspace-mode')==='salon','salon theme not set');check(await page.locator('.team-day-row').count()===3,'salon overview team missing');check(await page.locator('.stage2-capacity').count()===3,'team capacity missing');await layout('workspace salon');
   await page.locator('.team-day-row').nth(1).click();await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'calendar'));await page.locator('.calendar-filters select').first().waitFor();check(await page.locator('.calendar-filters select').first().inputValue()==='2','team calendar drill-down did not select staff');await layout('team calendar drill-down');
   const found=await page.evaluate(async id=>(await (await fetch('/studio/api/workspace/snapshot')).json()).appointments.some(a=>a.id===id),record.id);check(found,'website booking not visible in workspace');
   for(const route of ['calendar','clients','services','team','waitlist','messages','website','automation','finance','inventory','packages','analytics','integrations','chatgpt','settings']){
    label=lang+'/'+viewport.width+'/'+route;await page.evaluate(x=>location.hash=x,route);await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,route));await layout(route);
    if(route==='services'){const expected=t(lang,'Extension ciglia classiche');check((await page.locator('#main').innerText()).includes(expected),'service card locale');}
    if(route==='integrations')await page.getByText('WhatsApp',{exact:true}).first().waitFor();
   }
   label=lang+'/'+viewport.width;await page.goto(origin+'/studio/workspace/?mode=solo#overview');await page.locator('[data-mode-dashboard="solo"]').waitFor();check(await page.locator('body').getAttribute('data-workspace-mode')==='solo','solo theme missing');check(await page.locator('.individual-metrics .stat').count()===4,'solo overview should have four metrics');check(await page.locator('.stage2-attention .attention-item').count()===4,'daily attention missing');check(await page.locator('.team-day-panel').count()===0,'solo overview shows team management');check(await page.locator('.nav-advanced').getAttribute('open')===null,'solo extra navigation should start collapsed');check(await page.locator('.nav-advanced a[href="#inventory"]').count()===1,'optional tools removed instead of grouped');await layout('workspace solo overview');
   await page.goto(origin+'/studio/workspace/#calendar');await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'calendar'));check(await page.locator('.calendar-filters select').count()===0,'solo calendar filters not simplified');await page.locator('.calendar-filters button').first().click();await page.locator('.calendar-filters select').waitFor();await layout('workspace solo calendar');
   await page.goto(origin+'/studio/workspace/#settings');await page.locator('.mode-option').nth(1).waitFor();await page.locator('.mode-option').nth(1).click();await page.locator('.settings-content .actions button').first().click();await page.waitForFunction(()=>document.body.dataset.workspaceMode==='salon');await page.evaluate(()=>location.hash='overview');await page.locator('[data-mode-dashboard="salon"]').waitFor();check(await page.evaluate(async id=>(await (await fetch('/studio/api/workspace/snapshot')).json()).appointments.some(a=>a.id===id),record.id),'mode switch lost existing booking');await layout('mode switched in settings');
   await page.goto(origin+'/studio/workspace/?mode=solo#team');await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'workingSetup'));await layout('workspace solo');check(await page.locator('.team-card').count()===1,'solo shows more than one staff card');
   for(const biz of ['nails','salon']){
    label=lang+'/'+viewport.width+'/'+biz;await page.goto(origin+'/'+biz+'/');await page.locator('#atelier-catalog .atelier-service').first().waitFor();
    check(await page.locator('.compact-language').inputValue()===lang,'compact language selector missing');const first=biz==='nails'?'Manicure essenziale':'Taglio e piega';
    check((await page.locator('#atelier-catalog h3').first().innerText())===t(lang,first),'new catalog first service untranslated');check(await page.locator('#atelier-catalog .atelier-service').count()===(biz==='nails'?6:8),'wrong catalog size');
    check(await page.locator('.atelier-header .atelier-logo').count()===1,'header branding missing');
    const header=await page.locator('.atelier-header-inner').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));check(header.scroll<=header.width+2,'header overflow');
    const heroSelector=biz==='nails'?'.nail-hero-visual>img':'.salon-hero>img';const hero=page.locator(heroSelector);
    // CMS and catalog initialize independently. Require a fully decoded, nontrivial image after refresh.
    await page.waitForFunction(selector=>{const im=document.querySelector(selector);return im?.complete&&im.naturalWidth>100&&im.naturalHeight>100},heroSelector);
    const decoded=await hero.evaluate(async img=>{await img.decode();return {w:img.naturalWidth,h:img.naturalHeight,complete:img.complete,src:img.currentSrc}});
    check(decoded.complete&&decoded.w>100&&decoded.h>100,'hero photo failed '+JSON.stringify(decoded));
    check(await page.locator('.atelier-header').evaluate(el=>getComputedStyle(el).position)==='relative','public header must scroll');check(await page.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--paper').trim().toLowerCase())==='#f6f3ed','public premium palette missing');check(await page.locator('#atelier-catalog .atelier-btn svg.atelier-arrow').count()>0,'public service buttons lack vector icons');
    await layout(biz+' site');
    if(viewport.width<500){await page.locator('#atelier-menu').click();check(await page.locator('#atelier-nav').isVisible(),'mobile menu did not open');await page.locator('#atelier-nav a[href^="#"]:visible').first().click();check(await page.locator('#atelier-menu').getAttribute('aria-expanded')==='false','mobile menu not closed');}
    await page.locator('#catalog-filters button').nth(1).click();check(await page.locator('#atelier-catalog .atelier-service').count()<(biz==='nails'?6:8),'category filter ineffective');await page.locator('#catalog-filters button').first().click();await page.locator('#catalog-search').fill('zzzz123');check(await page.locator('#atelier-catalog .atelier-service').count()===0,'search did not filter');await page.locator('#catalog-search').fill('');
    if(biz==='nails'){await page.locator('.gallery-tile').first().click();await page.locator('#gallery-dialog[open]').waitFor();await page.locator('#gallery-next').click();check((await page.locator('#gallery-caption').innerText())===t(lang,'Colore e precisione'),'gallery next not localized');await page.keyboard.press('Escape');check(await page.locator('#gallery-dialog[open]').count()===0,'gallery close failed');}
    else{check(await page.locator('.atelier-team-card').count()===4,'salon team missing');check(await page.locator('#atelier-offers .atelier-service').count()===2,'salon offers missing');await page.locator('#open-gift').click();await page.locator('#gift-dialog[open]').waitFor();await page.locator('.gift-values label').nth(2).click();await page.locator('input[name="recipient"]').fill('Demo Recipient');await page.locator('input[name="email"]').fill('demo@example.invalid');await page.locator('textarea[name="message"]').fill('Demo gift');await page.locator('#gift-form button[type=submit]').click();await page.locator('#gift-result').waitFor({state:'visible'});check((await page.locator('#gift-reference').innerText()).startsWith('AURA-'),'gift reference missing');check(await page.evaluate(async()=>{const s=await(await fetch('/studio/api/workspace/snapshot')).json();return s.giftRequests.some(g=>g.amount===150&&g.status==='requested')}),'gift request not persisted');await page.locator('#gift-dialog [data-close]').click();await page.goto(origin+'/salon/prenota.html?service=3&provider=4');await page.locator('#provider-visible').waitFor();check(await page.locator('#provider-visible').inputValue()==='4','staff-specific booking deep link lost');check(await page.locator('#provider-visible option').count()===2,'salon specialist selector missing');await layout('salon provider choice');await page.goto(origin+'/salon/');await page.locator('#atelier-catalog .atelier-service').first().waitFor();}
    const serviceId=biz==='nails'?2:7;const expected=biz==='nails'?'Manicure semipermanente':'Rituale capelli';await page.locator('#atelier-catalog [data-service-id="'+serviceId+'"] a').click();
    await page.locator('#slot-picker .slot-button').first().waitFor();check(await page.locator('#service').inputValue()===String(serviceId),'service deep link lost');check((await page.locator('#summary-service').innerText())===t(lang,expected),'booking summary untranslated');check((await page.locator('.booking-intro h1').innerText())===t(lang,"Prenota il tuo prossimo trattamento."),'booking headline untranslated');check((await page.locator('#mobile-summary-service').textContent())===t(lang,expected),'mobile selection summary missing');check(await page.locator('#provider-step').isHidden(),'single assigned specialist should not require redundant selection');await layout(biz+' booking');
    const slot=page.locator('#slot-picker .slot-button').first(),chosen=(await slot.innerText()).slice(0,5);await slot.click();check(await page.locator('#time').inputValue()===chosen,'new website selected time not stored');await page.locator('#name').fill('Demo '+biz);await page.locator('#phone').fill(biz==='nails'?'+39000000002':'+39000000003');await page.locator('#email').fill('demo@example.invalid');await page.locator('#submit').click();await page.locator('#result').waitFor({state:'visible'});const booked=await page.evaluate(b=>JSON.parse(sessionStorage.getItem('beauty-booking-'+b)),biz);check(booked?.serviceId===serviceId,'wrong booked service');flows++;
    await page.goto(origin+'/studio/workspace/?business='+biz+'&mode='+(biz==='nails'?'solo':'salon')+'#overview');await page.locator('[data-mode-dashboard="'+(biz==='nails'?'solo':'salon')+'"]').waitFor();check(await page.evaluate(async b=>{const s=await(await fetch('/studio/api/workspace/snapshot')).json();return s.business.id===b.business&&s.appointments.some(a=>a.id===b.id&&a.serviceId===b.serviceId&&a.customer===b.customer)},{...booked,business:biz}),'new website appointment missing in matching CRM');await layout(biz+' linked workspace');
   }
   label=lang+'/'+viewport.width+'/client portal';await page.goto(origin+'/salon/portal.html');await page.locator('.growth-shell').waitFor();
   const tab=async k=>{await page.locator('[data-growth-tab="'+k+'"]').click();await layout('growth '+k)};
   check((await page.locator('.growth-top h1').innerText())===t(lang,'Area personale'),'portal title language');await layout('portal overview');
   await tab('journeys');check(await page.locator('progress').count()===1,'portal treatment plan missing');
   await tab('leads');await page.locator('select[name=category]').selectOption('face');await page.locator('textarea[name=goal]').fill('Demo consultation request');await page.locator('.growth-form button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('.growth-status')?.textContent.length>0);
   await tab('events');await page.locator('.growth-list .growth-button').first().click();await page.waitForFunction(()=>document.querySelector('.growth-list')?.textContent.includes('EV-'));check(await page.locator('.growth-list button.growth-button').count()===0,'duplicate event registration still offered');
   check(await page.locator('.demo-qr').count()===1,'event QR missing');const ticketHref=await page.locator('.growth-qr a').first().getAttribute('href');const ticketPage=await context.newPage();await ticketPage.goto(ticketHref);await ticketPage.locator('#verify-main h2').waitFor();check((await ticketPage.locator('#verify-main').innerText()).includes('EV-'),'event verification did not find ticket');await ticketPage.close();
   await tab('academy');await page.locator('.growth-list .growth-button').first().click();await page.locator('.growth-lessons').waitFor();await page.locator('.growth-lessons .growth-button').first().click();await page.waitForFunction(()=>document.querySelector('.growth-lessons')?.textContent.includes('1/3'));
   await tab('loyalty');
   label=lang+'/'+viewport.width+'/growth CRM';await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#experience');await page.locator('.growth-shell').waitFor();check((await page.locator('.growth-top h1').innerText())===t(lang,'Sviluppo clienti'),'growth title language');await layout('growth overview');
   await tab('leads');await page.getByText('Demo consultation request',{exact:false}).first().waitFor();await page.locator('select[name=status]').first().selectOption('booked');await page.locator('.growth-form button[type=submit]').first().click();await page.waitForFunction(async()=>{const s=await(await fetch('/studio/api/workspace/growth')).json();return s.leads.some(x=>x.status==='booked')});
   await tab('gifts');await page.locator('input[name=expiry]').first().fill('2099-12-31');await page.locator('.growth-form button[type=submit]').first().click();await page.locator('input[name=amount]').first().waitFor();await page.locator('input[name=amount]').first().fill('50');await page.locator('.growth-form button[type=submit]').first().click();await page.waitForFunction(async()=>{const s=await(await fetch('/studio/api/workspace/growth')).json();return s.gifts.some(x=>x.balanceCents===10000)});
   for(const k of ['journeys','loyalty','events','academy','content','followup','privacy'])await tab(k);
   label=lang+'/'+viewport.width+'/CMS';await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#cms');await page.locator('[data-cms-tab="offers"]').waitFor();await layout('CMS homepage');await page.locator('[data-cms-tab="offers"]').click();await page.locator('.growth-card .growth-button').nth(0).click();await page.locator('.cms-language-selector').waitFor();
   const promoTitle='CMS-'+lang+'-'+viewport.width;await selectPublishingLanguage(lang);await page.locator('input[name=title_'+lang+']').fill(promoTitle);
   await page.locator('select[name=serviceId]').selectOption('3');await page.locator('input[name=price]').fill('29');await page.locator('input[name=published]').check();await layout('CMS offer editor');
   const publicPage=await context.newPage();publicPage.setDefaultTimeout(9000);await publicPage.goto(origin+'/salon/offers.html');await publicPage.locator('.cms-public-card').first().waitFor();
   await page.locator('.cms-form button[type=submit]').click();await page.getByText(promoTitle,{exact:true}).waitFor();await publicPage.getByRole('heading',{name:promoTitle,exact:true}).waitFor();
   check(await publicPage.evaluate(async()=>{const r=await(await fetch('/studio/api/catalog')).json();return r.find(s=>s.id===3).providers.every(p=>p.price===29)}),'public promo price not synchronized');
   await publicPage.close();await page.locator('.cms-record').first().locator('button').first().click();await page.locator('input[name=published]').uncheck();await page.locator('.cms-form button[type=submit]').click();await page.waitForFunction(async()=>!(await(await fetch('/studio/api/workspace/cms')).json()).offers.some(x=>x.published));
   await page.goto(origin+'/salon/explore.html');await page.locator('.cms-public-card').first().waitFor();await layout('salon directory');
   for(const k of ['offers','events','academy','consultation','loyalty','packages']){await page.goto(origin+'/salon/'+k+'.html');await page.locator('.cms-page-head h1').waitFor();await layout('public '+k);}
   label=lang+'/'+viewport.width+'/demo operations';await page.goto(origin+'/salon/portal.html?tab=checkout');await page.locator('[data-growth-tab="checkout"][aria-pressed=true]').waitFor();await layout('checkout');
   await page.locator('.growth-card').first().locator('button').first().click();await page.waitForFunction(async()=>{const p=await(await fetch('/studio/api/experience?customerId=1')).json();return p.demo.payments.some(x=>x.status==='paid_demo')});
   await tab('webinars');await page.locator('.growth-card .growth-list button').first().click();await page.waitForFunction(async()=>{const p=await(await fetch('/studio/api/experience?customerId=1')).json();return p.demo.seats.length===1});await page.getByRole('button',{name:localizedRow(['Entra nella sala','Join room','Войти в комнату','Увійти до кімнати'],lang),exact:true}).click();await page.locator('.growth-certificate').waitFor();
   await tab('assistant');await page.locator('textarea[name=question]').fill('Demo handoff question');await page.locator('textarea[name=question]').locator('xpath=ancestor::form').locator('button[type=submit]').click();await page.getByText('Demo handoff question',{exact:true}).waitFor();
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon&tab=demoLab#experience');await page.locator('[data-growth-tab="demoLab"][aria-pressed=true]').waitFor();await layout('demo operations');await page.getByText('Demo handoff question',{exact:false}).first().waitFor();
   check(await page.evaluate(async()=>{const s=await(await fetch('/studio/api/workspace/growth')).json();return s.demo.payments.some(x=>x.status==='paid_demo')&&s.demo.webinarSeats.some(x=>x.joined)&&s.demo.handoffs.some(x=>x.question==='Demo handoff question')}),'demo workflow records missing');
   label=lang+'/'+viewport.width+'/sales navigation';
   check(await page.locator('.showroom-banner').count()===0,'obstructive banner remains');
   for(const k of ['promotions','discounts','bundles','demo-tools'])check(await page.locator('#nav a[href="#'+k+'"]').count()===1,'missing visible CRM navigation '+k);
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#discounts');await page.locator('[data-cms-tab="discounts"][aria-pressed=true]').waitFor();await layout('discounts');await page.locator('.growth-card .growth-button').last().click();await page.locator('.cms-language-selector').waitFor();await page.locator('select[name=serviceId]').selectOption('3');await page.locator('input[name=value]').fill('20');await page.locator('.cms-form button[type=submit]').click();await page.waitForFunction(async()=>{const p=await(await fetch('/studio/api/catalog')).json();return p.find(x=>x.id===3).providers.every(x=>x.price===36)});
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#bundles');await page.locator('[data-cms-tab="bundles"][aria-pressed=true]').waitFor();await layout('service combinations');await page.locator('.growth-card .growth-button').last().click();await page.locator('.cms-language-selector').waitFor();await selectPublishingLanguage(lang);await page.locator('input[name=title_'+lang+']').fill('Celebration-'+lang+'-'+viewport.width);for(const cb of await page.locator('input[name=componentIds]').all())await cb.uncheck();await page.locator('input[name=componentIds][value="3"]').check();await page.locator('input[name=componentIds][value="4"]').check();await page.locator('input[name=price]').fill('70');check((await page.locator('.cms-bundle-preview').innerText()).includes('130'),'bundle duration preview incorrect');await layout('bundle editor');await page.locator('.cms-form button[type=submit]').click();await page.getByText('Celebration-'+lang+'-'+viewport.width,{exact:true}).waitFor();
   await page.goto(origin+'/salon/bundles.html');await page.getByRole('heading',{name:'Celebration-'+lang+'-'+viewport.width,exact:true}).waitFor();await layout('public combinations');check(await page.locator('.showroom-banner').count()===0,'public banner remains');
   const combo=await page.evaluate(async l=>{const cat=await(await fetch('/studio/api/catalog')).json();return cat.find(x=>x.translations?.[l]?.name?.startsWith('Celebration-')||x.name.startsWith('Celebration-'))},lang);check(combo?.duration===130&&combo.providers.every(p=>p.price===70),'public combination wrong duration or price');
   await page.goto(origin+'/studio/workspace/?business=nails&mode=solo#promotions');await page.locator('[data-cms-tab="offers"][aria-pressed=true]').waitFor();for(const k of ['promotions','discounts','bundles'])check(await page.locator('#nav a[href="#'+k+'"]').count()===1,'solo sales navigation missing '+k);await layout('solo sales');
   label=lang+'/'+viewport.width+'/live business operations';
   // Verify the exact customer workflow in separate, already open tabs.
   await page.goto(origin+'/studio/workspace/?business=nails&mode=solo#services');await page.locator('.catalog-grid .service-card').first().waitFor();
   const site=await context.newPage();await site.goto(origin+'/nails/');await site.locator('#atelier-catalog .atelier-service').first().waitFor();
   const name='New service '+lang+' '+viewport.width;
   await page.evaluate(async name=>{const r=await fetch('/studio/api/workspace/service-save',{method:'POST',body:JSON.stringify({name,category:'Mani',description:'Care and color',duration:45,price:39,providerIds:[1]})});if(!r.ok)throw Error('service creation failed');},name);
   await site.getByRole('heading',{name,exact:true}).waitFor();await site.getByRole('heading',{name,exact:true}).locator('xpath=ancestor::article').locator('a').first().click();await site.locator('#slot-picker .slot-button').first().waitFor();
   await page.goto(origin+'/studio/workspace/?business=nails&mode=solo#calendar');await page.locator('#main').waitFor();
   await site.locator('#slot-picker .slot-button').first().click();await site.locator('#name').fill('Nina Rossi');await site.locator('#phone').fill('+39000000007');await site.locator('#email').fill('nina@example.invalid');await site.locator('#submit').click();await site.locator('#result').waitFor({state:'visible'});
   const booked=await site.evaluate(()=>JSON.parse(sessionStorage.getItem('beauty-booking-nails')));
   check(await page.evaluate(async id=>(await(await fetch('/studio/api/workspace/snapshot')).json()).appointments.some(a=>a.id===id),booked.id),'new service booking missing in CRM');await site.close();
   await page.goto(origin+'/studio/workspace/?business=nails&mode=solo#integrations');await page.getByText('WhatsApp',{exact:true}).waitFor();await layout('sandbox integrations');
   await page.goto(origin+'/');await rootReady();await page.locator('.product-feature').first().waitFor();check(await page.locator('.hero-visual').count()===1&&await page.locator('.product-feature').count()===2,'premium presentation missing after operations');await layout('clean platform overview');
   label=lang+'/'+viewport.width+'/packages and assistant';
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#packages');await page.locator('#setup-assistant-button').waitFor();
   await page.locator('#setup-assistant-button').click();await page.locator('#modal [data-scenario="package"][aria-pressed=true]').waitFor();await page.locator('#modal textarea').first().fill('Configure opening hours');await page.locator('.assistant-input-actions button').last().click();check(await page.evaluate(()=>localStorage.getItem('beauty-assistant-request-salon-packages'))==='Configure opening hours','assistant draft not saved');
   await page.locator('#modal [data-scenario="price"]').click();
   const basePrice=await page.locator('#modal .assistant-field input[type=number]').first().inputValue();const changedPrice=Number(basePrice)+1;
   await page.locator('#modal .assistant-field input[type=number]').first().fill(String(changedPrice));
   const serviceId=Number(await page.locator('#modal .assistant-fields select').first().inputValue());
   await page.locator('#modal [data-assistant-preview]').click();await page.locator('#modal [data-assistant-apply]').waitFor();
   check(await page.evaluate(async ({id,base})=>(await(await fetch('/studio/api/workspace/snapshot')).json()).services.find(s=>s.id===id).price===Number(base),{id:serviceId,base:basePrice}),'assistant preview mutated service');
   await page.locator('#modal [data-assistant-apply]').click();await page.locator('.assistant-success').waitFor();
   check(await page.evaluate(async ({id,price})=>(await(await fetch('/studio/api/workspace/snapshot')).json()).services.find(s=>s.id===id).price===price,{id:serviceId,price:changedPrice}),'assistant failed to apply price');
   await page.locator('#close').click();await page.locator('.pagehead .actions button').first().waitFor();
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#chatgpt');await page.locator('.personal-chatgpt-hero').waitFor();check(await page.locator('.cg-steps li').count()===4,'personal ChatGPT setup instructions missing');
   await page.locator('#nav a[href="#cms"] svg').first().waitFor({state:'attached'});check(await page.locator('#nav a[href="#cms"] svg path').getAttribute('d')!=='M5 12h.1 M12 12h.1 M19 12h.1','CMS icon fallback');
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#packages');await page.locator('.pagehead .actions button').first().waitFor();
   await page.locator('.pagehead .actions button').first().click();await page.locator('#modal input[type=text]').first().fill('Package '+lang+' '+viewport.width);await page.locator('#modal select').first().selectOption('3');await page.locator('#save').click();await page.getByRole('heading',{name:'Package '+lang+' '+viewport.width,exact:true}).waitFor();await layout('package catalog');check(await page.locator('.stage2-package-metrics .metric').count()===3,'membership summary missing');await page.locator('.stage2-package-tools select').selectOption('archiveOnly');check(await page.getByRole('heading',{name:'Package '+lang+' '+viewport.width,exact:true}).count()===0,'archive filter failed');await page.locator('.stage2-package-tools select').selectOption('all');await page.getByRole('heading',{name:'Package '+lang+' '+viewport.width,exact:true}).waitFor();
   await page.locator('.segmented button').nth(1).click();await layout('client memberships');check(await page.locator('.stage2-package-tools select option[value="paused"]').count()===1,'member filter missing');
   await page.goto(origin+'/studio/workspace/?business=salon&mode=salon#bundles');await page.locator('[data-cms-tab="bundles"][aria-pressed=true]').waitFor();await page.locator('.growth-card .growth-button').last().click();await page.locator('select[name=mode]').selectOption('parallel');for(const cb of await page.locator('input[name=componentIds]').all())await cb.uncheck();await page.locator('input[name=componentIds][value="1"]').check();await page.locator('input[name=componentIds][value="3"]').check();await selectPublishingLanguage(lang);await page.locator('input[name=title_'+lang+']').fill('Parallel '+lang+' '+viewport.width);await page.locator('input[name=price]').fill('90');check((await page.locator('.cms-bundle-preview').innerText()).includes('65'),'parallel duration preview');check(await page.locator('.stage2-bundle-row').count()===2,'bundle duration visualization missing');await page.locator('.cms-form button[type=submit]').click();await page.getByText('Parallel '+lang+' '+viewport.width,{exact:true}).waitFor();await layout('parallel package');
   console.log('BROWSER PASS '+lang+' '+viewport.width+'px (websites, booking, CRM, sales, memberships and team combinations)');
  }catch(e){errors.push(lang+'/'+viewport.width+': '+e.message)}finally{await context.close()}
 }
 // Named-business fixture and reset check in a dedicated isolated context.
 const resetContext=await browser.newContext({locale:'en',viewport:{width:390,height:844},timezoneId:'Europe/Rome'});
 try{
  const a=await resetContext.newPage(),b=await resetContext.newPage();
  await a.goto(origin+'/studio/workspace/?business=nails&mode=solo&lang=en#overview');await a.locator('[data-mode-dashboard="solo"]').waitFor();
  await b.goto(origin+'/studio/workspace/?business=salon&mode=salon#overview');await b.locator('[data-mode-dashboard="salon"]').waitFor();
  for(const p of [a,b]){const data=await p.evaluate(async()=>await(await fetch('/studio/api/workspace/snapshot')).json());assert.equal(data.customers.length,32);assert.ok(data.browserFixtureVersion===2);assert.ok(data.advanced.ledger.length>0);assert.equal(data.advanced.ledger.reduce((n,x)=>n+x.amount,0),await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('beauty-showroom-v2-'+window.__BEAUTY_BUSINESS__));return s.appointments.reduce((n,x)=>n+x.paidCents,0)}));}
  await a.evaluate(async()=>{await fetch('/studio/api/workspace/customer-create',{method:'POST',body:JSON.stringify({firstName:'ResetMarker',lastName:'Demo'})});sessionStorage.setItem('beauty-booking-nails','{"id":999}');localStorage.setItem('unrelated-stage2-test','keep');});
  await b.goto(origin+'/presentation/contact.html');await b.waitForFunction(()=>!!document.documentElement.dataset.showroomReady);
  b.once('dialog',dialog=>dialog.accept());await Promise.all([a.waitForNavigation({waitUntil:'domcontentloaded'}),b.locator('#reset-demo').click()]);await a.locator('[data-mode-dashboard="solo"]').waitFor();
  const after=await a.evaluate(async()=>({snapshot:await(await fetch('/studio/api/workspace/snapshot')).json(),session:sessionStorage.getItem('beauty-booking-nails'),lang:localStorage.getItem('beauty-language'),other:localStorage.getItem('unrelated-stage2-test')}));
  assert.equal(after.snapshot.customers.length,32);assert.ok(!after.snapshot.customers.some(c=>c.firstName==='ResetMarker'));assert.equal(after.session,null);assert.equal(after.lang,'en');assert.equal(after.other,'keep');pages+=2;console.log('STAGE2 RESET PASS browser fixtures, isolated business and session cleanup');
 }catch(e){errors.push('stage2 reset: '+e.message)}finally{await resetContext.close();}
 console.log('BROWSER AUDIT: '+pages+' page/viewport checks, '+flows+' completed bookings, '+errors.length+' errors');
 for(const e of errors)console.error('BROWSER AUDIT ERROR '+e);
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
