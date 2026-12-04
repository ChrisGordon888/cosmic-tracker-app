const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parse, validate, buildSchema } = require('graphql');
const { createGraphQLServer, mountGraphQL } = require('../lib/graphqlServer');
const { executeGraphQL } = require('./helpers/executeGraphQL');
const { limits, requestBudgetRule } = require('../lib/graphqlRequestLimits');
const schema = buildSchema('type Query { item: Item } type Item { name: String child: Item }');
const check = query => validate(schema, parse(query), [requestBudgetRule]);
test('ordinary queries, aliases and fragments remain supported', () => {
 assert.equal(check('{ item { ...I child { name } } } fragment I on Item { name }').length, 0);
});
test('depth, expanded fragments, aliases and fragment cycles are bounded', () => {
 assert.equal(check('{ item {' + 'child {'.repeat(21) + 'name' + '}'.repeat(21) + '} }').length, 1);
 assert.equal(check('{ item {' + Array.from({length:1001}, (_,i)=>`a${i}:name`).join(' ') + '} }').length, 1);
 assert.equal(check('{ item { ...A ...A } } fragment A on Item {' + Array.from({length:501}, (_,i)=>`a${i}:name`).join(' ') + '}').length, 1);
 assert.equal(check('{ item { ...A } } fragment A on Item { ...A }').length, 1);
});
test('parser budget rejects oversized syntax before validation', () => {
 assert.throws(()=>parse('{'+ ' item { name } '.repeat(4000)+'}', {maxTokens:limits.tokens}), /tokens/);
});
test('actual application schema and resolvers initialize without database access', async () => {
 const server = createGraphQLServer({typeDefs:require('../schemas'),resolvers:require('../resolvers'),validationRules:[requestBudgetRule],parseOptions:{maxTokens:limits.tokens}});
 try { const result = await executeGraphQL(server, {query:'{ __typename }'});assert.equal(result.errors,undefined);assert.equal(result.data.__typename,'Query'); } finally { await server.stop(); }
});
test('HTTP rejects oversized bodies and batching without touching resolvers', async () => {
 const express = require('express');
 const app = express();let calls=0;
 const server = createGraphQLServer({typeDefs:'type Query { ping: String }',resolvers:{Query:{ping:()=>{calls++;return 'ok';}}},allowBatchedHttpRequests:false,validationRules:[requestBudgetRule],parseOptions:{maxTokens:limits.tokens}});
 await server.start();mountGraphQL(app,server,async()=>({}));
 app.use((err,req,res,next)=>res.status(err.status||500).json({error:'Rejected'}));
 const http=await new Promise(resolve=>{const h=app.listen(0,'127.0.0.1',()=>resolve(h));});
 try {
  const send=body=>fetch(`http://127.0.0.1:${http.address().port}/graphql`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await send({query:'{ ping }'})).status,200);
  assert.equal((await send([{query:'{ ping }'},{query:'{ ping }'}])).status,400);
  assert.equal((await send({query:'{ ping }',variables:{padding:'x'.repeat(270000)}})).status,413);
  assert.equal(calls,1);
 } finally { await new Promise(resolve=>http.close(resolve));await server.stop(); }
});
test('shipped frontend GraphQL documents fit the structural budget',()=>{
 const fs=require('node:fs'),path=require('node:path');let checked=0;
 function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())visit(file);else if(/\.[jt]sx?$/.test(file)){const source=fs.readFileSync(file,'utf8');for(const match of source.matchAll(/gql\s*`([^`]+)`/g)){if(match[1].includes('${'))continue;const doc=parse(match[1],{maxTokens:limits.tokens});assert.equal(validate(schema,doc,[requestBudgetRule]).length,0,file);checked++;}}}}
 visit(path.join(__dirname,'../../frontend/src'));assert.ok(checked>50,`checked ${checked} documents`);
});
