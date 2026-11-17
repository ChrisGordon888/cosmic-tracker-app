'use strict';
const crypto = require('node:crypto');
const {CONTRACT,createAttempt,reduceAttempt} = require('../../shared/listeningMeasurement');
const {eligibleTrack,publishedWorld} = require('./publicCreatorUniverse');
const {ownerEligibility} = require('./realmEditorial');
const {publicAudioSource} = require('../../shared/publicAudioSource');
const LIMITS = Object.freeze({bytes:32768, events:128, lifetimeMs:7200000, credentialMs:900000, retentionMs:7776000000, maxSeq:1000000, maxPosition:86400});
const UUID=/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
function fail(status,message){throw Object.assign(Error(message),{status});}
function shape(input,keys){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!keys.includes(k)))fail(400,'Invalid fields');
 let size;try{size=Buffer.byteLength(JSON.stringify(input));}catch{fail(400,'Invalid payload');}
 if(size>LIMITS.bytes)fail(413,'Payload too large');
}
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
function summary(row){return {attemptId:row._id,revision:row.revision,qualified:row.state.qualified,completed:row.state.completed,listeningSeconds:row.state.listeningSeconds,sourceKind:row.sourceKind};}
/** Dependency-injected service; no connections or index creation here. */
function createListeningAttempts({Attempt,Track,World,User,Profile,enabled=false,now=Date.now}){
 function gate(){if(enabled!==true)fail(503,'Listening collection disabled');}
 async function canonical(trackId,surface='artist'){
  const track=await Track.findById(trackId).lean();
  if(!track||!await User.exists({_id:track.ownerId,...ownerEligibility})||(surface==='artist'&&!await Profile.exists({ownerId:track.ownerId,isPublic:true})))fail(404,'Recording unavailable');
  const world=track.releaseWorldId?await World.findById(track.releaseWorldId).lean():null;
  if(track.releaseWorldId&&(!world||String(world.ownerId)!==String(track.ownerId)||!publishedWorld(world)||(surface==='artist'&&world.artistUniverseIncluded===false)))fail(404,'Recording unavailable');
  if(!eligibleTrack(surface==='artist'?track:{...track,artistUniverseIncluded:true},new Set(world?[String(world._id)]:[]),now()))fail(404,'Recording unavailable');
  const sourceKind=track.playbackStatus==='preview'||!track.audioUrl?'preview':'full';
  const source=publicAudioSource(sourceKind==='preview'?track.previewAudioUrl:track.audioUrl).url;
  if(!source)fail(404,'Recording unavailable');
  return {trackId:String(track._id),ownerId:String(track.ownerId),worldId:world?String(world._id):null,realmId:track.realmId??null,sourceKind,sourceDigest:hash(source)};
 }
 async function begin(input){
  gate();shape(input,['attemptId','trackId','sessionId','consent','consentVersion','sourceKind','surface','previousAttemptId','previousCredential','reason','sessionExpiresAt']);
  if(!UUID.test(input.attemptId||'')||! /^[a-f\d]{24}$/i.test(input.trackId||'')||
    (input.sessionId!=null&&!UUID.test(input.sessionId)))fail(400,'Invalid identity');
  if(input.consent!==true||input.consentVersion!=='listening-consent-v1')fail(400,'Explicit consent required');
  const surface=input.surface||'artist';
  if(!['artist','world','nexus','realm','shared','finder'].includes(surface))fail(400,'Invalid surface');
  const identity=await canonical(input.trackId,surface);
  if(input.sourceKind!=null&&input.sourceKind!==identity.sourceKind)fail(409,'Source classification mismatch');
  let previousAttemptId=null,previousTrackId=null,replay=false;
  if(input.previousAttemptId){
   if(!UUID.test(input.previousAttemptId)||typeof input.previousCredential!=='string')fail(400,'Invalid predecessor');
   const previous=await Attempt.findById(input.previousAttemptId).select('+credentialHash').lean();
   if(previous&&previous.credentialHash===hash(input.previousCredential)&&previous.sessionId&&previous.sessionId===input.sessionId&&previous.ownerId===identity.ownerId&&previous.state.started&&previous.state.terminal&&now()-+new Date(previous.updatedAt)<60000){
    previousAttemptId=previous._id;previousTrackId=previous.trackId;
    replay=previous.trackId===identity.trackId&&(previous.state.terminal==='ended'||input.reason==='restart');
   }
  }
  const timestamp=now();
  const sessionExpiresAt=new Date(input.sessionExpiresAt||timestamp+1800000);
  if(!Number.isFinite(+sessionExpiresAt)||+sessionExpiresAt<=timestamp||+sessionExpiresAt>timestamp+1800000)fail(400,'Invalid session expiry');
  const credential=crypto.randomBytes(32).toString('hex');
  const row={_id:input.attemptId,...identity,sessionExpiresAt,surface,previousAttemptId,previousTrackId,replay,credentialHash:hash(credential),consent:true,consentVersion:input.consentVersion,sessionId:input.sessionId??null,
   version:CONTRACT.version,revision:0,state:createAttempt({attemptId:input.attemptId,sourceId:identity.trackId,sourceKind:identity.sourceKind,realmId:identity.realmId,sessionId:input.sessionId??null}),
   createdAt:new Date(timestamp),updatedAt:new Date(timestamp),credentialExpiresAt:new Date(Math.min(timestamp+LIMITS.credentialMs,+sessionExpiresAt)),expiresAt:new Date(timestamp+LIMITS.retentionMs)};
  try{await Attempt.create(row);}catch(error){if(error.code===11000)fail(409,'Attempt already exists');throw error;}
  return {...summary(row),credential,expiresAt:row.credentialExpiresAt.toISOString(),renewAfterMs:Math.max(1000,+row.credentialExpiresAt-timestamp-60000),durationSeconds:null,sourceDigest:identity.sourceDigest};
 }
 async function update(input,credential){
  gate();shape(input,['attemptId','consent','events']);
  if(!UUID.test(input.attemptId||'')||typeof credential!=='string'||! /^[a-f\d]{64}$/.test(credential))fail(401,'Invalid attempt credential');
  if(input.consent!==true)fail(400,'Consent required');
  if(!Array.isArray(input.events)||!input.events.length||input.events.length>LIMITS.events)fail(400,'Invalid event batch');
  let seq=-1,at=-1;
  for(const event of input.events){
   shape(event,['type','seq','atMs','positionSeconds','userInitiated']);
   if(!['playing','sample','pause','buffering','seeking','stalled','ended','skip','navigation','source-replaced','error'].includes(event.type)||
    !Number.isSafeInteger(event.seq)||event.seq<0||event.seq>LIMITS.maxSeq||event.seq<=seq||
    !Number.isFinite(event.atMs)||event.atMs<0||event.atMs>LIMITS.lifetimeMs||event.atMs<=at||
    (event.type==='sample'&&(!Number.isFinite(event.positionSeconds)||event.positionSeconds<0||event.positionSeconds>LIMITS.maxPosition))||
    (event.type==='skip'&&event.userInitiated!==true))fail(400,'Invalid evidence');
   seq=event.seq;at=event.atMs;
  }
  const row=await Attempt.findById(input.attemptId).select('+credentialHash').lean();
  const timestamp=now();
  if(!row||row.credentialHash!==hash(credential)||timestamp>=+new Date(row.credentialExpiresAt))fail(401,'Invalid attempt credential');
  const identity=await canonical(row.trackId,row.surface);
  if(Object.keys(identity).some(key=>identity[key]!==row[key]))fail(409,'Recording access or source changed');
  const elapsed=timestamp-+new Date(row.createdAt);
  if(input.events.some(event=>event.atMs>elapsed))fail(400,'Evidence exceeds server elapsed time');
  let state=row.state;
  for(const event of input.events)state=reduceAttempt(state,{...event,attemptId:row._id,sourceId:row.trackId});
  if(state.listeningSeconds>elapsed/1000)fail(400,'Impossible listening time');
  if(state===row.state)return summary(row);
  const result=await Attempt.updateOne({_id:row._id,revision:row.revision,credentialExpiresAt:{$gt:new Date(timestamp)}},{$set:{state,updatedAt:new Date(timestamp)},$inc:{revision:1}});
  if(result.modifiedCount!==1)fail(409,'Concurrent checkpoint; retry unchanged batch');
  return summary({...row,state,revision:row.revision+1});
 }
 async function renew(input,credential){
  gate();shape(input,['attemptId','consent']);
  if(input.consent!==true||!UUID.test(input.attemptId||'')||typeof credential!=='string')fail(401,'Invalid renewal');
  const row=await Attempt.findById(input.attemptId).select('+credentialHash').lean(),timestamp=now();
  if(!row||row.credentialHash!==hash(credential)||timestamp>=+new Date(row.credentialExpiresAt)||timestamp>=+new Date(row.sessionExpiresAt)||timestamp>=+new Date(row.createdAt)+LIMITS.lifetimeMs||row.state.terminal)fail(401,'Attempt expired');
  const identity=await canonical(row.trackId,row.surface);
  if(Object.keys(identity).some(key=>identity[key]!==row[key]))fail(409,'Recording changed');
  const expires=new Date(Math.min(timestamp+LIMITS.credentialMs,+new Date(row.sessionExpiresAt),+new Date(row.createdAt)+LIMITS.lifetimeMs));
  if(+expires<=+new Date(row.credentialExpiresAt))return {expiresAt:expires.toISOString(),renewAfterMs:Math.max(1000,+expires-timestamp+1)};
  const result=await Attempt.updateOne({_id:row._id,revision:row.revision},{$set:{credentialExpiresAt:expires}});
  if(result.modifiedCount!==1)fail(409,'Retry renewal');
  return {expiresAt:expires.toISOString(),renewAfterMs:Math.max(1000,+expires-timestamp-60000)};
 }
 return {begin,update,renew};
}
module.exports={createListeningAttempts,LIMITS};
