import {translator,supportedLanguages as languages,languageNames,normalizeLanguage,resolveLanguage} from './i18n-core.js';
const requested=new URL(location.href).searchParams.get('lang');
const explicit=normalizeLanguage(requested);
const savedLanguage=()=>{try{return localStorage.getItem('beauty-language')}catch{return null}};
const saveLanguage=lang=>{try{localStorage.setItem('beauty-language',lang);return true}catch{return false}};
if(explicit&&saveLanguage(explicit)){const url=new URL(location.href);url.searchParams.delete('lang');history.replaceState(null,'',url);}
export const language=resolveLanguage({requested,saved:savedLanguage(),browser:navigator.language??navigator.languages?.[0]});
async function readMessages(url){const response=await fetch(url);if(!response.ok)throw Error('Dictionary unavailable');return response.json();}
const messages=await (document.body?.dataset.presentationPage?readMessages('/studio/locales/'+language+'.json').catch(()=>readMessages('/studio/messages.json')):readMessages('/studio/messages.json'));
document.documentElement.dataset.i18nReady=language;
export const t=translator(messages,language);
export const dateLabel=value=>new Intl.DateTimeFormat(language,{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(String(value).replace(' ','T').slice(0,19)+'Z'));
document.documentElement.lang=language;
document.cookie='beauty_language='+language+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
const original=new WeakMap();
function translate(root){
 if(root.nodeType===3){if(!root.parentElement?.closest('script,style,[data-no-translate],.lang-switch')){const old=original.get(root);const source=old&&root.textContent===old.output?old.source:root.textContent;const out=t(source);original.set(root,{source,output:out});if(out!==root.textContent)root.textContent=out;}return;}
 if(root.nodeType!==1&&root!==document)return;
 if(root.nodeType===1&&root.closest('[data-no-translate],.lang-switch'))return;
 if(root.nodeType===1){for(const key of ['placeholder','title','aria-label','alt'])if(root.hasAttribute(key))root.setAttribute(key,t(root.getAttribute(key)));}
 for(const c of root.childNodes)translate(c);
}
const host=document.querySelector('[data-language-host]');
const changeLanguage=lang=>{if(!languages.includes(lang))return;const saved=saveLanguage(lang);document.cookie='beauty_language='+lang+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');if(saved)location.reload();else{const url=new URL(location.href);url.searchParams.set('lang',lang);location.assign(url.href);}};
if(host?.hasAttribute('data-language-compact')){
 const select=document.createElement('select');select.className='compact-language';select.setAttribute('aria-label',t('Language'));
 for(const lang of languages){const o=document.createElement('option');o.value=lang;o.textContent=lang==='uk'?'UA':lang.toUpperCase();o.lang=lang;o.title=languageNames[lang];select.append(o);}select.value=language;select.onchange=()=>changeLanguage(select.value);host.append(select);
}else{
 const select=document.createElement('nav');select.className='lang-switch';select.setAttribute('aria-label',t('Language'));
 for(const lang of languages){const b=document.createElement('button');b.type='button';b.textContent=lang==='uk'?'UA':lang.toUpperCase();b.title=languageNames[lang];b.lang=lang;b.className=language===lang?'active':'';b.setAttribute('aria-pressed',String(language===lang));b.onclick=()=>changeLanguage(lang);select.append(b);}
 if(location.pathname.startsWith('/index.php')){select.classList.add('crm-language');document.body.prepend(select);}else (host||document.querySelector('header')||document.body).append(select);
}
translate(document);document.title=t(document.title);for(const node of document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]')){if(node.content)node.content=t(node.content);}
new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')translate(r.target);else for(const n of r.addedNodes)translate(n);}}).observe(document.body,{subtree:true,childList:true,characterData:true});
// Native validation feedback follows the selected language even when the browser locale differs.
const invalid={it:'Controlla questo campo.',en:'Please check this field.',ru:'Проверьте это поле.',uk:'Перевірте це поле.',fr:'Veuillez vérifier ce champ.',de:'Bitte überprüfen Sie dieses Feld.',es:'Comprueba este campo.'};
document.addEventListener('invalid',e=>e.target.setCustomValidity(invalid[language]),true);
for(const event of ['input','change'])document.addEventListener(event,e=>e.target.setCustomValidity?.(''),true);
