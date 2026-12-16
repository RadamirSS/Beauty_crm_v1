// Pure helpers. Nothing here sends a message.
export function salesContact(raw={}){
 const email=String(raw.email||'').trim(),phone=String(raw.whatsapp||'').trim().replace(/^\+/,'').replace(/[ ()-]/g,'');
 return {email:/^[^\s@?&#/]+@[^\s@?&#/]+\.[^\s@?&#/]+$/.test(email)&&!/[\r\n]/.test(email)?email:'',whatsapp:/^[1-9]\d{6,14}$/.test(phone)?phone:''};
}
export function contactLinks(raw,subject,message){
 const c=salesContact(raw),body=encodeURIComponent(String(message||subject)),title=encodeURIComponent(String(subject));
 return {email:c.email?'mailto:'+c.email+'?subject='+title+'&body='+body:'',whatsapp:c.whatsapp?'https://wa.me/'+c.whatsapp+'?text='+body:''};
}
export function savingsHours({bookings,minutes,days,share}){
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,Number(v)||0));
 return clamp(bookings,1,100)*clamp(minutes,1,60)*clamp(days,1,31)*clamp(share,0,100)/6000;
}
