import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {translator,resolveLanguage,supportedLanguages} from '../site/i18n-core.js';
import {publicSiteTemplates} from './public-sites.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const dict=JSON.parse(read('site/messages.json'));
const languages=supportedLanguages;
test('each public message has complete seven-language translations and Italian source or override',()=>{for(const [key,row] of Object.entries(dict)){assert.ok(key.trim());for(const lang of languages){const value=lang==='it'?row.it??key:row[lang];assert.equal(typeof value,'string',key+' '+lang);assert.ok(value.trim(),key+' '+lang)}}});
test('translation is exact and preserves customer names and surrounding whitespace',()=>{for(const lang of languages){const t=translator(dict,lang);assert.equal(t('  Professionista  '),'  '+(dict.Professionista[lang]??'Professionista')+'  ');assert.equal(t('Sofia Rossi — Customer name 123'),'Sofia Rossi — Customer name 123');assert.equal(t('Code 123'), 'Code 123')}});
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&nbsp;',' ');
const allow=new Set(['Studio Sofia','studio@example.invalid','LIVE','+39…','Beauty CRM','Beauty.','Business.','Beauty Individual','Beauty Business','Beauty CRM · Demo Center','S.']);
function textNodes(html){const source=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');return [...[...source.matchAll(/>([^<>]+)</g)].map(m=>m[1]),...[...source.matchAll(/(?:placeholder|title|aria-label|alt)="([^"]+)"/g)].map(m=>m[1])].map(s=>decode(s.trim())).filter(s=>/[A-Za-zÀ-ÿ]{3}/.test(s));}
test('all static customer website, booking and chat messages are in the dictionary or intentional brand/technical exceptions',()=>{for(const file of ['site/index.html','site/prenota.html','site/chat.html']){const missing=[...new Set(textNodes(read(file)).filter(x=>!Object.hasOwn(dict,x)&&!allow.has(x)))];assert.deepEqual(missing,[],file)}});
test('CRM literal UI keys are declared for every supported language',()=>{const locale=read('site/workspace/locale.js');const keys=new Set([...locale.matchAll(/(?:^|[,\n])\s*([A-Za-z_][\w]*)\s*:\s*\[/g)].map(m=>m[1]));for(const file of ['site/workspace/workspace.js','site/workspace/professional.js']){const required=[...read(file).matchAll(/\b(?:tr|field|head)\(['"]([^'"\n]+)['"]/g)].map(m=>m[1]);assert.deepEqual([...new Set(required.filter(k=>!keys.has(k)&&k!=='wl_'))],[],file)}});

test('demo center itself has translations and a shared language selector entry point',()=>{const html=read('showroom/demo-center.html');assert.ok(html);assert.ok(html.includes('data-language-host'));assert.ok(html.includes('/studio/i18n.js'));const missing=[...new Set(textNodes(html).filter(x=>!Object.hasOwn(dict,x)&&!allow.has(x)))];assert.deepEqual(missing,[])});
test('all commercial presentation pages have complete localized text',()=>{for(const key of ['platform','individual','business','booking','operations','sales','automation','client','demos','custom','contact']){const html=read('showroom/presentation/'+key+'.html');assert.ok(html.includes('data-presentation-page="'+key+'"'));assert.deepEqual([...new Set(textNodes(html).filter(x=>!Object.hasOwn(dict,x)&&!allow.has(x)))],[],key)}});
test('all CRM locale rows contain four nonempty strings',()=>{const src=read('site/workspace/locale.js');const rows=vm.runInNewContext(src.split('export const languages=')[0]+'\nrows;');for(const [k,row] of Object.entries(rows)){assert.ok(Array.isArray(row)&&row.length===4,k);assert.ok(row.every(v=>typeof v==='string'&&v.trim()),k)}});

test('booking time selection uses a value-bearing hidden input',()=>{assert.match(read('site/prenota.html'),/<input id="time" type="hidden">/);assert.doesNotMatch(read('site/prenota.html'),/<select id="time"/)});

test('all new premium website and booking template strings have seven-language coverage',()=>{const exceptions=new Set([...allow,'SOFIA','MAISON AURA','01 / MAISON AURA','Nail Atelier','Beauty House','S','A']);const missing=[...new Set(publicSiteTemplates(read('site/prenota.html')).flatMap(textNodes).filter(x=>!Object.hasOwn(dict,x)&&!exceptions.has(x)))];assert.deepEqual(missing,[])});

test('locale preference: explicit, saved, primary browser, English fallback',()=>{for(const [browser,expected] of [['ru-RU','ru'],['it-IT','it'],['fr-FR','fr'],['de-DE','de'],['es-MX','es'],['uk-UA','uk'],['pl-PL','en'],['en-US','en'],[undefined,'en']])assert.equal(resolveLanguage({browser}),expected);assert.equal(resolveLanguage({requested:'de-AT',saved:'ru',browser:'it'}),'de');assert.equal(resolveLanguage({saved:'es',browser:'ru'}),'es');});

 test('editorial overview has one image, no redundant catalogue or decorative numbers, and two product paths',()=>{const html=read('showroom/demo-center.html'),main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];assert.equal((main.match(/<section\b/g)||[]).length,6);assert.equal((main.match(/<img\b/g)||[]).length,1);assert.match(main,/editorial-care\.jpg/);assert.doesNotMatch(main,/class="(?:demo-card|product-art|feature-number|network-core|ecosystem-center)/);assert.equal((main.match(/<article class="product-feature/g)||[]).length,2);assert.equal((main.match(/class="feature-icon"/g)||[]).length,8);assert.equal((read('showroom/presentation/demos.html').match(/<article class="demo-card/g)||[]).length,11);assert.match(read('showroom/presentation/platform.html'),/id="compare"/);});
