import {api} from './client.js';
import {language,t} from './i18n.js';
import {cmsLabel,localized} from './cms-ui.js';
const L=k=>cmsLabel(language,k),biz=window.__BEAUTY_BUSINESS__,base='/'+biz+'/',make=(tag,cls='',txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n},append=(n,...children)=>{n.append(...children.filter(Boolean));return n};
const money=c=>new Intl.NumberFormat(language,{style:'currency',currency:'EUR'}).format(Number(c||0)/100);
const link=(k,href)=>{const a=make('a','atelier-btn',L(k)+' ↗');a.href=href;return a};
const routes={bundles:'bundles.html',checkout:'portal.html?tab=checkout',webinars:'portal.html?tab=webinars',assistant:'portal.html?tab=assistant',services:'#servizi',offers:'offers.html',team:'#team',gallery:'#portfolio',about:'#studio',faq:'#faq',contact:'#contatti',portal:'portal.html',events:'events.html',academy:'academy.html',consultation:'consultation.html',loyalty:'loyalty.html',gifts:'#regali',packages:'packages.html',chat:'/studio/chat.html?business='+biz};
const validFor=k=>biz==='salon'?k!=='about'&&k!=='gallery':!['team','portal','events','academy','consultation','loyalty','gifts','packages','checkout','webinars','assistant'].includes(k);
const href=k=>routes[k]?.startsWith('/')?routes[k]:base+(routes[k]||'explore.html');
const title=(p,k)=>localized(language,p?.title,L(k));
const image=(x,alt)=>{if(!x)return null;const n=make('img');n.src=x;n.alt=alt;n.loading='lazy';n.decoding='async';n.onerror=()=>n.remove();return n};
const text=(x)=>make('p','cms-public-copy',x);
function tile(name,body,photo,detail,button){const x=make('article','cms-public-card');x.dataset.noTranslate='';return append(x,image(photo,name),append(make('div','cms-public-card-body'),make('h3','',name),body?text(body):null,detail?make('p','cms-public-meta',detail):null,button))}
function portalLink(tab){return '/salon/portal.html?tab='+tab;}
const publicRoot=document.querySelector('[data-cms-page]');
let epoch=0;
function mark(root){if(root)root.dataset.noTranslate=''}
function contentCards(c,catalog,k){
 const p=c.pages[k],titleOf=x=>localized(language,x.translations,x.title),descOf=x=>localized(language,x.descriptions||x.description,typeof x.description==='string'?x.description:''),service=x=>catalog.find(s=>s.id===x.serviceId);
 if(k==='offers'||k==='bundles'){
  const offers=k==='bundles'?[]:c.offers.filter(o=>service(o)).map(o=>{const s=service(o),effective=Math.min(...s.providers.map(p=>Number(p.price)*100));return tile(localized(language,o.title),localized(language,o.body),o.image||s.photo,(o.method==='percent'?'−'+o.value+'% · ':o.method==='amount'?'−'+money(o.value)+' · ':'')+L('bookPrice')+' '+money(effective)+' · '+o.start+' — '+o.end,link('book',base+'prenota.html?service='+s.id))});
  const bundles=catalog.filter(s=>s.bundleId||(k==='offers'&&s.category===t('Offerte'))).map(s=>tile(s.translations?.[language]?.name||s.name,s.translations?.[language]?.description||s.description,s.photo,money(Math.min(...s.providers.map(p=>p.price))*100)+' · '+s.duration+' min'+(s.componentIds?.length?' · '+s.componentIds.map(id=>{const x=catalog.find(v=>v.id===id);return x?.translations?.[language]?.name||x?.name||''}).filter(Boolean).join(' + '):''),link('book',base+'prenota.html?service='+s.id)));
  return [...offers,...bundles];
 }
 if(k==='events')return c.events.map(x=>tile(titleOf(x),descOf(x),x.image||'/studio/images/salon-interior.jpg',x.date+' · '+x.available+'/'+x.capacity+' · '+money(x.priceCents),link('learn',portalLink('events'))));
 if(k==='academy')return c.courses.map(x=>tile(titleOf(x),descOf(x),x.image||'/studio/images/nail-detail.jpg',money(x.priceCents)+' · '+x.lessons.length,link('learn',portalLink('academy'))));
 if(k==='packages')return c.packages.map(x=>tile(x.name,service(x)?.translations?.[language]?.name||service(x)?.name||'',service(x)?.photo,x.visits+' '+L('sessions')+' · '+money(x.priceCents),link('learn',portalLink('journeys'))));
 if(k==='loyalty')return [...c.loyalty.tiers.map(x=>tile(x.name,'','',x.points+' '+L('points'),null)),tile(L('loyalty'),L('perEuro')+': '+c.loyalty.pointsPerEuro+' · '+L('reward')+': '+c.loyalty.rewardPoints,'',null,link('learn',portalLink('loyalty')))];
 if(k==='consultation')return [tile(L('consultation'),t('Scegli il trattamento, il giorno e l\'orario. Al resto pensiamo noi.'),'',null,link('learn',portalLink('leads')))];
 return [];
}
function directory(c){
 const ks=c.order.filter(k=>validFor(k)&&c.pages[k]?.visible&&!['services','team','gallery','about','faq','contact'].includes(k));
 return ks.map(k=>tile(title(c.pages[k],k),localized(language,c.pages[k].body),c.pages[k].image||'',null,link('learn',href(k))));
}
function renderPage(c,catalog){if(!publicRoot)return;mark(publicRoot);const k=publicRoot.dataset.cmsPage,p=c.pages[k],heading=k==='explore'?L('more'):k==='packages'?L('packages'):title(p,k);
 const top=append(make('div','cms-page-head'),make('h1','',heading),localized(language,p?.body)?text(localized(language,p.body)):null,image(p?.image,heading));
 const cards=k==='explore'?directory(c):p?.visible===false?[]:contentCards(c,catalog,k);
 publicRoot.replaceChildren(top,cards.length?append(make('div','cms-public-grid'),...cards):text(L('noData')),link('back',base));
}
const sectionMap={services:'servizi',team:'team',offers:'offerte',gallery:'portfolio',about:'studio',faq:'faq',contact:'contatti',gifts:'regali'};
const originals=new WeakMap();
function override(n,value){if(!n)return;if(!originals.has(n))originals.set(n,[...n.childNodes].map(x=>x.cloneNode(true)));if(value){n.textContent=value;n.dataset.noTranslate=''}else if(n.hasAttribute('data-cms-override')){n.replaceChildren(...originals.get(n).map(x=>x.cloneNode(true)));n.removeAttribute('data-no-translate')}if(value)n.dataset.cmsOverride='1';else delete n.dataset.cmsOverride;}
function renderHome(c,catalog){
 if(publicRoot)return;
 const heading=document.querySelector('[data-published-headline]'),intro=document.querySelector('[data-published-intro]'),hero=document.querySelector('.nail-hero-visual>img,.salon-hero>img');
 override(heading,localized(language,c.hero.title));override(intro,localized(language,c.hero.body));
 if(hero){hero.dataset.cmsOriginal??=hero.getAttribute('src');const target=c.hero.image||hero.dataset.cmsOriginal;if(hero.getAttribute('src')!==target)hero.setAttribute('src',target)}
 const cta=document.querySelector('.nail-hero-copy .atelier-btn,.salon-hero-copy .atelier-btn');if(cta)override(cta,localized(language,c.hero.button));
 for(const [k,id]of Object.entries(sectionMap)){const sec=document.getElementById(id);if(!sec)continue;const p=c.pages[k];if(!p)continue;sec.hidden=p.visible===false;const h=sec.querySelector('h2');override(h,localized(language,p.title));const sub=sec.querySelector('.atelier-section-head>p');if(sub)override(sub,localized(language,p.body));let media=sec.querySelector('[data-cms-section-media]');if(p.image){if(!media){media=image(p.image,title(p,k));media.dataset.cmsSectionMedia='1';media.className='cms-section-media';sec.prepend(media)}else if(media.getAttribute('src')!==p.image)media.setAttribute('src',p.image);}else media?.remove();}
 const menu=document.querySelector('#atelier-nav');if(menu){for(const a of menu.querySelectorAll('a[href^="#"]')){const k=Object.keys(sectionMap).find(k=>a.getAttribute('href')==='#'+sectionMap[k]);if(k){a.hidden=c.pages[k]?.visible===false;override(a,localized(language,c.pages[k]?.title));}}const order=c.order.map(k=>menu.querySelector('a[href="#'+sectionMap[k]+'"]')).filter(Boolean);for(const a of order)menu.append(a);for(const a of menu.querySelectorAll('a:not([href^="#"])'))menu.append(a);}
 const area=document.querySelector('#cms-directory');if(area){const cards=directory(c);area.hidden=!cards.length;mark(area);area.replaceChildren(append(make('div','atelier-section-head'),make('h2','',L('more'))),append(make('div','cms-public-grid'),...cards))}
 const promos=document.querySelector('#cms-promotions');if(promos){mark(promos);promos.replaceChildren(...c.offers.filter(o=>catalog.some(s=>s.id===o.serviceId)).map(o=>{const s=catalog.find(s=>s.id===o.serviceId);return tile(localized(language,o.title),localized(language,o.body),o.image||s.photo,(o.method==='percent'?'−'+o.value+'% · ':o.method==='amount'?'−'+money(o.value)+' · ':'')+L('bookPrice')+' '+money(Math.min(...s.providers.map(p=>p.price*100)))+' · '+o.start+' — '+o.end,link('book',base+'prenota.html?service='+s.id))}));promos.hidden=!promos.childElementCount;const section=document.getElementById('offerte');if(section&&c.pages.offers?.visible!==false) section.hidden=!(promos.childElementCount||document.getElementById('atelier-offers')?.childElementCount);}
 const gal=document.querySelector('#cms-gallery');if(gal){mark(gal);gal.replaceChildren(...c.assets.map(x=>tile(localized(language,x.title),'',x.image,null,null)));gal.hidden=!gal.childElementCount;}
 const contact=document.querySelector('#cms-contact');if(contact){mark(contact);contact.hidden=!c.contact.show;contact.replaceChildren(...[c.contact.address,c.contact.phone,c.contact.email].filter(Boolean).map(x=>text(x)))}
 const values=document.querySelector('.gift-values');if(values&&values.dataset.amounts!==c.giftAmounts.join(',')){values.dataset.amounts=c.giftAmounts.join(',');const selected=Number(values.querySelector('input:checked')?.value);values.replaceChildren(...c.giftAmounts.map((n,i)=>{const inp=make('input');inp.type='radio';inp.name='amount';inp.value=n;inp.checked=c.giftAmounts.includes(selected)?n===selected:i===0;return append(make('label'),inp,make('span','','€ '+n))}))}
}
async function refresh(){const seq=++epoch;try{const [c,catalog]=await Promise.all([api('cms-public'),api('catalog')]);if(seq!==epoch)return;renderHome(c,catalog);renderPage(c,catalog)}catch(e){if(publicRoot)publicRoot.replaceChildren(text(L('noData')))}}
let timer;function schedule(){clearTimeout(timer);timer=setTimeout(refresh,120)}
window.addEventListener('storage',e=>{if(e.key?.startsWith('beauty-showroom-')||e.key===null)schedule()});window.addEventListener('beauty-data-changed',schedule);window.addEventListener('pageshow',schedule);if(window.__BEAUTY_SHARED__)setInterval(()=>{if(!document.hidden)schedule()},12000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
export const refreshCMS=refresh;
refresh();
