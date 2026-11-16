const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),THREE=require('three');
const m={exports:{}};vm.runInNewContext(`(function(require,module,exports){${ts.transpileModule(fs.readFileSync('src/lib/artistHierarchy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText}})`)(require,m,m.exports);
const {createArtistHierarchy}=m.exports;
test('six empty Realms remain connected; live endpoints reuse buffers, focus and playback are independent',()=>{
 const group=new THREE.Group(),h=createArtistHierarchy(group),core=new THREE.Vector3();
 const sources=[303,202,101,55,44,0].map(id=>({id:`realm:${id}`,kind:'realm',realmId:id,from:core,to:new THREE.Vector3(id,2,3),color:'#aabbcc'}));
 const pos=new THREE.Vector3(2,3,4);sources.push({id:'song:a',kind:'song',realmId:0,songId:'a',from:sources[5].to,to:pos,color:'#ffffff'});
 h.reconcile(sources);h.update(undefined);assert.equal(group.children.length,7);assert.ok(group.children.every(line=>line.material.opacity>0));
 const line=group.children[6],geometry=line.geometry,buffer=geometry.getAttribute('position');pos.set(9,8,7);sources[5].to.set(3,2,1);h.update(0,'a');
 assert.equal(line.geometry,geometry);assert.equal(geometry.getAttribute('position'),buffer);assert.deepEqual(Array.from(buffer.array),[3,2,1,9,8,7]);assert.equal(line.material.opacity,.72);assert.equal(group.children[5].material.opacity,.72);assert.equal(group.children[0].material.opacity,.09);
 h.update(undefined);assert.equal(line.material.opacity,.16);assert.equal(group.children[5].material.opacity,.25);
 let disposed=false;line.geometry.addEventListener('dispose',()=>disposed=true);h.reconcile(sources.slice(0,6));assert.equal(group.children.length,6);assert.equal(disposed,true);
});
test('Unassigned never illuminates Realm zero',()=>{
 const group=new THREE.Group(),h=createArtistHierarchy(group),origin=new THREE.Vector3();
 h.reconcile([{id:'u',kind:'song',realmId:null,songId:'u',from:origin,to:new THREE.Vector3(1,2,3),color:'#888888'},{id:'zero',kind:'realm',realmId:0,from:origin,to:new THREE.Vector3(3,2,1),color:'#ffffff'}]);
 h.update(null,'u');assert.equal(group.children[0].material.opacity,.72);assert.equal(group.children[1].material.opacity,.09);
});
test('Private structural layer is softer, follows selected live endpoints and disposes excluded nodes',()=>{
 const group=new THREE.Group(),h=createArtistHierarchy(group,.6),from=new THREE.Vector3(),to=new THREE.Vector3(2,3,4);
 h.reconcile([{id:'song',kind:'song',realmId:55,songId:'private',from,to,color:'#abcdef'}]);h.update(55,'private');
 const line=group.children[0],buffer=line.geometry.getAttribute('position');assert.equal(line.material.opacity,.72*.6);
 to.set(5,6,7);h.update(undefined);assert.equal(line.geometry.getAttribute('position'),buffer);assert.deepEqual(Array.from(buffer.array),[0,0,0,5,6,7]);
 h.reconcile([]);assert.equal(group.children.length,0);
});
