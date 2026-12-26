const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const mongoose=require('mongoose');
const jwt=require('jsonwebtoken');
const express=require('express');

// Opt-in: start a disposable mongod. Never accept a database URI or load dotenv.
for(const dev of [false,true])test((dev?'development':'sandbox')+' raw signed Express webhook, concurrent replay and authenticated Blueprint downloads',{
 skip:process.env.RUN_LOCAL_DELIVERY_TEST!=='1',timeout:30000
},async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'delivery-test-'));
 const dbPath=fs.realpathSync(dir);
 const mongo=spawn('mongod',['--dbpath',dbPath,'--bind_ip','127.0.0.1','--port','27189','--nounixsocket'],{stdio:'ignore'});
 const finished=new Promise(resolve=>mongo.on('close',resolve));
 t.after(async()=>{
  await mongoose.disconnect();
  if(mongo.pid){mongo.kill('SIGTERM');await finished;}
  fs.rmSync(dir,{recursive:true,force:true});
 });
 const uri='mongodb://127.0.0.1:27189/first-delivery-test?directConnection=true';
 const probe=new mongoose.mongo.MongoClient(uri,{serverSelectionTimeoutMS:5000});
 try{
  const {parsed}=await probe.db().admin().command({getCmdLineOpts:1});
  assert.equal(parsed.storage.dbPath,dbPath);
  assert.equal(parsed.net.bindIp,'127.0.0.1');
 }finally{await probe.close();}
 await mongoose.connect(uri);
 const buyer='a'.repeat(24),owner='b'.repeat(24),secret=crypto.randomBytes(32).toString('hex');
 const previous=process.env;
 process.env={NODE_ENV:'development',NEXTAUTH_SECRET:secret,COSMIC_DELIVERY_SANDBOX:'1',
  COSMIC_STUDIO_VAULT:'local-review',COSMIC_DELIVERY_PAYMENTS:'test',SERVICES_OPERATOR_ID:owner,
  STRIPE_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture',
  STUDIO_TEST_ORIGIN:'http://localhost:3001',STUDIO_TEST_SLUG:'session-blueprint',STUDIO_TEST_BUYER_ID:buyer};
 if(dev){
  process.env={NODE_ENV:'development',NEXTAUTH_SECRET:secret,MONGODB_URI:'mongodb://localhost/cosmic-tracker',
   FRONTEND_URL:'http://localhost:3000',PORT:'4000',COSMIC_STUDIO_VAULT:'development-test',
   COSMIC_DELIVERY_PAYMENTS:'test',SERVICES_OPERATOR_ID:owner,STUDIO_TEST_SECRET_KEY:'sk_test_fixture',
   STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture',STUDIO_TEST_ORIGIN:'http://localhost:3000',STUDIO_TEST_BUYER_ID:buyer};
 }
 t.after(()=>{process.env=previous;});
 const Order=require('../models/StudioOrder');
 const User=require('../models/User');
 const Offer=require('../models/CommerceOffering');
 const Provider=require('../models/CommerceProvider');
 const row={_id:'c'.repeat(24),ownerId:owner,slug:'session-blueprint',title:'Test',description:'Test',
  price:'9.00',currency:'USD',assetIds:['fill-v1','print-v1'],status:'published',category:'originals',
  productType:'download',provider:'hosted_digital_product',display:'external',artwork:dev?'':'https://example.org/test',revision:1};
 t.mock.method(User,'findOne',async({email})=>({_id:email==='buyer@example.test'?buyer:owner,role:'creator',creatorStatus:'active'}));
 if(dev){
  const rows=require('../../scripts/delivery-sandbox.cjs').drafts(true);
  await Offer.insertMany(rows.map(o=>({...o,ownerId:owner,...(o.slug===row.slug?{_id:row._id}:{})})));
  await Provider.create({ownerId:owner,type:row.provider,enabled:true});
 }else{
  t.mock.method(Offer,'findOne',q=>({select(){return this;},lean:async()=>Object.keys(q).every(k=>row[k]===q[k])?row:null}));
  t.mock.method(Provider,'exists',async()=>true);
 }
 let session,created=0;
 const http=global.fetch;
 // Capture only the provider transport when the real commerce router is constructed.
 t.mock.method(global,'fetch',async(url,options)=>{
  assert.match(url,/^https:\/\/api\.stripe\.com\/v1\/checkout\/sessions/);
  if(options.body){
   created++;
   const fields=Object.fromEntries(options.body);
   assert.equal(fields['line_items[0][price_data][unit_amount]'],'900');
   assert.equal(fields.cancel_url,process.env.STUDIO_TEST_ORIGIN+'/shop/session-blueprint');
   assert.equal(options.headers.Authorization,'Bearer sk_test_fixture');
   session={id:'cs_test_fixture',mode:'payment',status:'open',payment_status:'unpaid',livemode:false,
    client_reference_id:fields.client_reference_id,metadata:{purpose:'studio-v1',product:row._id},
    amount_total:900,currency:'usd',url:'https://checkout.stripe.com/fixture'};
  }
  return {ok:true,json:async()=>structuredClone(session)};
 });
 const app=express();
 // Each case captures its own fixture transport and process environment.
 for(const mod of ['../routes/commerce','../routes/studioDelivery'])delete require.cache[require.resolve(mod)];
 app.use('/commerce',require('../routes/commerce'));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port+'/commerce/studio/';
 function request(route,user='buyer',body){
  const headers={'Content-Type':'application/json'};
  if(user)headers.Authorization='Bearer '+jwt.sign({email:user+'@example.test'},secret,{expiresIn:'5m'});
  return http(base+'buyer/'+route,{headers,method:body?'POST':'GET',body:body&&JSON.stringify(body)});
 }
 const start=user=>request('checkout',user,{slug:row.slug,amount:1,price:'0.01'});
 if(dev){
  const publish=async(draft,user='owner',revision=draft.revision)=>http(new URL('../offerings',base),{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({email:user+'@example.test'},secret,{expiresIn:'5m'})},
   body:JSON.stringify({...draft,id:draft._id,revision,title:'Must not overwrite',status:'published',sandboxReview:true})
  });
  const publicList=async()=>(await (await http(new URL('../public',base))).json()).offerings;
  assert.deepEqual(await publicList(),[]);
  for(const draft of await Offer.find({assetIds:{$exists:true}}).lean()){
   assert.equal((await publish(draft,'buyer')).status,403);
   assert.equal((await publish(draft,'owner',999)).status,409);
   const result=await publish(draft);
   assert.equal(result.status,200);
   const saved=await result.json();
   assert.equal(saved.title,draft.title);
   assert.deepEqual(saved.assetIds,draft.assetIds);
  }
  assert.equal(await Offer.countDocuments({status:'draft'}),5);
  const listed=await publicList();
  assert.equal(listed.length,2);
  assert.ok(listed.every(o=>o.sandbox&&!o.assetIds&&!o.ownerId&&!o.href));
 }
 const statusRoute='status/session-blueprint';
 assert.equal((await request(statusRoute,'')).status,401);
 assert.equal((await request(statusRoute,'owner')).status,403);
 assert.equal((await request('status/unlisted')).status,403);
 assert.deepEqual(await (await request(statusRoute)).json(),{status:'new'});
 assert.equal(await Order.countDocuments(),0);
 assert.equal((await start('owner')).status,403);
 assert.equal((await start()).status,200);
 assert.deepEqual(await (await request(statusRoute)).json(),{status:'pending'});
 const receipt='orders/'+session.client_reference_id;
 // A cancel redirect leaves an unpaid session open. Retrying resumes it.
 assert.equal((await request(receipt+'/0')).status,403);
 assert.equal((await start()).status,200);
 assert.equal(created,1);
 const now=Math.floor(Date.now()/1000);
 Object.assign(session,{status:'complete',payment_status:'paid',payment_intent:{id:'pi_test',status:'succeeded',livemode:false,
  amount_received:900,currency:'usd',latest_charge:{created:now,paid:true,captured:true,refunded:false,amount_refunded:0,disputed:false}}});
 const raw=JSON.stringify({id:'evt_fixture',type:'checkout.session.completed',livemode:false,data:{object:session}},null,2)+'\n';
 const digest=crypto.createHmac('sha256',process.env.STUDIO_TEST_WEBHOOK_SECRET).update(now+'.'+raw).digest('hex');
 const send=body=>http(base+'webhook',{method:'POST',body,headers:{'Content-Type':'application/json','stripe-signature':'t='+now+',v1='+digest}});
 assert.equal((await send(raw.trim())).status,400);
 assert.equal(await Order.countDocuments({state:'paid'}),0);
 for(const response of await Promise.all([send(raw),send(raw)]))assert.equal(response.status,200);
 assert.equal((await send(raw)).status,200);
 assert.equal(await Order.countDocuments(),1);
 assert.equal(await Order.countDocuments({state:'paid',buyerId:buyer,eventId:'evt_fixture'}),1);
 assert.equal((await (await request(receipt)).json()).files.length,2);
 assert.equal((await request(receipt+'/0','')).status,401);
 assert.equal((await request(receipt+'/0','owner')).status,403);
 assert.equal((await request(receipt+'/2')).status,403);
 const proof=()=>require('../../scripts/delivery-sandbox.cjs').verifyProof(mongoose.connection.db,[row],{_id:owner},{_id:buyer});
 await assert.rejects(proof(),/Download grants/);
 for(const [i,id] of row.assetIds.entries()){
  const file=await request(receipt+'/'+i);
  assert.equal(file.status,200);
  const bytes=Buffer.from(await file.arrayBuffer());
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),require('../lib/studioVault').files.find(f=>f.id===id).hash);
 }
 assert.equal((await Order.findOne().lean()).downloadCount,2);
 await proof();
 assert.deepEqual(await (await request(statusRoute)).json(),{status:'paid',receipt:session.client_reference_id});
 assert.equal((await request('orders','')).status,401);
 assert.equal((await request('orders','owner')).status,403);
 const history=await (await request('orders')).json();
 assert.equal(history.orders.length,1);
 assert.deepEqual(Object.keys(history.orders[0]).sort(),['createdAt','id','state','title']);
 assert.equal(history.orders[0].state,'paid');
 assert.equal('orders/'+history.orders[0].id,receipt);
 const {orderActivity}=require('../routes/studioDelivery');
 assert.equal(await orderActivity(buyer,new Date(0)),null);
 assert.deepEqual(await orderActivity(owner,new Date(0)),[{_id:'paid',orders:1,grants:2}]);
 if(dev){
  const report=await http(base+'assets/'+row._id,{headers:{Authorization:'Bearer '+jwt.sign({email:'owner@example.test'},secret,{expiresIn:'5m'})}});
  const {orders}=await report.json();
  assert.equal(orders.length,1);
  assert.equal(orders[0].downloadCount,2);
  assert.equal((await request(receipt+'/0')).status,200);
 }
 await Order.updateOne({_id:session.client_reference_id},{$set:{expiresAt:new Date(0)}});
 assert.deepEqual(await (await request(statusRoute)).json(),{status:'ended',receipt:session.client_reference_id});
 assert.equal((await request(receipt+'/0')).status,403);
 assert.equal(created,1);
});
