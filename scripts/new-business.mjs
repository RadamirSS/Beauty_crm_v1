// Generate a separate stack configuration. No existing database or service is modified.
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
const [name,port,edge,webhook]=process.argv.slice(2);
if(!/^[a-z][a-z0-9-]{2,40}$/.test(name||'')||![port,edge,webhook].every(p=>/^\d{4,5}$/.test(p||'')&&Number(p)<=65535)||new Set([port,edge,webhook]).size!==3)throw Error('Usage: node scripts/new-business.mjs studio-name 8180 8181 8182');
const secret=()=>randomBytes(32).toString('hex');
fs.mkdirSync('.local/businesses',{recursive:true,mode:0o700});
const filename='.local/businesses/'+name+'.env';
const config={BEAUTY_PORT:port,EDGE_PORT:edge,META_WEBHOOK_PORT:webhook,BEAUTY_BASE_URL:'http://localhost:'+edge,DB_PASSWORD:secret(),DB_ROOT_PASSWORD:secret(),OWNER_TOKEN:secret(),CONNECTOR_ENCRYPTION_KEY:secret(),ADMIN_USER:'owner',ADMIN_PASSWORD:randomBytes(18).toString('base64url'),DEMO_USER:'',DEMO_PASSWORD:'',EA_API_KEY:'',META_MODE:'off'};
fs.writeFileSync(filename,Object.entries(config).map(([k,v])=>k+'='+v).join('\n')+'\n',{mode:0o600,flag:'wx'});
console.log('Separate compose project: beauty-'+name);
console.log('docker compose -p beauty-'+name+' --env-file '+filename+' up -d --build');
console.log('Complete EA installation and set EA_API_KEY in that file. Existing stacks untouched. Credentials in '+filename);
