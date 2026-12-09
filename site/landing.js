import {api,el} from './client.js';
import {t} from './i18n.js';
async function load(){try{const list=await api('catalog');document.getElementById('catalog-status').textContent='';document.getElementById('catalog').replaceChildren(...list.map((s,i)=>{const a=el('article','');const image=document.createElement('img');image.src=s.photo||'images/'+(['beauty.jpg','portrait.jpg','beauty.jpg','portrait.jpg','portrait.jpg','studio.jpg'][i%6]);image.alt=t(s.name);image.loading='lazy';a.append(image);a.append(el('span','0'+(i+1)+' / '+s.duration+' min'),el('h3',s.translations?.[document.documentElement.lang]?.name||t(s.name)),el('p',s.translations?.[document.documentElement.lang]?.description||t(s.description)),el('strong',new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:s.currency}).format(s.price)));const link=el('a',t('Prenota →'));link.className='text-link';link.href='prenota.html?service='+s.id;a.append(link);return a;}));const p=await api('profile');const plan=p.providers[0]?.workingPlan;if(plan)document.getElementById('hours').textContent=Object.entries(plan).filter(([,v])=>v).map(([d,v])=>t(d)+': '+v.start+'–'+v.end+' · '+t('Pausa')+' '+v.breaks.map(b=>b.start+'–'+b.end).join(', ')).join(' / ');}catch(e){document.getElementById('catalog-status').textContent=e.message;}}
window.addEventListener('languagechange',load);load();

async function applyPublished(){
 try{const {site}=await api('site-content');if(!site)return;
 const lang=document.documentElement.lang, content=site.content[lang]||site.content.it;
 const write=(selector,value)=>{const e=document.querySelector(selector);if(e&&value){e.dataset.noTranslate='';e.textContent=value;}};
 write('[data-site-name]',site.name);write('[data-site-headline]',content.headline);write('[data-site-intro]',content.intro);write('[data-site-about]',content.about);write('[data-site-address]',site.contact.address);write('[data-site-phone]',site.contact.phone);write('[data-site-email]',site.contact.email);
 if(site.contact.email)document.querySelector('[data-site-email]').href='mailto:'+site.contact.email;
 for(const [key,selector] of [['about','#studio'],['portfolio','#portfolio'],['faq','#faq']])if(site.sections[key]===false)document.querySelector(selector).hidden=true;
 if(content.faq?.length){const f=document.querySelector('#faq>div:last-child');f.replaceChildren(...content.faq.map(item=>{const d=document.createElement('details'),q=document.createElement('summary'),a=document.createElement('p');q.textContent=item.q;a.textContent=item.a;d.dataset.noTranslate='';d.append(q,a);return d;}));}
 if(site.logo){const logo=document.createElement('img');logo.src=site.logo;logo.alt=site.name;logo.style.maxHeight='48px';const b=document.querySelector('[data-site-name]');b.replaceChildren(logo);}if(site.galleryImages?.length){const p=document.querySelector('.portfolio');p.replaceChildren(...site.galleryImages.map(a=>{const f=document.createElement('figure'),i=document.createElement('img'),c=document.createElement('figcaption');i.src=a.image;i.alt=a.label;c.textContent=a.label;f.append(i,c);return f;}));}if(site.seo?.title)document.title=site.seo.title;if(site.seo?.description)document.querySelector('meta[name=description]').content=site.seo.description;
 document.body.dataset.siteTheme=site.theme;
 }catch(e){console.warn('Published site content unavailable');}
}
applyPublished();
