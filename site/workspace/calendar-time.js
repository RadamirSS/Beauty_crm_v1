export function nextDay(day){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
export function onDay(event,day){return event.start<nextDay(day)+' 00:00:00'&&event.end>day+' 00:00:00';}
const minute=value=>Number(value.slice(11,13))*60+Number(value.slice(14,16));
export function clipToDay(event,day){return {start:event.start.slice(0,10)<day?0:minute(event.start),end:event.end.slice(0,10)>day?1440:minute(event.end)};}
