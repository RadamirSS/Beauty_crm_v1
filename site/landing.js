import {api,el} from './client.js';
import {t} from './i18n.js';
const days=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
function noTranslate(node){node.dataset.noTranslate='';return node;}
async function load(){
 try{
  const list=await api('catalog'),catalog=document.getElementById('catalog');
  document.getElementById('catalog-status').textContent='';
  catalog.replaceChildren(...list.map((s,i)=>{
   const card=el('article','');card.className='service-card';
   const image=document.createElement('img');image.src=s.photo||'images/'+(['beauty.jpg','portrait.jpg','studio.jpg'][i%3]);image.alt=s.translations?.[document.documentElement.lang]?.name||t(s.name);image.loading='lazy';
   const number=el('span',String(i+1).padStart(2,'0')+' / '+s.duration+' '+t('min'));number.className='service-number';
   const title=el('h3',s.translations?.[document.documentElement.lang]?.name||t(s.name));
   const description=el('p',s.translations?.[document.documentElement.lang]?.description||t(s.description));
   const prices=s.providers.map(p=>Number(p.price??s.price)).filter(Number.isFinite),min=prices.length?Math.min(...prices):Number(s.price);
   const from=prices.some(v=>v!==min)?t('Da')+' ':'';
   const price=el('strong',from+new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:s.currency}).format(min));price.className='service-price';
   const provider=el('small',s.providers.length===1?s.providers[0].name:s.providers.length+' '+t(new Intl.PluralRules(document.documentElement.lang).select(s.providers.length)==='few'?'professionisti disponibili (few)':'professionisti disponibili'));provider.className='service-provider';
   const link=el('a',t('Prenota questo trattamento →'));link.className='text-link';link.href='prenota.html?service='+s.id;
   const body=document.createElement('div');body.className='service-card-body';body.append(number,title,description,provider);
   const foot=document.createElement('div');foot.className='service-card-foot';foot.append(price,link);
   card.append(image,body,foot);return noTranslate(card);
  }));
  const profile=await api('profile'),hours=document.getElementById('hours');hours.replaceChildren();
  for(const provider of profile.providers||[]){
   const block=document.createElement('div');block.className='provider-hours';
   const heading=document.createElement('strong');heading.textContent=provider.name||t('Orari dello studio');
   const list=document.createElement('ul');
   for(const day of days){const row=document.createElement('li'),plan=provider.workingPlan?.[day];const label=document.createElement('span'),value=document.createElement('strong');label.textContent=t(day);value.textContent=plan?plan.start+'–'+plan.end+(plan.breaks?.length?' · '+t('Pausa')+' '+plan.breaks.map(x=>x.start+'–'+x.end).join(', '):''):t('Chiuso');row.append(label,value);list.append(row);}
   block.append(heading,list);hours.append(block);
  }
  if(!(profile.providers||[]).length)hours.textContent=t('Gli orari vengono mostrati nel calendario di prenotazione.');
 }catch(e){document.getElementById('catalog-status').textContent=e.message;}
}
window.addEventListener('languagechange',load);load();
const toggle=document.getElementById('menu-toggle'),nav=document.getElementById('site-nav');
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
nav?.addEventListener('click',e=>{if(e.target.closest('a')){toggle?.setAttribute('aria-expanded','false');nav.classList.remove('is-open');}});
async function applyPublished(){
 try{
  const preview=new URL(location.href).searchParams.get('preview')==='1';
  const {site}=preview?await api('workspace/site-preview'):await api('site-content');if(!site)return;
  const lang=document.documentElement.lang,content=site.content[lang]||site.content.it;
  const write=(selector,value)=>{const nodes=document.querySelectorAll(selector);if(value)for(const e of nodes){e.dataset.noTranslate='';e.textContent=value;if(selector==='[data-site-headline]')e.style.whiteSpace='pre-line';}};
  write('[data-site-name]',site.name);write('[data-site-headline]',content.headline);write('[data-site-intro]',content.intro);write('[data-site-about]',content.about);write('[data-site-address]',site.contact.address);write('[data-site-phone]',site.contact.phone);write('[data-site-email]',site.contact.email);
  const tel=document.querySelector('[data-site-phone]');if(tel&&site.contact.phone&&!window.__BEAUTY_SHOWROOM__)tel.href='tel:'+site.contact.phone.replace(/[^+\\d]/g,'');
  if(site.contact.email&&!window.__BEAUTY_SHOWROOM__)document.querySelector('[data-site-email]').href='mailto:'+site.contact.email;
  for(const [key,selector] of [['about','#studio'],['portfolio','#portfolio'],['faq','#faq']])if(site.sections[key]===false)document.querySelector(selector).hidden=true;
  if(content.faq?.length){const f=document.querySelector('#faq .faq-list');if(f)f.replaceChildren(...content.faq.map(item=>{const d=document.createElement('details'),q=document.createElement('summary'),a=document.createElement('p');q.textContent=item.q;a.textContent=item.a;d.dataset.noTranslate='';d.append(q,a);return d;}));}
  if(site.logo){const logo=document.createElement('img');logo.src=site.logo;logo.alt=site.name;logo.style.maxHeight='48px';const b=document.querySelector('[data-site-name]');if(b)b.replaceChildren(logo);}
  if(site.galleryImages?.length){const p=document.querySelector('.portfolio');if(p)p.replaceChildren(...site.galleryImages.map(a=>{const f=document.createElement('figure'),i=document.createElement('img'),c=document.createElement('figcaption');i.src=a.image;i.alt=a.label;c.textContent=a.label;f.append(i,c);return f;}));}
  if(site.seo?.title)document.title=site.seo.title;if(site.seo?.description)document.querySelector('meta[name=description]').content=site.seo.description;
  const main=document.querySelector('main'),closing=main.querySelector('.closing');for(const id of site.order||[]){const node=document.getElementById(id==='services'?'servizi':id);if(node)main.insertBefore(node,closing);}
  if(site.accent){document.documentElement.style.setProperty('--site-accent',site.accent);document.body.dataset.customAccent='';}
  if(site.font==='sans')document.body.classList.add('site-sans');
  if(preview){const flag=document.createElement('p');flag.className='preview-flag';flag.textContent='PREVIEW · DRAFT';document.body.prepend(flag);}
  document.body.dataset.siteTheme=site.theme;
 }catch(e){console.warn('Published site content unavailable');}
}
applyPublished();
