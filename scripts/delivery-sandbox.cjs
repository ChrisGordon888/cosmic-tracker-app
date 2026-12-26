const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {parse} = require('../backend/node_modules/dotenv');
const vault = require('../backend/lib/studioVault');
const root = path.resolve(__dirname, '..');
const home = path.join(root, '.delivery-sandbox');
const data = path.join(home, 'mongo');
// Fixed second database on the same verified loopback process. No caller-supplied URI.
const firstSale = require.main===module ? process.argv[4]==='--first-sale' : process.env.COSMIC_FIRST_SALE==='1';
const name = firstSale ? 'cosmic-delivery-first-sale' : 'cosmic-delivery-review';
const uri = 'mongodb://127.0.0.1:27187/' + name + '?directConnection=true';
const auth = ['NEXTAUTH_SECRET','GOOGLE_ID','GOOGLE_SECRET','GITHUB_ID','GITHUB_SECRET'];
const people = ['OPERATOR_EMAIL','BUYER_EMAIL'];
const keys=['STRIPE_SECRET_KEY','STUDIO_TEST_WEBHOOK_SECRET'];
const testSettings={COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_ORIGIN:'http://localhost:3001',STUDIO_TEST_SLUG:'session-blueprint'};
const common = {
  NODE_ENV:'development', NEXTAUTH_URL:'http://localhost:3001', FRONTEND_URL:'http://localhost:3001',
  NEXT_PUBLIC_GRAPHQL_URL:'http://localhost:4001/graphql', SERVICES_BACKEND_URL:'http://localhost:4001',
  SERVICES_PUBLIC_URL:'http://localhost:3001', SERVICES_PAYMENT_MODE:'disabled', SERVICES_LIVE_ENABLED:'false',
  LISTENING_COLLECTION_ENABLED:'false', LISTENING_REPORTS_ENABLED:'false', NEXT_PUBLIC_LISTENING_ENABLED:'false'
};
const local = {...common,...(firstSale?{COSMIC_FIRST_SALE:'1'}:{}),PORT:'4001',COSMIC_DELIVERY_SANDBOX:'1',MONGODB_URI:uri,COSMIC_STUDIO_VAULT:'local-review'};
function requireSafe(ok,message){
  if(!ok) throw Object.assign(new Error(message),{safe:true});
}
function validate(env){
  requireSafe(env.COSMIC_FIRST_SALE===local.COSMIC_FIRST_SALE && (!firstSale||env.COSMIC_DELIVERY_PAYMENTS==='test'),'Rehearsal requires test mode');
  for(const [key,value] of Object.entries(local)) requireSafe(env[key]===value,'Invalid sandbox '+key);
  const allowed=new Set();
  if(env.COSMIC_DELIVERY_PAYMENTS!==undefined){
    requireSafe(vault.paymentTest(env)&&env.STUDIO_TEST_SLUG===testSettings.STUDIO_TEST_SLUG,'Invalid sandbox payment settings');
    for(const key of [...keys,...Object.keys(testSettings),'STUDIO_TEST_BUYER_ID'])allowed.add(key);
  }
  requireSafe(!Object.keys(env).some(k=>/^(STRIPE_|STUDIO_TEST_|COSMIC_LOCAL_STAGING|BLOB_|RESEND_)/.test(k)&&!allowed.has(k)),'External configuration refused');
  requireSafe(env.NEXTAUTH_SECRET?.length>=32 && /^[a-f0-9]{24}$/.test(env.SERVICES_OPERATOR_ID),'Missing sandbox authentication');
}
function drafts(attach=false){
  const batch = require('../backend/lib/catalogCsv').plan(fs.readFileSync(path.join(root,'frontend/public/catalog/studio.csv'),'utf8'),[],[]);
  const rows = batch.changes.map(c=>c.input);
  requireSafe(batch.valid && rows.length===7 && rows.every(o=>o.status==='draft') &&
    vault.files.every(f=>rows.some(o=>o.slug===f.slug && o.productType==='download' && o.provider==='hosted_digital_product')),
    'Unexpected catalog template');
  if(attach)for(const row of rows){
    const ids=vault.files.filter(f=>f.slug===row.slug).map(f=>f.id);
    if(ids.length)row.assetIds=vault.selection(row.slug,ids).map(f=>f.id);
  }
  return rows;
}
function init(pay){
  fs.mkdirSync(home,{recursive:true,mode:0o700});
  requireSafe(fs.realpathSync(home)===home,'Unsafe sandbox directory');
  for(const [file,fields] of [['auth',auth],['operators',people],...(pay?[['payment',keys]]:[])]){
    const target=path.join(home,file+'.env');
    if(!fs.existsSync(target))fs.writeFileSync(target,fields.map(k=>k+'=\n').join(''),{flag:'wx',mode:0o600});
  }
}
function oauthProviders(config){
  const providers=['GOOGLE','GITHUB'].filter(provider=>
    config[provider+'_ID']?.trim() && config[provider+'_SECRET']?.trim());
  requireSafe(providers.length,'Configure at least one OAuth pair: GOOGLE_ID and GOOGLE_SECRET or GITHUB_ID and GITHUB_SECRET.');
  return providers;
}
function settings(pay){
  const read=(file,keys)=>{
    const target=path.join(home,file+'.env');
    requireSafe(fs.realpathSync(target)===target && !(fs.statSync(target).mode&0o077),'Check private file permissions');
    const values=parse(fs.readFileSync(target));
    requireSafe(Object.keys(values).every(k=>keys.includes(k)),'Unexpected configuration key');
    return values;
  };
  const config={...read('auth',auth),...read('operators',people),...(pay?read('payment',keys):{})};
  oauthProviders(config);
  const missing=['NEXTAUTH_SECRET',...people,...(pay?keys:[])].filter(k=>!config[k]?.trim());
  requireSafe(!missing.length,'Required settings missing: '+missing.join(', '));
  requireSafe(config.NEXTAUTH_SECRET.length>=32,'Dedicated NEXTAUTH_SECRET must be at least 32 characters');
  requireSafe(people.every(k=>/^[^@\s]+@[^@\s]+$/.test(config[k])) &&
   config.OPERATOR_EMAIL.toLowerCase()!==config.BUYER_EMAIL.toLowerCase(),'Two separate test accounts required');
  if(pay)requireSafe(/^sk_test_[A-Za-z0-9]+$/.test(config.STRIPE_SECRET_KEY)&&/^whsec_[A-Za-z0-9]+$/.test(config.STUDIO_TEST_WEBHOOK_SECRET),'Test API key and dedicated listener secret required');
  return config;
}
function cleanEnv(extra){return {PATH:process.env.PATH,HOME:process.env.HOME,...extra};}
function child(cmd,args,cwd,extra={}){
  const env=cleanEnv(extra);
  const proc=spawn(cmd,args,{cwd,env,stdio:['ignore','pipe','pipe']});
  // Framework logs can include OAuth callback URLs and Mongo options.
  proc.stdout.on('data',chunk=>{
    if(/Server ready|Ready in|Waiting for connections/.test(chunk.toString()))console.log('Sandbox process ready');
  });
  proc.stderr.resume();
  proc.on('error',()=>{console.error('Sandbox executable unavailable');process.exitCode=1;});
  proc.on('exit',code=>{if(code){console.error('Sandbox process stopped. Check ports and configuration.');process.exitCode=code;}});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>proc.kill(signal));
}
async function verifyProof(db,rows,operator,buyer){
      const product=rows.find(r=>r.slug===testSettings.STUDIO_TEST_SLUG);
      const paid=await db.collection('studioorders').find({state:'paid'}).limit(2).toArray();
      const [order]=paid;
      requireSafe(paid.length===1 && order.productId===String(product._id) && order.slug===product.slug &&
       order.ownerId===String(operator._id) && order.buyerId===String(buyer._id) && order.active &&
       order.amount===900 && order.currency==='usd' && /^cs_test_/.test(order.sessionId) &&
       /^evt_/.test(order.eventId) && order.intentId && order.expiresAt>new Date() &&
       order.assetIds?.length===2 && product.assetIds.every(id=>order.assetIds.includes(id)),
       'Expected exactly one active $9 Blueprint entitlement from a matched Stripe event. Check CLI forwarding and order status.');
      console.log('PASS: one paid Blueprint entitlement recorded by webhook.');
      requireSafe(product.assetIds.every(id=>order.downloads?.some(d=>d.assetId===id)),'Download grants not yet recorded for both formats.');
      console.log('PASS: both download grants recorded. Verify downloaded bytes separately.');
}
async function inspectDatabase(config,seed,pay,proof){
  const {MongoClient,ObjectId}=require('../backend/node_modules/mongoose').mongo;
  const client=new MongoClient(uri,{serverSelectionTimeoutMS:2500});
  try{
    const db=client.db();
    requireSafe(db.databaseName===name,'Database mismatch');
    const {parsed}=await db.admin().command({getCmdLineOpts:1});
    requireSafe(parsed.storage?.dbPath===data && parsed.net?.port===27187 && parsed.net.bindIp==='127.0.0.1' &&
      fs.realpathSync(data)===data,'Unexpected MongoDB process');
    const users=db.collection('users'),offers=db.collection('commerceofferings');
    if(seed){
      requireSafe(!(await db.listCollections().toArray()).length,'Provision only an empty sandbox');
      const owner=new ObjectId();
      const rows=drafts(pay).map(o=>({...o,ownerId:String(owner),revision:0,createdAt:new Date(),updatedAt:new Date()}));
      const User=require('../backend/models/User');
      const records=[new User({_id:owner,email:config.OPERATOR_EMAIL,role:'creator',creatorStatus:'active'}),
        new User({email:config.BUYER_EMAIL,role:'listener'})];
      for(const record of records)await record.validate();
      // Seed only the authorized test fixture, never an existing offering.
      let provider;
      if(firstSale){
        requireSafe(pay && db.databaseName==='cosmic-delivery-first-sale','Invalid rehearsal target');
        const product=rows.find(o=>o.slug===testSettings.STUDIO_TEST_SLUG);
        const env={...local,...testSettings,...Object.fromEntries(keys.map(k=>[k,config[k]])),
          STUDIO_TEST_BUYER_ID:String(records[1]._id),SERVICES_OPERATOR_ID:String(owner)};
        validate({...env,NEXTAUTH_SECRET:config.NEXTAUTH_SECRET});
        fs.accessSync(path.join(root,'frontend/public/sandbox-covers/session-blueprint.png'),fs.constants.R_OK);
        product.artwork='http://127.0.0.1:3001/sandbox-covers/session-blueprint.png';
        provider={ownerId:String(owner),type:product.provider,enabled:true,revision:0};
        requireSafe(await vault.verify(product,env)===900,'Expected USD 9.00');
        // The catalog validator reads process.env. Run with only the validated sandbox settings.
        const review=require('node:child_process').spawnSync(process.execPath,['-e',`
          const {product,provider}=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
          if(!require('./backend/lib/commerceCatalog').delivery(product,provider).sandbox)process.exit(1);
        `],{cwd:root,env,input:JSON.stringify({product,provider}),timeout:5000});
        requireSafe(review.status===0,'Catalog rejected the rehearsal product');
        product.status='published';
      }
      await users.insertMany(records.map(r=>r.toObject()));
      if(provider)await db.collection('commerceproviders').insertOne(provider);
      await offers.insertMany(rows);
    }
    const operator=await users.findOne({email:config.OPERATOR_EMAIL,role:'creator',creatorStatus:'active'});
    const buyer=await users.findOne({email:config.BUYER_EMAIL,role:'listener',creatorStatus:{$ne:'suspended'}});
    requireSafe(operator && buyer && !operator._id.equals(buyer._id),'Provision distinct sandbox identities first');
    const rows=await offers.find({ownerId:String(operator._id)}).toArray();
    requireSafe(rows.length===7&&drafts(pay).every(expected=>rows.some(row=>
      row.slug===expected.slug && (row.status==='draft'||(pay&&row.slug===testSettings.STUDIO_TEST_SLUG&&row.status==='published')) &&
      (!expected.assetIds||(row.price===expected.price&&row.currency==='USD'&&
       row.assetIds?.length===expected.assetIds.length&&expected.assetIds.every(id=>row.assetIds.includes(id)))))),
      'Check isolated drafts, attached files and prices');
    if(proof)await verifyProof(db,rows,operator,buyer);
    return {operator:String(operator._id),buyerId:String(buyer._id)};
  }finally{await client.close();}
}
async function main(action){
  const pay=process.argv[3]==='--payment-test';
  requireSafe(firstSale ? process.argv.length===5&&pay&&['check','provision-empty','backend','frontend','proof'].includes(action)
    : process.argv.length<=4&&(!process.argv[3]||pay),'Use --payment-test with optional --first-sale');
  if(action==='init'){init(pay);return;}
  requireSafe((action==='proof'&&pay)||['check','mongo','provision-empty','backend','frontend'].includes(action),'Use init, check, mongo, provision-empty, backend or frontend');
  requireSafe(Number(process.versions.node.split('.')[0])>=20,'Node 20+ required');
  drafts();
  for(const f of vault.files)await vault.read(f.slug,f.id,local);
  console.log('PASS: 3 verified local PDFs, 7 draft templates. Fixed loopback 27187 / '+name+'. Offline file checks only.');
  const needsKeys=pay&&(['check','backend'].includes(action)||(firstSale&&action==='provision-empty'));
  const config=settings(needsKeys);
  if(needsKeys)console.log('Session Blueprint test configuration present. Provider, identities and webhook not verified.');
  console.log('Configured OAuth providers:',oauthProviders(config).join(', '), 'Login unverified.');
  if(action==='check')return;
  if(action==='mongo'){
    fs.mkdirSync(data,{mode:0o700,recursive:true});
    requireSafe(fs.realpathSync(data)===data,'Unsafe database path');
    return child('mongod',['--bind_ip','127.0.0.1','--port','27187','--nounixsocket','--dbpath',data],home);
  }
  const {operator,buyerId}=await inspectDatabase(config,action==='provision-empty',pay,action==='proof');
  console.log('PASS: isolated database process, operator, buyer and seven catalog entries');
  if(action==='provision-empty'||action==='proof')return;
  if(action==='backend'){
    const env={...local,NEXTAUTH_SECRET:config.NEXTAUTH_SECRET,SERVICES_OPERATOR_ID:operator};
    if(pay)Object.assign(env,testSettings,{STUDIO_TEST_BUYER_ID:buyerId},Object.fromEntries(keys.map(k=>[k,config[k]])));
    validate(env);
    return child(process.execPath,['index.js'],path.join(root,'backend'),env);
  }
  const health=await fetch('http://127.0.0.1:4001/health',{redirect:'error',signal:AbortSignal.timeout(3000)});
  const info=await health.json();
  requireSafe(health.ok && info.deliverySandbox===true && info.paymentTest===pay,'Start the matching isolated backend first');
  const cwd=require('./staging.cjs').prepareFrontend(root);
  const providers=oauthProviders(config);
  const credentials={NEXTAUTH_SECRET:config.NEXTAUTH_SECRET,
    NEXT_PUBLIC_DELIVERY_OAUTH:providers.join(',').toLowerCase()};
  for(const provider of providers){
    for(const suffix of ['_ID','_SECRET'])credentials[provider+suffix]=config[provider+suffix];
  }
  child(process.execPath,[path.join(root,'frontend/node_modules/next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port','3001'],cwd,
    {...common,...credentials,PORT:'3001',NEXT_TELEMETRY_DISABLED:'1'});
}
if(require.main===module)main(process.argv[2]).catch(error=>{
  console.error(error.safe?error.message:'Sandbox refused. Check local files, database and ports.');process.exitCode=1;
});
module.exports={validate,local,drafts,cleanEnv,verifyProof,oauthProviders};
