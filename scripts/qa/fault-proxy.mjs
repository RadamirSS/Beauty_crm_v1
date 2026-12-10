import http from 'node:http';
let drop=false,delay=0;
http.createServer(async(req,res)=>{if(req.url==='/control'){let s='';for await(const c of req)s+=c;const b=JSON.parse(s||'{}');drop=b.drop===true;delay=Math.max(0,Math.min(Number(b.delay)||0,1500));res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true}));}
const lose=drop&&req.method==='POST'&&req.url==='/index.php/api/v1/appointments';if(lose)drop=false;
const r=http.request({hostname:'crm',port:80,path:req.url,method:req.method,headers:req.headers},async upstream=>{if(lose){upstream.resume();upstream.on('end',()=>res.destroy());return;}if(delay)await new Promise(r=>setTimeout(r,delay));res.writeHead(upstream.statusCode,upstream.headers);upstream.pipe(res);});r.on('error',()=>{res.writeHead(503);res.end();});req.pipe(r);}).listen(3000,'0.0.0.0');
