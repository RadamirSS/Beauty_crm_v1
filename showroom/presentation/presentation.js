import {language} from '/studio/i18n.js';
document.querySelector('#current-language').textContent=language==='uk'?'UA':language.toUpperCase();
const menus=[...document.querySelectorAll('.header-menu')];
// A page scroll must dismiss an open dropdown; scrolling inside the dropdown does not.
let lastPageY=window.scrollY;
window.addEventListener('scroll',()=>{const y=window.scrollY;if(Math.abs(y-lastPageY)>8){for(const m of menus)m.open=false;lastPageY=y;}},{passive:true});
window.addEventListener('orientationchange',()=>{for(const m of menus)m.open=false;});
for(const m of menus)m.addEventListener('toggle',()=>{if(m.open)for(const other of menus)if(other!==m)other.open=false});
document.addEventListener('click',e=>{for(const m of menus)if(!m.contains(e.target))m.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const m of menus)if(m.open){m.open=false;m.querySelector('summary').focus()}});
const jbuttons=[...document.querySelectorAll('[data-journey]')];let stage=0;
function journey(i){if(!jbuttons.length)return;stage=Math.max(0,Math.min(jbuttons.length-1,i));for(const b of jbuttons)b.setAttribute('aria-pressed',String(Number(b.dataset.journey)===stage));for(const p of document.querySelectorAll('[data-journey-panel]'))p.hidden=Number(p.dataset.journeyPanel)!==stage;document.querySelector('#journey-count').textContent='0'+(stage+1)+' / 05';document.querySelector('[data-journey-prev]').disabled=stage===0;document.querySelector('[data-journey-next]').disabled=stage===jbuttons.length-1}
for(const b of jbuttons)b.onclick=()=>journey(Number(b.dataset.journey));document.querySelector('[data-journey-prev]')?.addEventListener('click',()=>journey(stage-1));document.querySelector('[data-journey-next]')?.addEventListener('click',()=>journey(stage+1));journey(0);
for(const b of document.querySelectorAll('[data-integration]'))b.onclick=()=>{for(const x of document.querySelectorAll('[data-integration]'))x.setAttribute('aria-pressed',String(x===b));for(const p of document.querySelectorAll('[data-integration-panel]'))p.hidden=p.dataset.integrationPanel!==b.dataset.integration};
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{for(const x of document.querySelectorAll('[data-filter]'))x.setAttribute('aria-pressed',String(x===b));for(const card of document.querySelectorAll('.demo-card'))card.hidden=b.dataset.filter!=='all'&&card.dataset.category!==b.dataset.filter};
const dialog=document.querySelector('#image-dialog');for(const b of document.querySelectorAll('.zoom-image'))b.onclick=()=>{const image=b.querySelector('img');const large=document.querySelector('#dialog-image');large.src=image.currentSrc||image.src;large.alt=image.alt;dialog.showModal()};dialog.querySelector('.dialog-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
const copy=document.querySelector('#copy-request');if(copy)copy.onclick=async()=>{const field=document.querySelector('#request');if(!field.value.trim()){field.focus();return}try{await navigator.clipboard.writeText(field.value);document.querySelector('#copy-status').hidden=false}catch{field.select();field.focus()}};
document.documentElement.dataset.showroomReady=language;