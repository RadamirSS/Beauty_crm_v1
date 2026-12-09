export function translator(messages,language='it'){
 const lang=['it','en','ru','uk'].includes(language)?language:'it';
 const targets=new Set(Object.values(messages).map(v=>v[lang]).filter(Boolean));
 const keys=[...new Set([...Object.keys(messages).filter(k=>k.length>3),...targets])].sort((a,b)=>b.length-a.length);
 const pattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
 return text=>{
  if(typeof text!=='string')return text;
  if(targets.has(text))return text;
  if(messages[text]?.[lang])return messages[text][lang];
  return text.replace(pattern,key=>targets.has(key)?key:messages[key]?.[lang]||key);
 };
}
