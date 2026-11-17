const mongoose=require('mongoose');
const schema=new mongoose.Schema({_id:String,count:{type:Number,default:0},expiresAt:Date},{versionKey:false,autoCreate:false,autoIndex:false});
schema.index({expiresAt:1},{expireAfterSeconds:0});
module.exports=mongoose.models.ListeningRate||mongoose.model('ListeningRate',schema);
