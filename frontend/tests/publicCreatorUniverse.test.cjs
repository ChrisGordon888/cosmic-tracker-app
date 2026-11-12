const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
let directRender=false,played=null;
function load(file){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(`src/${file}`,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;vm.runInNewContext(`(function(require,module,exports){${code}})`)(n=>n==='react'&&directRender?{...React,useState:initial=>[initial,()=>{}]}:n==='next/link'?(({children,...props})=>React.createElement('a',props,children)):n==='@/hooks/useMusicPlayer'?{useMusicPlayer:()=>({playOrToggleTrack:(...args)=>{played=args;},currentTrack:null,isPlaying:false})}:n==='@/lib/publicCreatorUniverse'?load('lib/publicCreatorUniverse.ts'):n==='@/lib/playerRealm'||n==='./playerRealm'?load('lib/playerRealm.ts'):n==='./ArtistStage'?load('components/artists/ArtistStage.tsx'):n==='@/lib/orbitStageGeometry'?load('lib/orbitStageGeometry.ts'):n==='./realmTheme'?load('lib/realmTheme.ts'):require(n),m,m.exports);return m.exports;}
const {artistQueue,atlasSongs}=load('lib/publicCreatorUniverse.ts'),Atlas=load('components/artists/ArtistAtlas.tsx').default;
const artist={id:'creator',name:'Fictional artist',worlds:[{id:'world',title:'First World',href:'/releases/first?world=world'}],tracks:[{id:'song',title:'A song',worldId:'world',realmId:0,audioUrl:'https://example.invalid/audio.mp3'},{id:'locked',title:'Member song',worldId:null,realmId:null,audioUrl:null}]};
test('adapter reuses shared release identity, actual Realm and only allowed audio',()=>{const queue=artistQueue(artist);assert.equal(queue.length,1);assert.equal(queue[0].id,'release-song');assert.equal(queue[0].realmId,0);assert.equal(queue[0].releaseWorldId,'world');assert.equal(queue[0].artist,artist.name);});
test('world and search filters preserve selection',()=>{assert.equal(atlasSongs(artist,'world','song')[0].id,'song');assert.equal(atlasSongs(artist,null,'Member')[0].id,'locked');assert.equal(atlasSongs(artist,'missing','').length,0);});
test('Atlas supplies song/World links, complete alternative and bounded scene',()=>{const many={...artist,tracks:Array.from({length:100},(_,i)=>({...artist.tracks[0],id:`song-${i}`,title:`Song ${i}`}))};const html=renderToStaticMarkup(React.createElement(Atlas,{artist:many}));assert.equal((html.match(/class="artist-stage-song"/g)||[]).length,6);assert.match(html,/Song 99/);assert.match(html,/href="\/listen\/song-0"/);assert.match(html,/href="\/releases\/first\?world=world"/);assert.match(html,/Complete published catalog/);assert.match(html,/>Listen</);assert.doesNotMatch(html,/<audio/);});
test('empty catalog has no fabricated nodes',()=>{const html=renderToStaticMarkup(React.createElement(Atlas,{artist:{...artist,tracks:[],worlds:[]}}));assert.match(html,/not shared playable music/);assert.doesNotMatch(html,/class="artist-stage-song"/);});

test('Listen delegates the selected song and queue to the shared player',()=>{
 directRender=true;
 try{const Component=load('components/artists/ArtistAtlas.tsx').default;const tree=Component({artist});
 function find(node){if(!node||typeof node!=='object')return null;if(node.type==='button'&&node.props.children==='Listen')return node;for(const child of [node.props?.children].flat(Infinity)){const found=find(child);if(found)return found;}return null;}
 const button=find(tree);assert.ok(button);button.props.onClick();assert.equal(played[0].id,'release-song');assert.equal(played[1].length,1);assert.equal(played[1][0].realmId,0);
 }finally{directRender=false;}
});

test('selected versus playing versus paused and unavailable remain distinct',()=>{
 const {artistSongState,stageSongs}=load('lib/publicCreatorUniverse.ts');
 assert.equal(artistSongState(artist.tracks[0],'release-locked',true),'Ready to listen');
 assert.equal(artistSongState(artist.tracks[0],'release-song',true),'Playing');
 assert.equal(artistSongState(artist.tracks[0],'release-song',false),'Paused');
 assert.equal(artistSongState(artist.tracks[1],undefined,false),'Playback unavailable here');
 const songs=Array.from({length:20},(_,i)=>({...artist.tracks[0],id:String(i)}));
 const visible=stageSongs(songs,'19','release-18');assert.equal(visible.length,6);assert.ok(visible.some(s=>s.id==='19'));assert.ok(visible.some(s=>s.id==='18'));
 const Stage=load('components/artists/ArtistStage.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Stage,{artist,songs:artist.tracks,selected:artist.tracks[1],playingId:'release-song',isPlaying:true,onSelect(){}}));
 assert.match(html,/A song · Playing/);assert.match(html,/Member song · Playback unavailable here/);assert.match(html,/Pause motion/);assert.doesNotMatch(html,/<audio|<video|<canvas/);
});
test('public links render only canonical server-approved destinations',()=>{
 const Links=load('components/creator/PublicUniverseLinks.tsx').default;
 for(const href of [null,undefined,'https://elsewhere.example','/artists/bad'])assert.equal(renderToStaticMarkup(React.createElement(Links,{href,copy:true})), '');
 const html=renderToStaticMarkup(React.createElement(Links,{href:'/artists/'+ 'a'.repeat(24),copy:true}));assert.match(html,/View Public Universe/);assert.match(html,/Copy Public Link/);
});
test('responsive stage retains all targets with reduced motion and stable focus rules',()=>{
 const css=fs.readFileSync('src/styles/artistUniverse.css','utf8');assert.match(css,/@media\(max-width:600px\)/);assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/artist-stage:focus-within/);assert.match(css,/data-motion=paused/);
});
