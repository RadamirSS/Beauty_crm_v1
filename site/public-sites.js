import {api} from './client.js';
import {t,language} from './i18n.js';
const $=id=>document.getElementById(id),business=document.body.dataset.business;
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const money=value=>new Intl.NumberFormat(language,{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(value);
const serviceName=s=>s.translations?.[language]?.name||t(s.name),serviceDescription=s=>s.translations?.[language]?.description||t(s.description||'');
const arrow=()=>{const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');for(const [k,v]of Object.entries({class:'atelier-arrow',width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);p.setAttribute('d','M5 12h13m-5-5 5 5-5 5');svg.append(p);return svg};
const selectedCategory={value:'all'};let catalog=[],profile=null;
const bookingLink=(s,p)=>'prenota.html?service='+encodeURIComponent(s.id)+(p?'&provider='+encodeURIComponent(p.id):'');
const imagePath=x=>x?.startsWith('/studio/images/')||x?.startsWith('https://')||x?.startsWith('data:image/')?x:x?.startsWith('images/')?'/studio/'+x:'/studio/images/beauty.jpg';
function serviceCard(s){
 const card=node('article','atelier-service');card.dataset.serviceId=s.id;card.dataset.noTranslate='';
 const img=node('img');img.src=imagePath(s.photo);img.alt=serviceName(s);img.loading='lazy';img.decoding='async';img.onerror=()=>{img.onerror=null;img.src='/studio/images/beauty.jpg'};
 const info=node('div','service-info');info.append(node('span','service-cat',t(s.category||'Servizi')),node('h3','',serviceName(s)),node('p','',serviceDescription(s)));
 const amounts=s.providers.map(p=>Number(p.price??s.price)).filter(Number.isFinite),min=amounts.length?Math.min(...amounts):Number(s.price);
 const meta=node('div','service-meta');meta.append(node('strong','',(amounts.some(x=>x!==min)?t('Da')+' ':'')+money(min)),node('small','',s.duration+' '+t('min')));
 const link=node('a','atelier-btn',t('Prenota'));link.append(arrow());link.href=bookingLink(s);link.setAttribute('aria-label',t('Prenota')+' · '+serviceName(s));const bottom=node('div','service-bottom');bottom.append(meta,link);card.append(img,info,bottom);return card;
}
function renderFilters(){
 const labels=[['all',t('Tutti')],...[...new Set(catalog.map(s=>s.category||'Servizi'))].map(c=>[c,t(c)])];
 $('catalog-filters').replaceChildren(...labels.map(([value,label])=>{const b=node('button','',label);b.type='button';b.dataset.category=value;b.dataset.noTranslate='';b.setAttribute('aria-pressed',String(selectedCategory.value===value));b.onclick=()=>selectCategory(value);return b;}));
}
function selectCategory(value){selectedCategory.value=value;renderFilters();renderCatalog();}
function renderCatalog(){
 const q=$('catalog-search').value.trim().toLocaleLowerCase(language);
 const rows=catalog.filter(s=>(selectedCategory.value==='all'||s.category===selectedCategory.value)&&(!q||[serviceName(s),serviceDescription(s),t(s.category)].join(' ').toLocaleLowerCase(language).includes(q)));
 $('atelier-catalog').replaceChildren(...rows.map(serviceCard));$('catalog-status').textContent=rows.length?'':t('Nessun servizio trovato.');if($('catalog-count')){$('catalog-count').hidden=!rows.length;$('catalog-count-number').textContent=new Intl.NumberFormat(language).format(rows.length);}
}
function renderTeam(){
 const box=$('atelier-team');if(!box)return;
 box.replaceChildren(...(profile?.providers||[]).map(p=>{const card=node('article','atelier-team-card');card.dataset.noTranslate='';const services=catalog.filter(s=>s.providers.some(q=>String(q.id)===String(p.id))),cats=[...new Set(services.filter(s=>t(s.category)!==t('Offerte')).map(s=>t(s.category)))];card.append(node('span','team-monogram',p.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('')),node('h3','',p.name),node('p','team-specialties',cats.join(' · ')));const list=node('div','team-card-links');for(const s of services.filter(s=>t(s.category)!==t('Offerte'))){const a=node('a','',serviceName(s));a.href=bookingLink(s,p);a.append(arrow());list.append(a);}if(list.childElementCount){const details=node('details','team-services');details.append(node('summary','',t("Trattamenti dello specialista")),list);details.open=true;card.append(details);const first=services.find(s=>t(s.category)!==t('Offerte'));if(first){const a=node('a','atelier-btn outline team-book',t("Vedi gli orari"));a.href=bookingLink(first,p);a.append(arrow());card.append(a);}}return card;}));
}
function renderHours(){
 const box=$('atelier-hours');box.replaceChildren();for(const p of profile?.providers||[]){const outer=node('div','hours-person');outer.dataset.noTranslate='';outer.append(node('strong','',p.name));const list=node('dl');for(const d of ['monday','tuesday','wednesday','thursday','friday','saturday','sunday']){const w=p.workingPlan?.[d];list.append(node('dt','',t(d)),node('dd','',w?w.start+'–'+w.end+(w.breaks?.length?' · '+t('Pausa')+' '+w.breaks.map(x=>x.start+'–'+x.end).join(', '):''):t('Chiuso')));}outer.append(list);box.append(outer);}if(!box.childElementCount)box.textContent=t('Nessuna disponibilità configurata.');
}
let loadEpoch=0;
async function load(){const seq=++loadEpoch;
 $('catalog-retry').hidden=true;if($('catalog-count'))$('catalog-count').hidden=true;$('catalog-status').textContent=t('Caricamento…');
 try{const [nextCatalog,nextProfile]=await Promise.all([api('catalog'),api('profile')]);if(seq!==loadEpoch)return;catalog=nextCatalog;profile=nextProfile;renderFilters();renderCatalog();renderHours();renderTeam();const offers=$('atelier-offers');if(offers){offers.replaceChildren(...catalog.filter(s=>s.bundleId||t(s.category)===t('Offerte')).map(serviceCard));if(!$('cms-promotions'))$('offerte').hidden=!offers.childElementCount;}}
 catch(e){$('catalog-status').textContent=t('Catalogo non disponibile. Riprova.');$('catalog-retry').hidden=false;}
}
$('catalog-search').addEventListener('input',renderCatalog);$('catalog-retry').onclick=load;
for(const a of document.querySelectorAll('[data-category-link]'))a.addEventListener('click',()=>{$('catalog-search').value='';selectCategory(catalog.find(s=>t(s.category)===t(a.dataset.categoryLink))?.category||'all');});
const toggle=$('atelier-menu'),nav=$('atelier-nav');const closeMenu=()=>{toggle?.setAttribute('aria-expanded','false');nav?.classList.remove('is-open');};
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',e=>{if(toggle?.getAttribute('aria-expanded')==='true'&&!e.target.closest('.atelier-header'))closeMenu()});
let lastPageY=window.scrollY;window.addEventListener('scroll',()=>{if(Math.abs(window.scrollY-lastPageY)>8){closeMenu();lastPageY=window.scrollY;}},{passive:true});window.addEventListener('orientationchange',closeMenu);
const gallery=$('gallery-dialog'),tiles=[...document.querySelectorAll('[data-gallery]')];let active=0;
function showImage(i){active=(i+tiles.length)%tiles.length;const tile=tiles[active];$('gallery-image').src=tile.dataset.photo;$('gallery-image').alt=t(tile.dataset.caption);$('gallery-caption').textContent=t(tile.dataset.caption);if(!gallery.open)gallery.showModal();$('gallery-caption').setAttribute('aria-live','polite');}
tiles.forEach((b,i)=>b.onclick=()=>showImage(i));$('gallery-prev')?.addEventListener('click',()=>showImage(active-1));$('gallery-next')?.addEventListener('click',()=>showImage(active+1));gallery?.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showImage(active-1);if(e.key==='ArrowRight')showImage(active+1);});
for(const d of document.querySelectorAll('dialog')){d.querySelector('[data-close]')?.addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});}
const gift=$('gift-dialog'),form=$('gift-form');let sending=false;
$('open-gift')?.addEventListener('click',()=>{form.reset();form.hidden=false;$('gift-result').hidden=true;$('gift-status').textContent='';gift.showModal();});
form?.addEventListener('submit',async e=>{e.preventDefault();if(sending||!form.reportValidity())return;sending=true;const button=form.querySelector('button[type=submit]');button.disabled=true;$('gift-status').textContent=t('Caricamento…');try{const values=Object.fromEntries(new FormData(form)),result=await api('gift-request',values);$('gift-amount').textContent=money(result.amount);$('gift-recipient').textContent=result.recipient;$('gift-recipient').dataset.noTranslate='';$('gift-message').textContent=result.message;$('gift-message').dataset.noTranslate='';$('gift-reference').textContent=result.id;$('gift-print').dataset.design=result.design||'classic';form.hidden=true;$('gift-result').hidden=false;$('gift-result').scrollIntoView({block:'nearest'});}catch(e){$('gift-status').textContent=t(e.message||'Controlla i dati del buono regalo.');}finally{sending=false;button.disabled=false;}});
$('print-gift')?.addEventListener('click',()=>window.print());
async function applyPublished(){
 try{const preview=new URL(location.href).searchParams.get('preview')==='1';const {site}=await api(preview?'workspace/site-preview':'site-content');if(!site)return;const content=site.content?.[language]||site.content?.it||{};
 const write=(selector,value)=>{if(!value)return;for(const e of document.querySelectorAll(selector)){e.dataset.noTranslate='';e.textContent=value;e.style.whiteSpace='pre-line';}};
 const baseline=business==='nails'?'SOFIA · Nail Atelier':'MAISON AURA';if(site.name&&site.name!==baseline)write('.atelier-wordmark strong',site.name);
 write('[data-published-headline]',content.headline);write('[data-published-intro]',content.intro);write('[data-published-about]',content.about);
 if(site.accent&&/^#[a-f0-9]{6}$/i.test(site.accent)){document.body.style.setProperty('--accent',site.accent);document.body.style.setProperty('--site-accent',site.accent);}
 const sections={about:'studio',portfolio:'portfolio',faq:'faq'};for(const [k,id]of Object.entries(sections)){const sec=$(id);if(sec&&site.sections?.[k]===false){sec.hidden=true;document.querySelector('.atelier-nav a[href="#'+id+'"]')?.remove();}}
 if(content.faq?.length){const list=document.querySelector('.atelier-faq-list');if(list)list.replaceChildren(...content.faq.map(row=>{const d=node('details');d.dataset.noTranslate='';d.append(node('summary','',row.q),node('p','',row.a));return d;}));}
 if(site.seo?.title)document.title=site.seo.title;else document.title=t(document.title);if(site.seo?.description)document.querySelector('meta[name=description]').content=site.seo.description;
 if(preview){const flag=node('p','preview-flag','PREVIEW · DRAFT');document.body.prepend(flag);}
 }catch(e){console.warn('Published site content unavailable');}
}
let reloadTimer;function reloadPublished(){clearTimeout(reloadTimer);reloadTimer=setTimeout(()=>{load();applyPublished()},150)}
window.addEventListener('storage',e=>{if(e.key?.startsWith('beauty-showroom-')||e.key===null)reloadPublished()});window.addEventListener('beauty-data-changed',reloadPublished);document.addEventListener('visibilitychange',()=>{if(!document.hidden)reloadPublished()});window.addEventListener('pageshow',reloadPublished);if(window.__BEAUTY_SHARED__)setInterval(()=>{if(!document.hidden)reloadPublished()},12000);
load();applyPublished();
