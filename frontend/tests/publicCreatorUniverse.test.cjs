const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
let directRender=false,played=null,failedArtwork=null;
function load(file){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(`src/${file}`,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;vm.runInNewContext(`(function(require,module,exports){${code}})` ,{URLSearchParams})(n=>n==='@/lib/artistAtlasNavigation'?load('lib/artistAtlasNavigation.ts'):
n==='@/lib/mobileAtlasField'?load('lib/mobileAtlasField.ts'):
n==='./MobileArtistAtlas'?load('components/artists/MobileArtistAtlas.tsx'):
n==='react'&&directRender?{...React,useEffect:()=>{},useRef:value=>({current:value}),useMemo:fn=>fn(),useState:initial=>[failedArtwork??initial,value=>{failedArtwork=value;}]}:n==='next/dynamic'?(()=>()=>null):n==='@/components/intelligence/ImpossibleEnvironment'?{__esModule:true,default:()=>React.createElement('div',{className:'impossible-installation'})}:n==='@/lib/publicArtistScene'?load('lib/publicArtistScene.ts'):n==='@/lib/artistCatalogOrder'?load('lib/artistCatalogOrder.ts'):n==='./artistCatalogLayout'?load('lib/artistCatalogLayout.ts'):n==='./universeLayout'?load('lib/universeLayout.ts'):(n==='./musicRegistry'||n==='@/lib/musicRegistry')?load('lib/musicRegistry.ts'):n==='./publicCreatorUniverse'?load('lib/publicCreatorUniverse.ts'):n==='next/link'?(({children,...props})=>React.createElement('a',props,children)):n==='@/hooks/useMusicPlayer'?{useMusicPlayer:()=>({playOrToggleTrack:(...args)=>{played=args;},currentTrack:null,isPlaying:false})}:n==='@/lib/publicCreatorUniverse'?load('lib/publicCreatorUniverse.ts'):n==='@/lib/playerRealm'||n==='./playerRealm'?load('lib/playerRealm.ts'):n==='./ArtistWorldCard'?load('components/artists/ArtistWorldCard.tsx'):n==='./ArtistStage'?load('components/artists/ArtistStage.tsx'):n==='@/lib/orbitStageGeometry'?load('lib/orbitStageGeometry.ts'):n==='./realmTheme'?load('lib/realmTheme.ts'):require(n),m,m.exports);return m.exports;}
const {artistQueue,atlasSongs}=load('lib/publicCreatorUniverse.ts'),Atlas=load('components/artists/ArtistAtlas.tsx').default;
const artist={id:'creator',name:'Fictional artist',worlds:[{id:'world',title:'First World',href:'/releases/first?world=world'}],tracks:[{id:'song',title:'A song',worldId:'world',realmId:0,audioUrl:'https://example.invalid/audio.mp3'},{id:'locked',title:'Member song',worldId:null,realmId:null,audioUrl:null}]};
test('adapter reuses shared release identity, actual Realm and only allowed audio',()=>{const queue=artistQueue(artist);assert.equal(queue.length,1);assert.equal(queue[0].id,'release-song');assert.equal(queue[0].realmId,0);assert.equal(queue[0].releaseWorldId,'world');assert.equal(queue[0].artist,artist.name);});
test('world and search filters preserve selection',()=>{assert.equal(atlasSongs(artist,'world','song')[0].id,'song');assert.equal(atlasSongs(artist,null,'Member')[0].id,'locked');assert.equal(atlasSongs(artist,'missing','').length,0);});
test('Atlas supplies song/World links, complete alternative and bounded scene',()=>{const many={...artist,tracks:Array.from({length:100},(_,i)=>({...artist.tracks[0],id:`song-${i}`,title:`Song ${i}`}))};const html=renderToStaticMarkup(React.createElement(Atlas,{artist:many}));assert.equal((html.match(/<span>Song [0-9]+<\/span>/g)||[]).length,100);assert.match(html,/Song 99/);assert.match(html,/>Play<\/button>/);assert.match(html,/href="\/releases\/first\?world=world"/);assert.match(html,/Complete published catalog/);assert.doesNotMatch(html,/>Listen</);assert.doesNotMatch(html,/<audio/);});
test('empty catalog has no fabricated nodes',()=>{const html=renderToStaticMarkup(React.createElement(Atlas,{artist:{...artist,tracks:[],worlds:[]}}));assert.match(html,/not shared playable music/);assert.doesNotMatch(html,/class="artist-stage-song"/);});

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
 assert.match(html,/Recenter/);
 directRender=true;
 try {
   const stage=load('components/artists/ArtistStage.tsx').default({artist,songs:artist.tracks,selected:artist.tracks[1],playingId:'release-song',isPlaying:true,onSelect(){}});
   const scene=stage.props.children.find(child=>child?.props?.className==='artist-spatial-canvas').props.children.props;
   assert.equal(scene.presentation.songStates.song,'Playing');
   assert.equal(scene.presentation.songStates.locked,'Playback unavailable here');
   assert.equal(scene.reduced,true);
 }finally{directRender=false;}
 assert.doesNotMatch(html,/<audio|<video|<canvas/);
});
test('public links render only canonical server-approved destinations',()=>{
 const Links=load('components/creator/PublicUniverseLinks.tsx').default;
 for(const href of [null,undefined,'https://elsewhere.example','/artists/bad'])assert.equal(renderToStaticMarkup(React.createElement(Links,{href,copy:true})), '');
 const html=renderToStaticMarkup(React.createElement(Links,{href:'/artists/'+ 'a'.repeat(24),copy:true}));assert.match(html,/View Public Universe/);assert.match(html,/Copy Public Link/);
});
test('responsive stage retains all targets with reduced motion and stable focus rules',()=>{
 const css=fs.readFileSync('src/styles/artistUniverse.css','utf8');assert.match(css,/@media\(max-width:600px\)/);assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/artist-spatial-stage :focus-visible/);assert.match(fs.readFileSync('src/components/artists/ArtistStage.tsx','utf8'),/reduced=\{reduced\}/);
});

test('public scene reuses real Realm geometry and only published World membership',()=>{
 const {publicArtistScene}=load('lib/publicArtistScene.ts');
 const songs=[...artist.tracks,{...artist.tracks[0],id:'sibling'}];
 const scene=publicArtistScene(artist,songs,'song');
 assert.equal(scene.nodes.length,3);assert.equal(scene.edges.length,1);assert.equal(scene.edges[0].b,'sibling');
 assert.equal(scene.nodes[0].realmId,0);assert.equal(scene.nodes.find(n=>n.id==='locked').realmId,null);
 assert.equal(scene.regions.length,7);assert.equal(publicArtistScene(artist,songs,'locked').edges.length,0);
});
test('spatial and list selection immediately use the shared queue; unavailable never starts audio',()=>{
 directRender=true;try{const tree=load('components/artists/ArtistAtlas.tsx').default({artist});
 function walk(node,predicate){if(!node||typeof node!=='object')return null;if(predicate(node))return node;for(const child of [node.props?.children].flat(Infinity)){const found=walk(child,predicate);if(found)return found;}return null;}
 const stage=walk(tree,n=>typeof n.props?.onSelect==='function');assert.ok(stage);
 played=null;stage.props.onSelect('song');assert.equal(played[0].id,'release-song');assert.equal(played[1].length,1);
 played=null;stage.props.onSelect('locked');assert.equal(played,null);
 const list=walk(tree,n=>n.props?.['aria-label']==='Complete published catalog');walk(list,n=>n.type==='button'&&!n.props.disabled).props.onClick();assert.equal(played[0].id,'release-song');
 }finally{directRender=false;}
});

test('six Realms, complete counts and bounded desktop overview and complete mobile views support catalog growth without phantom nodes',()=>{
 const {publicArtistScene}=load('lib/publicArtistScene.ts');const songs=Array.from({length:100},(_,i)=>({...artist.tracks[0],id:String(i)}));
 const scene=publicArtistScene(artist,songs,'0');assert.equal(scene.nodes.length,5);assert.equal(scene.regions.length,6);assert.equal(scene.regions.find(r=>r.id===0).count,100);
 const first=publicArtistScene(artist,songs,'0',0),next=publicArtistScene(artist,songs,'12',undefined,true);
 assert.equal(first.nodes.length,100);assert.equal(next.nodes.length,100);assert.equal(next.nodes[12].id,'12');assert.equal(next.scopeCount,100);
 const empty=publicArtistScene(artist,songs,'0',202);assert.equal(empty.nodes.length,0);assert.equal(empty.edges.length,0);assert.equal(empty.regions.find(r=>r.id===202).count,0);
 const unknown=publicArtistScene(artist,[{...songs[0],realmId:999}],'0');assert.equal(unknown.nodes[0].realmId,null);
});

test('selected playback labels follow shared state and reject unavailable audio',()=>{
 const {artistPlaybackLabel}=load('lib/publicCreatorUniverse.ts');
 assert.equal(artistPlaybackLabel(artist.tracks[0],'other',true),'Play');
 assert.equal(artistPlaybackLabel(artist.tracks[0],'release-song',true),'Pause');
 assert.equal(artistPlaybackLabel(artist.tracks[0],'release-song',false),'Resume');
 assert.equal(artistPlaybackLabel(artist.tracks[1],'release-locked',true),'Playback unavailable');
});
test('World cards play only eligible audio in public sequence without nested navigation',()=>{
 const {artistWorldQueue}=load('lib/publicCreatorUniverse.ts');
 const fixture={...artist,tracks:[{...artist.tracks[0],id:'late',trackNumber:3,isFocusTrack:true},{...artist.tracks[0],id:'early',trackNumber:1},{...artist.tracks[0],id:'private',trackNumber:0,audioUrl:null},{...artist.tracks[0],id:'other',worldId:'other',trackNumber:0}]};
 assert.deepEqual(Array.from(artistWorldQueue(fixture,'world'),t=>t.id),['release-early','release-late']);
 const Card=load('components/artists/ArtistWorldCard.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Card,{artist:fixture,world:artist.worlds[0]}));
 assert.match(html,/Tracklist · 2/);assert.doesNotMatch(html,/>private</);assert.match(html,/<article/);assert.match(html,/aria-label="Play First World"/);assert.doesNotMatch(html,/<a\s[^>]*>(?:(?!<\/a>).)*<button/);
 directRender=true;try{const DirectCard=load('components/artists/ArtistWorldCard.tsx').default;const tree=DirectCard({artist:fixture,world:artist.worlds[0]});const body=tree.props.children[1];const actions=body.props.children[3];played=null;actions.props.children[0].props.onClick();assert.equal(played[0].id,'release-early');assert.equal(played[1].length,2);const details=body.props.children[4];const items=details.props.children[1].props.children;items[1].props.children.props.onClick();assert.equal(played[0].id,'release-late');assert.equal(played[1][0].id,'release-early');}finally{directRender=false;}
});

test('explicit catalog selection requests focus while shared playback updates only selection',()=>{
 const atlas=fs.readFileSync('src/components/artists/ArtistAtlas.tsx','utf8');
 const effect=atlas.slice(atlas.indexOf('useEffect('),atlas.indexOf('function selectAndPlay'));
 assert.doesNotMatch(effect,/setFocusRequest/);
 assert.match(atlas,/setFocusRequest\(previous/);
 const stage=fs.readFileSync('src/components/artists/ArtistStage.tsx','utf8');
 assert.match(stage,/UniverseScene .*focusRequest=\{focusRequest\}/);
 assert.match(stage,/MobileArtistAtlas .*focusRequest=\{focusRequest\}/);
});
test('same-origin recording references reach the shared queue unchanged',()=>{
 const source='/music/realms/55/Glory-n-Power.mp3';
 const queue=artistQueue({...artist,tracks:[{...artist.tracks[0],realmId:55,audioUrl:source},artist.tracks[1]]});
 assert.equal(queue.length,1);assert.equal(queue[0].trackUrl,source);assert.equal(queue[0].realmId,55);
});

test('World artwork errors settle to an intentional fallback and a new source can render',()=>{
 directRender=true;failedArtwork=null;
 try {
  const Card=load('components/artists/ArtistWorldCard.tsx').default;
  const world={...artist.worlds[0],artwork:'/glory-and-command.png'};
  let tree=Card({artist,world});assert.equal(tree.props.children[0].type,'img');
  tree.props.children[0].props.onError();tree=Card({artist,world});
  assert.equal(tree.props.children[0].props['aria-label'],'World artwork unavailable');
  assert.equal(Card({artist,world:{...world,artwork:'/replacement.png'}}).props.children[0].type,'img');
 } finally {directRender=false;failedArtwork=null;}
});

test('Realm grouping, title sort, Unassigned and Realm zero preserve catalog input',()=>{
 const {orderArtistCatalog}=load('lib/artistCatalogOrder.ts');const songs=[{title:'Z',realmId:0},{title:'A',realmId:null},{title:'Dog Watch',realmId:303},{title:'13933',realmId:303}];
 assert.deepEqual(Array.from(orderArtistCatalog(songs,'all','realm'),s=>s.title),['13933','Dog Watch','Z','A']);
 assert.deepEqual(Array.from(orderArtistCatalog(songs,'all','title'),s=>s.title),['13933','A','Dog Watch','Z']);
 assert.equal(orderArtistCatalog(songs,'0','catalog')[0].title,'Z');assert.equal(orderArtistCatalog(songs,'unassigned','catalog')[0].title,'A');assert.equal(songs[0].title,'Z');
});

test('Discovery is collapsed by default and World shelf features only explicit choices with full title fallbacks',()=>{
 const atlas=renderToStaticMarkup(React.createElement(Atlas,{artist}));assert.match(atlas,/<summary>Explore Music<\/summary>/);assert.doesNotMatch(atlas,/<details open/);
 const Shelf=load('components/artists/ArtistWorldShelf.tsx').default;
 const plain=renderToStaticMarkup(React.createElement(Shelf,{artist}));assert.doesNotMatch(plain,/class="artist-featured-shelf"/);assert.match(plain,/All Release Worlds/);
 const chosen=renderToStaticMarkup(React.createElement(Shelf,{artist:{...artist,featuredWorldIds:[artist.worlds[0].id]}}));assert.match(chosen,/artist-featured-shelf/);assert.match(chosen,/World artwork unavailable">First World</);
 const ordered=renderToStaticMarkup(React.createElement(Shelf,{artist:{...artist,worlds:[...artist.worlds,{...artist.worlds[0],id:'second',title:'Second World'}],featuredWorldIds:['second',artist.worlds[0].id]}}));assert.ok(ordered.indexOf('Second World')<ordered.indexOf('First World'));
});

test('Explore Music directly contains the complete grouped catalog without a second mode gate',()=>{
 directRender=true;failedArtwork=null;
 try{
  const tree=load('components/artists/ArtistAtlas.tsx').default({artist});
  function find(node,predicate){if(!node||typeof node!=='object')return null;if(predicate(node))return node;for(const child of [node.props?.children].flat(Infinity)){const result=find(child,predicate);if(result)return result;}return null;}
  const catalog=find(tree,n=>n.props?.['aria-label']==='Complete published catalog');assert.ok(catalog);assert.notEqual(catalog.props.hidden,true);
  assert.equal(find(tree,n=>n.props?.['aria-label']==='Catalog view'),null);assert.equal(find(tree,n=>n.props?.['aria-label']==='Filter by World'),null);
  assert.ok(find(tree,n=>typeof n.props?.onSelect==='function'));
 }finally{directRender=false;failedArtwork=null;}
});
test('Zero-feature explanation is owner-only; multiple features retain order without duplicate remaining cards',()=>{
 const Shelf=load('components/artists/ArtistWorldShelf.tsx').default;
 const visitor=renderToStaticMarkup(React.createElement(Shelf,{artist}));assert.doesNotMatch(visitor,/Choose featured Worlds/);
 const owner=renderToStaticMarkup(React.createElement(Shelf,{artist,isOwner:true}));assert.match(owner,/Choose featured Worlds/);
 const worlds=[artist.worlds[0],{...artist.worlds[0],id:'second',title:'Second World'},{...artist.worlds[0],id:'third',title:'Third World'}];
 const html=renderToStaticMarkup(React.createElement(Shelf,{artist:{...artist,worlds,featuredWorldIds:['second',worlds[0].id]}}));
 const remaining=html.slice(html.indexOf('class="artist-all-worlds"'));assert.doesNotMatch(remaining,/Second World|First World/);assert.match(remaining,/Third World/);assert.ok(html.indexOf('Second World')<html.indexOf('First World'));
});

test('featured carousel is keyboard reachable and long World identities retain listening and navigation',()=>{
 const Shelf=load('components/artists/ArtistWorldShelf.tsx').default;
 const title='A complete World title that remains readable across narrow screens and compact catalog rows';
 const world={...artist.worlds[0],title,summary:'A long creative description. '.repeat(50)};
 const html=renderToStaticMarkup(React.createElement(Shelf,{artist:{...artist,worlds:[world],featuredWorldIds:[world.id]}}));
 assert.match(html,/role="region" aria-label="Featured Worlds carousel" tabindex="0"/);
 assert.ok(html.includes(`<h3>${title}</h3>`));assert.match(html,/Enter World/);assert.match(html,/Tracklist/);
 assert.match(html,/All Release Worlds \(0\)/);
});
