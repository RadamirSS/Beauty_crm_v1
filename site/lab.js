import {dateLabel} from './i18n.js';
import {$,api,el,status} from './client.js';
async function load(){try{const h=await api('health');status('API CRM: '+(h.crmConfigured?'chiave configurata':'configurazione mancante')+' · Meta: '+h.metaMode);const a=await api('outbox');if(!a.length){$('outbox').textContent='Nessuna notifica';return;}$('outbox').replaceChildren(...a.slice().reverse().map(n=>{const d=el('article','');d.className='panel';d.append(el('strong',n.kind+' · '+dateLabel(n.at)),el('p',n.text));return d;}));}catch(e){status(e.message);}}
$('refresh').addEventListener('click',load);$('tick').addEventListener('click',async()=>{try{await api('tick',{});await load();}catch(e){status(e.message);}});load();
