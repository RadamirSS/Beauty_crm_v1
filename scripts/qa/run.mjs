import {spawnSync}from'node:child_process';
const full=process.argv.includes('--full');
const run=(cmd,args,options={})=>{const r=spawnSync(cmd,args,{stdio:'inherit',...options});if(r.status!==0)throw Error(cmd+' '+args.join(' ')+' failed');};
run('docker',['compose','-p','beautyqa','--env-file','.local/qa/env','-f','compose.yaml','-f','compose.qa.yaml','exec','-T','gateway','sh','-c','cd /qa; node --test gateway/*.test.mjs']);
for(const script of ['integration','extended','modules','permissions','security','overnight','ui-actions','public-browser','calendar-ui','browser','recovery'])run(process.execPath,['scripts/qa/'+script+'.mjs']);
if(full){run(process.execPath,['scripts/qa/booking-load.mjs']);run(process.execPath,['scripts/qa/load.mjs'],{env:{...process.env,QA_LOAD_SECONDS:'600'}});run(process.execPath,['scripts/qa/recovery.mjs']);}
