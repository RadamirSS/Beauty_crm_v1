import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {translator}=await import('../site/i18n-core.js');
const messages=JSON.parse(fs.readFileSync(new URL('../site/messages.json',import.meta.url)));
for(const lang of ['it','en','ru','uk'])test('complete, stable translations: '+lang,()=>{
const t=translator(messages,lang);
for(const [key,value]of Object.entries(messages))if(lang!=='it')assert.ok(value[lang],key);
for(const text of ['confirmation · 2026-12-10','Appuntamento annullato.','Webhook, sincronizzazione bidirezionale e migrazione: da implementare','Prenotazione confermata: Extension classiche · 2026-12-10 10:00:00'])assert.equal(t(t(text)),t(text));
assert.equal(t('+390000000333'),'+390000000333');assert.equal(t('65 EUR'), '65 EUR');
});
