const {test}=require('node:test'),assert=require('node:assert/strict');
const {setArtistPresentation}=require('../lib/artistPresentation');
const r=require('../resolvers'),T=require('../models/ReleaseTrack'),W=require('../models/ReleaseWorld');
test('Owner/version constrained presentation writes alter no publication or editorial fields',async()=>{
 const date=new Date('2026-11-14T00:00:00Z');
 const row={_id:'t',ownerId:'a',updatedAt:date,visibility:'listed',realmId:55,showInNexus:true,publicCanon:true};
 const model={findOneAndUpdate:async(q,u)=>{assert.deepEqual(Object.keys(u.$set),['artistUniverseIncluded']);if(q._id!==row._id||q.ownerId!==row.ownerId||+q.updatedAt!==+row.updatedAt)return null;Object.assign(row,u.$set);return row;}};
 await setArtistPresentation(model,'a','t',false,date.toISOString());assert.equal(row.artistUniverseIncluded,false);
 await assert.rejects(setArtistPresentation(model,'b','t',true,date.toISOString()),/unavailable/);
 await assert.rejects(setArtistPresentation(model,'a','t',true,'2025-01-01'),/changed/);
 await setArtistPresentation(model,'a','t',true,require('graphql').GraphQLString.serialize(date));assert.equal(row.artistUniverseIncluded,true);assert.equal(row.realmId,55);assert.equal(row.showInNexus,true);assert.equal(row.visibility,'listed');assert.equal(row.publicCanon,true);
});
test('Both entity mutations require active creator ownership and preserve null defaults',async()=>{
 assert.equal(new T().artistUniverseIncluded,undefined);assert.equal(new W().artistUniverseIncluded,undefined);
 for(const name of ['setTrackArtistPresentation','setWorldArtistPresentation'])for(const user of [null,{id:'a',role:'listener'},{id:'a',role:'creator',creatorStatus:'invited'}])await assert.rejects(r.Mutation[name](null,{id:'x',included:false,expectedUpdatedAt:new Date().toISOString()},{user}));
});
test('Presentation preferences are owner-only metadata on separate public record types',()=>{
 for(const type of ['ReleaseTrack','ReleaseWorld']){
  const field=r[type].artistUniverseIncluded,record={ownerId:'a',artistUniverseIncluded:false};
  assert.equal(field(record,null,{user:{id:'a'}}),false);
  assert.equal(field(record,null,{user:{id:'b'}}),null);
  assert.equal(field(record,null,{user:null}),null);
 }
});
