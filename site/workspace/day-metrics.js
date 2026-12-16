// Pure presentation calculations. Availability estimates are not booking slots.
const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const mins=t=>{const m=String(t||'').match(/(?:^|[ T])(\d{2}):(\d{2})/);return m?Number(m[1])*60+Number(m[2]):NaN};
const merge=xs=>{const out=[];for(const [a,b] of xs.filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a).sort((a,b)=>a[0]-b[0])){const prev=out.at(-1);if(prev&&a<=prev[1])prev[1]=Math.max(prev[1],b);else out.push([a,b]);}return out};
const subtract=(xs,cut)=>cut.reduce((out,[a,b])=>out.flatMap(([l,r])=>b<=l||a>=r?[[l,r]]:[[l,Math.max(l,a)],[Math.min(r,b),r]].filter(([x,y])=>y>x)),xs);
const sum=xs=>xs.reduce((n,[a,b])=>n+b-a,0);
const interval=(x,day)=>{if(!x.start||!x.end)return [];const sd=x.start.slice(0,10),ed=x.end.slice(0,10);if(sd>day||ed<day)return [];return [[sd<day?0:mins(x.start),ed>day?1440:mins(x.end)]]};
export function dayCapacity(provider,day,appointments=[],blocks=[],services=[]){
 const plan=Object.hasOwn(provider?.workingPlanExceptions||{},day)?provider.workingPlanExceptions[day]:provider?.workingPlan?.[weekdays[new Date(day+'T12:00:00Z').getUTCDay()]];
 if(!plan)return {available:0,booked:0,free:0,percent:null,windows:0};
 const same=x=>String(x.providerId)===String(provider.id);
 const work=merge([[mins(plan.start),mins(plan.end)]]),breaks=merge((plan.breaks||[]).map(b=>[mins(b.start),mins(b.end)]));
 const usable=subtract(subtract(work,breaks),merge(blocks.filter(same).flatMap(x=>interval(x,day))));
 const occupied=merge(appointments.filter(a=>!['cancelled','no_show'].includes(a.status)).flatMap(a=>(a.allocations?.length?a.allocations:[a]).filter(same).flatMap(x=>{const svc=services.find(s=>String(s.id)===String(x.serviceId));return interval(x,day).map(([l,r])=>[Math.max(0,l-Number(svc?.before||0)),Math.min(1440,r+Number(svc?.after||0))])})));
 const free=subtract(usable,occupied),available=sum(usable),remaining=sum(free),booked=available-remaining;
 return {available,booked,free:remaining,percent:available?Math.round(booked/available*100):null,windows:free.filter(([a,b])=>b-a>=30).length};
}
export function dailyVisits(rows,day){return rows.filter(a=>a.start?.slice(0,10)===day&&!['cancelled','no_show'].includes(a.status)).sort((a,b)=>a.start.localeCompare(b.start));}
export function attentionCounts(rows,now,waitlist){const started=rows.filter(a=>a.start<=now&&!['cancelled','no_show'].includes(a.status));return {arrival:started.filter(a=>a.status==='confirmed').length,checkout:started.filter(a=>!a.checkedOut&&(a.status==='completed'||a.status==='arrived'&&a.end<=now)).length,unpaid:started.filter(a=>a.checkedOut&&Number.isFinite(a.agreedCents)&&a.agreedCents>Number(a.paidCents||0)).length,waiting:waitlist.filter(w=>['pending','offered'].includes(w.status)).length}}
