import {t,language} from './i18n.js';
export const $=id=>document.getElementById(id);
export async function api(path,body){
  const r=await fetch('/studio/api/'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-Beauty-Language':language},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
  const data=await r.json();if(!r.ok)throw Error(data.error||'Errore');return data;
}
export function el(tag,text){const e=document.createElement(tag);e.textContent=t(text);return e;}
export function status(message,id='status'){$(id).textContent=t(message);}
export function option(value,label){const e=el('option',label);e.value=value;return e;}
