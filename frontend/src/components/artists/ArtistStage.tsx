'use client';
import {useEffect,useMemo,useState,type CSSProperties} from 'react';
import MobileArtistAtlas from './MobileArtistAtlas';
import dynamic from 'next/dynamic';
import {publicArtistScene,artistRealm} from '@/lib/publicArtistScene';
import {artistSongState,type ArtistUniverse,type ArtistSong} from '@/lib/publicCreatorUniverse';
const UniverseScene=dynamic(()=>import('@/components/intelligence/UniverseScene'),{ssr:false});

/** Real Intelligence renderer; public-only metadata, no private analysis or audio ownership. */
export default function ArtistStage({artist,songs,selected,playingId,isPlaying,onSelect,focusRequest,worldId=null,onWorld=()=>{},realmFilter="all",onRealmFilter=()=>{}}:{worldId?:string|null;onWorld?:(id:string|null)=>void;realmFilter?:string;onRealmFilter?:(realm:string)=>void;focusRequest?:{id:string;sequence:number}|null;artist:ArtistUniverse;songs:ArtistSong[];selected?:ArtistSong;playingId?:string;isPlaying:boolean;onSelect:(id:string)=>void}){
 const [focusError,setFocusError]=useState(false);
 useEffect(()=>setFocusError(false),[focusRequest]);
 const [reduced,setReduced]=useState(true),[mobile,setMobile]=useState(true),[failed,setFailed]=useState(false),[overview,setOverview]=useState(0),[zoom,setZoom]=useState({sequence:0,factor:1}),[realm,setRealm]=useState<number|null|undefined>(undefined);
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width: 600px)');const sync=()=>{setReduced(motion.matches);setMobile(narrow.matches);};sync();motion.addEventListener('change',sync);narrow.addEventListener('change',sync);return()=>{motion.removeEventListener('change',sync);narrow.removeEventListener('change',sync);};},[]);
 useEffect(()=>{setRealm(realmFilter==='all'?undefined:realmFilter==='unassigned'?null:Number(realmFilter));},[realmFilter]);
 const scope=useMemo(()=>realm===undefined?songs:songs.filter(song=>artistRealm(song.realmId)===realm),[realm,songs]);


 // The overview stays intentionally sparse; a focused Realm shows every song in that Realm.
 const universe=useMemo(()=>publicArtistScene(artist,songs,selected?.id??'',realm,mobile),[artist,songs,selected?.id,realm,mobile]);
 const states=Object.fromEntries(songs.map(song=>[song.id,artistSongState(song,playingId,isPlaying)]));
 const fallback=failed;
 const focusRealm=(id:number|null|undefined)=>{setRealm(id);onRealmFilter(id===undefined?'all':id===null?'unassigned':String(id));};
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
  {false&&<p className="artist-mobile-atlas-intro">{realm===undefined?'Choose a Realm to discover its artwork and sounds.':'Explore the sounds connected to this Realm.'}</p>}
  {mobile&&!failed&&<div className="artist-atlas-camera-controls"><button onClick={()=>{focusRealm(undefined);setOverview(v=>v+1);}}>Recenter</button><button aria-label="Zoom out Atlas" onClick={()=>setZoom(v=>({sequence:v.sequence+1,factor:1.25}))}>−</button><button aria-label="Zoom in Atlas" onClick={()=>setZoom(v=>({sequence:v.sequence+1,factor:.8}))}>+</button></div>}
  {fallback?<MobileArtistAtlas universe={universe} realmFilter={realmFilter} focusRequest={focusRequest} artist={artist} songs={mobile?songs:scope} selected={selected} playingId={playingId} isPlaying={isPlaying} onSelect={onSelect} worldId={worldId} onWorld={onWorld}/>:<div className="artist-spatial-canvas"><UniverseScene onFocusUnavailable={()=>setFocusError(true)} focusRequest={focusRequest} mobile={mobile} zoomRequest={zoom} universe={universe} selectedId={selected?.id??''} onSelect={onSelect} onFailure={()=>setFailed(true)} reduced={reduced} overview={overview} presentation={{artistName:artist.name,artistArtwork:artist.avatarUrl,connectionLabel:'Same World',songStates:states,unavailableIds:songs.filter(song=>!song.audioUrl).map(song=>song.id)}} onRealm={focusRealm}/></div>}
  {mobile&&<a className="artist-mobile-atlas-catalog-link" href="#artist-explore-music" onClick={()=>{const catalog=document.getElementById("artist-explore-music");if(catalog instanceof HTMLDetailsElement)catalog.open=true;}}>Browse the complete music catalog ↓</a>}
  {focusError&&<p role="status">This recording is not in the current Atlas view. Choose All Realms or select it from Explore Music.</p>}
  {!scope.length&&<p className="artist-empty">No published songs in this Realm yet.</p>}
  {!mobile&&<p className="artist-stage-caption" aria-live="polite">{selected?`${selected.title}${artistSongState(selected,playingId,isPlaying)==='Ready to listen'?'':` · ${artistSongState(selected,playingId,isPlaying)}`}`:'Choose a song'}{failed?' · Lightweight view (3D unavailable)':''}</p>}
 </div>;
}
