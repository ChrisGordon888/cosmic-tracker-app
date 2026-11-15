'use client';
import {orderArtistCatalog} from '@/lib/artistCatalogOrder';
import {Fragment,useEffect,useMemo,useState} from 'react';
import {REALM_ORDER, REALM_NAMES} from '@/lib/musicRegistry';
import Link from 'next/link';
import ArtistStage from './ArtistStage';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {playerRealm} from '@/lib/playerRealm';
import {artistQueue,atlasSongs,artistArtwork,artistSongState,artistPlaybackLabel,type ArtistUniverse} from '@/lib/publicCreatorUniverse';

/** Public projection only: no private Intelligence analysis, relationships or queries. */
export default function ArtistAtlas({artist}:{artist:ArtistUniverse}){
 const [worldId,setWorldId]=useState<string|null>(null),[search,setSearch]=useState(''),[selectedId,setSelectedId]=useState(''),[view,setView]=useState<'atlas'|'list'>('atlas');
 const [realmFilter,setRealmFilter]=useState('all'),[sort,setSort]=useState('realm');
 const [focusRequest,setFocusRequest]=useState<{id:string;sequence:number}|null>(null);
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const songs=useMemo(()=>orderArtistCatalog(atlasSongs(artist,worldId,search),realmFilter,sort),[artist,worldId,search,realmFilter,sort]),selected=songs.find(t=>t.id===selectedId)??songs[0];
 const queue=artistQueue(artist);
 useEffect(()=>{const playing=artist.tracks.find(song=>`release-${song.id}`===currentTrack?.id);if(playing)setSelectedId(playing.id);},[currentTrack?.id,artist.tracks]);
 function selectAndPlay(id:string){setSelectedId(id);setFocusRequest(previous=>({id,sequence:(previous?.sequence??0)+1}));const track=queue.find(t=>t.id===`release-${id}`);if(track)void playOrToggleTrack(track,queue);}
 return <section className="artist-catalog" aria-labelledby="artist-catalog-title"><div className="artist-section-heading"><div><p className="artist-eyebrow">Explore the work</p><h2 id="artist-catalog-title">Artist Atlas</h2></div></div>
 <p className="artist-muted">Published songs, connected through their Worlds. Tap a song to listen, or enter its World.</p>
 {view==='atlas'&&songs.length>0&&<ArtistStage focusRequest={focusRequest} artist={artist} songs={songs} selected={selected} playingId={currentTrack?.id} isPlaying={isPlaying} onSelect={selectAndPlay}/>}
 {selected&&<div className="artist-listening">{artistArtwork(artist,selected)&&<img className="artist-selected-art" src={artistArtwork(artist,selected)!} alt="Published World artwork" loading="lazy"/>}<div><p className="artist-eyebrow">Selected song{artistSongState(selected,currentTrack?.id,isPlaying)!=='Ready to listen'&&` · ${artistSongState(selected,currentTrack?.id,isPlaying)}`}</p><h3>{selected.title}</h3><p>{playerRealm(selected.realmId).realmName||'No Realm assigned'}{selected.worldId&&` · ${artist.worlds.find(w=>w.id===selected.worldId)?.title||''}`}</p></div><div>{view==='list'&&<button type="button" onClick={()=>{setFocusRequest(previous=>({id:selected.id,sequence:(previous?.sequence??0)+1}));setView('atlas');}}>Focus in Atlas</button>}<button type="button" disabled={!selected.audioUrl} onClick={()=>selectAndPlay(selected.id)}>{artistPlaybackLabel(selected,currentTrack?.id,isPlaying)}</button>{selected.worldId&&<Link href={artist.worlds.find(w=>w.id===selected.worldId)!.href}>Enter World →</Link>}</div></div>}
 <details open={view==='list'?true:undefined} onToggle={event=>{if(!event.currentTarget.open)setView('atlas');}}><summary>Explore Music</summary><div className="artist-view" aria-label="Catalog view"><button aria-pressed={view==='atlas'} onClick={()=>setView('atlas')}>Atlas</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}>List / Search</button></div><nav className="artist-pills" aria-label="Filter by World"><button aria-pressed={!worldId} onClick={()=>setWorldId(null)}>All music</button>{artist.worlds.map(w=><button key={w.id} aria-pressed={worldId===w.id} onClick={()=>setWorldId(w.id)}>{w.title}</button>)}</nav>
 <label className="artist-search">Find a song<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search published music"/></label><button type="button" onClick={()=>{setSearch('');setRealmFilter('all');setWorldId(null);}}>Clear filters</button><label>Realm <select value={realmFilter} onChange={e=>setRealmFilter(e.target.value)}><option value="all">All Realms</option>{REALM_ORDER.map(id=><option key={id} value={id}>{REALM_NAMES[id]}</option>)}<option value="unassigned">Unassigned</option></select></label><label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="realm">Realm groups</option><option value="title">Title A–Z</option><option value="catalog">Catalog order</option></select></label> <div hidden={view!=='list'} className="artist-song-list" aria-label="Complete published catalog">{songs.map((t,index)=><Fragment key={t.id}>{sort==='realm'&&(index===0||songs[index-1].realmId!==t.realmId)&&<h3 style={{gridColumn:'1 / -1',color:playerRealm(t.realmId).realmColor||'#bbc4d0'}}>{playerRealm(t.realmId).realmName||'Unassigned'}</h3>}<div style={{borderLeft:`2px solid ${playerRealm(t.realmId).realmColor||'#889099'}`,paddingLeft:8}}><button disabled={!t.audioUrl} aria-pressed={selected?.id===t.id} onClick={()=>selectAndPlay(t.id)}><span>{t.title}</span><small>{['Playing','Paused'].includes(artistSongState(t,currentTrack?.id,isPlaying))?`${artistSongState(t,currentTrack?.id,isPlaying)} · `:!t.audioUrl?'Playback unavailable · ':''}{artist.worlds.find(w=>w.id===t.worldId)?.title||'Standalone'} · {playerRealm(t.realmId).realmName||'Unassigned'}</small></button>{!t.audioUrl&&<Link href={`/listen/${t.id}`}>Open song →</Link>}</div></Fragment>)}</div></details>


 {!songs.length&&<p className="artist-empty">{artist.tracks.length?'No published songs match this selection.':'This artist has not shared playable music here yet. Published Worlds and future releases will appear as they are shared.'}</p>}
 </section>;
}
