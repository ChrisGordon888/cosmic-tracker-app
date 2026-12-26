const mongoose=require('mongoose');
// One snapshot and one atomic entitlement per Checkout Session. No bearer links or customer emails.
const schema=new mongoose.Schema({
 ownerId:{type:String,required:true},buyerId:{type:String,required:true},productId:{type:String,required:true},
 slug:String,title:String,amount:Number,currency:String,assetIds:[String],revision:Number,
 state:{type:String,enum:['pending','paid','expired','revoked'],default:'pending'},
 sessionId:String,eventId:String,intentId:String,paidAt:Date,expiresAt:Date,active:Boolean,
 downloads:[{_id:false,assetId:String,at:Date}],downloadCount:{type:Number,default:0}
},{timestamps:true});
schema.index({ownerId:1,buyerId:1,productId:1},{unique:true,partialFilterExpression:{active:true}});
schema.index({sessionId:1},{unique:true,sparse:true});
schema.index({ownerId:1,createdAt:-1});
module.exports=mongoose.model('StudioOrder',schema);
