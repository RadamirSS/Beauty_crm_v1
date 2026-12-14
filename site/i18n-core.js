// Match complete UI messages, never substrings of user data.
export const supportedLanguages=['it','en','ru','uk','fr','de','es'];
export const languageNames={it:'Italiano',en:'English',ru:'Русский',uk:'Українська',fr:'Français',de:'Deutsch',es:'Español'};
export function normalizeLanguage(value){const base=String(value??'').trim().toLowerCase().split(/[-_]/)[0];return supportedLanguages.includes(base)?base:null;}
export function resolveLanguage({requested,saved,browser}={}){return normalizeLanguage(requested)||normalizeLanguage(saved)||normalizeLanguage(browser)||'en';}
export function translator(messages,language='en'){
 const lang=normalizeLanguage(language)||'en';
 const own=key=>Object.prototype.hasOwnProperty.call(messages,key);
 return text=>{if(typeof text!=='string')return text;const key=text.trim();if(!own(key))return text;const row=messages[key];const value=lang==='it'?row?.it??key:row?.[lang]??row?.en??key;return text.replace(key,()=>value);};
}
