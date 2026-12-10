// Public perimeter: only customer pages/API are anonymous. Staff tools require HTTP Basic over HTTPS.
import http from 'node:http';
import {timingSafeEqual} from 'node:crypto';
const env=process.env;
function equal(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y);}
const publicFiles=new Set(['','index.html','prenota.html','chat.html','demo.html','style.css','client.js','landing.js','booking.js','chat.js','i18n.js','demo.js','portfolio.svg','i18n-core.js','messages.json','crm.css','images/studio.jpg','images/beauty.jpg','images/portrait.jpg']);
const publicApis=new Set(['health','catalog','slots','booking-days','book','manage','waitlist','chat','profile','site-content']);
const limits=new Map();
http.createServer((req,res)=>{
 const rawPath=String(req.url||'').split('?')[0];if(!rawPath.startsWith('/')||/%|\\|\/\/|(?:^|\/)\.{1,2}(?:\/|$)/.test(rawPath)){res.writeHead(400);return res.end('Invalid path.');}
 const url=new URL(req.url,'http://localhost');const p=url.pathname;
 if(/%|\\|\/\//.test(p)){res.writeHead(400);return res.end('Invalid path.');}
 const api=p.startsWith('/studio/api/')?p.slice(12):null;
 const workspaceRoute=p==='/studio/workspace'||p.startsWith('/studio/workspace/')||p.startsWith('/studio/api/workspace/');
 if(workspaceRoute&&env.STAFF_EDGE_PASSWORD){const expected='Basic '+Buffer.from(String(env.STAFF_EDGE_USER||'staff')+':'+env.STAFF_EDGE_PASSWORD).toString('base64');if(!equal(req.headers.authorization,expected)){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Beauty CRM staff", charset="UTF-8"','Cache-Control':'no-store'});return res.end('Staff access required.');}}
 const integrationRoute=env.INTEGRATION_PLATFORM==='test'&&(/^\/integrations\/webhook\/[a-zA-Z0-9_-]{1,160}$/.test(p)||/^\/integrations\/calendar\/[a-zA-Z0-9_-]{1,160}\/[a-zA-Z0-9_-]{43}\.ics$/.test(p));
 const mcpRoute=env.BEAUTY_MCP_MODE==='test'&&['/mcp','/.well-known/oauth-protected-resource','/.well-known/oauth-protected-resource/mcp'].includes(p);
 const isPublic=mcpRoute||integrationRoute||workspaceRoute||p==='/'||(p.startsWith('/studio/')&&publicFiles.has(p.slice(8)))||(api!==null&&publicApis.has(api));
 if(!isPublic){
  const expected='Basic '+Buffer.from(env.STAFF_EDGE_PASSWORD?String(env.STAFF_EDGE_USER||'staff')+':'+env.STAFF_EDGE_PASSWORD:env.ADMIN_USER+':'+env.ADMIN_PASSWORD).toString('base64');
  const owner=env.ADMIN_PASSWORD&&equal(req.headers.authorization,expected);
  const demoExpected='Basic '+Buffer.from(env.DEMO_USER+':'+env.DEMO_PASSWORD).toString('base64');
  const ownerOnly=api!==null||p==='/studio/lab.html'||p==='/studio/lab.js'||p.startsWith('/index.php/')||(p==='/studio/workspace'||p.startsWith('/studio/workspace/'))||p.startsWith('/studio/api/workspace/')||p==='/studio/owner.html'||p==='/studio/owner.js'||p.startsWith('/studio/api/owner/');
  const demo=!env.STAFF_EDGE_PASSWORD&&!ownerOnly&&env.DEMO_PASSWORD&&equal(req.headers.authorization,demoExpected);
  if(!owner&&!demo){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Studio Sofia staff", charset="UTF-8"','Cache-Control':'no-store'});return res.end('Staff access required.');}
 }
 if(p==='/'){res.writeHead(302,{Location:'/studio/demo.html'});return res.end();}
 if((api!==null||mcpRoute)&&['POST','GET'].includes(req.method)){
  const ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress)+':'+req.method;const now=Date.now();let hit=limits.get(ip);if(!hit||now-hit.at>60000){hit={at:now,n:0};limits.set(ip,hit);}if(++hit.n>(req.method==='POST'?90:240)){res.writeHead(429,{'Content-Type':'application/json','Retry-After':'60'});return res.end(JSON.stringify({error:'Please try again in a minute.'}));}
  if(limits.size>10000)for(const [k,v]of limits)if(now-v.at>60000)limits.delete(k);
 }
 // Direct CRM API and native anonymous booking are never exposed. The shared gateway owns public writes.
 if(/^\/index\.php\/(api|booking|booking_cancellation|booking_confirmation|installation|console|test)(\/|$)/i.test(p)){res.writeHead(403);return res.end('Use the booking gateway.');}
 if(!['GET','HEAD'].includes(req.method)&&p.startsWith('/index.php/')&&!['/index.php/login/validate','/index.php/login','/index.php/logout'].includes(p)){res.writeHead(403,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Demo: create and reschedule appointments through the shared website or chat booking gateway.'}));}
 const headers={...req.headers,connection:'close',host:req.headers.host,'x-forwarded-proto':req.headers['x-forwarded-proto']||'http'};
 if(!isPublic&&api!==null)headers.authorization='Bearer '+env.OWNER_TOKEN;
 const upstream=http.request({agent:false,hostname:mcpRoute||integrationRoute||api!==null?'127.0.0.1':'crm',port:integrationRoute?3001:mcpRoute||api!==null?3000:80,path:api!==null?'/api/'+api+url.search:req.url,method:req.method,headers},r=>{
  res.writeHead(r.statusCode,{...r.headers,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'camera=(), microphone=(), geolocation=()',...(workspaceRoute||integrationRoute||mcpRoute?{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}:{})});r.pipe(res);
 });upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('Studio is starting. Please try again.');});req.pipe(upstream);
}).listen(3002,'0.0.0.0');
