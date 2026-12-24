const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');

function component(name, overrides={}) {
 const source=fs.readFileSync('src/components/cohesion/'+name,'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const exports={};
 vm.runInNewContext(code,{exports,require:n=>n==='next/link'?{default:'a'}:overrides[n]??require(n),AbortController,fetch:overrides.fetch});
 return exports;
}

test('public shop and media distinguish empty, missing and rejected collections', async()=>{
 for(const key of ['items','offerings']){
  for(const payload of [{}, {[key]:[]}, {[key]:[{slug:'fixture'}]},null]){
   let effect;
   const state=[];
   const react={useEffect:f=>{effect=f},useState:init=>{const i=state.push(init)-1;return [init,v=>{state[i]=v}]}};
   const {usePublicCollection}=component('usePublicCollection.ts',{react,fetch:async()=>({ok:payload!==null,json:async()=>payload})});
   usePublicCollection(key);
   const cleanup=effect();
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(state[1],!payload?.[key]);
   assert.deepEqual(state[0],payload?.[key]??null);
   cleanup();
  }
 }
});

test('collection fallback offers a retry only on failure and a real listening destination when empty',()=>{
 const State=component('CollectionState.tsx').default;
 const render=props=>renderToStaticMarkup(React.createElement(State,{noun:'music',...props}));
 assert.match(render({loading:true}),/Opening music/);
 assert.match(render({failed:true,loading:true}),/Try again/);
 assert.doesNotMatch(render({failed:true}),/No music/);
 assert.match(render({}),/href="\/nexus"/);
});
