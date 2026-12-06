#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process');
const {load}=require('./staging-config.cjs');
const root=path.resolve(__dirname,'..');
function prepareFrontend(root){
  const stage=fs.mkdtempSync(path.join(os.tmpdir(),'cosmic-rc1-staging-'));
  const cwd=path.join(stage,'frontend');
  fs.cpSync(path.join(root,'frontend'),cwd,{recursive:true,filter:src=>!path.relative(path.join(root,'frontend'),src).split(path.sep).some(n=>n==='node_modules'||n.startsWith('.env')||n.startsWith('.next')||n==='.git'||n.endsWith('.tsbuildinfo'))});
  fs.cpSync(path.join(root,'shared'),path.join(stage,'shared'),{recursive:true});
  fs.symlinkSync(path.join(root,'frontend/node_modules'),path.join(cwd,'node_modules'),'dir');
  return cwd;
}
function main(){
 const action=process.argv[2];
 const anonymous=process.argv[3]==='--anonymous';
 if(process.argv.length>4||(process.argv[3]&&!anonymous))throw Error('Only --anonymous is supported.');
 if(!['check','backend','frontend'].includes(action))throw Error('Usage: node scripts/staging.cjs check|backend|frontend [--anonymous]');
 if(Number(process.versions.node.split('.')[0])<20)throw Error('Node 20+ is required.');
 const config=load(root,process.env,anonymous);
 console.log('PASS: isolated staging database; localhost 3001/4001; dedicated auth; analytics off; payments disabled.');
 console.log(anonymous?'MODE: anonymous listening; OAuth providers disabled.':'MODE: authenticated staging; OAuth configuration required.');
 if(action==='check')return;
 const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:os.tmpdir(),...config[action],NODE_ENV:'development',COSMIC_LOCAL_STAGING:'1'};
 let cwd=path.join(root,'backend'),command=path.join(cwd,'index.js'),args=[];
 if(action==='frontend'){
  // Next always probes its project .env files. Give it an isolated project with
  // no env files, instead of relying on private Next flags or mutating dev files.
  cwd=prepareFrontend(root);
  command=path.join(root,'frontend/node_modules/next/dist/bin/next');args=['dev','--hostname','127.0.0.1','--port','3001'];
  // Do not pass server-only database/payment credentials into the frontend.
  for(const key of Object.keys(env))if(/^(MONGODB_|STRIPE_|SERVICES_OPERATOR_ID$)/.test(key))delete env[key];
 }
 const child=spawn(process.execPath,[command,...args],{cwd,env,stdio:'inherit'});
 child.on('error',()=>{console.error('Staging child could not start.');process.exitCode=1;});
 child.on('exit',code=>{process.exitCode=code??1;});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
}
if(require.main===module){try{main();}catch(error){console.error(`Staging refused: ${error.message}`);process.exitCode=1;}}
module.exports={prepareFrontend};
