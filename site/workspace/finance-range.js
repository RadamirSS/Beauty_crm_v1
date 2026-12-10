// Receipt/expense cards follow accounting dates; appointment value follows booking dates.
export function accountingTotals(ledger,expenses,from,to){
 const within=x=>x.date>=from&&x.date<=to;
 return {received:ledger.filter(within).reduce((n,x)=>n+(x.type==='refund'?-x.amount:x.amount),0),expenses:expenses.filter(within).reduce((n,x)=>n+x.amount,0)};
}
export function estimatedCommission(appointments,providerId,rate){return Math.round(appointments.filter(a=>String(a.providerId)===String(providerId)&&a.status==='completed').reduce((n,a)=>n+(a.paidCents||0),0)*rate/100);}
