const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express'),cors=require('cors'),jwt=require('jsonwebtoken');
const {createGraphQLContext}=require('../lib/graphqlContext');
const {createGraphQLServer,mountGraphQL}=require('../lib/graphqlServer');
const secret='fictional-test-secret-not-a-real-credential';
const sign=(claims={},options={})=>jwt.sign({email:'a@example.invalid',sub:'a',...claims},secret,{expiresIn:'1h',...options});

test('context rejects invalid credentials and derives authority only from current server records',async()=>{
 let reads=0,writes=0,fail=false;
 const user={_id:'owner-a',email:'a@example.invalid',role:'creator',creatorStatus:'active',platformPermissions:[],creatorAccessOwnerIds:[]};
 const User={findOne:async()=>{reads++;if(fail)throw Error('private database detail');return user;},create:async()=>{writes++;}};
 const context=createGraphQLContext({User,secret});
 const call=token=>context({req:{headers:token?{authorization:`Bearer ${token}`}:{}}});
 for(const token of [null,'bad',sign({}, {expiresIn:-1}),sign({}, {algorithm:'HS512'}),sign({email:null}),jwt.sign({email:'a@example.invalid'},'wrong')])assert.deepEqual(await call(token),{user:null});
 assert.equal(reads,0);assert.equal(writes,0);
 const forged=sign({role:'owner',platformPermissions:['nexus.editorial'],creatorAccessOwnerIds:['foreign']});
 assert.deepEqual((await call(forged)).user,{id:'owner-a',email:user.email,role:'creator',creatorStatus:'active',platformPermissions:[],creatorAccessOwnerIds:[]});
 user.creatorStatus='suspended';assert.equal((await call(forged)).user.creatorStatus,'suspended');
 fail=true;assert.deepEqual(await call(forged),{user:null});assert.equal(writes,0);
});

test('first-login defaults are preserved only for a verified identity, with fixture-only creation',async()=>{
 let created;
 const context=createGraphQLContext({secret,User:{findOne:async()=>null,create:async value=>{created=value;return {_id:'new',role:'listener',creatorStatus:'none',...value};}}});
 const result=await context({req:{headers:{authorization:`Bearer ${sign({role:'owner'})}`}}});
 assert.equal(created.email,'a@example.invalid');assert.equal(created.role,undefined);assert.equal(created.currentRealm,303);assert.equal(result.user.role,'listener');
});

test('real Apollo HTTP preserves anonymous queries, creator isolation, CORS, CSRF and error boundaries',async()=>{
 const Track=require('../models/ReleaseTrack');const original=Track.find;
 const users={ 'a@example.invalid':{_id:'a',email:'a@example.invalid',role:'creator',creatorStatus:'active'},'b@example.invalid':{_id:'b',email:'b@example.invalid',role:'creator',creatorStatus:'active'} };
 let reads=0;
 Track.find=filter=>{reads++;return {sort:async()=>[{id:`${filter.ownerId}-track`,title:`${filter.ownerId} only`}]};};
 const context=createGraphQLContext({secret,User:{findOne:async({email})=>users[email],create:async()=>{throw Error('Unexpected create');}}});
 const app=express();app.use(cors({origin:['https://fixture.invalid'],credentials:true}));
 // An existing raw webhook remains outside GraphQL's JSON parser.
 app.post('/webhook-fixture',express.raw({type:'application/json'}),(req,res)=>res.json({raw:Buffer.isBuffer(req.body)}));
 const server=createGraphQLServer({typeDefs:require('../schemas'),resolvers:require('../resolvers')});
 await server.start();mountGraphQL(app,server,context);
 const http=await new Promise(resolve=>{const h=app.listen(0,'127.0.0.1',()=>resolve(h));});
 const base=`http://127.0.0.1:${http.address().port}`;
 const send=(query,token,extras={})=>fetch(base+'/graphql',{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:`Bearer ${token}`}:{})},body:JSON.stringify({query,...extras})});
 try {
  assert.equal((await (await send('{ __typename }')).json()).data.__typename,'Query');
  const query='{ myCatalogTracks { id title } }';
  for(const token of [undefined,'invalid',sign({}, {expiresIn:-1})]) {const result=await(await send(query,token)).json();assert.ok(result.errors);assert.equal(result.errors[0].extensions.stacktrace,undefined);}
  assert.equal(reads,0);
  for(const name of ['a','b']){const result=await(await send(query,sign({email:`${name}@example.invalid`,role:'owner'}))).json();assert.equal(result.errors,undefined);assert.equal(result.data.myCatalogTracks[0].id,`${name}-track`);}
  users['b@example.invalid'].creatorStatus='suspended';assert.ok((await(await send(query,sign({email:'b@example.invalid'}))).json()).errors);assert.equal(reads,2);
  const invalid=await send('query($x:Int!){getLeaderboard(limit:$x){rank}}',undefined,{variables:{x:'bad'}});assert.equal(invalid.status,400);
  const simple=await fetch(base+'/graphql?query='+encodeURIComponent('{ __typename }'));assert.equal(simple.status,400);
  const safeGet=await fetch(base+'/graphql?query='+encodeURIComponent('{ __typename }'),{headers:{'apollo-require-preflight':'true'}});assert.equal(safeGet.status,200);
  const preflight=await fetch(base+'/graphql',{method:'OPTIONS',headers:{origin:'https://fixture.invalid','access-control-request-method':'POST','access-control-request-headers':'content-type,authorization'}});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://fixture.invalid');
  const foreign=await fetch(base+'/graphql',{method:'OPTIONS',headers:{origin:'https://foreign.invalid','access-control-request-method':'POST'}});assert.equal(foreign.headers.get('access-control-allow-origin'),null);
  const malformed=await fetch(base+'/graphql',{method:'POST',headers:{'content-type':'application/json'},body:'{"private":"unfinished'});assert.equal(malformed.status,400);assert.doesNotMatch(await malformed.text(),/unfinished|SyntaxError|stack/);
  assert.equal((await(await fetch(base+'/webhook-fixture',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).json()).raw,true);
 } finally {Track.find=original;await new Promise(resolve=>http.close(resolve));await server.stop();}
});
