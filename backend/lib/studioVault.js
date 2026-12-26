const fs=require('node:fs/promises');
const {constants}=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

const root=path.resolve(__dirname,'../../product-assets/cosmic-studio');
// Trusted, reviewed byte identities. Never accept a path, filename or checksum from an HTTP request.
const files=[
 ['chain-v1','vocal-chain-cheat-sheet','chain','COSMIC_Vocal_Chain_Cheat_Sheet_V1.pdf',75714,'320e64ca1fbc133a4a888afde7bc0425584d9913d48e506b78987441fb5d46c6'],
 ['fill-v1','session-blueprint','fillable','COSMIC_Session_Blueprint_V1_Fillable.pdf',54708,'1d19852e57d11332c862f839ea5b670df0b6af84ea0e56bc08e3be275e6f25a0'],
 ['print-v1','session-blueprint','printable','COSMIC_Session_Blueprint_V1_Printable.pdf',32347,'7e26473b27e9cd889f16e7e9a2db05ab70b051c1ed51e4ba674eeba09aef4254']
].map(([id,slug,slot,name,size,hash])=>({id,slug,slot,name,size,hash}));
function reject(message,status=400){throw Object.assign(Error(message),{status});}
function sandbox(env){
 return env.COSMIC_DELIVERY_SANDBOX==='1' && env.NODE_ENV==='development' && env.COSMIC_STUDIO_VAULT==='local-review';
}
function developmentMode(env){
 if(!['inspect-drafts','attach-drafts','development-test'].includes(env.COSMIC_STUDIO_VAULT) ||
    env.NODE_ENV!=='development'||env.COSMIC_DELIVERY_SANDBOX||env.COSMIC_LOCAL_STAGING||
    env.RENDER||env.VERCEL||(env.PORT||'4000')!=='4000'||env.FRONTEND_URL!=='http://localhost:3000')return false;
 try{
  const db=new URL(env.MONGODB_URI);
  if(!['mongodb:','mongodb+srv:'].includes(db.protocol)||db.pathname!=='/cosmic-tracker'||
     [...db.searchParams.keys()].some(k=>k.toLowerCase()==='dbname'))return false;
  return env.COSMIC_STUDIO_VAULT;
 }catch{return false;}
}
function developmentStore(env){return developmentMode(env)==='development-test';}
function draftMode(env){return developmentStore(env)?false:developmentMode(env);}
function local(env){return sandbox(env)||!!developmentMode(env);}
function selection(slug,ids,complete=true){
 const options=files.filter(f=>f.slug===slug);
 if(!options.length||!Array.isArray(ids)||ids.length>options.length)reject('Unsupported product or files.');
 const chosen=ids.map(id=>options.find(f=>f.id===id));
 if(chosen.some(f=>!f)||new Set(chosen.map(f=>f.slot)).size!==ids.length)reject('Invalid file association.');
 if(complete&&new Set(options.map(f=>f.slot)).size!==ids.length)reject('Attach all required files.');
 return chosen;
}
async function read(slug,id,env=process.env){
 if(!local(env))reject('Private storage unavailable.',503);
 const [file]=selection(slug,[id],false);
 let handle;
 try{
  const target=path.join(root,file.name);
  if(await fs.realpath(target)!==target)throw Error();
  handle=await fs.open(target,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  const stat=await handle.stat();
  if(!stat.isFile()||stat.size!==file.size||stat.size>1024*1024)throw Error();
  const data=Buffer.alloc(file.size);
  const {bytesRead}=await handle.read(data,0,data.length,0);
  if(bytesRead!==file.size||data.toString('ascii',0,5)!=='%PDF-'||
   !data.subarray(-64).includes('%%EOF')||createHash('sha256').update(data).digest('hex')!==file.hash)throw Error();
  return data;
 }catch{reject('Private PDF missing or integrity check failed.',503);}
 finally{await handle?.close();}
}
function paymentKey(env){return developmentStore(env)?env.STUDIO_TEST_SECRET_KEY:env.STRIPE_SECRET_KEY;}
function allowsProduct(env,slug){
 return files.some(f=>f.slug===slug) && (developmentStore(env)||slug===env.STUDIO_TEST_SLUG);
}
function paymentTest(env){
 const dev=developmentStore(env);
 return !env.RENDER && !env.VERCEL && (dev||sandbox(env)) && env.COSMIC_DELIVERY_PAYMENTS==='test' &&
  env.STUDIO_TEST_ORIGIN===(dev?'http://localhost:3000':'http://localhost:3001') &&
  /^[a-f0-9]{24}$/.test(env.STUDIO_TEST_BUYER_ID||'') &&
  env.STUDIO_TEST_BUYER_ID!==env.SERVICES_OPERATOR_ID &&
  (dev?/^[a-f0-9]{24}$/.test(env.SERVICES_OPERATOR_ID):allowsProduct(env,env.STUDIO_TEST_SLUG)) &&
  /^sk_test_[A-Za-z0-9]+$/.test(paymentKey(env)||'') &&
  /^whsec_[A-Za-z0-9]+$/.test(env.STUDIO_TEST_WEBHOOK_SECRET||'') &&
  env.STUDIO_TEST_WEBHOOK_SECRET!==env.STRIPE_WEBHOOK_SECRET && env.STUDIO_TEST_WEBHOOK_SECRET!==env.STRIPE_TEST_WEBHOOK_SECRET;
}
function readiness(o,env=process.env){
 if(!paymentTest(env))reject('Sandbox checkout is disabled.',503);
 if(!allowsProduct(env,o.slug))reject('Outside the selected sandbox product.',403);
 if(o.provider!=='hosted_digital_product'||o.category!=='originals'||o.productType!=='download'||o.privateReview||
    !o.title||!o.description||(!o.artwork&&!developmentStore(env))||o.destination||o.display!=='external')reject('Requires an original download, public cover and description without external delivery.');
 if(!/^(0|[1-9]\d{0,5})\.\d{2}$/.test(o.price)||Number(o.price)<0.50||o.currency!=='USD')reject('Sandbox requires a USD price of at least 0.50.');
 if(developmentStore(env)){
  if(o.artwork)require('./commerceCatalog').https(o.artwork);
  if(o.price!==(o.slug==='session-blueprint'?'9.00':'5.00'))reject('Check the approved Studio test price.');
 }
 selection(o.slug,o.assetIds);
 return Math.round(Number(o.price)*100);
}
async function verify(o,env=process.env){
 const amount=readiness(o,env);
 for(const id of o.assetIds)await read(o.slug,id,env);
 return amount;
}
module.exports={developmentStore,paymentKey,allowsProduct,files,selection,read,local,sandbox,paymentTest,draftMode,readiness,verify,reject};
