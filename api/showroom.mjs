import {createSharedHandler,makeDemoAuth,redisStore} from '../showroom/shared-server.mjs';
let dispatch;
function handler(){if(!dispatch){dispatch=createSharedHandler({store:redisStore(process.env.BEAUTY_SHARED_REDIS_URL,process.env.BEAUTY_SHARED_REDIS_TOKEN,process.env.BEAUTY_SHARED_NAMESPACE||'preview'),auth:makeDemoAuth(process.env.BEAUTY_SHARED_SESSION_SECRET,process.env.BEAUTY_SHARED_ADMIN_PASSWORD)})}return dispatch}
export default async function endpoint(req,res){
 res.setHeader('Cache-Control','no-store, private');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('X-Content-Type-Options','nosniff');
 if(process.env.BEAUTY_SHARED_DEMO!=='1')return res.status(404).json({error:'Shared demo disabled'});
 try{
  const url=new URL(req.url,'https://'+req.headers.host),cookie=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('beauty_demo_session='))?.slice('beauty_demo_session='.length)||'';
  const clientCookie=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('beauty_demo_client='))?.slice('beauty_demo_client='.length)||'';
  const origin=req.headers.origin;let sameOrigin=false;try{sameOrigin=new URL(origin).host===req.headers.host&&new URL(origin).protocol==='https:'}catch{}
  const out=await handler()({business:url.searchParams.get('business'),path:url.searchParams.get('path'),method:req.method,body:typeof req.body==='string'?JSON.parse(req.body||'{}'):req.body||{},language:req.headers['x-beauty-language'],session:cookie,clientSession:clientCookie,ip:String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim(),sameOrigin});
  if(out.cookie)res.setHeader('Set-Cookie','beauty_demo_session='+out.cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800');
  if(out.clientCookie)res.setHeader('Set-Cookie','beauty_demo_client='+out.clientCookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800');
  if(out.clearClientCookie)res.setHeader('Set-Cookie','beauty_demo_client=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  if(out.clearCookie)res.setHeader('Set-Cookie','beauty_demo_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  return res.status(out.status).json(out.body)
 }catch(e){return res.status(503).json({error:'Shared demo configuration or storage unavailable'})}
}
