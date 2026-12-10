// Coalesce identical concurrent reads only; never retain data after completion.
export function singleFlight(){const pending=new Map();return(key,fn)=>{if(pending.has(key))return pending.get(key);const p=Promise.resolve().then(fn);pending.set(key,p);const clear=()=>{if(pending.get(key)===p)pending.delete(key);};p.then(clear,clear);return p;};}
