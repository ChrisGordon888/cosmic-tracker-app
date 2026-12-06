const {test}=require('node:test'),assert=require('node:assert/strict');
const {createGraphQLServer}=require('../lib/graphqlServer');
test('anonymous GraphQL can execute public API but cannot read or mutate creator catalog',async()=>{
 const server=createGraphQLServer({typeDefs:require('../schemas'),resolvers:require('../resolvers')});
 try {
  const publicResult=await server.executeOperation({query:'{ __typename }'},{contextValue:{user:null}});assert.equal(publicResult.body.singleResult.data.__typename,'Query');
  for(const query of ['{ myCatalogTracks { id } }','{ myReleaseWorlds { id } }','mutation { createReleaseTrack(input:{title:"Forbidden fixture",slug:"forbidden-fixture"}) { id } }']) {
   const result=await server.executeOperation({query},{contextValue:{user:null}});assert.ok(result.body.singleResult.errors);assert.match(result.body.singleResult.errors[0].message,/Unauthorized/);
  }
 }finally{await server.stop();}
});
