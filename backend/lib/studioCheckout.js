const vault=require('./studioVault');
const {reject}=vault;
const {signature}=require('./serviceEngagements');

function createCheckout({Order,Offer,Provider,env=process.env,transport=fetch,now=Date.now,storage=vault}){
 function enabled(){
  if(!vault.paymentTest(env)||!env.SERVICES_OPERATOR_ID)reject('Test checkout unavailable.',503);
 }
 async function stripe(path,body,key){
  enabled();
  const headers={Authorization:'Bearer '+vault.paymentKey(env)};
  if(body)headers['Idempotency-Key']='studio-'+key;
  const response=await transport('https://api.stripe.com/v1/checkout/sessions'+path,{
   method:body?'POST':'GET',redirect:'error',headers,signal:AbortSignal.timeout(10000),body:body?new URLSearchParams(body):undefined});
  if(!response.ok)reject('Stripe verification unavailable. Retry later.',503);
  const s=await response.json();
  if(s.livemode!==false||!/^cs_test_[A-Za-z0-9_]+$/.test(s.id))reject('Unexpected payment mode.',409);
  return s;
 }
 function match(s,o){
  if(s.mode!=='payment'||s.client_reference_id!==String(o._id)||s.metadata?.product!==o.productId||
   s.metadata?.purpose!=='studio-v1'||s.amount_total!==o.amount||s.currency!==o.currency||
   (o.sessionId&&s.id!==o.sessionId))reject('Checkout mismatch.',409);
 }
 async function checkPayment(o,eventId){
  if(!/^cs_test_[A-Za-z0-9_]+$/.test(o.sessionId||''))reject('Session pending.',503);
  const s=await stripe('/'+encodeURIComponent(o.sessionId)+'?expand[]=payment_intent.latest_charge');
  match(s,o);
  if(s.status==='expired'&&o.state==='pending'){
   await Order.updateOne({_id:o._id,state:'pending'},{$set:{state:'expired',active:false}});
   return false;
  }
  const pi=s.payment_intent,ch=pi?.latest_charge;
  if(s.status!=='complete'||s.payment_status!=='paid'||pi?.status!=='succeeded'||!pi.id||pi.livemode!==false||
     pi.amount_received!==o.amount||pi.currency!==o.currency||!ch?.paid||!ch.captured||
     ch.refunded!==false||ch.amount_refunded!==0||ch.disputed!==false||!Number.isSafeInteger(ch.created)||ch.created<=0||ch.created*1000>now()+60000){
   if(o.state==='paid'&&(ch?.refunded||ch?.amount_refunded||ch?.disputed))
    await Order.updateOne({_id:o._id,state:'paid'},{$set:{state:'revoked',active:false}});
   return false;
  }
  if(o.state==='paid')return o.paidAt?.getTime()===ch.created*1000 && o.intentId===pi.id && o.expiresAt?.getTime()===ch.created*1000+86400000;
  if(o.state!=='pending'||!eventId)return false;
  vault.selection(o.slug,o.assetIds);
  const paidAt=new Date(ch.created*1000);
  await Order.updateOne({_id:o._id,state:'pending',sessionId:s.id,active:true},
   {$set:{state:'paid',intentId:pi.id,eventId,paidAt,expiresAt:new Date(+paidAt+86400000)}});
  return true;
 }
 async function webhook(raw,header){
  enabled();
  if(!/^whsec_[A-Za-z0-9]+$/.test(env.STUDIO_TEST_WEBHOOK_SECRET||'')||env.STUDIO_TEST_WEBHOOK_SECRET===env.STRIPE_WEBHOOK_SECRET)reject('Digital webhook unavailable.',503);
  const e=signature(raw,header,env.STUDIO_TEST_WEBHOOK_SECRET,now());
  if(e?.livemode!==false||!e.id)reject('Invalid event.',400);
  const s=e.data?.object;
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired'].includes(e.type)||s?.metadata?.purpose!=='studio-v1')return;
  if(!/^cs_test_[A-Za-z0-9_]+$/.test(s.id))reject('Unexpected session.',400);
  const o=await Order.findOne({ownerId:env.SERVICES_OPERATOR_ID,sessionId:s.id}).lean();
  if(!o)reject('Order not linked yet.',503);
  if(o.buyerId!==env.STUDIO_TEST_BUYER_ID||!vault.allowsProduct(env,o.slug))reject('Unexpected order.',403);
  if(o.state!=='pending')return;
  await checkPayment(o,e.id);
 }
 async function checkout(buyerId,slug){
  enabled();
  if(buyerId!==env.STUDIO_TEST_BUYER_ID||!vault.allowsProduct(env,slug))reject('Sandbox buyer required.',403);
  const ownerId=env.SERVICES_OPERATOR_ID;
  const product=await Offer.findOne({ownerId,slug,status:'published',provider:'hosted_digital_product'}).lean();
  if(!product||!await Provider.exists({ownerId,type:product.provider,enabled:true}))reject('Offering unavailable.',404);
  const amount=await storage.verify(product,env);
  const scope={ownerId,buyerId,productId:String(product._id),active:true};
  await Order.init();
  const o=await Order.findOneAndUpdate(scope,{$setOnInsert:{...scope,slug,amount,currency:'usd',title:product.title,
   assetIds:product.assetIds,revision:product.revision,state:'pending'}},{upsert:true,new:true}).lean();
  if(o.state==='paid')return {order:String(o._id)};
  if(o.state!=='pending')reject('Order unavailable.',409);
  let s;
  if(o.sessionId){
   await checkPayment(o,'server-reconciliation');
   s=await stripe('/'+encodeURIComponent(o.sessionId));
   if(s.status==='expired')reject('Checkout expired. Start again.',409);
   if(s.status==='complete')return {order:String(o._id)};
  }
  if(o.revision!==product.revision||amount!==o.amount||JSON.stringify(o.assetIds)!==JSON.stringify(product.assetIds))reject('Order changed. Resolve the previous checkout first.',409);
  const id=String(o._id),back=env.STUDIO_TEST_ORIGIN+'/shop/orders/'+id;
  if(!s)s=await stripe('',{
   mode:'payment','payment_method_types[0]':'card',client_reference_id:id,
   'metadata[purpose]':'studio-v1','metadata[product]':scope.productId,
   'line_items[0][quantity]':'1','line_items[0][price_data][unit_amount]':String(o.amount),
   'line_items[0][price_data][currency]':o.currency,'line_items[0][price_data][product_data][name]':o.title,
   success_url:back,cancel_url:env.STUDIO_TEST_ORIGIN+'/shop/'+slug
  },id);
  match(s,o);
  if(s.status!=='open'||!s.url?.startsWith('https://checkout.stripe.com/'))reject('Checkout unavailable.',409);
  const linked=await Order.updateOne({...scope,_id:o._id,state:'pending',$or:[{sessionId:{$exists:false}},{sessionId:s.id}]},{$set:{sessionId:s.id}});
  if(!linked.matchedCount)reject('Refresh order.',409);
  return {url:s.url};
 }
 async function access(buyerId,id,file){
  enabled();
  if(buyerId!==env.STUDIO_TEST_BUYER_ID||!/^[a-f0-9]{24}$/.test(id))reject('Order unavailable.',404);
  const scope={_id:id,ownerId:env.SERVICES_OPERATOR_ID,buyerId};
  const o=await Order.findOne(scope).lean();
  if(!o||!vault.allowsProduct(env,o.slug))reject('Order unavailable.',404);
  const info={title:o.title,state:o.state,files:[]};
  if(o.state!=='paid'||!o.active||!o.intentId||!o.eventId||!o.paidAt||!(o.expiresAt>new Date(now()))){
   if(file)reject('Access unavailable.',403);
   return {...info,state:o.state==='paid'?'unavailable':o.state};
  }
  if(!(o.amount>=50)||o.currency!=='usd'||o.expiresAt.getTime()!==o.paidAt.getTime()+86400000)reject('Inconsistent entitlement.',409);
  const entries=vault.selection(o.slug,o.assetIds);
  const offer=await Offer.findOne({_id:o.productId,ownerId:o.ownerId,slug:o.slug,provider:'hosted_digital_product'}).lean();
  if(!offer||offer.privateReview||JSON.stringify(offer.assetIds)!==JSON.stringify(o.assetIds))reject('Delivery changed. Contact the operator.',409);
  if(!file)return {...info,expiresAt:o.expiresAt,files:entries.map(({name,size},index)=>({index,name,size}))};
  const entry=entries.find((_,index)=>String(index)===file);
  if(!entry||!await checkPayment(o))reject('Access denied.',403);
  const data=await storage.read(o.slug,entry.id,env);
  const logged=await Order.updateOne({...scope,state:'paid',active:true,expiresAt:{$gt:new Date(now())}},
   {$inc:{downloadCount:1},$push:{downloads:{$each:[{assetId:entry.id,at:new Date(now())}],$slice:-50}}});
  if(!logged.matchedCount)reject('Access expired.',403);
  return {data,name:entry.name};
 }
 return {checkout,webhook,access};
}
module.exports={createCheckout};
