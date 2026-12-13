// Real browser acceptance for the isolated static showroom. No production data or accounts.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {chromium} from '../scripts/qa/node_modules/playwright/index.mjs';
const root=resolve('showroom-dist'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(u.pathname);let file=resolve(root,'.'+pathname);if(!file.startsWith(root+sep)&&file!==root)throw Error('Forbidden');if((await stat(file)).isDirectory())file=resolve(file,'index.html');const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const messages=JSON.parse(await readFile('site/messages.json','utf8')),localeSource=await readFile('site/workspace/locale.js','utf8'),locale=vm.runInNewContext(localeSource.split('export const languages=')[0]+'\nrows;'),languages=['it','en','ru','uk'];
const t=(lang,key)=>messages[key]?.[lang]??key,tr=(lang,key)=>locale[key]?.[languages.indexOf(lang)]??key;
const require=createRequire(new URL('../scripts/qa/package.json',import.meta.url));
let launch={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
if(process.env.SHOWROOM_SERVERLESS_CHROMIUM==='1'){const pkg=require('@sparticuz/chromium'),chrome=pkg.default??pkg;launch={headless:true,executablePath:await chrome.executablePath(),args:[...chrome.args.filter(x=>!['--single-process','--no-zygote'].includes(x)),'--no-sandbox','--disable-dev-shm-usage']};}
const browser=await chromium.launch(launch);
const errors=[];let pages=0,flows=0;
try{
 for(const lang of languages)for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,locale:lang==='uk'?'uk-UA':lang,timeZoneId:'Europe/Rome',isMobile:viewport.width<500,hasTouch:viewport.width<500});
  try{
   const page=await context.newPage();page.setDefaultTimeout(9000);
   let label=lang+'/'+viewport.width;
   const check=(condition,message)=>{if(!condition)errors.push(label+': '+message)};
   page.on('pageerror',e=>errors.push(label+': '+e.message));
   page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Workspace render failed'))errors.push(label+': '+m.text())});
   page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(label+': HTTP '+r.status()+' '+r.url())});
   await context.route('**/*',route=>route.request().url().startsWith(origin)||route.request().url().startsWith('data:')?route.continue():route.abort());
   const layout=async name=>{pages++;const v=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),lang:document.documentElement.lang}));check(v.lang===lang,name+' wrong lang '+v.lang);check(v.scroll<=v.w+3,name+' horizontal overflow '+v.scroll+'/'+v.w)};
   await page.goto(origin+'/');await page.locator('.lang-switch button[lang="'+lang+'"]').click();await page.waitForFunction(l=>document.documentElement.lang===l,lang);await page.locator('.lang-switch button[aria-pressed="true"][lang="'+lang+'"]').waitFor();check((await page.locator('.demo-card').nth(1).locator('h3').innerText())===t(lang,'Prenotazione online'),'demo center heading not localized');await layout('root');
   await page.locator('.demo-card').first().click();await page.locator('#catalog .service-card').first().waitFor();check((await page.locator('#catalog h3').first().innerText())===t(lang,'Extension ciglia classiche'),'site catalog language');await layout('studio');
   await page.goto(origin+'/studio/prenota.html');await page.locator('#service-options .booking-service-card').first().waitFor();await page.locator('#slot-picker .slot-button').first().waitFor();check((await page.locator('#service-options .booking-service-card strong').first().innerText())===t(lang,'Extension ciglia classiche'),'booking catalog language');await layout('booking');
   const chosen=(await page.locator('#slot-picker .slot-button').first().innerText()).slice(0,5);await page.locator('#slot-picker .slot-button').first().click();assert.equal(await page.locator('#time').inputValue(),chosen,'selected time missing from form');await page.locator('#name').fill('Test Client');await page.locator('#phone').fill('+39000000000');await page.locator('#email').fill('test@example.invalid');await page.locator('#submit').click();try{await page.locator('#result').waitFor({state:'visible'})}catch(e){throw Error('Booking not confirmed: '+await page.locator('#status').innerText()+' / '+e.message)};check((await page.locator('#result-text').innerText()).includes(t(lang,'Extension ciglia classiche')),'confirmation language');const record=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('beauty-booking')));check(!!record?.id,'booking confirmation did not persist');flows++;
   await page.goto(origin+'/studio/chat.html');await page.locator('.chat-actions button').first().waitFor();await page.locator('#phone').fill('+39000000001');await page.locator('.chat-actions button').first().click();await page.waitForFunction(x=>document.querySelector('#chat')?.textContent.includes(x),t(lang,'Scegli il trattamento (DEMO).'));await layout('chat');
   await page.goto(origin+'/studio/workspace/?mode=salon#overview');await page.locator('#main h1').waitFor();check((await page.locator('#main h1').innerText())===tr(lang,'overview'),'CRM overview language');await page.locator('[data-mode-dashboard="salon"]').waitFor();check(await page.locator('body').getAttribute('data-workspace-mode')==='salon','salon theme not set');check(await page.locator('.team-day-row').count()===3,'salon overview team missing');await layout('workspace salon');
   await page.locator('.team-day-row').nth(1).click();await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'calendar'));await page.locator('.calendar-filters select').first().waitFor();check(await page.locator('.calendar-filters select').first().inputValue()==='2','team calendar drill-down did not select staff');await layout('team calendar drill-down');
   const found=await page.evaluate(async id=>(await (await fetch('/studio/api/workspace/snapshot')).json()).appointments.some(a=>a.id===id),record.id);check(found,'website booking not visible in workspace');
   for(const route of ['calendar','clients','services','team','waitlist','messages','website','automation','finance','inventory','packages','analytics','integrations','chatgpt','settings']){
    label=lang+'/'+viewport.width+'/'+route;await page.evaluate(x=>location.hash=x,route);await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,route));await layout(route);
    if(route==='services'){const expected=t(lang,'Extension ciglia classiche');check((await page.locator('#main').innerText()).includes(expected),'service card locale');}
    if(route==='integrations')await page.getByText('WhatsApp Business',{exact:true}).first().waitFor();
   }
   label=lang+'/'+viewport.width;await page.goto(origin+'/studio/workspace/?mode=solo#overview');await page.locator('[data-mode-dashboard="solo"]').waitFor();check(await page.locator('body').getAttribute('data-workspace-mode')==='solo','solo theme missing');check(await page.locator('.individual-metrics .stat').count()===3,'solo overview should have three metrics');check(await page.locator('.team-day-panel').count()===0,'solo overview shows team management');check(await page.locator('.nav-advanced').getAttribute('open')===null,'solo extra navigation should start collapsed');check(await page.locator('.nav-advanced a[href="#inventory"]').count()===1,'optional tools removed instead of grouped');await layout('workspace solo overview');
   await page.goto(origin+'/studio/workspace/#calendar');await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'calendar'));check(await page.locator('.calendar-filters select').count()===0,'solo calendar filters not simplified');await page.locator('.calendar-filters button').first().click();await page.locator('.calendar-filters select').waitFor();await layout('workspace solo calendar');
   await page.goto(origin+'/studio/workspace/#settings');await page.locator('.mode-option').nth(1).waitFor();await page.locator('.mode-option').nth(1).click();await page.locator('.settings-content .actions button').first().click();await page.waitForFunction(()=>document.body.dataset.workspaceMode==='salon');await page.evaluate(()=>location.hash='overview');await page.locator('[data-mode-dashboard="salon"]').waitFor();check(await page.evaluate(async id=>(await (await fetch('/studio/api/workspace/snapshot')).json()).appointments.some(a=>a.id===id),record.id),'mode switch lost existing booking');await layout('mode switched in settings');
   await page.goto(origin+'/studio/workspace/?mode=solo#team');await page.waitForFunction(x=>document.querySelector('#main h1')?.textContent===x,tr(lang,'workingSetup'));await layout('workspace solo');check(await page.locator('.team-card').count()===1,'solo shows more than one staff card');
   console.log('BROWSER PASS '+lang+' '+viewport.width+'px (public booking, chat, CRM routes, solo/salon)');
  }catch(e){errors.push(lang+'/'+viewport.width+': '+e.message)}finally{await context.close()}
 }
 console.log('BROWSER AUDIT: '+pages+' page/viewport checks, '+flows+' completed bookings, '+errors.length+' errors');
 for(const e of errors)console.error('BROWSER AUDIT ERROR '+e);
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
