// Persistent, local business operations for the showcase. No external calls.
export function initOperations(s){
 s.operations??={stock:[{id:'stock-1',name:'Base coat',unit:'pz',minimum:3,quantity:12},{id:'stock-2',name:'Olio cuticole',unit:'ml',minimum:50,quantity:180}],stockMoves:[],resources:[],locations:[{id:'1',name:s.site.name,address:'Torino, Italia'}],commissions:[],templates:[],inbox:[],jobs:[],cashClose:[],audit:[]};
 return s.operations;
}
export function localOperation(s,route,b,{booking,today}){
 const o=initOperations(s),fail=()=>{throw Error('Invalid demo action')},id=()=>crypto.randomUUID(),at=()=>new Date().toISOString(),text=(x,n=500)=>String(x??'').trim().slice(0,n),required=x=>{const v=text(x);if(!v)fail();return v},num=(x,min,max)=>{const v=Number(x);if(!Number.isFinite(v)||v<min||v>max)fail();return v},cents=(x,min=0)=>Math.round(num(x,min,100000)*100),find=(xs,k)=>{const x=xs.find(x=>String(x.id)===String(k));if(!x)fail();return x},date=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x||'')||!Number.isFinite(Date.parse(x)))fail();return x},upsert=(xs,record)=>{const i=xs.findIndex(x=>x.id===record.id);if(i<0)xs.push(record);else xs[i]=record;return record};
 let result={ok:true};
 switch(route){
 case 'stock-save':{const old=b.id?find(o.stock,b.id):null;result=upsert(o.stock,{...old,id:old?.id||id(),name:required(b.name),unit:required(b.unit),minimum:num(b.minimum,0,1000000),quantity:old?.quantity||0});break}
 case 'stock-move':{const x=find(o.stock,b.id),delta=num(b.delta,-1000000,1000000);if(!delta||x.quantity+delta<0)fail();x.quantity+=delta;o.stockMoves.push({id:id(),stockId:x.id,delta,note:text(b.note),at:at()});break}
 case 'location-save':{const old=b.id?find(o.locations,b.id):null;result=upsert(o.locations,{id:old?.id||id(),name:required(b.name),address:text(b.address)});break}
 case 'resource-save':{const old=b.id?find(o.resources,b.id):null;result=upsert(o.resources,{id:old?.id||id(),name:required(b.name),locationId:text(b.locationId),capacity:Math.floor(num(b.capacity,1,100))});break}
 case 'expense':{s.expenses.push({id:id(),date:date(b.date),amount:cents(b.amount,.01),description:required(b.description)});break}
 case 'ledger-entry':{const a=find(s.appointments,b.appointmentId),type=b.type,amount=cents(b.amount,.01);if(!['payment','refund'].includes(type)||!['cash','card','bank','other'].includes(b.method))fail();const prior=s.ledger.find(x=>b.requestId&&x.requestId===b.requestId);if(prior)return prior;if(type==='payment'&&amount>(a.agreedCents||0)-(a.paidCents||0)||type==='refund'&&amount>(a.paidCents||0))fail();a.paidCents=(a.paidCents||0)+(type==='refund'?-amount:amount);result={id:id(),requestId:b.requestId,appointmentId:a.id,date:date(b.date),type,method:b.method,amount,amountCents:amount,status:'recorded',note:text(b.note)};s.ledger.push(result);break}
 case 'commission-save':{const p=find(s.providers,b.providerId);upsert(o.commissions,{id:p.id,rate:num(b.rate,0,100)});break}
 case 'cash-close':{const d=date(b.date),counted=cents(b.counted),recorded=s.ledger.filter(x=>x.date===d&&x.method==='cash').reduce((n,x)=>n+(x.type==='refund'?-x.amount:x.amount),0);upsert(o.cashClose,{id:d,date:d,counted,recorded,difference:counted-recorded,notes:text(b.notes)});break}
 case 'conversation-create':{const c=find(s.customers,b.customerId),old=o.inbox.find(x=>x.customerId===c.id&&x.status!=='closed');if(old)return old;result={id:id(),customerId:c.id,customer:c.firstName+' '+c.lastName,channel:'Inbox',status:'open',messages:[]};o.inbox.push(result);break}
 case 'conversation-status':{const c=find(o.inbox,b.id);if(!['open','human','closed'].includes(b.status))fail();c.status=b.status;break}
 case 'conversation-send':{const c=find(o.inbox,b.id);if(c.status==='closed')fail();c.messages.push({id:id(),direction:'outbound',text:required(b.text),at:at(),delivery:'recorded'});break}
 case 'template-save':{const old=b.id?find(o.templates,b.id):null;result=upsert(o.templates,{id:old?.id||id(),name:required(b.name),channel:required(b.channel),event:required(b.event),body:required(b.body)});break}
 case 'jobs-run':{let count=0;for(const x of o.jobs){if(x.status!=='pending'||x.due>today())continue;x.status='recorded';s.outbox.push({id:id(),kind:x.kind,at:at(),text:x.text,channel:'simulation'});count++}return {count}}
 case 'book-series':{if(!Array.isArray(b.items)||!b.items.length||b.items.length>12)fail();const items=[];for(let i=0;i<b.items.length;i++){try{const record=booking(s,{...b,...b.items[i],requestId:text(b.requestId)+'-'+i,source:'master'});items.push({ok:true,id:record.id})}catch(e){items.push({ok:false,error:e.message})}}return {complete:items.every(x=>x.ok),items}}
 default:return null;
 }
 o.audit.push({id:id(),at:at(),action:route});o.audit=o.audit.slice(-100);return result;
}
