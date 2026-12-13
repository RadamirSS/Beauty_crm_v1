// Translate whole messages, not substrings of names, HTML fragments or already translated text.
export function translator(messages,language='it'){
 const lang=['it','en','ru','uk'].includes(language)?language:'it';
 const own=(key)=>Object.prototype.hasOwnProperty.call(messages,key);
 return text=>{
  if(typeof text!=='string')return text;
  const key=text.trim();
  if(!own(key))return text;
  const value=messages[key]?.[lang]??key;
  return text.replace(key,()=>value);
 };
}
