// Only used by the local browser runtime for a fresh named-business demo.
export function enrichBrowserFixtures(s,business,today){
 if(!['nails','salon'].includes(business)||s.browserFixtureVersion||!s.services.length)return s;
 const add=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
 const plan=(p,d)=>Object.hasOwn(p.workingPlanExceptions||{},d)?p.workingPlanExceptions[d]:p.workingPlan?.[weekdays[new Date(d+'T12:00:00Z').getUTCDay()]];
 const names=['Emma','Claudia','Irene','Bianca','Marta','Sara','Livia','Beatrice','Noemi','Viola','Elisa','Greta','Nina','Paola','Chiara','Lara','Adele','Teresa','Lucia','Mia','Alba','Rebecca','Ilaria','Serena','Rosa','Lidia','Diana','Olivia'];
 const surnames=['Demo Romano','Demo Costa','Demo Fontana','Demo Villa','Demo Leone','Demo Gallo','Demo Marino'];
 const firstId=Math.max(0,...s.customers.map(c=>Number(c.id)||0))+1;
 const people=names.map((firstName,i)=>({id:firstId+i,firstName,lastName:surnames[i%surnames.length],phone:'',email:'',notes:'',tags:[],waitPriority:1+i%5,sampleProfile:false}));
 s.customers.push(...people);let id=Math.max(0,...s.appointments.map(a=>Number(a.id)||0))+1;
 const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'),minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
 function insert(day,svc,c,start,status){
 const p=s.providers.find(p=>svc.providers.includes(p.id)&&plan(p,day));if(!p)return false;const w=plan(p,day),end=start+svc.duration,from=start-Number(svc.before||0),to=end+Number(svc.after||0);
 if(from<minute(w.start)||to>minute(w.end)||(w.breaks||[]).some(b=>from<minute(b.end)&&to>minute(b.start)))return false;
 if(s.appointments.some(a=>a.providerId===p.id&&a.start.slice(0,10)===day&&a.status!=='cancelled'&&minute(a.start.slice(11,16))<to&&minute(a.end.slice(11,16))>from))return false;
 const amount=Math.round(svc.price*100),paid=status==='completed'?amount:0,a={id:id++,serviceId:svc.id,providerId:p.id,customerId:c.id,customer:c.firstName+' '+c.lastName,service:svc.name,start:day+' '+clock(start)+':00',end:day+' '+clock(end)+':00',duration:svc.duration,agreedCents:amount,paidCents:paid,status,source:'website',locationId:p.locationId||'1',checkedOut:status==='completed'};
 if(paid){a.receipt={base:amount,extras:[],discount:0,total:amount,paid:amount,tip:0,currentPaidCents:amount,currentBalanceCents:0};s.ledger.push({id:'fixture-payment-'+a.id,appointmentId:a.id,date:day,type:'payment',amount:paid,amountCents:paid,method:a.id%2?'card':'cash',status:'recorded'});}s.appointments.push(a);return true;
 }
 const services=s.services.filter(x=>!x.bundleId&&!x.archived);let placed=0;
 if(services.length){for(let offset=1;offset<=70&&placed<28;offset++)if(insert(add(today,-offset),services[placed%services.length],people[placed],600,placed%9===8?'cancelled':'completed'))placed++;
 for(let offset=2;offset<=6;offset++)insert(add(today,offset),services[offset%services.length],people[offset],900,'confirmed');}
 for(let i=0;i<2;i++){const c=people[i],svc=s.services[i%s.services.length];s.waitlist.push({id:Math.max(0,...s.waitlist.map(w=>Number(w.id)||0))+1,customer:c.firstName+' '+c.lastName,customerId:c.id,phone:'',serviceId:svc.id,providerId:svc.providers[0],date:add(today,3+i),priority:i?3:5,status:'pending',offered:false,createdAt:today+'T09:00:00Z'});}
 s.browserFixtureVersion=2;return s;
}
