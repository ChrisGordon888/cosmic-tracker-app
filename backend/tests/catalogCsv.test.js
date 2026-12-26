const test=require('node:test'),assert=require('node:assert/strict');
const {plan,encode,parse,exportRows}=require('../lib/catalogCsv');
const c=require('../lib/commerceCatalog');
const row={slug:'blue',title:'Élan, "Take 2"',description:'One\ntwo',productType:'download',topic:'Lifestyle',price:'5',currency:'USD'};
const create=changes=>plan(encode([{...row,...changes}]),[],[]);
const old={...create().changes[0].input,_id:'a'.repeat(24),revision:2,deliverableRef:'asset-34',artwork:'https://example.org/secret'};
test('starter data matches seven proposed drafts without Unison or sales',()=>{
 const batch=plan(require('fs').readFileSync(require.resolve('../../frontend/public/catalog/studio.csv'),'utf8'),[],[]);
 assert.ok(batch.valid,JSON.stringify(batch.results));
 assert.deepEqual(batch.changes.map(r=>Number(r.input.price)),[0,5,9,15,49,79,249]);
 assert.ok(batch.changes.every(({input:o})=>o.status==='draft'&&!o.destination&&!o.deliverableRef&&o.productType!=='affiliate'));
});
test('UTF-8, escaped quotes, multiline fields, formula safety, omissions and round trip',()=>{
 for(const title of [row.title,'=2+3','@sum()','+7','-5',"'quoted",'[CLEAR]']){
  const csv=exportRows([{...old,title}]);
  assert.doesNotMatch(csv,/asset-34|secret|"(=|@|\+|-)/);
  const batch=plan(csv,[{...old,title}],[]);
  assert.equal(batch.results[0].action,'unchanged');
 }
 assert.throws(()=>parse('a,b\n1,2'));assert.throws(()=>parse(encode([row])+'"bad'));
 assert.throws(()=>parse('x'.repeat(400000)));
});
test('draft patch preserves blanks, clears explicit cells and rejects stale identity or public writes',()=>{
 const data=parse(exportRows([old]))[0].data;
 const update=(delta,record=old)=>plan(encode([{...data,...delta}]),[record],[]);
 // Simulate a human entering the control marker, not an escaped literal from export.
 const changed=plan(encode([{...data,description:'REMOVE',title:'Updated'}]).replace('REMOVE','[CLEAR]'),[old],[]).changes[0].input;
 assert.equal(changed.description,'');assert.equal(changed.deliverableRef,old.deliverableRef);assert.equal(changed.artwork,old.artwork);
 for(const delta of [{revision:1},{id:'foreign'},{id:''},{status:'published'},{slug:'other'}])assert.equal(update(delta).valid,false);
 assert.equal(update({title:'Update'},{...old,status:'published'}).valid,false);
 assert.equal(plan(encode([row,row]),[],[]).valid,false);
});
test('validation reports offending column and blocks unsafe links and invalid decimals',()=>{
 for(const [key,value] of Object.entries({price:'1.111',currency:'BTC',topic:'Bad',shopCollection:'invalid',sortOrder:'-1',artwork:'http://localhost',destination:'https://example.org/file',deliverableRef:'https://private.invalid',status:'published',productType:'unknown'})){
  const result=create({[key]:value}).results[0];assert.equal(result.column,key);assert.equal(result.row,2);
 }
 assert.equal(create({productType:'free'}).valid,false);
 assert.equal(create({productType:'affiliate',destination:'https://example.org'}).valid,false);
});
test('operator cannot claim digital fulfillment and announcements omit private references',()=>{
 const ready={...old,cta:'Download',destination:'https://example.org/work',fulfillmentVerified:true};
 const provider={type:old.provider,enabled:true,allowedHosts:['example.org']};
 assert.throws(()=>c.delivery(ready,provider),/fulfillment/);
 const notice=c.announcement({...ready,status:'coming_soon'});
 for(const k of ['destination','deliverableRef','href','cta','fulfillmentVerified'])assert.ok(!(k in notice));
});
