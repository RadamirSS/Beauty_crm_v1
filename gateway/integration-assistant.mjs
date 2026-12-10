// AI cannot write directly to the appointment engine. It may translate only a new test
// conversation's initial natural-language request into an existing deterministic command.
import {classifyDemo} from './messaging-adapters.mjs';
export const assistantCapabilities=Object.freeze({
 reads:['get_services','get_professionals','find_available_slots','get_business_info'],
 confirmedWrites:['create_appointment','reschedule_appointment','cancel_appointment','join_waitlist'],
 handoff:['handoff_to_human'],
 status:'test-intent-bridge'
});
export async function initialIntent({env,enabled,step,message,classifier=classifyDemo}){
 if(!enabled||env.AI_MODE!=='test'||!['home',undefined,null].includes(step)||typeof message!=='string'||message.length>300)return {message,used:false,handoff:false};
 if(/^(prenota|sposta|annulla|lista|reset|si|no)$/i.test(message.trim()))return {message,used:false,handoff:false};
 try{const r=await classifier(env,message);if(r.executed!==false)return {message,used:false,handoff:false};
  const command={book:'PRENOTA',move:'SPOSTA',cancel:'ANNULLA'}[r.intent];return {message:command||message,used:true,handoff:r.intent==='human'};
 }catch{return {message,used:false,handoff:false};}
}
