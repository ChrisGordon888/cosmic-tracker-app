const {test}=require('node:test'),assert=require('node:assert/strict');const {list,save}=require('../lib/projectPins');
const a='a'.repeat(24),b='b'.repeat(24);
test('Pins persist only on owner preferences, preserve order and reject foreign projects',async()=>{
 let stored=[];const User={findById:owner=>({select:()=>({lean:async()=>({projectPins:owner==='owner'?stored:[]})})}),findOneAndUpdate:async(query,update)=>{assert.equal(query._id,'owner');if(query.projectPins&&JSON.stringify(query.projectPins)!==JSON.stringify(stored))return null;stored=update.$set.projectPins;return {projectPins:stored};}};
 const World={countDocuments:async query=>{assert.equal(query.ownerId,'owner');return query._id.$in.filter(id=>[a,b].includes(id)).length;}};
 assert.deepEqual(await save(User,World,'owner',[a,b],[]),[a,b]);assert.deepEqual(await list(User,'other'),[]);assert.deepEqual(await save(User,World,'owner',[b,a],[a,b]),[b,a]);assert.deepEqual(await list(User,'owner'),[b,a]);
 await assert.rejects(()=>save(User,World,'owner',['c'.repeat(24)],[b,a]),/Owned/);await assert.rejects(()=>save(User,World,'owner',[a],[a,b]),/changed/);await assert.rejects(()=>save(User,World,'owner',[a,a],[b,a]));
});
test('GraphQL pin entry points retain active creator authorization',()=>{const fs=require('node:fs');const source=fs.readFileSync(require.resolve('../resolvers/index.js'),'utf8');for(const name of ['myProjectPins','setMyProjectPins'])assert.match(source.slice(source.indexOf(name+':'),source.indexOf(name+':')+250),/requireCreator\(user\)/);});
test('Anonymous, listener and inactive creator pin requests are rejected by actual resolvers',async()=>{
 const resolvers=require('../resolvers');for(const user of [null,{id:a,role:'listener'},{id:a,role:'creator',creatorStatus:'invited'},{id:a,role:'creator',creatorStatus:'suspended'}]){
 await assert.rejects(()=>resolvers.Query.myProjectPins(null,{}, {user}));await assert.rejects(()=>resolvers.Mutation.setMyProjectPins(null,{ids:[],expectedIds:[]},{user}));
 }
 const {buildASTSchema,parse,validate}=require('graphql'),schema=buildASTSchema(require('../schemas'));
 assert.deepEqual(validate(schema,parse('query {myProjectPins}')),[]);assert.deepEqual(validate(schema,parse('mutation {setMyProjectPins(ids:[],expectedIds:[])}')),[]);
});
