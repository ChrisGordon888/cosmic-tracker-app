'use strict';
const express=require('express'),jwt=require('jsonwebtoken'),crypto=require('node:crypto');
const Attempt=require('../models/ListeningAttempt'),Rate=require('../models/ListeningRate'),Track=require('../models/ReleaseTrack'),World=require('../models/ReleaseWorld'),User=require('../models/User'),Profile=require('../models/CreativeProfile');
const {createListeningAttempts}=require('../lib/listeningAttempts');
const {report}=require('../lib/listeningReport');
const router=express.Router();
const enabled=()=>process.env.LISTENING_COLLECTION_ENABLED==='true';
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const wrap=fn=>async(req,res,next)=>{res.set('Cache-Control','no-store');try{await fn(req,res,next);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Listening measurement unavailable'});}};
async function readiness(){
 if(!process.env.LISTENING_SESSION_SECRET||process.env.LISTENING_SESSION_SECRET.length<32)fail(503,'Measurement not configured');
 for(const Model of [Attempt,Rate]){const indexes=await Model.collection.indexes();for(const [key,options]of Model.schema.indexes()){if(!indexes.some(i=>JSON.stringify(i.key)===JSON.stringify(key)&&(!options.unique||i.unique===true)&&(options.expireAfterSeconds===undefined||i.expireAfterSeconds===options.expireAfterSeconds)&&(!options.partialFilterExpression||JSON.stringify(i.partialFilterExpression)===JSON.stringify(options.partialFilterExpression))))fail(503,'Measurement indexes unavailable');}}
}
async function budget(kind,max){
 const minute=Math.floor(Date.now()/60000),id=`${kind}:${minute}`;
 const row=await Rate.findOneAndUpdate({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((minute+2)*60000)}},{upsert:true,new:true});
 if(row.count>max)fail(429,'Measurement temporarily limited');
}
router.get('/health',wrap(async(req,res)=>{if(!enabled())return res.json({enabled:false,ready:false});await readiness();res.json({enabled:true,ready:true});}));
router.get('/report',wrap(async(req,res)=>{
 if(!process.env.NEXTAUTH_SECRET)fail(503,'Authentication unavailable');
 let decoded;try{decoded=jwt.verify(String(req.headers.authorization||'').replace(/^Bearer /,''),process.env.NEXTAUTH_SECRET,{algorithms:['HS256']});}catch{fail(401,'Sign in required');}
 const user=await User.findOne({email:decoded.email}).lean();
 if(!user||user.creatorStatus==='suspended'||!(['owner','admin'].includes(user.role)||(user.role==='creator'&&user.creatorStatus==='active')))fail(403,'Creator access required');
 if(process.env.LISTENING_REPORTS_ENABLED!=='true')fail(503,'Listening reports disabled');
 await readiness();await budget('reports',60);
 res.json({...await report({Attempt,Track,World},String(user._id),Number(req.query.days||7)),collectionEnabled:enabled()});
}));
router.use(wrap(async(req,res,next)=>{
 if(!enabled())fail(503,'Listening collection disabled');
 const allowed=(process.env.LISTENING_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
 if(!allowed.includes(req.headers.origin))fail(403,'Origin not allowed');
 await readiness();await budget('requests',1200);next();
}));
router.use(express.json({limit:'32kb',strict:true}));
const service=()=>createListeningAttempts({Attempt,Track,World,User,Profile,enabled:enabled()});
router.post('/attempts',wrap(async(req,res)=>{
 await budget('begins',120);
 const {sessionToken,...input}=req.body||{};let sessionId,sessionExpiresAt,token=sessionToken;
 if(sessionToken){try{const decoded=jwt.verify(sessionToken,process.env.LISTENING_SESSION_SECRET,{algorithms:['HS256'],audience:'cosmic-listening',issuer:'cosmic'});sessionId=decoded.jti;sessionExpiresAt=new Date(decoded.exp*1000);if(!/^[a-f\d-]{36}$/.test(sessionId))throw Error();}catch{fail(401,'Listening session expired');}}
 else{sessionId=crypto.randomUUID();sessionExpiresAt=new Date(Date.now()+1800000);token=jwt.sign({},process.env.LISTENING_SESSION_SECRET,{algorithm:'HS256',expiresIn:'30m',jwtid:sessionId,audience:'cosmic-listening',issuer:'cosmic'});}
 if('sessionId' in input||'sessionExpiresAt' in input)fail(400,'Server session required');
 res.json({...await service().begin({...input,sessionId,sessionExpiresAt}),sessionToken:token});
}));
router.post('/renew',wrap(async(req,res)=>res.json(await service().renew(req.body,String(req.headers.authorization||'').replace(/^Bearer /,'')))));
router.post('/checkpoints',wrap(async(req,res)=>{
 const credential=String(req.headers.authorization||'').replace(/^Bearer /,'');
 res.json(await service().update(req.body,credential));
}));
router.use((error,req,res,next)=>{void next;res.status(error.type==='entity.too.large'?413:400).json({error:'Invalid measurement payload'});});
module.exports=router;
