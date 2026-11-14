const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/projectWorkspaceView.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:m.exports});
const {projectWorkspaceGroup,projectRealmIds}=m.exports;
test('Project views preserve public legacy drafts, private workspaces and archives without guessing provenance',()=>{
 const worlds=[{status:'draft',visibility:'public'},{status:'draft',visibility:'private',releaseType:'single'},{status:'active',visibility:'private'},{status:'released',visibility:'public'},{status:'archived',visibility:'public'}];
 const before=JSON.stringify(worlds);assert.deepEqual(worlds.map(projectWorkspaceGroup),['active','drafts','active','active','archived']);assert.equal(JSON.stringify(worlds),before);
});
test('Realm summary follows only project membership, preserves Realm zero and unknown assignments',()=>{
 const tracks=[{releaseWorldId:'a',realmId:0},{releaseWorldId:'a',realmId:null},{releaseWorldId:'a',realmId:0},{releaseWorldId:'b',realmId:55}];
 assert.deepEqual(Array.from(projectRealmIds(tracks,'a')),[0,null]);assert.equal(projectRealmIds(tracks,'missing').length,0);
});
