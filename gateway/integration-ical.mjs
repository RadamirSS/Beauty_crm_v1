import {fail} from './core.mjs';
import {string,providerError} from './integration-platform.mjs';
// Explicit, operator-approved origins only. No arbitrary URL fetching, redirects, discovery or embedded credentials.
export function calendarEndpoint(provider,raw,env){
 let u;try{u=new URL(string(raw,2048));}catch{fail(400,'Invalid calendar URL');}
 if(u.protocol!=='https:'||u.username||u.password||u.hash||u.port)fail(400,'HTTPS calendar endpoint required');
 if(provider==='icloud'){if(!/^(?:p\d+-)?caldav\.icloud\.com$/i.test(u.hostname)||u.search)fail(400,'Use an Apple CalDAV calendar resource');}
 else {const allowed=String(env.CALENDAR_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);if(!allowed.includes(u.origin))fail(403,'Calendar origin is not approved by operator');if(provider==='caldav'&&u.search)fail(400,'CalDAV resource URL must not contain a query');}
 return u.href;
}
export function legacyCalendarConfig(provider,b,env){
 const url=calendarEndpoint(provider,b.url,env);
 if(provider==='ics-import')return {url};
 return {url,username:string(b.username,254),password:string(b.password,512)};
}
const UTC=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;
function utc(value){const m=UTC.exec(value);if(!m)throw providerError('Unsupported floating or timezone-specific calendar time');const s=m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':'+m[5]+':'+m[6]+'Z',d=new Date(s);if(!Number.isFinite(+d)||d.toISOString().slice(0,19)!==s.slice(0,19))throw providerError('Invalid calendar timestamp');return d.toISOString();}
function unfold(value){if(typeof value!=='string'||value.length>1000000)throw providerError('Calendar response too large');const rows=value.replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);if(rows[0]!=='BEGIN:VCALENDAR'||!rows.includes('END:VCALENDAR'))throw providerError('Invalid iCalendar document');return rows;}
const range=(start,end)=>{const a=utc(start),b=utc(end);if(a>=b)throw providerError('Invalid calendar interval');return {start:a,end:b};};
// Strict UTC, non-recurring subset. Reject unsupported entries instead of pretending they are free time.
export function parseBusyCalendar(value,{freeBusyOnly=false}={}){
 const lines=unfold(value),intervals=[];let event=null,free=false;
 for(const line of lines){if(line==='BEGIN:VEVENT'){if(freeBusyOnly)throw providerError('Expected free-busy response');event={};continue;}if(line==='END:VEVENT'){if(!event)throw providerError('Invalid event');if(event.unsupported)throw providerError('Recurring, all-day or timezone-specific ICS requires a full parser');if(event.status!=='CANCELLED'&&event.transp!=='TRANSPARENT'){if(!event.start||!event.end)throw providerError('Missing event time');intervals.push(range(event.start,event.end));}event=null;continue;}if(line==='BEGIN:VFREEBUSY'){free=true;continue;}if(line==='END:VFREEBUSY'){free=false;continue;}
  if(event){const pos=line.indexOf(':');if(pos<0)continue;const k=line.slice(0,pos),v=line.slice(pos+1);if(/^(RRULE|RDATE|EXDATE|RECURRENCE-ID|DURATION)(?:;|$)/.test(k)||/^(DTSTART|DTEND);/.test(k))event.unsupported=true;else if(k==='DTSTART')event.start=v;else if(k==='DTEND')event.end=v;else if(k==='STATUS')event.status=v;else if(k==='TRANSP')event.transp=v;}
  if(free&&/^FREEBUSY(?:;[^:]*)?:/.test(line)){const [name,...parts]=line.split(':');if(name.includes('FBTYPE=FREE'))continue;for(const value of parts.join(':').split(',')){const [a,b,...rest]=value.split('/');if(rest.length||!a||!b)throw providerError('Unsupported free-busy period');intervals.push(range(a,b));}}
 }
 if(event||free)throw providerError('Incomplete calendar response');
 if(freeBusyOnly&&!lines.includes('BEGIN:VFREEBUSY'))throw providerError('CalDAV server did not return VFREEBUSY');
 return intervals;
}
async function boundedText(response){if(!response.ok)throw providerError('Calendar HTTP '+response.status,{retryable:response.status===429||response.status>=500});const reader=response.body?.getReader();if(!reader)throw providerError('Calendar body unavailable');let size=0;const chunks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1000000){await reader.cancel();throw providerError('Calendar response too large');}chunks.push(value);}}finally{reader.releaseLock();}return Buffer.concat(chunks).toString('utf8');}
export async function fetchLegacyBusy(provider,c,env,{from,to,fetcher=fetch}){
 const url=calendarEndpoint(provider,c.url,env);let options={method:'GET',headers:{Accept:'text/calendar'}};
 if(provider!=='ics-import'){const fmt=v=>new Date(v).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');options={method:'REPORT',headers:{Authorization:'Basic '+Buffer.from(c.username+':'+c.password).toString('base64'),'Content-Type':'application/xml; charset=utf-8',Accept:'text/calendar',Depth:'1'},body:'<?xml version="1.0" encoding="utf-8"?><C:free-busy-query xmlns:C="urn:ietf:params:xml:ns:caldav"><C:time-range start="'+fmt(from)+'" end="'+fmt(to)+'"/></C:free-busy-query>'};}
 let r;try{r=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(10000)});}catch{throw providerError('Calendar transport unavailable',{retryable:true});}
 return parseBusyCalendar(await boundedText(r),{freeBusyOnly:provider!=='ics-import'}).filter(x=>Date.parse(x.start)<Date.parse(to)&&Date.parse(x.end)>Date.parse(from));
}
