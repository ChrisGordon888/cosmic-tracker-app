const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
function load(file){
 const exports={};
 const code=ts.transpileModule(fs.readFileSync('src/lib/'+file+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 vm.runInNewContext(code,{exports,require:name=>{assert.equal(name,'./commerce');return load('commerce')}});
 return exports;
}
const {shopDiscovery}=load('shopDiscovery');
const solo={category:'selects',slug:'unison-audio-producer-tools',featured:0};
test('no empty or redundant filters on an empty or single-offer shelf',()=>{
 for(const input of [[],[solo]]) {
  const {filters,rows}=shopDiscovery(input,'all');
  assert.equal(filters.length,0);
  assert.deepEqual(Array.from(rows),input);
 }
});
test('collections can only narrow eligible rows and cannot revive a disabled affiliate',()=>{
 const second={...solo,slug:'fictional-tools',featured:1};
 const input=[solo,second,{category:'services',slug:'fixture',featured:2}];
 const {rows,filters}=shopDiscovery(input,'all');
 assert.equal(rows[0],second);assert.equal(input[0],solo);
 assert.equal(filters.some(f=>!f.rows.length),false);
 assert.deepEqual(Array.from(shopDiscovery(input,'Studio Essentials').rows),[solo]);
 assert.equal(shopDiscovery([second],'Studio Essentials').rows.length,0);
 assert.equal(shopDiscovery(input,'selects').rows.length,2);
 assert.equal(shopDiscovery([{...solo,category:'services'}],'Studio Essentials').rows.length,0);
});

test('Studio previews have seven distinct editorial pages and no purchase or download routes',()=>{
 const {studio}=load('studioCollection');
 assert.equal(new Set(studio.map(x=>x.slug)).size,7);
 assert.deepEqual(Array.from(studio,x=>x.price),['Free','Proposed $5','Proposed $9','Proposed $15','Proposed $49','Proposed $79','Proposed $249']);
 for(const item of studio){
  assert.ok(item.outcome&&item.requires&&item.includes&&item.availability);
  assert.ok(!item.href&&!item.destination&&!item.cta);
 }
});
test('explicit grouping overrides legacy slug, with featured first and display order within tier',()=>{
 const custom={...solo,shopCollection:'Creative Workflow',sortOrder:8};
 const list=[custom,{...solo,slug:'another',sortOrder:2},{...solo,slug:'priority',featured:1}];
 assert.deepEqual(Array.from(shopDiscovery(list,'all').rows,x=>x.slug),['priority','another',solo.slug]);
 assert.deepEqual(Array.from(shopDiscovery(list,'Creative Workflow').rows),[custom]);
 assert.equal(shopDiscovery(list,'Studio Essentials').rows.length,0);
});

for(const [slug,price,formats] of [
 ['vocal-chain-cheat-sheet','Proposed $5',/One PDF reference sheet/],
 ['session-blueprint','Proposed $9',/fillable PDF.*printable PDF/],
]){
 test(slug+' describes planned formats without private delivery data',()=>{
  const item=load('studioCollection').studio.find(entry=>entry.slug===slug);
  assert.equal(item.status,'Planned');
  assert.equal(item.price,price);
  assert.match(item.includes,formats);
  assert.match(item.availability,/not yet available for purchase, preorder or download/);
  assert.deepEqual(Object.keys(item).sort(),[
   'availability','color','description','format','includes','kind','motif','name',
   'outcome','price','requires','section','slug','status'
  ]);
  assert.doesNotMatch(JSON.stringify(item),/\.pdf\b|product-assets|[a-f0-9]{64}|(?:chain|fill|print)-v1|\/api\/|checkout|attached|operator/i);
 });
}
test('operator draft cards exclude private concepts, credentials and matching public slugs',()=>{
 const {studioDraftCards}=load('shopDiscovery');
 const draft={slug:'session-blueprint',shopCollection:'COSMIC Studio',status:'draft',title:'Blueprint',price:'9.00',
  currency:'USD',href:'private',sandbox:true,assetIds:['private'],deliverableRef:'secret',destination:'private'};
 const cards=studioDraftCards([draft,{...draft,privateReview:true},{...draft,status:'published'}],[],[draft.slug]);
 assert.equal(cards.length,1);
 assert.equal(cards[0].pricing,'Proposed USD 9.00');
 assert.equal(cards[0].title,draft.title);
 assert.equal(cards[0].destination,'');
 for(const key of ['href','assetIds','deliverableRef','sandbox'])assert.equal(cards[0][key],undefined);
 assert.equal(studioDraftCards([draft],[{slug:draft.slug}],[draft.slug]).length,0);
});
