// Conservative availability overlay. Native provider writes remain prohibited.
export const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
export const wall=value=>Date.parse(String(value).replace(' ','T'));
export const wallString=d=>{const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());};
export const intervalFor=(start,minutes,before=0,after=0)=>({start:wall(start)-before*60000,end:wall(start)+(minutes+after)*60000});
export function capacityAvailable(candidate,existing,capacity){const points=[[candidate.start,1],[candidate.end,-1]];for(const x of existing.filter(x=>overlap(x,candidate)))points.push([Math.max(x.start,candidate.start),1],[Math.min(x.end,candidate.end),-1]);points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let n=0;for(const [,d]of points){n+=d;if(n>capacity)return false;}return true;}
export function workingIntervalAllowed(candidate,day,plan){if(!plan)return false;const start=wall(day+' '+plan.start+':00'),end=wall(day+' '+plan.end+':00');if(!Number.isFinite(start)||!Number.isFinite(end)||candidate.start<start||candidate.end>end)return false;return !(plan.breaks||[]).some(b=>overlap(candidate,{start:wall(day+' '+b.start+':00'),end:wall(day+' '+b.end+':00')}));}
export function normalizePlanTimes(plan){if(!plan)return null;return {start:String(plan.start).slice(0,5),end:String(plan.end).slice(0,5),breaks:(plan.breaks||[]).map(b=>({start:String(b.start).slice(0,5),end:String(b.end).slice(0,5)}))};}
