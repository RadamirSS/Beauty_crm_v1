import {mkdir,stat,writeFile} from 'node:fs/promises';
const salon='/studio/workspace/?business=salon&mode=salon#';
const solo='/studio/workspace/?business=nails&mode=solo#';
const shots=[
 ['nails','/nails/','#atelier-catalog .atelier-service'],
 ['salon','/salon/','#atelier-catalog .atelier-service'],
 ['solo',solo+'overview','[data-mode-dashboard="solo"]'],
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
 ['bundles',salon+'bundles','[data-cms-tab="bundles"][aria-pressed=true]']
];
const settle=async page=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.getBoundingClientRect().top<innerHeight&&im.getBoundingClientRect().bottom>0).map(im=>im.decode().catch(()=>{})))});await page.waitForTimeout(100)};
export async function capturePresentation(browser,origin,root){
 const folder=root+'/presentation/media';await mkdir(folder,{recursive:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'it-IT',timezoneId:'Europe/Rome',reducedMotion:'reduce'});
 try{
 await context.route('**/*',route=>route.request().url().startsWith(origin)||route.request().url().startsWith('data:')?route.continue():route.abort());
 const page=await context.newPage();page.setDefaultTimeout(12000);
 for(const [id,path,selector] of shots){await page.goto(origin+path);await page.locator(selector).first().waitFor();await settle(page);await page.screenshot({path:folder+'/'+id+'.jpg',type:'jpeg',quality:82,animations:'disabled'});if((await stat(folder+'/'+id+'.jpg')).size<10000)throw Error('Screenshot too small: '+id);console.log('PRESENTATION SCREENSHOT '+id);}
 await page.setViewportSize({width:390,height:844});await page.goto(origin+'/salon/');await page.locator('#atelier-catalog .atelier-service').first().waitFor();await settle(page);await page.screenshot({path:folder+'/mobile-site.jpg',type:'jpeg',quality:86,animations:'disabled'});
 await page.setViewportSize({width:1200,height:630});
 for(const lang of ['it','en','ru','uk']){await page.goto(origin+'/?lang='+lang);await page.waitForFunction(l=>document.documentElement.dataset.showroomReady===l,lang);await settle(page);await page.screenshot({path:folder+'/og-'+lang+'.jpg',type:'jpeg',quality:84,animations:'disabled'});console.log('PRESENTATION SHARE IMAGE '+lang)}
 await writeFile(folder+'/manifest.json',JSON.stringify({source:'Chromium screenshots of isolated fictional-data showroom',language:'it',screens:shots.map(x=>x[0]).concat('mobile-site'),shareImages:['it','en','ru','uk']}));
 }finally{await context.close()}
}
