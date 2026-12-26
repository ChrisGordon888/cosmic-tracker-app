// Deliberately no dotenv, provider credentials, arbitrary URI or production database option.
const mongoose=require('mongoose'),fs=require('node:fs');
const ops=require('../lib/catalogOperations'),csv=require('../lib/catalogCsv');
async function main(){
 const [, ,command,file,flag,digest]=process.argv;
 if(!['export','validate','preview','import','check'].includes(command))throw Error('Use export, validate, preview, import or check.');
 const owner='catalog-local-fixture';
 mongoose.set('autoIndex',false);mongoose.set('autoCreate',false);
 await mongoose.connect('mongodb://127.0.0.1:27017/cosmic-catalog-dev?directConnection=true',{serverSelectionTimeoutMS:3000});
 if(command==='export')return fs.writeFileSync(file,csv.exportRows(await ops.list(owner)),{flag:'wx',mode:0o600});
 if(command==='check'){
  const report=await ops.integrity(owner);
  console.log(report);if(report.issues.length)process.exitCode=1;
  return;
 }
 const input=fs.readFileSync(file,'utf8');
 const batch=await ops.preview(owner,input);
 console.table(batch.results);
 if(!batch.valid){process.exitCode=1;return;}
 if(command==='import'){
  if(flag!=='--confirm'||digest!==batch.digest)throw Error('Run preview and supply --confirm with its digest.');
  await require('../models/CommerceOffering').createIndexes();
  console.log(await ops.apply(owner,batch));
 }else if(command==='preview')console.log('Preview digest',batch.digest);
}
main().catch(e=>{console.error(e.status?e.message:'Local catalog command failed. Check file, confirmation and loopback MongoDB.');process.exitCode=1;}).finally(()=>mongoose.disconnect());
