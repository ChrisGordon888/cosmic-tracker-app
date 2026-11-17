const {test}=require('node:test'),assert=require('node:assert/strict'),express=require('express'),jwt=require('jsonwebtoken');
const Attempt=require('../models/ListeningAttempt'),Rate=require('../models/ListeningRate'),User=require('../models/User'),Track=require('../models/ReleaseTrack'),World=require('../models/ReleaseWorld'),Profile=require('../models/CreativeProfile');
test('real HTTP router: default-off, consent, bounded bodies, server sessions, owner reports and shared database budget',async()=>{
 const old={...process.env},saved=[];const patch=(obj,key,value)=>{saved.push([obj,key,obj[key]]);obj[key]=value;};
 const rows=new Map();let count=0,reportOwner=null;
 const query=row=>({lean:async()=>structuredClone(row),select(){return this;}});
 patch(Attempt.collection,'indexes',async()=>Attempt.schema.indexes().map(([key,options])=>({key,...options})));patch(Rate.collection,'indexes',async()=>Rate.schema.indexes().map(([key,options])=>({key,...options})));
 patch(Rate,'findOneAndUpdate',async()=>({count:++count}));
 patch(User,'findOne',q=>query({_id:q.email==='b@example.test'?'b':'a',role:q.email==='listener@example.test'?'listener':'creator',creatorStatus:'active'}));patch(User,'exists',async()=>true);patch(Profile,'exists',async()=>true);
 patch(Track,'findById',id=>query({_id:id,ownerId:'a',visibility:'public',playbackStatus:'playable',status:'released',audioUrl:'https://example.test/a.mp3',realmId:0}));
 patch(Attempt,'create',async row=>{rows.set(row._id,row);return row;});patch(Attempt,'findById',id=>query(rows.get(id)));
 patch(Attempt,'aggregate',async pipeline=>{reportOwner=pipeline[0].$match.ownerId;return [{total:[],songs:[],worlds:[],realms:[],sources:[],kinds:[],days:[],transitions:[]}];});
 for(const model of [Track,World])patch(model,'find',()=>query([]));
 delete process.env.LISTENING_COLLECTION_ENABLED;
 process.env.NEXTAUTH_SECRET='fictional-listening-tests';process.env.LISTENING_SESSION_SECRET='fictional-listening-secret-32-characters';process.env.LISTENING_ALLOWED_ORIGINS='http://fixture.test';process.env.LISTENING_REPORTS_ENABLED='true';
 const app=express();app.use('/listening',require('../routes/listening'));const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 async function request(path,body,headers={}){const r=await fetch(`http://127.0.0.1:${server.address().port}/listening${path}`,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',Origin:'http://fixture.test',...headers},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};}
 try{
  assert.equal((await request('/health')).data.enabled,false);assert.equal((await request('/attempts',{})).status,503);
  process.env.LISTENING_COLLECTION_ENABLED='true';const input={attemptId:'11111111-1111-4111-8111-111111111111',trackId:'a'.repeat(24),consent:true,consentVersion:'listening-consent-v1',surface:'realm'};
  assert.equal((await request('/attempts',input,{Origin:'http://bad.test'})).status,403);
  assert.equal((await request('/attempts',{...input,consent:false})).status,400);
  assert.equal((await request('/attempts',{...input,sessionId:'forged'})).status,400);
  const begin=await request('/attempts',input);assert.equal(begin.status,200);assert.ok(begin.data.sessionToken);assert.equal(rows.size,1);assert.equal(rows.values().next().value.realmId,0);
  assert.equal((await request('/attempts',{...input,sessionToken:'forged'})).status,401);
  assert.equal((await request('/attempts',{pad:'x'.repeat(40000)})).status,413);
  assert.equal((await request('/report')).status,401);
  const auth=email=>({Authorization:'Bearer '+jwt.sign({email},process.env.NEXTAUTH_SECRET,{algorithm:'HS256'})});
  assert.equal((await request('/report',null,auth('listener@example.test'))).status,403);
  assert.equal((await request('/report?ownerId=a&days=7',null,auth('b@example.test'))).status,200);assert.equal(reportOwner,'b');
  count=1500;assert.equal((await request('/attempts',input)).status,429);
 }finally{await new Promise(resolve=>server.close(resolve));for(const [o,k,v]of saved)o[k]=v;for(const key of ['NEXTAUTH_SECRET','LISTENING_COLLECTION_ENABLED','LISTENING_REPORTS_ENABLED','LISTENING_SESSION_SECRET','LISTENING_ALLOWED_ORIGINS']){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}}
});
