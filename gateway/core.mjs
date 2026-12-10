export class PilotError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new PilotError(status, message); };
export function phone(value) {
  const clean = String(value ?? '').replace(/[\s()-]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(clean)) fail(400, 'Inserisci un telefono internazionale, ad esempio +39…');
  return clean;
}
export function localDay(now = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
}
export function validDay(value, now = new Date()) {
  const s = String(value ?? '');
  const d = new Date(s+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(+d) || d.toISOString().slice(0,10)!==s) fail(400,'Data non valida.');
  const today=localDay(now), max=new Date(today+'T00:00:00Z'); max.setUTCDate(max.getUTCDate()+60);
  if(s<today || s>max.toISOString().slice(0,10)) fail(400,'Scegli una data nei prossimi 60 giorni.');
  return s;
}
export function validWallTime(day,time){
  const d=new Date(day+'T'+time+':00'),same=x=>Number.isFinite(+x)&&localDay(x)===day&&String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')===time;
  if(!same(d)||same(new Date(+d+3600000))||same(new Date(+d-3600000)))fail(400,'Orario non valido.');
  return time;
}
export function normalizeBooking(b) {
  const name=String(b.name??'').trim();
  if(name.length<2||name.length>80) fail(400,'Inserisci il nome.');
  const email=String(b.email??'').trim().toLowerCase();
  if(email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>150)) fail(400,'Email non valida.');
  const serviceId=Number(b.serviceId), providerId=Number(b.providerId);
  if(!Number.isSafeInteger(serviceId)||serviceId<1||!Number.isSafeInteger(providerId)||providerId<1) fail(400,'Servizio non valido.');
  const time=String(b.time??'');
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(400,'Orario non valido.');
  const day=validDay(b.date);validWallTime(day,time);
  return {name,email,phone:phone(b.phone),serviceId,providerId,date:day,time,reminders:b.reminders===true};
}
export function safeCatalog(services,providers) {
  return services.map(s=>({id:Number(s.id),name:String(s.name),duration:Number(s.duration),price:Number(s.price),currency:String(s.currency||'EUR'),description:String(s.description||''),providers:providers.filter(p=>p.timezone==='Europe/Rome'&&Array.isArray(p.services)&&p.services.map(Number).includes(Number(s.id))).map(p=>({id:Number(p.id),name:[p.firstName,p.lastName].filter(Boolean).join(' ')}))})).filter(s=>s.providers.length && s.duration>0 && Number.isFinite(s.price));
}
export function serial() {
  let tail=Promise.resolve();
  return fn=>{ const run=tail.then(fn,fn); tail=run.catch(()=>{}); return run; };
}
export function reminderDue(start, now, hours) {
  const left=(+new Date(start.replace(' ','T'))-+now)/3600000;
  return left>0 && left<=hours && (hours===2 || left>2);
}
