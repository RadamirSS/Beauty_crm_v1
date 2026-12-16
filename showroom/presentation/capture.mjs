import {mkdir,stat,writeFile} from 'node:fs/promises';
const salon='/studio/workspace/?business=salon&mode=salon#';
const solo='/studio/workspace/?business=nails&mode=solo#';
const shots=[
 ['nails','/nails/','#atelier-catalog .atelier-service'],
 ['salon','/salon/','#atelier-catalog .atelier-service'],
 ['solo',solo+'overview','[data-mode-dashboard="solo"]'],
 ['solo-calendar',solo+'calendar','.calendar-filters'],
 ['solo-cms',solo+'cms','[data-cms-tab="offers"]'],
 ['solo-promo',solo+'promotions','[data-cms-tab="offers"][aria-pressed=true]'],
 ['team',salon+'overview','[data-mode-dashboard="salon"]'],
 ['calendar',salon+'calendar','.calendar-filters'],
 ['promo',salon+'promotions','[data-cms-tab="offers"][aria-pressed=true]'],
 ['cms',salon+'cms','[data-cms-tab="offers"]'],
 ['portal','/salon/portal.html','.growth-shell'],
 ['growth',salon+'experience','.growth-shell'],
 ['tools',salon+'demo-tools','.growth-shell'],
 ['checkout','/salon/portal.html?tab=checkout','[data-growth-tab="checkout"][aria-pressed=true]'],
 ['chat','/studio/chat.html?business=salon','.chat-actions button'],
 ['packages',salon+'packages','#setup-assistant-button'],
 ['finance',salon+'finance','#main h1'],
 ['book','/salon/prenota.html','#slot-picker .slot-button'],
 ['academy','/salon/academy.html','.cms-page-head h1'],
 ['events','/salon/events.html','.cms-page-head h1'],
 ['clients',salon+'clients','#main h1'],
 ['bundles',salon+'bundles','[data-cms-tab="bundles"][aria-pressed=true]'],
 ["services","/studio/workspace/?business=salon&mode=salon#services",".catalog-grid .service-card"],
 ["team-schedule","/studio/workspace/?business=salon&mode=salon#team",".team-card"],
 ["discounts","/studio/workspace/?business=salon&mode=salon#discounts","[data-cms-tab=\"discounts\"][aria-pressed=true]"],
 ["loyalty","/salon/loyalty.html",".cms-page-head h1"]
];
const settle=async page=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.getBoundingClientRect().top<innerHeight&&im.getBoundingClientRect().bottom>0).map(im=>im.decode().catch(()=>{})))});await page.waitForTimeout(100)};
export async function capturePresentation(browser,origin,root){
 const folder=root+'/presentation/media';await mkdir(folder,{recursive:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'it-IT',timezoneId:'Europe/Rome',reducedMotion:'reduce'});
 try{
 await context.route('**/*',route=>route.request().url().startsWith(origin)||route.request().url().startsWith('data:')?route.continue():route.abort());
 const page=await context.newPage();page.setDefaultTimeout(12000);
 for(const [id,path,selector] of shots){const target=new URL(path,origin);target.searchParams.set('capture',id);await page.goto(target.href);await page.locator(selector).first().waitFor();await settle(page);await page.screenshot({path:folder+'/'+id+'.jpg',type:'jpeg',quality:82,animations:'disabled'});if((await stat(folder+'/'+id+'.jpg')).size<10000)throw Error('Screenshot too small: '+id);console.log('PRESENTATION SCREENSHOT '+id);}
 await page.setViewportSize({width:390,height:844});await page.goto(origin+'/salon/');await page.locator('#atelier-catalog .atelier-service').first().waitFor();await settle(page);await page.screenshot({path:folder+'/mobile-site.jpg',type:'jpeg',quality:86,animations:'disabled'});
 if((await stat(folder+'/mobile-site.jpg')).size<10000)throw Error('Mobile screenshot too small');
 await page.setViewportSize({width:1200,height:630});
 for(const lang of ['it','en','ru','uk','fr','de','es']){await page.goto(origin+'/?lang='+lang);await page.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,lang);await settle(page);await page.screenshot({path:folder+'/og-'+lang+'.jpg',type:'jpeg',quality:84,animations:'disabled'});if((await stat(folder+'/og-'+lang+'.jpg')).size<10000)throw Error('Share image too small '+lang);console.log('PRESENTATION SHARE IMAGE '+lang)}
 // Capture real presentation layouts for post-release visual inspection.
 await page.setViewportSize({width:390,height:844});await page.goto(origin+'/?lang=ru');await page.waitForFunction(()=>document.documentElement.dataset.showroomReady==='ru');await settle(page);
 await page.screenshot({path:folder+'/editorial-home-mobile-ru.jpg',type:'jpeg',quality:90,animations:'disabled'});
 await page.locator('.product-feature').first().scrollIntoViewIfNeeded();await settle(page);await page.locator('.product-feature').first().screenshot({path:folder+'/editorial-product-mobile-ru.jpg',type:'jpeg',quality:90,animations:'disabled'});
 await page.locator('.feature').first().scrollIntoViewIfNeeded();await settle(page);await page.locator('.feature').first().screenshot({path:folder+'/editorial-feature-mobile-ru.jpg',type:'jpeg',quality:90,animations:'disabled'});
 await page.setViewportSize({width:1440,height:900});await page.goto(origin+'/?lang=en');await page.waitForFunction(()=>document.documentElement.dataset.showroomReady==='en');await settle(page);
 await page.screenshot({path:folder+'/editorial-home-desktop-en.jpg',type:'jpeg',quality:90,animations:'disabled'});
 console.log('EDITORIAL VISUAL CAPTURES: mobile hero, product, feature; desktop hero');
 // Stage 1 screenshot evidence: real rendered public routes, at presentation and phone sizes.
 const stageOneRoutes=[['home','/'],...['platform','individual','business','booking','operations','sales','automation','client','demos','custom','contact'].map(k=>[k,'/presentation/'+k+'.html']),['nail-site','/nails/'],['salon-site','/salon/'],['nail-book','/nails/prenota.html'],['salon-book','/salon/prenota.html']];
 const stageOneShots=[];
 for(const [device,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  await page.setViewportSize(viewport);
  for(const [id,path] of stageOneRoutes){
   const url=new URL(path,origin);url.searchParams.set('lang','it');await page.goto(url.href);
   await page.waitForFunction(()=>document.documentElement.lang==='it');
   if(id.endsWith('-site'))await page.locator('#atelier-catalog .atelier-service').first().waitFor();
   else if(id.endsWith('-book'))await page.locator('#slot-picker .slot-button').first().waitFor();
   else await page.waitForFunction(()=>document.documentElement.dataset.showroomReady==='it');
   await settle(page);
   const name='stage1-'+id+'-'+device+'.jpg';await page.screenshot({path:folder+'/'+name,type:'jpeg',quality:84,animations:'disabled'});
   if((await stat(folder+'/'+name)).size<10000)throw Error('Stage 1 screenshot too small '+name);
   stageOneShots.push(name);console.log('STAGE1 VISUAL CAPTURE '+name);
  }
 }
 const workspaceShots=[];for(const [device,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){await page.setViewportSize(viewport);for(const [id,path,selector] of [['solo',solo+'overview','[data-mode-dashboard="solo"]'],['salon',salon+'overview','[data-mode-dashboard="salon"]'],['calendar',salon+'calendar','.calendar-filters'],['clients',solo+'clients','.directory-toolbar'],['memberships',salon+'packages','.stage2-package-tools'],['sales',salon+'promotions','.stage2-record-filters'],['cms',solo+'cms','[data-cms-tab="hero"]'],['integration',salon+'integrations','.stage2-channel-status'],['portal','/salon/portal.html','.portal-next-visit'],['chat','/studio/chat.html?business=salon','.chat-actions button']]){await page.goto(new URL(path,origin).href);await page.locator(selector).first().waitFor();await settle(page);const name='stage2-'+id+'-'+device+'.jpg';await page.screenshot({path:folder+'/'+name,type:'jpeg',quality:84,animations:'disabled'});if((await stat(folder+'/'+name)).size<10000)throw Error('Stage 2 screenshot too small '+name);workspaceShots.push(name);console.log('STAGE2 VISUAL CAPTURE '+name);}}
 await writeFile(folder+'/manifest.json',JSON.stringify({source:'Chromium screenshots of isolated fictional-data showroom',language:'it',screens:shots.map(x=>x[0]).concat('mobile-site'),shareImages:['it','en','ru','uk','fr','de','es'],stageOneScreens:stageOneShots,stageTwoScreens:workspaceShots}));
 }finally{await context.close()}
}
