const test=require('node:test'),assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const vault=require('../lib/studioVault');
const {createCheckout}=require('../lib/studioCheckout');
const buyer='a'.repeat(24),orderId='c'.repeat(24);
const env={COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_SLUG:'session-blueprint',COSMIC_DELIVERY_SANDBOX:'1',NODE_ENV:'development',COSMIC_STUDIO_VAULT:'local-review',STUDIO_TEST_ORIGIN:'http://localhost:3001',
 SERVICES_OPERATOR_ID:'operator',STUDIO_TEST_BUYER_ID:buyer,STRIPE_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture'};
const blueprint={_id:'b'.repeat(24),ownerId:'operator',slug:'session-blueprint',assetIds:['fill-v1','print-v1'],price:'9.00',currency:'USD',
 title:'Blueprint',artwork:'https://example.org/cover',description:'Example',status:'published',productType:'download',category:'originals',display:'external',provider:'hosted_digital_product',revision:1};
const sheet={...blueprint,slug:'vocal-chain-cheat-sheet',assetIds:['chain-v1'],price:'5.00'};
function fixture(product=blueprint,localFiles=false){
 let clock=1800000000000;
 const db={product:structuredClone(product),order:null,creates:0,grants:0,provider:true};
 const match=(o,q)=>!!o&&Object.entries(q).every(([k,v])=>k==='$or'||(v?.$gt?o[k]>v.$gt:o[k]===v));
 const query=value=>({lean:async()=>structuredClone(value)});
 const Offer={findOne:q=>query(match(db.product,q)?db.product:null)};
 const Order={init:async()=>{},findOne:q=>query(match(db.order,q)?db.order:null),
  findOneAndUpdate:(q,u)=>{db.order??={_id:orderId,...u.$setOnInsert};return query(db.order);},
  updateOne:async(q,u)=>{
   if(!match(db.order,q))return {matchedCount:0};
   if(u.$set?.state==='paid')db.grants++;
   Object.assign(db.order,u.$set);
   if(u.$inc)db.order.downloadCount=(db.order.downloadCount||0)+1;
   return {matchedCount:1};
  }};
 const storage={...vault,read:async(slug,id)=>{if(db.missing)throw Error('storage');return Buffer.from(id);},
  verify:vault.readiness};
 async function transport(url,options){
  assert.match(url,/^https:\/\/api.stripe.com\/v1\/checkout\/sessions/);
  if(options.body){
   db.creates++;
   const p=Object.fromEntries(options.body);
   db.session={id:'cs_test_example',mode:p.mode,livemode:false,amount_total:Number(p['line_items[0][price_data][unit_amount]']),
    currency:p['line_items[0][price_data][currency]'],client_reference_id:p.client_reference_id,status:'open',payment_status:'unpaid',
    metadata:{purpose:p['metadata[purpose]'],product:p['metadata[product]']},url:'https://checkout.stripe.com/test'};
  }
  return {ok:!db.outage,json:async()=>structuredClone(db.session)};
 }
 const api=createCheckout({Order,Offer,Provider:{exists:async()=>db.provider},env:{...env,STUDIO_TEST_SLUG:product.slug},transport,storage:localFiles?vault:storage,now:()=>clock});
 function pay(){
  Object.assign(db.session,{status:'complete',payment_status:'paid',payment_intent:{id:'pi_mock',status:'succeeded',livemode:false,
   currency:'usd',amount_received:db.session.amount_total,latest_charge:{created:clock/1000,paid:true,captured:true,refunded:false,amount_refunded:0,disputed:false}}});
 }
 function send(forged=false){
  const raw=Buffer.from(JSON.stringify({id:'evt_mock',type:'checkout.session.completed',livemode:false,data:{object:db.session}}));
  const t=clock/1000;
  const digest=createHmac('sha256',forged?'wrong':env.STUDIO_TEST_WEBHOOK_SECRET).update(t+'.'+raw).digest('hex');
  return api.webhook(raw,'t='+t+',v1='+digest);
 }
 return {api,db,pay,send,advance:()=>clock+=86400001};
}
test('only exact registered file sets and nonproduction test mode pass readiness',async()=>{
 for(const ids of [[],['chain-v1'],['fill-v1','fill-v1'],['../private'],['print-v1']])assert.throws(()=>vault.selection(blueprint.slug,ids));
 for(const delta of [{NODE_ENV:'production'},{STRIPE_SECRET_KEY:'sk_live_invalid'},{STUDIO_TEST_WEBHOOK_SECRET:''},{STUDIO_TEST_ORIGIN:'https://example.org'}])assert.throws(()=>vault.readiness(blueprint,{...env,...delta}));
 await assert.rejects(vault.read(sheet.slug,'../secret',env));
 await assert.rejects(vault.read(sheet.slug,'chain-v1',{...env,NODE_ENV:'production'}));
});
for(const product of [blueprint,sheet])test(product.slug+' verified payment, idempotency, isolated files and expiry',async()=>{
 const {db,api,pay,send,advance}=fixture(product);
 await api.checkout(buyer,product.slug,{amount:1});
 assert.equal(db.order.amount,Number(product.price)*100);
 await api.checkout(buyer,product.slug);assert.equal(db.creates,1);
 await send();assert.equal(db.grants,0);
 await assert.rejects(api.access(buyer,orderId,'0'));
 pay();await assert.rejects(send(true));assert.equal(db.grants,0);
 await Promise.all([send(),send()]);await send();assert.equal(db.grants,1);
 assert.deepEqual(await api.checkout(buyer,product.slug),{order:orderId});
 assert.equal((await api.access(buyer,orderId)).files.length,product.assetIds.length);
 for(const [i,id] of product.assetIds.entries())assert.equal((await api.access(buyer,orderId,String(i))).data.toString(),id);
 await assert.rejects(api.access(buyer,orderId,String(product.assetIds.length)));
 await assert.rejects(api.access('other',orderId,'0'));
 await api.access(buyer,orderId,'0');assert.equal(db.order.downloadCount,product.assetIds.length+1);
 db.missing=true;await assert.rejects(api.access(buyer,orderId,'0'));db.missing=false;
 db.product.assetIds=[];await assert.rejects(api.access(buyer,orderId,'0'));db.product.assetIds=product.assetIds;
 advance();await assert.rejects(api.access(buyer,orderId,'0'));
});
test('draft, notice, disabled provider, unauthorized buyer and wrong checkout totals are denied',async()=>{
 const {api,db,pay,send}=fixture();
 for(const status of ['draft','coming_soon']){db.product.status=status;await assert.rejects(api.checkout(buyer,blueprint.slug));}
 db.product.status='published';db.provider=false;await assert.rejects(api.checkout(buyer,blueprint.slug));
 db.provider=true;await assert.rejects(api.checkout('other',blueprint.slug));
 await api.checkout(buyer,blueprint.slug);pay();db.session.amount_total=1;await assert.rejects(send());assert.equal(db.grants,0);
 db.session.amount_total=900;db.session.metadata.product='other';await assert.rejects(send());assert.equal(db.grants,0);
});
test('failed payment, outage, refund and expired checkout fail closed',async()=>{
 const {api,db,pay,send}=fixture();
 await api.checkout(buyer,blueprint.slug);pay();db.session.payment_intent.status='failed';await send();assert.equal(db.grants,0);
 pay();await send();db.outage=true;await assert.rejects(api.access(buyer,orderId,'0'));db.outage=false;
 db.session.payment_intent.latest_charge.refunded=true;await assert.rejects(api.access(buyer,orderId,'0'));assert.equal(db.order.state,'revoked');
 const other=fixture();await other.api.checkout(buyer,blueprint.slug);other.db.session.status='expired';await other.send();
 assert.equal(other.db.order.active,false);assert.equal(other.db.grants,0);
});

test('local review PDFs pass through buyer delivery with mocked orders and Stripe', {
 skip: !require('node:fs').existsSync(require('node:path').resolve(__dirname,'../../product-assets/cosmic-studio'))
},async()=>{
 for(const product of [sheet,blueprint]){
  const {api,pay,send}=fixture(product,true);
  await api.checkout(buyer,product.slug);
  pay();
  await send();
  for(const [index,id] of product.assetIds.entries()){
   const file=await api.access(buyer,orderId,String(index));
   const expected=vault.files.find(f=>f.id===id);
   assert.equal(file.name,expected.name);
   assert.equal(file.data.length,expected.size);
  }
  await assert.rejects(api.access(buyer,orderId,String(product.assetIds.length)));
 }
});

test('development file modes cannot enable checkout, webhook, public readiness or buyer access even with test keys',async()=>{
 for(const mode of ['inspect-drafts','attach-drafts']){
  const dev={...env,COSMIC_DELIVERY_SANDBOX:undefined,COSMIC_STUDIO_VAULT:mode,PORT:'4000',
   FRONTEND_URL:'http://localhost:3000',MONGODB_URI:'mongodb://localhost/cosmic-tracker'};
  assert.equal(vault.draftMode(dev),mode);
  for(const bad of [{PORT:'4001'},{NODE_ENV:'production'},{RENDER:'true'},{COSMIC_LOCAL_STAGING:'1'},
   {MONGODB_URI:'mongodb://localhost/other'},{FRONTEND_URL:'https://example.org'}]){
   assert.equal(vault.local({...dev,...bad}),false);
  }
  const api=createCheckout({env:dev});
  assert.throws(()=>vault.readiness(sheet,dev),/disabled/);
  await assert.rejects(api.checkout(buyer,sheet.slug),/unavailable/);
  await assert.rejects(api.webhook(Buffer.alloc(0),''),/unavailable/);
  await assert.rejects(api.access(buyer,orderId,'0'),/unavailable/);
 }
});

test('development store reuses only verified products, exact prices and a distinct existing buyer',async()=>{
 const {configure}=require('../lib/studioDevelopment');
 const dev={NODE_ENV:'development',PORT:'4000',FRONTEND_URL:'http://localhost:3000',COSMIC_STUDIO_VAULT:'development-test',
  MONGODB_URI:'mongodb://localhost/cosmic-tracker',SERVICES_OPERATOR_ID:'b'.repeat(24)};
 const config={email:'buyer@example.test',credentials:{COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_ORIGIN:dev.FRONTEND_URL,
  STUDIO_TEST_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture'}};
 const db=id=>({databaseName:'cosmic-tracker',collection:()=>({findOne:async()=>id?{_id:id}:null})});
 for(const id of [null,dev.SERVICES_OPERATOR_ID])await assert.rejects(configure(dev,db(id),config));
 await configure(dev,db(buyer),config);
 assert.equal(dev.STRIPE_SECRET_KEY,undefined);
 for(const o of [sheet,blueprint]){
  assert.equal(vault.readiness({...o,artwork:''},dev),Number(o.price)*100);
  assert.throws(()=>vault.readiness({...o,price:'1.00'},dev));
  assert.throws(()=>vault.readiness({...o,artwork:'http://127.0.0.1:3001/sandbox-covers/session-blueprint.png'},dev));
 }
 for(const delta of [{STUDIO_TEST_SECRET_KEY:'sk_live_invalid'},{NODE_ENV:'production'},{RENDER:'true'},
  {MONGODB_URI:'mongodb://localhost/other'},{PORT:'4001'},{STUDIO_TEST_ORIGIN:'http://localhost:3001'}]){
  assert.equal(vault.paymentTest({...dev,...delta}),false);
 }
 assert.throws(()=>vault.readiness({...sheet,slug:'studio-toolkit'},dev));
});

test('hosted environments cannot inherit a local checkout even with test credentials',()=>{
 assert.equal(vault.paymentTest(env),true);
 for(const flag of ['RENDER','VERCEL'])assert.equal(vault.paymentTest({...env,[flag]:'1'}),false);
});
