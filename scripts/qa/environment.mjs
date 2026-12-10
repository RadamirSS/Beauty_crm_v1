import fs from'node:fs';import{execFileSync}from'node:child_process';import{randomBytes}from'node:crypto';
const mode=process.argv[2];if(!['backup','restore'].includes(mode))throw Error('Use backup or restore');
const dir=process.env.QA_BACKUP_DIR||'.local/backups/acceptance',qa=['compose','-p','beautyqa','--env-file','.local/qa/env','-f','compose.yaml','-f','compose.qa.yaml'];const run=(args,options={})=>execFileSync('docker',args,{stdio:['pipe','pipe','pipe'],timeout:180000,...options});
if(mode==='backup'){
fs.mkdirSync(dir,{recursive:true,mode:0o700});
// Avoid accidentally replacing a previous recoverable snapshot.
if(fs.existsSync(dir+'/mysql.sql'))throw Error('Backup already exists; archive it locally before creating a new acceptance snapshot');
run(['compose','pause','gateway']);
try{
fs.writeFileSync(dir+'/mysql.sql',run(['compose','exec','-T','db','sh','-c','exec mysqldump -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" --single-transaction --no-tablespaces "$MYSQL_DATABASE"']),{mode:0o600});
run(['compose','cp','gateway:/data',dir+'/gateway']);
fs.writeFileSync(dir+'/crm-storage.tgz',run(['compose','exec','-T','crm','tar','-czf','-','storage']),{mode:0o600});
}finally{run(['compose','unpause','gateway']);}
console.log('Recoverable local backup created');
}else{
fs.mkdirSync('.local/qa',{recursive:true,mode:0o700});if(!fs.existsSync('.local/qa/env')){let s=fs.readFileSync('.env','utf8');for(const[k,v]of Object.entries({DB_PASSWORD:randomBytes(24).toString('hex'),DB_ROOT_PASSWORD:randomBytes(24).toString('hex'),ADMIN_USER:'qa-owner',ADMIN_PASSWORD:randomBytes(18).toString('hex'),BEAUTY_BASE_URL:'http://localhost:8381',META_MODE:'off',IG_MODE:'off',AI_MODE:'off'})){const re=new RegExp('^'+k+'=.*$','m');s=re.test(s)?s.replace(re,k+'='+v):s+'\n'+k+'='+v;}fs.writeFileSync('.local/qa/env',s,{mode:0o600});}
const volumes=run(['volume','ls','--filter','label=com.docker.compose.project=beautyqa','--format','{{.Name}}']).toString().trim();if(volumes)throw Error('QA volumes already exist; restore only into a new isolated project, never overwrite populated data');
run([...qa,'up','-d','--build']);run([...qa,'stop','gateway']);run([...qa,'exec','-T','db','sh','-c','exec mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'],{input:fs.readFileSync(dir+'/mysql.sql')});run([...qa,'cp',dir+'/gateway/.','gateway:/data/']);run([...qa,'exec','-T','crm','tar','-xzf','-'],{input:fs.readFileSync(dir+'/crm-storage.tgz')});run([...qa,'run','--rm','--no-deps','--user','root','gateway','sh','-c','chown -R node:node /data && chmod 700 /data && chmod 600 /data/*']);run([...qa,'up','-d','gateway']);console.log('Restored isolated MySQL/CRM/workspace data; ownership repaired');}
