import {$,api,el,status} from './client.js';
let session=crypto.randomUUID(),busy=false,number='';
function bubble(text,mine){const p=el('p',text);p.className='bubble'+(mine?' mine':'');$('chat').append(p);p.scrollIntoView({block:'nearest'});}
async function send(message){if(busy)return;if(!number)number=$('phone').value;busy=true;$('send').disabled=true;bubble(message,true);try{const r=await api('chat',{session,phone:number,message});bubble(r.reply,false);$('phone').readOnly=true;status('');}catch(e){status(e.message);if(!$('phone').readOnly)number='';}finally{busy=false;$('send').disabled=false;}}
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const m=$('message').value;$('message').value='';send(m);});$('reset').addEventListener('click',()=>{if(busy)return;session=crypto.randomUUID();number='';$('phone').readOnly=false;$('chat').replaceChildren();bubble('Ciao! Scrivi PRENOTA per iniziare.',false);status('');});
