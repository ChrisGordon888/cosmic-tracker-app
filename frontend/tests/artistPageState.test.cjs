const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file){const m={exports:{}};vm.runInNewContext(`(function(require,module,exports){${ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText}})`)(n=>n==='./publicPresence'?load('src/lib/publicPresence.ts'):require('../../shared/publicAudioSource'),m,m.exports);return m.exports;}
const {artistPageState}=load('src/lib/artistPageState.ts');
const base={id:'song',title:'Synthetic recording',status:'released',visibility:'listed',playbackStatus:'playable',audioUrl:'/music/realms/55/song.mp3',artistUniverseIncluded:true};
const evidence={loading:false,failed:false,available:true,ids:new Set(['song'])};
test('Include requires confirmed public eligibility; loading and failures never masquerade as exclusion',()=>{
 assert.equal(artistPageState(base,undefined,evidence).label,'On Artist Page');
 assert.equal(artistPageState(base,undefined,{...evidence,loading:true}).label,'Checking Artist Page…');
 assert.equal(artistPageState(base,undefined,{...evidence,failed:true}).retry,true);
 assert.equal(artistPageState(base,undefined,{...evidence,available:false}).href,'/creator/onboarding/profile');
 assert.equal(artistPageState(base,undefined,{...evidence,ids:new Set()}).label,'Needs setup');
});
test('Named synthetic scenarios are conditional examples, not assertions of unavailable live records',()=>{
 const world={id:'w',slug:'fixture-world',title:'Fixture',visibility:'public',status:'draft'};
 const notEnough={...base,title:'Not Enough',releaseWorldId:'w'};
 assert.equal(artistPageState(notEnough,world,evidence).href,'/creator/releases/fixture-world/publish');
 const warReady={...base,title:'War Ready',playbackStatus:'preview',previewAudioUrl:null};
 assert.equal(artistPageState(warReady,undefined,evidence).reason,'Preview audio is missing.');
 const mula={...base,title:'Mula',artistUniverseIncluded:false};
 assert.equal(artistPageState(mula,undefined,evidence).label,'Not on Artist Page');
 assert.equal(artistPageState({...notEnough,releaseWorldId:null},undefined,evidence).label,'On Artist Page');
 assert.equal(artistPageState({...base,visibility:'private'},undefined,evidence).label,'Needs setup');
 assert.equal(artistPageState({...base,accessTier:'member'},undefined,evidence).label,'Needs setup');
});
