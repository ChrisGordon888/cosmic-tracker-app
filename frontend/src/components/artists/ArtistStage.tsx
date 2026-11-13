'use client';
import {useEffect,useMemo,useState,type CSSProperties} from 'react';
import dynamic from 'next/dynamic';
import {publicArtistScene,artistRealm} from '@/lib/publicArtistScene';
import {playerRealm} from '@/lib/playerRealm';
import {artistArtwork,artistSongState,type ArtistUniverse,type ArtistSong} from '@/lib/publicCreatorUniverse';
const UniverseScene=dynamic(()=>import('@/components/intelligence/UniverseScene'),{ssr:false});

/** Real Intelligence renderer; public-only metadata, no private analysis or audio ownership. */
export default function ArtistStage({artist,songs,selected,playingId,isPlaying,onSelect,focusRequest}:{focusRequest?:{id:string;sequence:number}|null;artist:ArtistUniverse;songs:ArtistSong[];selected?:ArtistSong;playingId?:string;isPlaying:boolean;onSelect:(id:string)=>void}){
 const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(true),[mobile,setMobile]=useState(true),[failed,setFailed]=useState(false),[overview,setOverview]=useState(0),[page,setPage]=useState(0),[realm,setRealm]=useState<number|null|undefined>(undefined);
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width: 600px)');const sync=()=>{setReduced(motion.matches);setMobile(narrow.matches);};sync();motion.addEventListener('change',sync);narrow.addEventListener('change',sync);return()=>{motion.removeEventListener('change',sync);narrow.removeEventListener('change',sync);};},[]);
 const scope=realm===undefined?songs:songs.filter(song=>artistRealm(song.realmId)===realm);
 useEffect(()=>{
  if(!focusRequest)return;
  const song=songs.find(item=>item.id===focusRequest.id);if(!song)return;
  const destination=artistRealm(song.realmId),members=songs.filter(item=>artistRealm(item.realmId)===destination);
  setRealm(destination);setPage(Math.floor(members.findIndex(item=>item.id===song.id)/12));setOverview(value=>value+1);
 },[focusRequest,songs]);

 const pages=Math.max(1,Math.ceil(scope.length/12)),safePage=Math.min(page,pages-1);
 const universe=useMemo(()=>publicArtistScene(artist,songs,selected?.id??'',realm,safePage),[artist,songs,selected?.id,realm,safePage]);
 const states=Object.fromEntries(songs.map(song=>[song.id,artistSongState(song,playingId,isPlaying)]));
 const fallback=mobile||failed;
 const focusRealm=(id:number|null|undefined)=>{setRealm(id);setPage(0);};
 return <div className="artist-spatial-stage" data-motion={paused||reduced?'paused':'on'}>
  <div className="artist-spatial-toolbar"><span>{artist.name} · Living catalog</span><div><button type="button" onClick={()=>setPaused(!paused)} aria-pressed={paused} disabled={reduced}>{reduced?'Reduced motion':paused?'Resume motion':'Pause motion'}</button><button type="button" onClick={()=>{focusRealm(undefined);setOverview(value=>value+1);}}>All Realms / Recenter</button></div></div>
  <nav className="artist-realm-navigation" aria-label="Explore artist Realms">{universe.regions.map(region=><button key={String(region.id)} type="button" aria-pressed={realm===region.id} onClick={()=>focusRealm(region.id)} style={{'--song-color':region.color} as CSSProperties}>{region.name} <small>{region.count}</small></button>)}</nav>
  <p className="artist-spatial-help">Tap a song to listen. {fallback?'Choose a Realm to explore its songs.':'Drag to explore · Scroll to zoom · Select a Realm sphere to focus.'} Anchor lines show Realm membership; soft curves show shared published Worlds.</p>
  {fallback?<><div className="artist-mobile-identity">{artist.avatarUrl&&<img src={artist.avatarUrl} alt=""/>}<strong>{artist.name}</strong></div><div className="artist-spatial-fallback">{scope.slice(safePage*12,safePage*12+12).map(song=>{const artwork=artistArtwork(artist,song),color=playerRealm(song.realmId),state=artistSongState(song,playingId,isPlaying);return <button type="button" className="artist-stage-song" key={song.id} disabled={!song.audioUrl} onClick={()=>onSelect(song.id)} aria-pressed={selected?.id===song.id} aria-label={`${song.title} · ${state}`} data-playback={state} style={{'--song-color':color.realmColor} as CSSProperties}>{artwork?<img src={artwork} alt="" loading="lazy"/>:<span aria-hidden="true">♪</span>}<strong>{song.title}</strong><small>{color.realmName||'Unassigned'}</small>{state!=='Ready to listen'&&<small>{state}</small>}</button>;})}</div></>:<div className="artist-spatial-canvas"><UniverseScene universe={universe} selectedId={selected?.id??''} onSelect={onSelect} onFailure={()=>setFailed(true)} reduced={paused||reduced} overview={overview} presentation={{artistName:artist.name,artistArtwork:artist.avatarUrl,connectionLabel:'Same World',songStates:states,unavailableIds:songs.filter(song=>!song.audioUrl).map(song=>song.id)}} onRealm={focusRealm}/></div>}
  {!scope.length&&<p className="artist-empty">No published songs in this Realm yet.</p>}
  {(fallback||realm!==undefined)&&pages>1&&<nav className="artist-spatial-pages" aria-label="Spatial catalog pages"><button disabled={safePage===0} onClick={()=>setPage(safePage-1)}>Previous songs</button><span>{safePage+1} / {pages}</span><button disabled={safePage===pages-1} onClick={()=>setPage(safePage+1)}>More songs</button></nav>}
  <p className="artist-stage-caption" aria-live="polite">{selected?`${selected.title}${artistSongState(selected,playingId,isPlaying)==='Ready to listen'?'':` · ${artistSongState(selected,playingId,isPlaying)}`}`:'Choose a song'}{failed?' · Lightweight view (3D unavailable)':''}</p>
  {!fallback&&realm===undefined&&<p className="artist-spatial-help">Up to five songs around each Realm. Focus a Realm for more; List / Search includes the complete catalog. Motion is ambient, not measured audio.</p>}
 </div>;
}
