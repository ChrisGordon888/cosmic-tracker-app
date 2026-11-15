const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const React=require('react');
function component(file,{states=[],save=async()=>{},loading=false}={}){
 let index=0;const m={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(`(function(require,module,exports){${code}})`)(name=>name==='react'?{...React,useEffect:()=>{},useState:v=>[states[index++]??v,()=>{}]}:name==='@apollo/client'?{gql:()=>'',useMutation:()=>[save,{loading}]}:name==='next/link'?{default:'a'}:name==='./ArtistPresentationControl'?{default:()=>null}:name==='@/lib/publicPresence'?{presenceDiagnostics:()=>[]}:require(name),m,m.exports);return m.exports.default;
}
const walk=n=>Array.isArray(n)?n.flatMap(walk):n&&typeof n==='object'?[n,...walk(n.props?.children)]:[];
test('Shared control preserves legacy default and sends only versioned deliberate preference',async()=>{
 const calls=[];let refreshed=0;const Control=component('src/components/creator/ArtistPresentationControl.tsx',{save:async x=>calls.push(x)});
 const record={id:'t',title:'Fixture',updatedAt:'2026-11-14'};
 const tree=Control({record,onSaved:()=>refreshed++});const button=walk(tree).find(n=>n.type==='button');assert.equal(button.props.children,'Exclude');assert.equal(calls.length,0);
 button.props.onClick();await new Promise(r=>setImmediate(r));assert.deepEqual(JSON.parse(JSON.stringify(calls[0].variables)),{id:'t',included:false,expectedUpdatedAt:'2026-11-14'});assert.equal(refreshed,1);
 const excluded=Control({record:{...record,artistUniverseIncluded:false}});assert.equal(walk(excluded).find(n=>n.type==='button').props.children,'Include');
 assert.equal(walk(Control({record:{id:'t',title:'Fixture'}})).find(n=>n.type==='button').props.disabled,true);
});
test('Failed save does not report successful revalidation',async()=>{
 let refreshed=false;const Control=component('src/components/creator/ArtistPresentationControl.tsx',{save:async()=>{throw Error('fixture failure');}});
 walk(Control({record:{id:'t',title:'Fixture',updatedAt:'date'},onSaved:()=>refreshed=true})).find(n=>n.type==='button').props.onClick();await new Promise(r=>setImmediate(r));assert.equal(refreshed,false);
});
test('Fifty-record review retains filtered order, shared audition and keyboard buttons',()=>{
 const tracks=Array.from({length:55},(_,i)=>({id:`t${i}`,title:`Long fictional title ${i}`,status:'demo',realmId:i===0?0:55,audioUrl:'/music/realms/55/a.mp3'}));let played;
 const Review=component('src/components/creator/CatalogArtistReview.tsx',{states:[true,'t0']});const tree=Review({tracks,worlds:[],onListen:t=>played=t.id,onSaved:()=>{}});
 const buttons=walk(tree).filter(n=>n.type==='button');assert.equal(buttons.find(n=>n.props.children==='Previous recording').props.disabled,true);assert.equal(buttons.find(n=>n.props.children==='Next recording').props.disabled,false);
 buttons.find(n=>n.props.children==='Listen / pause selected recording').props.onClick();assert.equal(played,'t0');assert.equal(walk(tree).some(n=>n.type==='audio'),false);
});
test('Both creator surfaces query shared preference; schema accepts both exact mutation contracts',()=>{
 const {parse,buildASTSchema,validate}=require('../../backend/node_modules/graphql'),schema=buildASTSchema(require('../../backend/schemas'));
 const s=fs.readFileSync('src/components/creator/ArtistPresentationControl.tsx','utf8');for(const match of s.matchAll(/gql`([^`]+)`/g))assert.deepEqual(validate(schema,parse(match[1])),[]);
 for(const file of ['src/graphql/intelligence.ts','src/app/creator/library/page.tsx','src/app/creator/projects/page.tsx'])assert.match(fs.readFileSync(file,'utf8'),/artistUniverseIncluded/);
 for(const file of ['src/components/intelligence/IntelligenceWorkbench.tsx','src/app/creator/library/page.tsx'])assert.match(fs.readFileSync(file,'utf8'),/ArtistPresentationControl/);
});
test('Verified curation state replaces the preference label and exposes a direct resolution',()=>{
 const Control=component('src/components/creator/ArtistPresentationControl.tsx');
 const tree=Control({record:{id:'t',title:'Fixture',updatedAt:'date'},presentation:{label:'Needs setup',reason:'Parent World is draft; activate it first.',href:'/creator/releases/fixture/publish'}});
 const nodes=walk(tree);assert.ok(nodes.some(n=>n.props?.children==='Needs setup'));assert.ok(nodes.some(n=>n.props?.href==='/creator/releases/fixture/publish'));
 let retries=0;const failed=Control({record:{id:'t',title:'Fixture',updatedAt:'date'},presentation:{label:'Could not verify Artist Page',reason:'Retry',retry:true},onRetry:()=>retries++});
 walk(failed).find(n=>n.type==='button'&&n.props.children==='Retry').props.onClick();assert.equal(retries,1);
});
