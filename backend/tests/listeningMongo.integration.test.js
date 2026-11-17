// Opt-in ONLY. No .env loading; always uses a newly named disposable database.
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const enabled=process.env.LISTENING_DISPOSABLE_TEST==='YES'&&!!process.env.LISTENING_TEST_MONGODB_URI;
test('disposable Mongo CAS, idempotence, TTL indexes and real aggregation',{skip:!enabled},async()=>{
 const mongoose=require('mongoose');
 const name=`cosmic_listening_disposable_${crypto.randomUUID().replaceAll('-','')}`;
 await mongoose.connect(process.env.LISTENING_TEST_MONGODB_URI,{dbName:name,autoIndex:false,autoCreate:false});
 try{
  const A=require('../models/ListeningAttempt'),R=require('../models/ListeningRate');await A.createCollection();await R.createCollection();await A.createIndexes();await R.createIndexes();
  const {createListeningAttempts}=require('../lib/listeningAttempts');let now=Date.now();const track={_id:'a'.repeat(24),ownerId:'owner',visibility:'public',status:'released',playbackStatus:'playable',audioUrl:'https://example.test/a.mp3'};
  const service=createListeningAttempts({Attempt:A,Track:{findById:()=>({lean:async()=>track})},World:{},User:{exists:async()=>true},Profile:{exists:async()=>true},enabled:true,now:()=>now});
  const id=crypto.randomUUID(),{credential}=await service.begin({attemptId:id,trackId:track._id,consent:true,consentVersion:'listening-consent-v1',sourceKind:'full',sessionId:crypto.randomUUID()});now+=2000;
  const input={attemptId:id,consent:true,events:[{type:'playing',seq:0,atMs:0},{type:'sample',seq:1,atMs:1,positionSeconds:0},{type:'sample',seq:2,atMs:1001,positionSeconds:1}]};
  await Promise.allSettled([service.update(input,credential),service.update(input,credential)]);await service.update(input,credential);const row=await A.findById(id).lean();assert.equal(row.state.listeningSeconds,1);assert.equal(row.revision,1);
  const {pipeline}=require('../lib/listeningReport');const [report]=await A.aggregate(pipeline('owner',7,now));assert.equal(report.total[0].starts,1);assert.equal(report.total[0].sessions,1);assert.equal(report.total[0].seconds,1);const [foreign]=await A.aggregate(pipeline('foreign',7,now));assert.equal(foreign.total.length,0);
  assert.ok((await A.collection.indexes()).some(i=>i.key.expiresAt===1&&i.expireAfterSeconds===0));
  const [limited]=await A.aggregate(pipeline('owner',7,now+91*86400000));assert.equal(limited.total.length,0);
 }finally{if(mongoose.connection.name===name&&name.startsWith('cosmic_listening_disposable_'))await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
