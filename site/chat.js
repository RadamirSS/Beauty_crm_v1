import {t} from './i18n.js';
import {$,api,el,status} from './client.js';
let session=crypto.randomUUID(),busy=false,number='';
function bubble(text,mine){const p=el('p',text);p.className='bubble'+(mine?' mine':'');$('chat').append(p);p.scrollIntoView({block:'nearest'});}
async function send(message){if(busy)return;if(!number)number=$('phone').value;busy=true;$('send').disabled=true;bubble(message,true);try{const r=await api('chat',{session,phone:number,message});bubble(r.reply,false);controls(r);$('phone').readOnly=true;status('');}catch(e){status(e.message);if(!$('phone').readOnly)number='';}finally{busy=false;$('send').disabled=false;}}
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const m=$('message').value;$('message').value='';send(m);});$('reset').addEventListener('click',()=>{if(busy)return;session=crypto.randomUUID();number='';$('phone').readOnly=false;$('chat').replaceChildren();bubble('Ciao! Scrivi PRENOTA per iniziare.',false);status('');});

const actions=document.createElement('div');actions.className='chat-actions';document.getElementById('chat-form').before(actions);
function controls(r={}){actions.replaceChildren();let choices=r.choices||[];if(['date','move-date'].includes(r.step)){const d=document.createElement('input');d.type='date';d.min=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());d.setAttribute('aria-label',t('Data'));d.onchange=()=>send(d.value);actions.append(d);}
if(!choices.length&&!['date','move-date'].includes(r.step))choices=['reminder','confirm','move-confirm','cancel-confirm'].includes(r.step)?[{value:'SI',label:'SI'},{value:'NO',label:'NO'}]:r.step==='wait'?[{value:'LISTA',label:'LISTA'},{value:'PRENOTA',label:'PRENOTA'}]:['PRENOTA','SPOSTA','ANNULLA','RESET'].map(value=>({value,label:value==='RESET'?'Reset':value}));
for(const c of choices){const b=document.createElement('button');b.type='button';b.textContent=t(c.label);b.onclick=()=>send(c.value);actions.append(b);}}
controls();
