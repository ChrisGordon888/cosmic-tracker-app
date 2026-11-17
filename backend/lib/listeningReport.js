'use strict';
// Aggregate in Mongo. No listener-level rows leave this module.
const metrics={attempts:{$sum:1},starts:{$sum:{$cond:['$state.started',1,0]}},plays:{$sum:{$cond:['$state.qualified',1,0]}},seconds:{$sum:'$state.listeningSeconds'},completed:{$sum:{$cond:['$state.completed',1,0]}},durationKnown:{$sum:{$cond:[{$and:['$state.started',{$gt:['$state.durationSeconds',0]}]},1,0]}},skips:{$sum:{$cond:[{$and:['$state.started',{$eq:['$state.terminal','skip']}]},1,0]}},replays:{$sum:{$cond:[{$and:['$state.started','$replay']},1,0]}},sessions:{$addToSet:{$cond:['$state.started','$sessionId',null]}}};
function group(key){return [{$group:{_id:key,...metrics}},{$project:{_id:0,key:'$_id',attempts:1,starts:1,plays:1,seconds:1,completed:1,durationKnown:1,skips:1,replays:1,sessions:{$size:{$setDifference:['$sessions',[null]]}}}},{$sort:{plays:-1,seconds:-1}},{$limit:100}];}
function pipeline(ownerId,days,now){return [{$match:{ownerId,consent:true,createdAt:{$gte:new Date(now-days*86400000)},expiresAt:{$gt:new Date(now)}}},{$facet:{total:group(null),songs:group('$trackId'),worlds:group('$worldId'),realms:group('$realmId'),sources:group('$surface'),kinds:group('$sourceKind'),days:group({$dateToString:{date:'$createdAt',format:'%Y-%m-%d',timezone:'UTC'}}),transitions:[{$match:{previousTrackId:{$ne:null},'state.started':true}},{$group:{_id:{from:'$previousTrackId',to:'$trackId'},count:{$sum:1},sessions:{$addToSet:'$sessionId'}}},{$match:{count:{$gte:3}}},{$project:{_id:0,from:'$_id.from',to:'$_id.to',count:1,sessionCount:{$size:{$setDifference:['$sessions',[null]]}}}},{$match:{sessionCount:{$gte:3}}},{$unset:'sessionCount'},{$sort:{count:-1}},{$limit:20}]}}];}
async function report({Attempt,Track,World},ownerId,days,now=Date.now()){
 if(![7,30,90].includes(days))throw Object.assign(Error('Choose 7, 30 or 90 days'),{status:400});
 const [data]=await Attempt.aggregate(pipeline(ownerId,days,now));
 const result=data||{total:[],songs:[],worlds:[],realms:[],sources:[],kinds:[],days:[],transitions:[]};
 const [tracks,worlds]=await Promise.all([Track.find({ownerId,_id:{$in:result.songs.map(x=>x.key)}}).select('_id title').lean(),World.find({ownerId,_id:{$in:result.worlds.map(x=>x.key).filter(Boolean)}}).select('_id title').lean()]);
 result.songs=result.songs.map(x=>({...x,label:tracks.find(t=>String(t._id)===x.key)?.title||'Unavailable recording'}));
 result.worlds=result.worlds.map(x=>({...x,label:x.key?(worlds.find(w=>String(w._id)===x.key)?.title||'Unavailable World'):'Standalone'}));
 result.days.sort((a,b)=>a.key.localeCompare(b.key));
 return {rangeDays:days,asOf:new Date(now).toISOString(),definition:'listening-v1.0.0',coverage:'Consented measured listening; not total audience. Session counts are not people. Completion requires trusted source duration.',...result};
}
module.exports={report,pipeline};
