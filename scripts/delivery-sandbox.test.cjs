const test=require('node:test');
const assert=require('node:assert/strict');
const {validate,local,drafts,cleanEnv}=require('./delivery-sandbox.cjs');
const vault=require('../backend/lib/studioVault');
const env={...local,NEXTAUTH_SECRET:require('node:crypto').randomBytes(32).toString('hex'),SERVICES_OPERATOR_ID:'1'.repeat(24)};
test('only exact isolated target accepted',()=>{
 validate(env);
 for(const replacement of ['cosmic-tracker','cosmic-v6-staging','admin','cosmic-delivery-review&dbName=admin']){
  assert.throws(()=>validate({...env,MONGODB_URI:env.MONGODB_URI.replace('cosmic-delivery-review',replacement)}));
 }
 for(const change of [['127.0.0.1','db.example.org'],['27187','27017'],['directConnection=true','directConnection=false']]){
  assert.throws(()=>validate({...env,MONGODB_URI:env.MONGODB_URI.replace(...change)}));
 }
});
test('fail closed for routing, secrets and provider overrides',()=>{
 for(const key of ['PORT','NEXTAUTH_SECRET','NEXTAUTH_URL','NEXT_PUBLIC_GRAPHQL_URL','SERVICES_BACKEND_URL','COSMIC_STUDIO_VAULT','STRIPE_SECRET_KEY','STUDIO_TEST_BUYER_ID','LISTENING_COLLECTION_ENABLED']){
  assert.throws(()=>validate({...env,[key]:'bad'}));
 }
});
test('child environment allowlist drops inherited app and preload variables',()=>{
 assert.deepEqual(Object.keys(cleanEnv({})).sort(),['HOME','PATH']);
 assert.equal(cleanEnv(local).MONGODB_URI,local.MONGODB_URI);
});
test('local catalog provides seven drafts and registered downloads',()=>{
 const rows=drafts();
 assert.equal(rows.length,7);
 assert.deepEqual(rows.filter(o=>vault.files.some(f=>f.slug===o.slug)).map(o=>o.price),['5.00','9.00']);
 assert.ok(rows.every(o=>o.status==='draft'&&!o.assetIds));
});
test('review vault checks all files without database access',{skip:!require('node:fs').existsSync(require('node:path').resolve(__dirname,'../product-assets/cosmic-studio'))},async()=>{
 for(const file of vault.files)assert.equal((await vault.read(file.slug,file.id,local)).length,file.size);
});

test('test checkout requires explicit opt-in, fixed target and separate buyer',()=>{
 const enabled={...env,COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_SLUG:'session-blueprint',
  STUDIO_TEST_ORIGIN:'http://localhost:3001',STUDIO_TEST_BUYER_ID:'2'.repeat(24),
  STRIPE_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture'};
 validate(enabled);
 assert.equal(vault.paymentTest(env),false);
 for(const delta of [{COSMIC_DELIVERY_PAYMENTS:undefined},{STRIPE_SECRET_KEY:'sk_live_rejected'},
  {STUDIO_TEST_WEBHOOK_SECRET:''},{STRIPE_WEBHOOK_SECRET:'whsec_fixture'},
  {STUDIO_TEST_BUYER_ID:env.SERVICES_OPERATOR_ID},{STUDIO_TEST_ORIGIN:'http://localhost:3000'},
  {MONGODB_URI:local.MONGODB_URI.replace('cosmic-delivery-review','cosmic-tracker')},
  {STUDIO_TEST_SLUG:'vocal-chain-cheat-sheet'},{SERVICES_PAYMENT_MODE:'test'}]){
  assert.throws(()=>validate({...enabled,...delta}));
 }
});
test('payment fixture associates only the approved draft sets',()=>{
 const rows=drafts(true);
 assert.deepEqual(rows.filter(r=>r.assetIds).map(r=>[r.slug,r.assetIds]),[
  ['vocal-chain-cheat-sheet',['chain-v1']],['session-blueprint',['fill-v1','print-v1']]]);
 assert.ok(rows.every(r=>r.status==='draft'));
});
test('delivery requires a complete OAuth pair and ignores unconfigured providers',()=>{
 const {oauthProviders}=require('./delivery-sandbox.cjs');
 const google={GOOGLE_ID:'fixture',GOOGLE_SECRET:'fixture'};
 assert.deepEqual(oauthProviders(google),['GOOGLE']);
 assert.deepEqual(oauthProviders({...google,GITHUB_ID:'',GITHUB_SECRET:''}),['GOOGLE']);
 assert.throws(()=>oauthProviders({}),/OAuth pair/);
 assert.throws(()=>oauthProviders({GOOGLE_ID:'fixture',GOOGLE_SECRET:' ',GITHUB_SECRET:'fixture'}),/OAuth pair/);
});
test('first sale target is fixed and cannot run without test mode or cross into history',()=>{
 const {spawnSync}=require('node:child_process');
 const script=`
 const {local,validate}=require('./scripts/delivery-sandbox.cjs');
 const assert=require('node:assert/strict');
 assert.equal(local.MONGODB_URI,'mongodb://127.0.0.1:27187/cosmic-delivery-first-sale?directConnection=true');
 const env={...local,NEXTAUTH_SECRET:'x'.repeat(32),SERVICES_OPERATOR_ID:'1'.repeat(24)};
 assert.throws(()=>validate(env));
 Object.assign(env,{COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_BUYER_ID:'2'.repeat(24),STUDIO_TEST_SLUG:'session-blueprint',STUDIO_TEST_ORIGIN:'http://localhost:3001',STRIPE_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture'});
 validate(env);
 for(const db of ['cosmic-delivery-review','cosmic-tracker'])assert.throws(()=>validate({...env,MONGODB_URI:local.MONGODB_URI.replace('cosmic-delivery-first-sale',db)}));`;
 const run=spawnSync(process.execPath,['-e',script],{cwd:require('node:path').resolve(__dirname,'..'),env:{COSMIC_FIRST_SALE:'1'}});
 assert.equal(run.status,0);
});
