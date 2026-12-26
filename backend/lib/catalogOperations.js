const {createHmac}=require('node:crypto');
const Offer=require('../models/CommerceOffering');
const Provider=require('../models/CommerceProvider');
const History=require('../models/CatalogImport');
const {fail}=require('./commerceCatalog');
const {plan,exportRows}=require('./catalogCsv');

const list=ownerId=>Offer.find({ownerId}).sort({slug:1}).lean();
async function preview(ownerId,csv){
 const [records,providers]=await Promise.all([list(ownerId),Provider.find({ownerId}).lean()]);
 return plan(csv,records,providers);
}
function sign(ownerId,digest,expires){
 return createHmac('sha256',process.env.NEXTAUTH_SECRET).update(JSON.stringify(['catalog-preview',ownerId,digest,expires])).digest('hex');
}
async function apply(ownerId,batch){
 if(!batch.valid||!batch.changes.length)fail('Review conflicts or select a changed file.');
 const log=await History.create({ownerId,state:'applying',created:0,updated:0,unchanged:batch.results.length-batch.changes.length});
 let row;
 try{
  for(const change of batch.changes){
   row=change.row;
   if(change.id){
    const result=await Offer.updateOne({_id:change.id,ownerId,status:'draft',privateReview:{$ne:true},revision:change.revision},
     {$set:change.input,$inc:{revision:1}},{runValidators:true});
    if(!result.matchedCount)fail('Stale revision.',409);
    log.updated++;
   }else{
    await Offer.create({...change.input,ownerId});
    log.created++;
   }
  }
  log.state='complete';await log.save();
  return {created:log.created,updated:log.updated};
 }catch{
  log.state='interrupted';log.failedRow=row;await log.save();
  fail('Interrupted at row '+row+'. Earlier rows may be saved. Export again before retrying.',409);
 }
}
async function integrity(ownerId){
 const records=await list(ownerId),providers=await Provider.find({ownerId}).lean();
 const catalog=require('./commerceCatalog'),seen=new Set(),issues=[];
 for(const record of records){
  try{
   if(seen.has(record.slug))fail('Duplicate slug.');
   seen.add(record.slug);
   const o=catalog.offeringInput(record);
   const provider=providers.find(p=>p.type===o.provider);
   if(o.destination)catalog.destination(o.provider,o.destination,provider?.allowedHosts||[]);
   if(record.status==='published')catalog.delivery({...o,privateReview:record.privateReview},provider);
   if(record.status==='coming_soon')catalog.announcement({...o,privateReview:record.privateReview});
  }catch(e){issues.push({slug:record.slug,error:e.status?e.message:'Invalid record'});}
 }
 return {count:records.length,issues};
}
function register(router,wrap){
 router.get('/catalog/export',wrap(async(req,res)=>res.json({csv:exportRows(await list(req.commerceOwner))})));
 router.get('/catalog/history',wrap(async(req,res)=>res.json({history:await History.find({ownerId:req.commerceOwner}).sort({createdAt:-1}).limit(10).lean()})));
 router.post('/catalog/preview',wrap(async(req,res)=>{
  const {digest,results,valid,changes}=await preview(req.commerceOwner,req.body.csv);
  const expires=Date.now()+600000;
  res.json({results,expires,token:valid&&changes.length?sign(req.commerceOwner,digest,expires):null});
 }));
 router.post('/catalog/apply',wrap(async(req,res)=>{
  const {csv,token,expires,confirm}=req.body;
  if(confirm!==true||!Number.isSafeInteger(expires)||expires<=Date.now())fail('Confirm a fresh preview.',409);
  const batch=await preview(req.commerceOwner,csv);
  if(token!==sign(req.commerceOwner,batch.digest,expires))fail('Preview changed. Review again.',409);
  res.json(await apply(req.commerceOwner,batch));
 }));
}
module.exports={register,preview,apply,list,integrity};
