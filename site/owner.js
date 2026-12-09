import {language} from './i18n.js';
import {$,el,option,status} from './client.js';
let auth='',info=null,busy=false;
async function call(path,body){
  const r=await fetch('/studio/api/owner/'+path,{method:body===undefined?'GET':'POST',headers:{...(auth?{Authorization:'Bearer '+auth}:{}),'Content-Type':'application/json','X-Beauty-Language':language},cache:'no-store',body:body===undefined?undefined:JSON.stringify(body)});
  const x=await r.json();if(!r.ok)throw Error(x.error||'Errore');return x;
}
function render(){
  const p=info.providers.find(x=>x.id===$('provider').value);
  if(!p)return;
  const blocked=p.mode==='planned'||(p.id==='easy-external'&&!info.externalEnabled);
  $('company-field').hidden=!p.fields.includes('company');
  $('secret-field').hidden=!p.fields.includes('key');
  $('secret').required=!blocked;
  $('company').required=p.fields.includes('company');
  $('confirm-field').hidden=p.mode!=='booking';
  $('details').textContent=blocked?'Connettore non disponibile o endpoint esterno non abilitato.':p.mode==='probe'?'Verifica in sola lettura. Non può essere attivato per prenotazioni.':p.id==='easy-external'?'Endpoint HTTPS di prova approvato dal gestore.':'Chiave API da Settings in Easy!Appointments.';
  $('probe').disabled=blocked||busy;
  $('activate').disabled=blocked||busy||p.mode!=='booking'||(!info.canSwitch&&info.active!==p.id);
  $('capabilities').replaceChildren(...[
    'Autenticazione e catalogo: verifica disponibile',
    p.mode==='booking'?'Prenotazioni, modifica, annullamento: adattatore esistente; test runtime richiesto':'Prenotazioni, modifica, annullamento: non implementati',
    'Webhook, sincronizzazione bidirezionale e migrazione: da implementare'
  ].map(t=>el('p',t)));
}
async function load(){
  info=await call('status');
  $('active').textContent=info.providers.find(p=>p.id===info.active)?.name+' · '+(info.configured?'chiave configurata (non verificata ora)':'da configurare');
  $('switch-status').textContent=info.canSwitch?'Cambio consentito solo dopo controllo CRM vuoto.':'Cambio CRM bloccato: esistono dati di prenotazione.';
  const previous=$('provider').value;$('provider').replaceChildren(...info.providers.map(p=>option(p.id,p.name)));
  $('provider').value=previous||info.active;render();
}
$('login').addEventListener('submit',async e=>{e.preventDefault();auth=$('owner-token').value;$('owner-token').value='';try{await load();$('workspace').hidden=false;status('Accesso autorizzato.');}catch(e){auth='';status(e.message);}});
$('provider').addEventListener('change',()=>{$('secret').value='';$('probe-result').textContent='';render();});
async function run(action){
  if(busy)return;busy=true;render();try{
    if(action==='activate'&&!$('confirm').checked)throw Error('Conferma ambiente demo isolato.');
    const data={provider:$('provider').value,company:$('company').value,key:$('secret').value,confirmDemo:$('confirm').checked};
    const result=await call(action,data);
    $('probe-result').textContent=(action==='activate'?'CRM configurato. ':'Connessione verificata in lettura. ')+'Controlli: '+result.verified.join(', ')+' · servizi letti: '+result.sampleServices+'. Scrittura non verificata.';
    if(action==='activate')await load();
  }catch(e){$('probe-result').textContent=e.message;}finally{$('secret').value='';busy=false;render();}
}
$('connect').addEventListener('submit',e=>{e.preventDefault();run('probe');});
$('activate').addEventListener('click',()=>{if($('connect').reportValidity())run('activate');});
$('logout').addEventListener('click',()=>{auth='';info=null;$('secret').value='';$('company').value='';$('workspace').hidden=true;$('probe-result').textContent='';status('Disconnesso.');});

// The HTTPS perimeter authenticates the owner without exposing a gateway token.
try{await load();$('workspace').hidden=false;$('login').closest('section').hidden=true;}catch{}
