const {publicImageSource}=require('./publicImageSource');
const {publicAudioSource}=require('../../shared/publicAudioSource');
const {ownerEligibility}=require('./realmEditorial');
const {publicCatalogFilter}=require('./trackVault');
const commerce=require('./commerceCatalog');
const id=value=>String(value||'');
const validId=value=>/^[a-f\d]{24}$/i.test(id(value));
const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
const publishedWorld=w=>w.visibility==='public'&&['active','released'].includes(w.status);
function eligibleTrack(t,worldIds,now=Date.now()){
 const opens=t.unlockDate||t.dropDate;
 return t.artistUniverseIncluded!==false&&(!t.accessTier||t.accessTier==='public')&&['public','listed'].includes(t.visibility)&&t.status!=='archived'&&!['vault','test'].includes(t.catalogTreatment)&&
  ['playable','preview'].includes(t.playbackStatus)&&(!opens||new Date(opens).getTime()<=now)&&
  (!t.releaseWorldId||worldIds.has(id(t.releaseWorldId)));
}
function trackProjection(t){
 // Always anonymous rules, even when the request happens to carry an owner session.
 const open=!t.accessTier||t.accessTier==='public';
 return {id:id(t._id),title:t.title,worldId:t.releaseWorldId?id(t.releaseWorldId):null,realmId:t.realmId??null,
  trackNumber:t.trackNumber||0,isFocusTrack:!!t.isFocusTrack,publicCanon:!!t.publicCanon,
  audioUrl:open?publicAudioSource(t.playbackStatus==='preview'?t.previewAudioUrl:t.audioUrl||t.previewAudioUrl).url:null};
}
function createPublicCreatorUniverse({CreativeProfile,User,ReleaseWorld,ReleaseTrack,ReleaseAsset,CommerceMedia,CommerceOffering,CommerceProvider}){
 async function profileFor(ownerId,profileId){
  if(!validId(ownerId)||!await User.exists({_id:ownerId,...ownerEligibility}))return null;
  return CreativeProfile.findOne({ownerId,isPublic:true,...(profileId?{_id:profileId}:{})}).sort({_id:1}).lean();
 }
 async function href(record){const p=await profileFor(record.ownerId,record.creativeProfileId);return p?`/artists/${record.ownerId}`:null;}
 async function get(creatorId){
  if(!validId(creatorId))return null;
  const profile=await profileFor(creatorId);if(!profile)return null;
  const ownerId=profile.ownerId;
  const preferences=await User.findOne({_id:ownerId}).select('artistFeaturedWorldIds').lean();
  const [worldRows,trackRows,assets,mediaRows,offerRows,providers]=await Promise.all([
   ReleaseWorld.find({ownerId,visibility:'public',status:{$in:['active','released']}}).sort({isFeatured:-1,createdAt:-1}).lean(),
   ReleaseTrack.find({ownerId,...publicCatalogFilter,visibility:{$in:['public','listed']},status:{$ne:'archived'},playbackStatus:{$in:['playable','preview']}}).sort({publicCanon:-1,trackNumber:1,_id:1}).lean(),
   ReleaseAsset.find({ownerId,isPublic:true,kind:{$in:['image','cover']}}).select('_id url releaseWorldId').lean(),
   CommerceMedia.find({ownerId,status:'published'}).sort({order:1,_id:1}).lean(),
   CommerceOffering.find({ownerId,status:'published'}).sort({featured:1,title:1}).lean(),
   CommerceProvider.find({ownerId,enabled:true}).lean(),
  ]);
  const eligibleWorlds=worldRows.filter(w=>id(w.ownerId)===id(ownerId)&&publishedWorld(w));
  const worldIds=new Set(eligibleWorlds.map(w=>id(w._id)));
  const worlds=eligibleWorlds.filter(w=>w.artistUniverseIncluded!==false);
  const visibleWorldIds=new Set(worlds.map(w=>id(w._id)));
  const image=assetId=>publicImageSource(assets.find(a=>id(a._id)===id(assetId)&&worldIds.has(id(a.releaseWorldId)))?.url);
  const tracks=trackRows.filter(t=>id(t.ownerId)===id(ownerId)&&eligibleTrack(t,worldIds)).map(t=>{const projected=trackProjection(t);return {...projected,worldId:visibleWorldIds.has(projected.worldId)?projected.worldId:null};});
  const trackIds=new Set(tracks.map(t=>t.id));
  // Commerce belongs to the configured studio operator, not every artist with a public page.
  const commercial=id(ownerId)===process.env.SERVICES_OPERATOR_ID;
  const offers=commercial?offerRows.flatMap(o=>{try{const publicOffer=commerce.publicOffering(o,providers.find(p=>p.type===o.provider));return [{title:publicOffer.title,href:`/shop/${encodeURIComponent(publicOffer.slug)}`}];}catch{return [];}}):[];
  return {id:id(ownerId),name:profile.artistName,tagline:profile.tagline||'',bio:profile.bio||'',avatarUrl:image(profile.avatarAssetId),heroUrl:image(profile.heroAssetId),
   featuredWorldIds:(preferences?.artistFeaturedWorldIds||[]).map(id).filter(value=>visibleWorldIds.has(value)),
   featuredWorldId:visibleWorldIds.has(id(profile.featuredReleaseWorldId))?id(profile.featuredReleaseWorldId):null,
   worlds:worlds.map(w=>({id:id(w._id),title:w.title,slug:w.slug,releaseType:w.releaseType,summary:w.oneLineSummary||'',artwork:(w.coverAssetId?image(w.coverAssetId):null)||publicImageSource(w.coverArtUrl),href:`/releases/${encodeURIComponent(w.slug)}?world=${w._id}`})),tracks,
   media:commercial?mediaRows.filter(m=>(!m.worldId||visibleWorldIds.has(id(m.worldId)))&&(!m.trackId||trackIds.has(id(m.trackId)))).map(m=>({id:id(m._id),title:m.title,description:m.description||'',url:https(m.url),thumbnail:https(m.thumbnail),topic:m.topic||''})).filter(m=>m.url):[],offers};
 }
 return {get,href};
}
module.exports={createPublicCreatorUniverse,eligibleTrack,trackProjection,publishedWorld};
