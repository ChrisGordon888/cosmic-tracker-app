'use client';
import {useEffect,useMemo,useState,type CSSProperties} from 'react';
import dynamic from 'next/dynamic';
import {publicArtistScene,artistRealm} from '@/lib/publicArtistScene';
import {playerRealm} from '@/lib/playerRealm';
import {artistArtwork,artistSongState,type ArtistUniverse,type ArtistSong} from '@/lib/publicCreatorUniverse';
const UniverseScene=dynamic(()=>import('@/components/intelligence/UniverseScene'),{ssr:false});

/** Real Intelligence renderer; public-only metadata, no private analysis or audio ownership. */
export default function ArtistStage({artist,songs,selected,playingId,isPlaying,onSelect,focusRequest}:{focusRequest?:{id:string;sequence:number}|null;artist:ArtistUniverse;songs:ArtistSong[];selected?:ArtistSong;playingId?:string;isPlaying:boolean;onSelect:(id:string)=>void}){
 const [reduced,setReduced]=useState(true),[mobile,setMobile]=useState(true),[failed,setFailed]=useState(false),[overview,setOverview]=useState(0),[realm,setRealm]=useState<number|null|undefined>(undefined);
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width: 600px)');const sync=()=>{setReduced(motion.matches);setMobile(narrow.matches);};sync();motion.addEventListener('change',sync);narrow.addEventListener('change',sync);return()=>{motion.removeEventListener('change',sync);narrow.removeEventListener('change',sync);};},[]);
 const scope=realm===undefined?songs:songs.filter(song=>artistRealm(song.realmId)===realm);
 const mobileHighlights=songs.filter((song,index)=>songs.findIndex(other=>artistRealm(other.realmId)===artistRealm(song.realmId))===index).slice(0,4);
 useEffect(()=>{
  if(!focusRequest)return;
  const song=songs.find(item=>item.id===focusRequest.id);if(!song)return;
  const destination=artistRealm(song.realmId);
  setRealm(destination);setOverview(value=>value+1);
 },[focusRequest,songs]);

 // The overview stays intentionally sparse; a focused Realm shows every song in that Realm.
 const universe=useMemo(()=>publicArtistScene(artist,songs,selected?.id??'',realm),[artist,songs,selected?.id,realm]);
 const states=Object.fromEntries(songs.map(song=>[song.id,artistSongState(song,playingId,isPlaying)]));
 const fallback=mobile||failed;
 const focusRealm=(id:number|null|undefined)=>{setRealm(id);};
 return <div className="artist-spatial-stage" data-motion={reduced?'paused':'on'}>
  <div className="artist-spatial-toolbar">
   <div className="artist-spatial-heading">
     {!mobile&&<span className="artist-spatial-eyebrow">COSMIC · Realm Atlas</span>}
     <strong>{mobile?'Explore by Realm':realm===undefined?'Explore the living catalog':universe.regions.find(region=>region.id===realm)?.name??'Explore the Realms'}</strong>
   </div>
   <div className="artist-spatial-actions">
     {(realm!==undefined||!mobile)&&<button type="button" className="artist-recenter-action" onClick={()=>{focusRealm(undefined);setOverview(value=>value+1);}}>{mobile?'All Realms':'All Realms / Recenter'}</button>}
   </div>
  </div>
  <nav className="artist-realm-navigation" aria-label="Explore artist Realms">{universe.regions.map(region=><button key={String(region.id)} type="button" aria-pressed={realm===region.id} onClick={()=>focusRealm(region.id)} style={{'--song-color':region.color} as CSSProperties}>{region.name} <small>{region.count}</small></button>)}</nav>
  {!mobile&&<p className="artist-spatial-help">Tap a song to listen. {fallback?'Choose a Realm to explore its songs.':'Drag to orbit · Scroll to zoom · Select a Realm to focus.'} Connections trace the music across Worlds.</p>}
  {mobile&&<p className="artist-mobile-atlas-intro">{realm===undefined?'Choose a Realm to discover its artwork and sounds.':'Explore the sounds connected to this Realm.'}</p>}
  {fallback?<>{!mobile&&<div className="artist-mobile-identity">{artist.avatarUrl&&<img src={artist.avatarUrl} alt=""/>}<strong>{artist.name}</strong></div>}<div className={`artist-spatial-fallback${mobile?' artist-mobile-atlas-preview':''}`}>{(mobile&&realm===undefined?mobileHighlights:scope).map(song=>{const artwork=artistArtwork(artist,song),color=playerRealm(song.realmId),state=artistSongState(song,playingId,isPlaying);return <button type="button" className="artist-stage-song" key={song.id} disabled={!song.audioUrl} onClick={()=>onSelect(song.id)} aria-pressed={selected?.id===song.id} aria-label={`${song.title} · ${state}`} data-playback={state} style={{'--song-color':color.realmColor} as CSSProperties}>{artwork?<img src={artwork} alt="" loading="lazy"/>:<span aria-hidden="true">♪</span>}<strong>{song.title}</strong><small>{color.realmName||'Unassigned'}</small>{state!=='Ready to listen'&&<small>{state}</small>}</button>;})}</div></>:<div className="artist-spatial-canvas"><UniverseScene universe={universe} selectedId={selected?.id??''} onSelect={onSelect} onFailure={()=>setFailed(true)} reduced={reduced} overview={overview} presentation={{artistName:artist.name,artistArtwork:artist.avatarUrl,connectionLabel:'Same World',songStates:states,unavailableIds:songs.filter(song=>!song.audioUrl).map(song=>song.id)}} onRealm={focusRealm}/></div>}
  {mobile&&<a className="artist-mobile-atlas-catalog-link" href="#artist-explore-music" onClick={()=>{const catalog=document.getElementById("artist-explore-music");if(catalog instanceof HTMLDetailsElement)catalog.open=true;}}>Browse the complete music catalog ↓</a>}
  {!scope.length&&<p className="artist-empty">No published songs in this Realm yet.</p>}
  {!mobile&&<p className="artist-stage-caption" aria-live="polite">{selected?`${selected.title}${artistSongState(selected,playingId,isPlaying)==='Ready to listen'?'':` · ${artistSongState(selected,playingId,isPlaying)}`}`:'Choose a song'}{failed?' · Lightweight view (3D unavailable)':''}</p>}
 </div>;
}
