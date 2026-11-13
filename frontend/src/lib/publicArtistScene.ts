import type { RealmId } from './musicRegistry';
import type { livingUniverse } from './livingUniverse';
import { songPosition, realmRegion } from './universeLayout';
import { artistArtwork, type ArtistUniverse, type ArtistSong } from './publicCreatorUniverse';
export const ARTIST_REALMS = [303,202,101,55,44,0] as const;
export const artistRealm = (id:number|null) => id !== null && ARTIST_REALMS.includes(id as RealmId) ? id : null;
/** Stable Realm placement; complete catalog stays outside this bounded visual projection. */
export function publicArtistScene(artist: ArtistUniverse, songs: ArtistSong[], selectedId: string, focus?: number|null, page=0): ReturnType<typeof livingUniverse> {
 const regions=[...ARTIST_REALMS,...(songs.some(s=>artistRealm(s.realmId)===null)?[null]:[])].map(id=>({...realmRegion(id),count:songs.filter(s=>artistRealm(s.realmId)===id).length}));
 const scope=focus===undefined?songs:songs.filter(s=>artistRealm(s.realmId)===focus);
 const visible=focus===undefined?regions.flatMap(region=>songs.filter(s=>artistRealm(s.realmId)===region.id).slice(0,5)):scope.slice(page*12,page*12+12);
 const selected=songs.find(s=>s.id===selectedId);
 if(focus===undefined&&selected&&!visible.includes(selected)){const index=visible.findLastIndex(song=>artistRealm(song.realmId)===artistRealm(selected.realmId));if(index>=0)visible[index]=selected;}
 const nodes=visible.map(song=>{
  const region=realmRegion(artistRealm(song.realmId)),position=songPosition(song.id,region.id);
  const delta=position.map((v,i)=>v-region.position[i]);const length=Math.hypot(...delta)||1;
  return {id:song.id,title:song.title,artwork:artistArtwork(artist,song),groupId:song.worldId??'standalone',realmId:region.id as RealmId|null,realmName:region.name,color:region.color,position:region.position.map((v,i)=>v+delta[i]/length*(5+length*.25)) as [number,number,number]};
 });
 const edges=selected?.worldId&&visible.includes(selected)?visible.filter(s=>s.id!==selectedId&&s.worldId===selected.worldId).slice(0,4).map(s=>({a:selectedId,b:s.id,kind:'supported' as const,strong:true,meaningful:true,score:0,shared:[],categories:0,support:[]})):[];
 return {nodes,edges,groups:[],total:songs.length,scopeCount:scope.length,scale:focus===undefined?'universe':'realm',realmId:focus,contextKey:`public-artist:${focus===undefined?'all':focus??'unassigned'}:${page}`,focusIds:scope.map(s=>s.id),regions};
}
