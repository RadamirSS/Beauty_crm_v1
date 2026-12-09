import {api} from './client.js';
try{const c=await api('catalog');document.getElementById('health').textContent='● CRM online · '+c.length+' trattamenti · notifiche simulate';}catch{document.getElementById('health').textContent='CRM momentaneamente non disponibile';}
