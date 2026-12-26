const mongoose=require('mongoose');
const schema=new mongoose.Schema({
 ownerId:{type:String,required:true},state:String,created:Number,updated:Number,
 unchanged:Number,failedRow:Number
},{timestamps:true});
schema.index({ownerId:1,createdAt:-1});
module.exports=mongoose.model('CatalogImport',schema);
