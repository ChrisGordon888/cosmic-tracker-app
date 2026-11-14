const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
test('Rapid curation requires explicit confirmed choice; cancellation sends nothing',async()=>{
 let confirmed=false;const calls=[],messages=[];const m={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/components/creator/PublicCurationReview.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(`(function(require,module,exports){${code}})`,{URL,window:{confirm:()=>confirmed}})(name=>name==='../../../../shared/publicAudioSource'?require('../../shared/publicAudioSource'):name==='@/lib/publicPresence'?loadPresence():name==='react'?{useEffect:()=>{},useState:v=>[v,n=>messages.push(n)]}:name==='@apollo/client'?{gql:()=>'',useMutation:()=>[async args=>calls.push(args),{loading:false}]}:name==='./ArtistPresentationControl'?{default:()=>null}:name==='./ProjectCanonControl'?{default:()=>null}:require(name),m,m.exports);
 const eligible={id:'ok',title:'Fixture',status:'demo',visibility:'listed',playbackStatus:'playable',audioUrl:'https://example.invalid/song',realmId:55};
 assert.equal(m.exports.presenceIssues(eligible).length,0);
 assert.match(m.exports.presenceIssues({...eligible,releaseWorldId:'w'},{id:'w',visibility:'public',status:'draft'}).join(' '),/World/);
 assert.match(m.exports.presenceIssues({...eligible,accessTier:'members'}).join(' '),/restricted/);
 assert.match(m.exports.presenceIssues({...eligible,unlockDate:'2099-01-01'}).join(' '),/future/);
 assert.match(m.exports.presenceIssues({...eligible,visibility:'private'}).join(' '),/visibility/);
 const tree=m.exports.default({tracks:[{id:'t',title:'Fixture',updatedAt:'2026-10-07',status:'demo',visibility:'private'},{id:'other',title:'Other',status:'released',visibility:'public'}],focusTrackId:'t',worlds:[],onSaved:async()=>{}});
 const walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];
 assert.equal(walk(tree).filter(n=>n.type==='strong').length,1);assert.equal(tree.props.open,true);assert.ok(walk(tree).some(n=>n.type==='p'&&[n.props.children].flat().filter(v=>typeof v==='string').join(' ').includes('Private or intentionally excluded')));assert.ok(walk(tree).some(n=>n.type==='summary'&&n.props.children==='Advanced curation'));assert.ok(walk(tree).some(n=>n.type==='summary'&&n.props.children==='How public presence works'));
 const button=walk(tree).find(n=>n.type==='button'&&n.props.children==='Listed / public catalog');
 assert.equal(calls.length,0);button.props.onClick();await Promise.resolve();assert.equal(calls.length,0);
 confirmed=true;button.props.onClick();await new Promise(resolve=>setImmediate(resolve));assert.equal(calls.length,1);assert.equal(calls[0].variables.choice,'listed');assert.equal(calls[0].variables.expectedUpdatedAt,'2026-10-07');assert.equal(calls[0].variables.confirmImpact,true);
});

function loadPresence(){const m={exports:{}};vm.runInNewContext(`(function(exports,require){${ts.transpileModule(fs.readFileSync('src/lib/publicPresence.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText}})`,{URL})(m.exports,()=>require('../../shared/publicAudioSource'));return m.exports;}

test('Presence distinguishes source failures, lifecycle, standalone and editorial independence',()=>{
 const {presenceDiagnostics:d}=loadPresence();
 const t={id:'t',title:'Fixture',status:'demo',visibility:'listed',playbackStatus:'playable',audioUrl:'https://example.invalid/a'};
 assert.equal(d(t).length,0);assert.equal(d({...t,showInNexus:false}).length,0);
 for(const status of ['active','released'])assert.equal(d({...t,releaseWorldId:'w'},{id:'w',title:'World',visibility:'public',status}).length,0);
 assert.ok(d({...t,releaseWorldId:'w'},{id:'w',title:'World',visibility:'public',status:'draft'}).some(x=>x.code==='world-lifecycle'&&x.action==='world'));
 assert.ok(d({...t,releaseWorldId:'w'},{id:'w',title:'World',visibility:'private',status:'active'}).some(x=>x.code==='world-private'));
 assert.ok(d({...t,playbackStatus:'preview'}).some(x=>x.code==='missing-audio'));
 for(const audioUrl of ['/relative.mp3','http://example.invalid/a','https://user:pass@example.invalid/a','javascript:alert(1)'])assert.ok(d({...t,audioUrl}).some(x=>['invalid-audio','unsupported-audio'].includes(x.code)));
 assert.ok(d({...t,audioUrl:''}).some(x=>x.code==='missing-audio'));
 assert.ok(d({...t,playbackStatus:'locked'}).some(x=>x.code==='unsupported'));
 assert.ok(d({...t,visibility:'private'}).some(x=>x.code==='visibility'));
});
