import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {fail} from './core.mjs';
export const langs=['it','en','ru','uk'];
export const defaultSite={name:'Studio Sofia',theme:'elegant',sections:{about:true,portfolio:true,faq:true},contact:{address:'',email:'',phone:''},content:Object.fromEntries(langs.map(l=>[l,{headline:'',intro:'',about:'',faq:[]}]))};
const copy=x=>JSON.parse(JSON.stringify(x));
export function cleanText(v,max=200){if(typeof v!=='string'||v.length>max)fail(400,'Invalid text');return v.trim();}
export function cleanSite(raw){
 const s=copy(defaultSite);s.name=cleanText(raw.name,100);if(!s.name)fail(400,'Business name required');
 if(!['elegant','minimal','creative'].includes(raw.theme))fail(400,'Invalid theme');s.theme=raw.theme;
 for(const k of Object.keys(s.sections))s.sections[k]=raw.sections?.[k]===true;
 for(const k of Object.keys(s.contact))s.contact[k]=cleanText(raw.contact?.[k]||'',200);
 if(s.contact.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact.email))fail(400,'Invalid email');
 if(s.contact.phone&&!/^\+?[0-9 ()-]{7,25}$/.test(s.contact.phone))fail(400,'Invalid phone');
 for(const l of langs){const r=raw.content?.[l]||{};s.content[l]={headline:cleanText(r.headline||'',150),intro:cleanText(r.intro||'',1000),about:cleanText(r.about||'',3000),faq:(Array.isArray(r.faq)?r.faq:[]).slice(0,20).map(x=>({q:cleanText(x.q,200),a:cleanText(x.a,1000)})).filter(x=>x.q&&x.a)};}
 s.logoId=typeof raw.logoId==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(raw.logoId)?raw.logoId:'';
 s.gallery=(Array.isArray(raw.gallery)?raw.gallery:[]).filter(x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)).slice(0,12);
 const blocks=['services','studio','portfolio','faq','contatti'];s.order=[...new Set((Array.isArray(raw.order)?raw.order:[]).filter(x=>blocks.includes(x)).concat(blocks))];s.accent=/^#[0-9a-f]{6}$/i.test(raw.accent||'')?raw.accent:'';s.font=['serif','sans'].includes(raw.font)?raw.font:'serif';
 s.seo={title:cleanText(raw.seo?.title||'',120),description:cleanText(raw.seo?.description||'',300)};
 return s;
}
export function openWorkspace(path){
 const db=new DatabaseSync(path);db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS businesses(id TEXT PRIMARY KEY, mode TEXT NOT NULL); INSERT OR IGNORE INTO businesses VALUES('studio','solo'); CREATE TABLE IF NOT EXISTS records(business_id TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(business_id,kind,id), FOREIGN KEY(business_id) REFERENCES businesses(id));");
 const scope='studio';
 const get=(kind,id,fallback=null)=>{const r=db.prepare('SELECT data FROM records WHERE business_id=? AND kind=? AND id=?').get(scope,kind,String(id));return r?JSON.parse(r.data):copy(fallback);};
 const put=(kind,id,data)=>{db.prepare('INSERT INTO records VALUES(?,?,?,?,?) ON CONFLICT(business_id,kind,id) DO UPDATE SET data=excluded.data,updated=excluded.updated').run(scope,kind,String(id),JSON.stringify(data),new Date().toISOString());return data;};
 const list=kind=>db.prepare('SELECT id,data FROM records WHERE business_id=? AND kind=? ORDER BY updated DESC').all(scope,kind).map(x=>({id:x.id,...JSON.parse(x.data)}));
 const remove=(kind,id)=>db.prepare('DELETE FROM records WHERE business_id=? AND kind=? AND id=?').run(scope,kind,String(id));
 const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {get,put,list,remove,transaction,mode:()=>db.prepare('SELECT mode FROM businesses WHERE id=?').get(scope).mode,setMode:mode=>{if(!['solo','salon'].includes(mode))fail(400,'Invalid business mode');db.prepare('UPDATE businesses SET mode=? WHERE id=?').run(mode,scope);return mode;},addExpense:(amount,description,date)=>put('expense',randomUUID(),{amount,description,date}),close:()=>db.close()};
}
export const statuses=['confirmed','arrived','completed','no_show'];
export function amountCents(value){const s=String(value);if(!/^\d{1,7}(\.\d{1,2})?$/.test(s))fail(400,'Invalid amount');return Math.round(Number(s)*100);}
