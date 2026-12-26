const express=require('express');
const jwt=require('jsonwebtoken');
const vault=require('../lib/studioVault');
const {reject}=vault;
const Order=require('../models/StudioOrder');
const Offer=require('../models/CommerceOffering');
const Provider=require('../models/CommerceProvider');
const User=require('../models/User');
const studio=require('../lib/studioCheckout').createCheckout({Order,Offer,Provider});

function registerBuyer(router,wrap){
 router.post('/studio/webhook',express.raw({type:'application/json',limit:'256kb'}),wrap(async(req,res)=>{
  await studio.webhook(req.body,req.headers['stripe-signature']);
  res.json({received:true});
 }));
 router.use('/studio/buyer',wrap(async(req,res,next)=>{
  let claims;
  try{claims=jwt.verify(String(req.headers.authorization||'').replace(/^Bearer /,''),process.env.NEXTAUTH_SECRET,{algorithms:['HS256']});}
  catch{reject('Sign in required.',401);}
  if(typeof claims.email!=='string'||!claims.email||!claims.exp)reject('Sign in required.',401);
  const user=await User.findOne({email:claims.email});
  if(!user||user.creatorStatus==='suspended'||String(user._id)!==process.env.STUDIO_TEST_BUYER_ID)reject('Designated test buyer required.',403);
  req.buyerId=String(user._id);next();
 }));
 // Only disclose the configured buyer's active receipt. Never start or reconcile payment on GET.
 router.get('/studio/buyer/status/:slug',wrap(async(req,res)=>{
  const {slug}=req.params,env=process.env;
  if(!vault.paymentTest(env)||!vault.allowsProduct(env,slug))reject('Checkout unavailable.',403);
  const ownerId=env.SERVICES_OPERATOR_ID;
  const product=await Offer.findOne({ownerId,slug,status:'published',provider:'hosted_digital_product'}).select('_id').lean();
  if(!product||!await Provider.exists({ownerId,type:'hosted_digital_product',enabled:true}))reject('Offering unavailable.',404);
  const order=await Order.findOne({ownerId,buyerId:req.buyerId,productId:String(product._id),slug,active:true})
   .select('state expiresAt').lean();
  res.set('Cache-Control','private, no-store');
  if(!order)return res.json({status:'new'});
  if(order.state==='pending')return res.json({status:'pending'});
  if(order.state!=='paid')reject('Order requires review.',409);
  return res.json({status:order.expiresAt>new Date()?'paid':'ended',receipt:String(order._id)});
 }));
 router.post('/studio/buyer/checkout',express.json({limit:'2kb'}),wrap(async(req,res)=>{
  res.json(await studio.checkout(req.buyerId,req.body.slug));
 }));
 router.get('/studio/buyer/orders',wrap(async(req,res)=>{
  if(!vault.paymentTest(process.env))reject('Order history unavailable.',403);
  const slugs=[...new Set(vault.files.map(f=>f.slug))].filter(slug=>vault.allowsProduct(process.env,slug));
  const rows=await Order.find({ownerId:process.env.SERVICES_OPERATOR_ID,buyerId:req.buyerId,slug:{$in:slugs}})
   .sort({createdAt:-1,_id:-1}).limit(12).select('title state createdAt expiresAt active').lean();
  res.json({orders:rows.map(({_id,title,state,createdAt,expiresAt,active})=>({
   id:String(_id),title,createdAt,state:state==='paid'&&(!active||!(expiresAt>new Date()))?'access ended':state
  }))});
 }));
 router.get('/studio/buyer/orders/:id',wrap(async(req,res)=>{
  res.json(await studio.access(req.buyerId,req.params.id));
 }));
 router.get('/studio/buyer/orders/:id/:file',wrap(async(req,res)=>{
  const {name,data}=await studio.access(req.buyerId,req.params.id,req.params.file);
  res.set('X-Content-Type-Options','nosniff').attachment(name).send(data);
 }));
}
function reviewable(o){
 return o.status==='draft' && o.category==='originals' && o.productType==='download';
}
function registerOperator(router,wrap){
 router.get('/studio/inspect/:id/:asset',wrap(async(req,res)=>{
  if(!/^[a-f0-9]{24}$/.test(req.params.id))reject('Invalid product.');
  const o=await Offer.findOne({_id:req.params.id,ownerId:req.commerceOwner,provider:'hosted_digital_product'}).lean();
  if(!o||o.privateReview)reject('Product unavailable.',404);
  if(vault.draftMode(process.env)&&!reviewable(o))reject("Draft unavailable.",404);
  const [entry]=vault.selection(o.slug,[req.params.asset],false);
  const data=await vault.read(o.slug,entry.id);
  res.set('X-Content-Type-Options','nosniff').attachment(entry.name).send(data);
 }));
 router.get('/studio/assets/:id',wrap(async(req,res)=>{
  const ownerId=req.commerceOwner;
  if(!/^[a-f0-9]{24}$/.test(req.params.id))reject('Invalid product.');
  const o=await Offer.findOne({_id:req.params.id,ownerId,provider:'hosted_digital_product'}).lean();
  if(!o||o.privateReview)reject('Product unavailable.',404);
  const mode=vault.draftMode(process.env);
  const files=await Promise.all(vault.files.filter(f=>f.slug===o.slug).map(async({id,name,size,slot})=>{
   let valid=false;
   try{await vault.read(o.slug,id);valid=true;}catch{/* report unavailable without paths */}
   return {id,name,size,slot,valid,attached:o.assetIds?.includes(id)??false};
  }));
  const issues=[];
  if(!vault.local(process.env))issues.push('Local vault is disabled.');
  if(!files.length)issues.push('No registered Studio PDFs for this slug.');
  if(!files.length||files.some(f=>!files.some(a=>a.slot===f.slot&&a.valid&&a.attached)))issues.push('Attach a verified version of every required PDF.');
  if(mode){
   if(!reviewable(o))issues.unshift('Select a saved Original download draft.');
   return res.json({files,issues,orders:[],revision:o.revision,mode,local:reviewable(o)&&mode==='attach-drafts'});
  }
  if(!await Provider.exists({ownerId,type:o.provider,enabled:true}))issues.push('Digital provider disabled.');
  try{vault.readiness(o,process.env);}catch(e){issues.push(e.status?e.message:'Review product configuration.');}
  const orders=vault.local(process.env)?await Order.find({ownerId,productId:String(o._id)}).sort({createdAt:-1}).limit(10)
   .select('state createdAt paidAt expiresAt downloadCount amount currency').lean():[];
  res.json({files,issues,orders,revision:o.revision,local:vault.local(process.env)});
 }));
 router.post('/studio/assets',wrap(async(req,res)=>{
  const {id,revision,assetIds}=req.body;
  if(!vault.sandbox(process.env)&&!vault.developmentStore(process.env)&&vault.draftMode(process.env)!=='attach-drafts')reject('Draft attachment disabled.',403);
  if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id)||!Number.isSafeInteger(revision))reject('Invalid product revision.');
  const scope={ownerId:req.commerceOwner,_id:id,revision,status:'draft',category:'originals',productType:'download',privateReview:{$ne:true},provider:'hosted_digital_product'};
  const o=await Offer.findOne(scope).lean();
  if(!o)reject('Reload an editable draft.',409);
  const chosen=vault.selection(o.slug,assetIds,false);
  for(const f of chosen)await vault.read(o.slug,f.id);
  const updated=await Offer.findOneAndUpdate({...scope,slug:o.slug},{$set:{assetIds:chosen.map(f=>f.id)},$inc:{revision:1}},{new:true});
  if(!updated)reject('Draft changed. Reload first.',409);
  res.json(updated);
 }));
}
async function orderActivity(ownerId,since){
 if(!vault.paymentTest(process.env)||ownerId!==process.env.SERVICES_OPERATOR_ID)return null;
 const slugs=[...new Set(vault.files.map(f=>f.slug))].filter(slug=>vault.allowsProduct(process.env,slug));
 return Order.aggregate([
  {$match:{ownerId,slug:{$in:slugs},createdAt:{$gte:since}}},
  {$group:{_id:'$state',orders:{$sum:1},grants:{$sum:'$downloadCount'}}},
  {$sort:{_id:1}}
 ]);
}
module.exports={registerBuyer,registerOperator,orderActivity};
