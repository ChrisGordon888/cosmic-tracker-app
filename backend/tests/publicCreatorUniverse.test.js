const {test}=require('node:test'),assert=require('node:assert/strict');
const {createPublicCreatorUniverse,eligibleTrack,trackProjection}=require('../lib/publicCreatorUniverse');
const A='a'.repeat(24),B='b'.repeat(24),P='c'.repeat(24),W='d'.repeat(24);
function matches(row,q){return Object.entries(q).every(([k,v])=>{if(k==='$or')return v.some(x=>matches(row,x));const r=row[k];if(v&&typeof v==='object'){if('$in'in v)return v.$in.includes(r);if('$nin'in v)return !v.$nin.includes(r);if('$ne'in v)return r!==v.$ne;}return String(r)===String(v);});}
function model(rows){return {exists:async q=>rows.some(r=>matches(r,q)),find:q=>chain(rows.filter(r=>matches(r,q))),findOne:q=>chain(rows.find(r=>matches(r,q))||null)};}
function chain(value){return {sort(){return this;},select(){return this;},lean:async()=>value};}
function fixture(){
 const rows={User:[{_id:A,role:'creator',creatorStatus:'active'},{_id:B,role:'creator',creatorStatus:'active'}],CreativeProfile:[{_id:P,ownerId:A,isPublic:true,artistName:'Artist A',bio:'Approved biography',avatarAssetId:'private-art',featuredReleaseWorldId:W},{_id:'e'.repeat(24),ownerId:B,isPublic:true,artistName:'Artist B'}],ReleaseWorld:[{_id:W,ownerId:A,creativeProfileId:P,visibility:'public',status:'released',title:'Published',slug:'published',releaseType:'ep'},{_id:'draft',ownerId:A,visibility:'public',status:'draft'},{_id:'other',ownerId:B,visibility:'public',status:'released'}],ReleaseTrack:[],ReleaseAsset:[{_id:'private-art',ownerId:A,isPublic:false,kind:'image',url:'https://example.invalid/private',releaseWorldId:W}],CommerceMedia:[],CommerceOffering:[],CommerceProvider:[]};
 const song={_id:'song',ownerId:A,title:'Public song',visibility:'listed',status:'released',playbackStatus:'playable',releaseWorldId:W,realmId:0,audioUrl:'https://example.invalid/song.mp3',rightsInfo:{notes:'SECRET'},creatorContext:{meaning:'SECRET'}};
 rows.ReleaseTrack=[song,{...song,_id:'other',ownerId:B},{...song,_id:'private',visibility:'private'},{...song,_id:'vault',catalogTreatment:'vault'},{...song,_id:'draft-parent',releaseWorldId:'draft'},{...song,_id:'orphan',releaseWorldId:'missing'},{...song,_id:'future',unlockDate:'2099-01-01'},{...song,_id:'preview',playbackStatus:'preview',previewAudioUrl:'https://example.invalid/preview.mp3'},{...song,_id:'member',accessTier:'signup'}];
 return {rows,api:()=>createPublicCreatorUniverse(Object.fromEntries(Object.entries(rows).map(([key,value])=>[key,model(value)])))};
}
test('public retrieval isolates owners, excludes unpublished/protected data and returns an explicit DTO',async()=>{const {api}=fixture();const result=await api().get(A);assert.deepEqual(result.tracks.map(t=>t.id),['song','preview']);assert.deepEqual(result.worlds.map(w=>w.id),[W]);assert.equal(result.avatarUrl,null);assert.equal(result.tracks[0].realmId,0);assert.equal(result.tracks[1].audioUrl,'https://example.invalid/preview.mp3');assert.equal(result.tracks.some(t=>t.id==='member'),false);assert.doesNotMatch(JSON.stringify(result),/SECRET|rightsInfo|creatorContext|private-art/);assert.equal(result.worlds[0].href,`/releases/published?world=${W}`);});
test('unpublished identities, suspended creators and invalid IDs are unavailable; empty creators work',async()=>{const f=fixture();assert.equal(await f.api().get('not-an-id'),null);f.rows.CreativeProfile[0].isPublic=false;assert.equal(await f.api().get(A),null);f.rows.CreativeProfile[0].isPublic=true;f.rows.User[0].creatorStatus='suspended';assert.equal(await f.api().get(A),null);const empty=await f.api().get(B);assert.equal(empty.name,'Artist B');assert.deepEqual(empty.tracks,[]);});
test('locked, future, archived and orphaned songs never enter the Atlas',()=>{const base={visibility:'public',status:'released',playbackStatus:'playable'};for(const patch of [{playbackStatus:'locked'},{playbackStatus:'coming-soon'},{status:'archived'},{dropDate:'2099-01-01'},{releaseWorldId:'unknown'},{visibility:'private'},{catalogTreatment:'test'}])assert.equal(eligibleTrack({...base,...patch},new Set()),false);assert.equal(eligibleTrack(base,new Set()),true);assert.equal(trackProjection({...base,audioUrl:'javascript:alert(1)'}).audioUrl,null);});
test('public links require eligible owner and public identity',async()=>{const f=fixture();assert.equal(await f.api().href({ownerId:A,creativeProfileId:P}),`/artists/${A}`);f.rows.CreativeProfile[0].isPublic=false;assert.equal(await f.api().href({ownerId:A,creativeProfileId:P}),null);});
test('GraphQL public type cannot request private fields',()=>{const {buildASTSchema,parse,validate}=require('graphql');const schema=buildASTSchema(require('../schemas'));assert.equal(validate(schema,parse('query { publicCreatorUniverse(creatorId:"abc") { id name tracks {id title audioUrl realmId} worlds{id href} } }')).length,0);assert.ok(validate(schema,parse('query { publicCreatorUniverse(creatorId:"abc") { ownerId tracks { rightsInfo { notes } } } }')).length>0);});
test('associated media and offers remain scoped and unpublished references are omitted',async()=>{
 const f=fixture(),old=process.env.SERVICES_OPERATOR_ID;process.env.SERVICES_OPERATOR_ID=A;
 try{
  f.rows.CommerceMedia.push({_id:'media',ownerId:A,status:'published',title:'Approved video',url:'https://youtu.be/abcdefghijk',worldId:W},{_id:'hidden',ownerId:A,status:'published',title:'Private project context',url:'https://youtu.be/abcdefghijk',worldId:'draft'},{_id:'foreign',ownerId:B,status:'published',title:'Other owner',url:'https://youtu.be/abcdefghijk'});
  f.rows.CommerceOffering.push({ownerId:A,status:'draft',title:'Draft offer'});
  const result=await f.api().get(A);assert.deepEqual(result.media.map(m=>m.id),['media']);assert.deepEqual(result.offers,[]);
 }finally{if(old===undefined)delete process.env.SERVICES_OPERATOR_ID;else process.env.SERVICES_OPERATOR_ID=old;}
});
test('frontend Universe query matches the actual schema',()=>{const fs=require('node:fs'),{parse,validate,buildASTSchema}=require('graphql');const source=fs.readFileSync(require('node:path').join(__dirname,'../../frontend/src/app/artists/[id]/page.tsx'),'utf8');const query=source.match(/gql`([^`]+)`/)[1];assert.deepEqual(validate(buildASTSchema(require('../schemas')),parse(query)),[]);});
test('profile navigation links use the same public-owner eligibility boundary',async()=>{
 const f=fixture();const {buildASTSchema}=require('graphql');const schema=buildASTSchema(require('../schemas'));assert.ok(schema.getType('CreativeProfile').getFields().publicUniverseHref);
 const source=require('node:fs').readFileSync(require.resolve('../resolvers'),'utf8');
 const expression=source.match(/publicUniverseHref: (profile => profile\.isPublic[^\n]+?) },/)[1];
 const field=require('node:vm').runInNewContext(`(${expression})`,{publicCreatorUniverse:f.api()});
 assert.equal(await field(f.rows.CreativeProfile[0]),`/artists/${A}`);
 assert.equal(await field({...f.rows.CreativeProfile[0],isPublic:false}),null);
 f.rows.User[0].creatorStatus='suspended';assert.equal(await field(f.rows.CreativeProfile[0]),null);
});

test('fresh public reads reflect publication and revocation without duplicate records or writes',async()=>{
 const f=fixture(),api=f.api();const song=f.rows.ReleaseTrack[0];
 song.visibility='private';assert.equal((await api.get(A)).tracks.some(t=>t.id===song._id),false);
 song.visibility='listed';assert.equal((await api.get(A)).tracks.filter(t=>t.id===song._id).length,1);
 f.rows.ReleaseWorld[0].status='scheduled';assert.equal((await api.get(A)).tracks.some(t=>t.id===song._id),false);
 f.rows.ReleaseWorld[0].status='released';assert.equal((await api.get(A)).tracks.some(t=>t.id===song._id),true);
 song.visibility='private';assert.equal((await api.get(A)).tracks.some(t=>t.id===song._id),false);
 assert.equal(f.rows.ReleaseWorld[0].status,'released');assert.equal(f.rows.ReleaseTrack.length,9);
});

test('Historical public restoration is not runtime provenance; Draft remains excluded until activation',()=>{
 const {worldDocument}=require('../lib/curatedWorldMigration');
 const {publishedWorld}=require('../lib/publicCreatorUniverse');
 const historical=worldDocument({status:'ready',publicRestoration:true,candidate:{title:'Historical fixture',id:'historical-fixture',description:'',story:'',artworkUrl:'/fixture.png'}},A,P,new Date());
 assert.equal(historical.visibility,'public');assert.equal(historical.status,'draft');
 assert.equal(publishedWorld(historical),false);
 assert.equal(publishedWorld({...historical,title:'New Draft'}),false);
 for(const status of ['active','released'])assert.equal(publishedWorld({...historical,status}),true);
 for(const visibility of ['private','unlisted'])assert.equal(publishedWorld({...historical,status:'active',visibility}),false);
 assert.equal(eligibleTrack({visibility:'listed',status:'demo',playbackStatus:'playable',showInNexus:false},new Set()),true);
 assert.equal(eligibleTrack({visibility:'private',status:'demo',playbackStatus:'playable'},new Set()),false);
});

test('Presentation preferences default on; exclusions remove every artist track and hidden World reference',async()=>{
 const f=fixture();let result=await f.api().get(A);assert.ok(result.tracks.some(t=>t.id==='song'));
 f.rows.ReleaseTrack[0].artistUniverseIncluded=false;
 result=await f.api().get(A);assert.equal(result.tracks.some(t=>t.id==='song'),false);
 f.rows.ReleaseTrack[0].artistUniverseIncluded=true;f.rows.ReleaseWorld[0].artistUniverseIncluded=false;
 result=await f.api().get(A);assert.equal(result.worlds.length,0);assert.equal(result.featuredWorldId,null);assert.equal(result.tracks.find(t=>t.id==='song').worldId,null);
 f.rows.ReleaseWorld[0].visibility='private';result=await f.api().get(A);assert.equal(result.tracks.some(t=>t.id==='song'),false);
});

test('World raster artwork survives song exclusion and stale asset reference',async()=>{
 const f=fixture();f.rows.ReleaseWorld[0].coverArtUrl='/glory-and-command.png';f.rows.ReleaseWorld[0].coverAssetId='missing';
 let result=await f.api().get(A);assert.equal(result.worlds[0].artwork,'/glory-and-command.png');
 f.rows.ReleaseTrack[0].artistUniverseIncluded=false;result=await f.api().get(A);assert.equal(result.worlds[0].artwork,'/glory-and-command.png');
 const {publicImageSource:image}=require('../lib/publicImageSource');
 for(const source of ['/api/image.png','/images/../private.png','/images/%2e%2e/a.png','//evil/a.png','/active.svg'])assert.equal(image(source),null);
 assert.equal(image('/images/music/collections/cover.jpg'),'/images/music/collections/cover.jpg');
});
test('Explicit featured Worlds keep owner order, default empty and disappear when excluded or unpublished',async()=>{
 const f=fixture();assert.deepEqual((await f.api().get(A)).featuredWorldIds,[]);
 const second='f'.repeat(24);f.rows.ReleaseWorld.push({...f.rows.ReleaseWorld[0],_id:second});f.rows.User[0].artistFeaturedWorldIds=[second,W,'other','draft'];
 assert.deepEqual((await f.api().get(A)).featuredWorldIds,[second,W]);
 f.rows.ReleaseWorld[0].artistUniverseIncluded=false;assert.deepEqual((await f.api().get(A)).featuredWorldIds,[second]);assert.equal((await f.api().get(A)).tracks.find(t=>t.id==='song').worldId,null);
 f.rows.ReleaseWorld.find(w=>w._id===second).visibility='private';assert.deepEqual((await f.api().get(A)).featuredWorldIds,[]);assert.deepEqual(f.rows.User[0].artistFeaturedWorldIds,[second,W,'other','draft']);
});
