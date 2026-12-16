import {supportedLanguages} from '../site/i18n-core.js';
export function localeBundle(dict,language){if(!supportedLanguages.includes(language))throw Error('Unsupported language');return Object.fromEntries(Object.entries(dict).map(([k,row])=>[k,{[language]:row[language]??row.en??k}]));}
