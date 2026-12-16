import {t} from './i18n.js';
import {$,api,el,status} from './client.js';
let session=crypto.randomUUID(),busy=false,number='';const business=window.__BEAUTY_BUSINESS__||'legacy';$('chat-crm-link').href='/studio/workspace/?business='+encodeURIComponent(business)+'&mode='+(business==='salon'?'salon':'solo')+'#calendar';
function bubble(text,mine){const p=el('p',text);p.className='bubble'+(mine?' mine':'');$('chat').append(p);p.scrollIntoView({block:'nearest'});}
async function send(message,label=message){if(busy||!String(message||'').trim())return;if(!number)number=$('phone').value.trim();busy=true;setBusy(true);bubble(label,true);status(t("Risposta in preparazione…"));try{const r=await api('chat',{session,phone:number,message});bubble(r.reply,false);controls(r);$('phone').readOnly=true;status('');}catch(e){status(e.message);if(!$('phone').readOnly)number='';}finally{busy=false;setBusy(false);}}
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const m=$('message').value;$('message').value='';send(m);});$('reset').addEventListener('click',()=>{if(busy)return;session=crypto.randomUUID();number='';$('phone').readOnly=false;$('chat').replaceChildren();bubble(t('Ciao! Scrivi PRENOTA per iniziare.'),false);controls();status('');});

const actions=document.createElement('div');actions.className='chat-actions';document.getElementById('chat-form').before(actions);
function setBusy(value){$('send').disabled=value;$('reset').disabled=value;$('message').disabled=value;for(const x of actions.querySelectorAll('button,input'))x.disabled=value;}
function controls(r={}){actions.replaceChildren();let choices=r.choices||[];if(['date','move-date'].includes(r.step)){const d=document.createElement('input');d.type='date';d.min=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());d.setAttribute('aria-label',t('Data'));d.onchange=()=>send(d.value);actions.append(d);}
if(!choices.length&&!['date','move-date'].includes(r.step))choices=['reminder','confirm','move-confirm','cancel-confirm'].includes(r.step)?[{value:'SI',label:'SI'},{value:'NO',label:'NO'}]:r.step==='wait'?[{value:'LISTA',label:'LISTA'},{value:'PRENOTA',label:'PRENOTA'}]:['PRENOTA','SPOSTA','ANNULLA','RESET'].map(value=>({value,label:value==='RESET'?'Reset':value}));
for(const c of choices){const b=document.createElement('button');b.type='button';b.textContent=t(c.label);b.onclick=()=>send(c.value,t(c.label));actions.append(b);}}
controls();
