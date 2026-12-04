'use client';
import {atlasDestination,atlasSharePath} from '@/lib/artistAtlasNavigation';
import {orderArtistCatalog} from '@/lib/artistCatalogOrder';
import {Fragment,useEffect,useMemo,useRef,useState} from 'react';
import {REALM_ORDER, REALM_NAMES} from '@/lib/musicRegistry';
import Link from 'next/link';
import ArtistStage from './ArtistStage';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {playerRealm} from '@/lib/playerRealm';
import {artistQueue,atlasSongs,artistArtwork,artistSongState,artistPlaybackLabel,type ArtistUniverse} from '@/lib/publicCreatorUniverse';

/** Public projection only: no private Intelligence analysis, relationships or queries. */
export default function ArtistAtlas({artist}:{artist:ArtistUniverse}){
 const [worldId,setWorldId]=useState<string|null>(null),[search,setSearch]=useState(''),[selectedId,setSelectedId]=useState('');
 const [realmFilter,setRealmFilter]=useState('all'),[sort,setSort]=useState('realm');
 const [focusRequest,setFocusRequest]=useState<{id:string;sequence:number}|null>(null);
 const catalogRef=useRef<HTMLDetailsElement>(null);
 const [shareMessage,setShareMessage]=useState('');
 useEffect(()=>{const sync=()=>{const target=atlasDestination(artist,new URLSearchParams(window.location.search));setWorldId(target.worldId);setRealmFilter(target.realm);};sync();window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[artist]);
 function navigate(world:string|null,realm:string){setWorldId(world);setRealmFilter(realm);setSearch('');const path=atlasSharePath(artist,world,realm);if(window.location.pathname+window.location.search+window.location.hash!==path)window.history.pushState(window.history.state,'',path);}
 const sharePath=atlasSharePath(artist,worldId,realmFilter);

 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const songs=useMemo(()=>orderArtistCatalog(atlasSongs(artist,worldId,search),realmFilter,sort),[artist,worldId,search,realmFilter,sort]),selected=songs.find(t=>t.id===selectedId)??songs[0];
 const queue=artistQueue(artist);
 useEffect(()=>{const playing=artist.tracks.find(song=>`release-${song.id}`===currentTrack?.id);if(playing)setSelectedId(playing.id);},[currentTrack?.id,artist.tracks]);
 function selectAndPlay(id:string){setSelectedId(id);const track=queue.find(t=>t.id===`release-${id}`);if(track)void playOrToggleTrack(track,queue);}
 return <section className="artist-catalog" aria-labelledby="artist-catalog-title"><div className="artist-section-heading"><div><p className="artist-eyebrow">Explore the work</p><h2 id="artist-catalog-title">Artist Atlas</h2></div></div>
 <p className="artist-muted">Published songs, connected through their Worlds. Tap a song to listen, or enter its World.</p>
 <ArtistStage focusRequest={focusRequest} artist={artist} songs={songs} selected={selected} playingId={currentTrack?.id} isPlaying={isPlaying} onSelect={selectAndPlay} worldId={worldId} onWorld={id=>navigate(id,'all')} realmFilter={realmFilter} onRealmFilter={realm=>navigate(worldId,realm)}/>
 {selected&&<div className="artist-listening">{artistArtwork(artist,selected)&&<img className="artist-selected-art" src={artistArtwork(artist,selected)!} alt="Published World artwork" loading="lazy"/>}<div><p className="artist-eyebrow">Selected song{artistSongState(selected,currentTrack?.id,isPlaying)!=='Ready to listen'&&` · ${artistSongState(selected,currentTrack?.id,isPlaying)}`}</p><h3>{selected.title}</h3><p>{playerRealm(selected.realmId).realmName||'No Realm assigned'}{selected.worldId&&` · ${artist.worlds.find(w=>w.id===selected.worldId)?.title||''}`}</p></div><div><button type="button" onClick={()=>{setFocusRequest(previous=>({id:selected.id,sequence:(previous?.sequence??0)+1}));}}>Focus in Atlas</button><button type="button" disabled={!selected.audioUrl} onClick={()=>selectAndPlay(selected.id)}>{artistPlaybackLabel(selected,currentTrack?.id,isPlaying)}</button>{selected.worldId&&artist.worlds.some(w=>w.id===selected.worldId)&&<Link href={artist.worlds.find(w=>w.id===selected.worldId)!.href}>Enter World →</Link>}</div></div>}
 <div className="artist-atlas-sharing"><Link href={sharePath}>Link to this Atlas view</Link><button type="button" onClick={()=>{const url=new URL(sharePath,window.location.origin).href;void navigator.clipboard?.writeText(url).then(()=>setShareMessage('Atlas link copied.')).catch(()=>setShareMessage('Use the Atlas link to copy or share this view.'));if(!navigator.clipboard)setShareMessage('Use the Atlas link to copy or share this view.');}}>Copy Atlas link</button><span role="status">{shareMessage}</span></div>
 <details id="artist-explore-music" ref={catalogRef}><summary>Explore Music</summary>
 <div className="artist-catalog-controls">
  <label className="artist-search">Find a song<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search published music"/></label>
  <div className="artist-catalog-filter-row">
   <label>Realm <select value={realmFilter} onChange={e=>navigate(worldId,e.target.value)}><option value="all">All Realms</option>{REALM_ORDER.map(id=><option key={id} value={id}>{REALM_NAMES[id]}</option>)}<option value="unassigned">Unassigned</option></select></label>
   <label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="realm">Realm groups</option><option value="title">Title A–Z</option><option value="catalog">Catalog order</option></select></label>
  </div>
  <details className="artist-mobile-world-filter"><summary>{worldId ? `World: ${artist.worlds.find(world=>world.id===worldId)?.title||'Selected'}` : 'Filter by release World'}</summary><label>World <select value={worldId??''} onChange={event=>navigate(event.target.value||null,realmFilter)}><option value="">All music</option>{artist.worlds.map(world=><option key={world.id} value={world.id}>{world.title}</option>)}</select></label></details>
  {(search.trim()||realmFilter!=='all'||worldId)&&<button className="artist-clear-filters" type="button" onClick={()=>{navigate(null,'all');}}>Clear filters</button>}
 </div> <div className="artist-song-list" aria-label="Complete published catalog">{songs.map((t,index)=><Fragment key={t.id}>{sort==='realm'&&(index===0||songs[index-1].realmId!==t.realmId)&&<h3 style={{gridColumn:'1 / -1',color:playerRealm(t.realmId).realmColor||'#bbc4d0'}}>{playerRealm(t.realmId).realmName||'Unassigned'}</h3>}<div style={{borderLeft:`2px solid ${playerRealm(t.realmId).realmColor||'#889099'}`,paddingLeft:8}}><button disabled={!t.audioUrl} aria-pressed={selected?.id===t.id} onClick={()=>selectAndPlay(t.id)}><span>{t.title}</span><small>{['Playing','Paused'].includes(artistSongState(t,currentTrack?.id,isPlaying))?`${artistSongState(t,currentTrack?.id,isPlaying)} · `:!t.audioUrl?'Playback unavailable · ':''}{artist.worlds.find(w=>w.id===t.worldId)?.title||'Standalone'} · {playerRealm(t.realmId).realmName||'Unassigned'}</small></button>{!t.audioUrl&&<Link href={`/listen/${t.id}`}>Open song →</Link>}</div></Fragment>)}</div></details>


 {!songs.length&&<p className="artist-empty">{artist.tracks.length?'No published songs match this selection.':'This artist has not shared playable music here yet. Published Worlds and future releases will appear as they are shared.'}</p>}
 </section>;
}
