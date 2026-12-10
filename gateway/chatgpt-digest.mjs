export function digestWindow(at=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(at).map(p=>[p.type,p.value]));
 const today=parts.year+'-'+parts.month+'-'+parts.day,prior=new Date(today+'T12:00:00Z');prior.setUTCDate(prior.getUTCDate()-1);
 return {today,yesterday:prior.toISOString().slice(0,10),due:Number(parts.hour)>=8};
}
export function digestPayload({business,finance,today,attention={}},window){
 const counts=business.statuses||{};return {version:1,test:true,timezone:'Europe/Rome',reportDate:window.yesterday,scheduleDate:window.today,currency:'EUR',units:'integer cents',appointments:business.appointments,completed:counts.completed||0,noShow:counts.no_show||0,cancelled:counts.cancelled||0,uniqueClients:business.uniqueClients,servicePayments:finance.servicePayments,refunds:finance.refunds,tips:finance.tips,netReceipts:finance.netReceipts,expenses:finance.expenses,netCashFlow:finance.netCashFlow,todayAppointments:today.appointments,arrivalUnconfirmed:attention.arrivalUnconfirmed??null,checkoutPending:attention.checkoutPending??null,outstandingVisits:attention.outstandingVisits??null,outstandingCents:attention.outstandingCents??null,waiting:attention.waiting??null,highPriorityWaiting:attention.highPriorityWaiting??null,note:'Aggregate internal test report; not fiscal accounting. No customer identities.'};
}
