const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  _id: {type:String, required:true},
  trackId: {type:String, required:true}, ownerId: {type:String, required:true}, worldId: {type:String, default:null},
  realmId: {type:Number, default:null}, sourceKind: {type:String, enum:['full','preview'], required:true},
  sourceDigest: {type:String, required:true}, credentialHash: {type:String, required:true, select:false},
  consent: {type:Boolean, required:true}, consentVersion: {type:String, required:true},
  sessionExpiresAt: {type:Date, required:true}, sessionId: {type:String, default:null}, version: {type:String, required:true},
  surface: {type:String,required:true}, previousAttemptId: {type:String,default:null}, previousTrackId: {type:String,default:null}, replay:{type:Boolean,default:false},
  revision: {type:Number, required:true, default:0}, state: {type:mongoose.Schema.Types.Mixed, required:true},
  createdAt: {type:Date, required:true}, updatedAt: {type:Date, required:true},
  credentialExpiresAt: {type:Date, required:true}, expiresAt: {type:Date, required:true}
}, {versionKey:false, strict:'throw', autoIndex:false, autoCreate:false});
schema.index({expiresAt:1},{expireAfterSeconds:0});
schema.index({previousAttemptId:1},{unique:true,partialFilterExpression:{previousAttemptId:{$type:'string'}}});
schema.index({ownerId:1,trackId:1,createdAt:1});
schema.index({ownerId:1,createdAt:1});
module.exports = mongoose.models.ListeningAttempt || mongoose.model('ListeningAttempt',schema);
