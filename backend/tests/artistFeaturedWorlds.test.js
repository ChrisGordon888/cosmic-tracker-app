const {test}=require('node:test'),assert=require('node:assert/strict');const {list,save}=require('../lib/artistFeaturedWorlds');
const a='a'.repeat(24),b='b'.repeat(24),privateId='c'.repeat(24),other='d'.repeat(24);
test('Public features are owner preferences, ordered, version checked and independent of private stars',async()=>{
 let stored=[];const stars=[b];const User={findOne:query=>({select:()=>({lean:async()=>({artistFeaturedWorldIds:query._id==='owner'?stored:[]})})}),findOneAndUpdate:async(query,update)=>{assert.equal(query._id,'owner');assert.deepEqual(Object.keys(update.$set),['artistFeaturedWorldIds']);if(JSON.stringify(query.artistFeaturedWorldIds??[])!==JSON.stringify(stored))return null;stored=update.$set.artistFeaturedWorldIds;return {artistFeaturedWorldIds:stored};}};
 const World={countDocuments:async q=>{assert.equal(q.ownerId,'owner');return q._id.$in.filter(id=>(q.visibility?[a,b]:[a,b,privateId]).includes(id)).length;}};
 assert.deepEqual(await list(User,'owner'),[]);await save(User,World,'owner',[a,b],[]);assert.deepEqual(await save(User,World,'owner',[b,a],[a,b]),[b,a]);assert.deepEqual(await list(User,'other'),[]);assert.deepEqual(stars,[b]);
 await assert.rejects(()=>save(User,World,'owner',[privateId],[b,a]),/included Public/);await assert.rejects(()=>save(User,World,'owner',[other],[b,a]),/Owned/);await assert.rejects(()=>save(User,World,'owner',[],[a,b]),/changed/);await save(User,World,'owner',[],[b,a]);assert.deepEqual(stored,[]);
});
test('Feature resolvers reject anonymous and inactive/noncreator sessions; documents match schema',async()=>{
 const r=require('../resolvers');for(const user of [null,{id:a,role:'listener'},{id:a,role:'creator',creatorStatus:'invited'},{id:a,role:'creator',creatorStatus:'suspended'}]){await assert.rejects(()=>r.Query.myArtistFeaturedWorldIds(null,{}, {user}));await assert.rejects(()=>r.Mutation.setMyArtistFeaturedWorldIds(null,{ids:[],expectedIds:[]},{user}));}
 const {buildASTSchema,parse,validate}=require('graphql'),schema=buildASTSchema(require('../schemas'));assert.deepEqual(validate(schema,parse('query {myArtistFeaturedWorldIds publicCreatorUniverse(creatorId:"x"){featuredWorldIds}}')),[]);
});
