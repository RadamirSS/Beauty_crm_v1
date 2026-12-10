import test from 'node:test';
import assert from 'node:assert/strict';
import {openWorkspace,cleanSite,defaultSite,amountCents} from './workspace-store.mjs';
test('draft and published site are independent',()=>{const s=openWorkspace(':memory:');const a=cleanSite(defaultSite);s.put('site','draft',a);assert.equal(s.get('site','published'),null);s.put('site','published',a);s.put('site','draft',{...a,name:'New studio'});assert.equal(s.get('site','published').name,'Studio Sofia');s.close();});
test('business mode is validated',()=>{const s=openWorkspace(':memory:');assert.equal(s.mode(),'solo');assert.equal(s.setMode('salon'),'salon');assert.throws(()=>s.setMode('other'));s.close();});
test('money amounts are cents and invalid values rejected',()=>{assert.equal(amountCents('42.10'),4210);for(const n of ['-2','1e9','NaN','1.001'])assert.throws(()=>amountCents(n));});
test('CMS validates fields and themes',()=>{assert.throws(()=>cleanSite({...defaultSite,theme:'bad'}));assert.throws(()=>cleanSite({...defaultSite,contact:{email:'bad'}}));});
