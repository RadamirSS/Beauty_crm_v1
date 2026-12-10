import fs from'node:fs';import assert from'node:assert/strict';import{pathToFileURL}from'node:url';import{client,env,base,test,results,finish,root}from'./lib.mjs';
const module=process.env.QA_PLAYWRIGHT_MODULE||'playwright';
const pw=await import(module.startsWith('/')?pathToFileURL(module):module);let seq=0;
const authResponse=await fetch(base+'/studio/api/workspace/login',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'198.51.100.250'},body:JSON.stringify({username:env.ADMIN_USER,password:env.ADMIN_PASSWORD})});assert.equal(authResponse.status,200);const cookie=authResponse.headers.getSetCookie().find(s=>s.startsWith('beauty_workspace_session=')).split(';')[0].split('=');
const cookies=[{name:cookie[0],value:cookie[1],domain:'localhost',path:'/studio/api/workspace/',httpOnly:true,secure:false,sameSite:'Strict'}];
const routes=['overview','calendar','clients','services','team','website','messages','automation','finance','inventory','packages','analytics','integrations','settings'];
const evidence=new URL('.local/qa/browser/',root);fs.mkdirSync(evidence,{recursive:true});
for(const engine of ['chromium','firefox','webkit']){let browser;try{browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.QA_CHROMIUM_PATH?{executablePath:process.env.QA_CHROMIUM_PATH}:{})});}catch(e){results.push({id:'BROWSER-'+engine,module:'browser',scenario:engine+' availability',status:'BLOCKED',error:e.message});continue;}
try{for(const lang of ['ru','uk','it','en'])for(const width of [1440,768,390]){
const id='UI-'+engine+'-'+lang+'-'+width;
await test(id,'browser','Owner routes, language, dialogs, mobile navigation '+id,async()=>{
const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',extraHTTPHeaders:{'CF-Connecting-IP':'198.51.100.'+(++seq)}});await context.addCookies(cookies);await context.tracing.start({screenshots:true,snapshots:true});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{await p.goto(base+'/studio/workspace/?lang='+lang);await p.locator('#nav a').nth(13).waitFor({state:'attached'});assert.equal(await p.locator('html').getAttribute('lang'),lang);assert.equal(await p.locator('#nav a').count(),14);
for(const route of routes){if(width<1000&&!(await p.locator('#nav a[href="#'+route+'"]').isVisible()))await p.locator('#menu').click();const nav=p.locator('#nav a[href="#'+route+'"]');const title=await nav.innerText();await nav.click();await p.locator('main h1').filter({hasText:title.trim()}).waitFor();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route+' overflow');assert.equal(await p.locator('main .notice').filter({hasText:/Error|ReferenceError|TypeError/}).count(),0);
if(['overview','calendar','clients','services','team','messages','finance','inventory','packages'].includes(route)){const button=p.locator('main .ui-btn.primary').first();if(await button.count()){await button.click();if(await p.locator('#modal').isVisible()){await p.locator('#modal input,#modal select,#modal textarea').first().waitFor();await p.locator('#modal-x').click();assert.equal(await p.locator('#modal').isVisible(),false);}}}
if(engine==='chromium'&&lang==='ru'&&['overview','calendar','clients','services','website'].includes(route))await p.screenshot({path:new URL(id+'-'+route+'.png',evidence).pathname,fullPage:true});
}assert.deepEqual(errors,[]);await context.tracing.stop();
}catch(e){await p.screenshot({path:new URL(id+'-FAILED.png',evidence).pathname,fullPage:true}).catch(()=>{});await context.tracing.stop({path:new URL(id+'-FAILED.zip',evidence).pathname});throw e;}finally{await context.close();}
});}
}finally{await browser.close();}}
finish('browser');
