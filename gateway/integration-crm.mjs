import {fail} from './core.mjs';
import {string,digits,remoteJson} from './integration-platform.mjs';
import {setmoreAdapter,simplyBookAdapter} from './vendor-adapters.mjs';
// Normalize data for future primary-engine migration. No implicit switching or fallback.
export function crmAdapter(provider,config,fetcher=fetch){
 if(provider==='setmore')return setmoreAdapter(config,fetcher);
 if(provider==='simplybook')return simplyBookAdapter(config,fetcher);
 if(provider==='altegio'){
  const location=digits(config.location),headers={Authorization:'Bearer '+string(config.partnerToken)+', User '+string(config.userToken),Accept:'application/vnd.api.v2+json'};
  return {async probe(){const r=await remoteJson('https://api.alteg.io/api/v2/locations/'+location,{headers,fetcher});if(!r?.data||String(r.data.id)!==location)fail(422,'Altegio location identity not verified');return {accountId:location,name:r.data.title||r.data.name||'Altegio'};}};
 }
 fail(409,'Provider has no verified API adapter');
}
export function validateMapping(remote,local,mapping){
 const normalize=(rows)=>new Set(rows.map(r=>String(r.id)));const result={services:[],providers:[],unmappedServices:[],unmappedProviders:[]};
 for(const [kind,unmapped] of [['services','unmappedServices'],['providers','unmappedProviders']]){
  const external=normalize(remote[kind]),internal=normalize(local[kind]),used=new Set();
  for(const [source,target]of Object.entries(mapping[kind]||{})){if(!external.has(source)||!internal.has(String(target))||used.has(String(target)))fail(400,'Invalid or duplicate mapping');used.add(String(target));result[kind].push({externalId:source,localId:String(target)});}
  result[unmapped]=[...external].filter(x=>!result[kind].some(r=>r.externalId===x));
 }
 return result;
}
