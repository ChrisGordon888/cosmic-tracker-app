'use client';
import {useState} from 'react';
import Link from 'next/link';
import ArtistStage from './ArtistStage';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {playerRealm} from '@/lib/playerRealm';
import {artistQueue,atlasSongs,artistArtwork,artistSongState,type ArtistUniverse} from '@/lib/publicCreatorUniverse';

/** Public projection only: no private Intelligence analysis, relationships or queries. */
export default function ArtistAtlas({artist}:{artist:ArtistUniverse}){
 const [worldId,setWorldId]=useState<string|null>(null),[search,setSearch]=useState(''),[selectedId,setSelectedId]=useState(''),[view,setView]=useState<'atlas'|'list'>('atlas');
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const songs=atlasSongs(artist,worldId,search),selected=songs.find(t=>t.id===selectedId)??songs[0];
 const queue=artistQueue(artist);
 function play(){const track=queue.find(t=>t.id===`release-${selected?.id}`);if(track)void playOrToggleTrack(track,queue);}
 return <section className="artist-catalog" aria-labelledby="artist-catalog-title"><div className="artist-section-heading"><div><p className="artist-eyebrow">Explore the work</p><h2 id="artist-catalog-title">Artist Atlas</h2></div><div className="artist-view" aria-label="Catalog view"><button aria-pressed={view==='atlas'} onClick={()=>setView('atlas')}>Atlas</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}>List</button></div></div>
 <p className="artist-muted">Published songs, connected through their Worlds. Choose a World or listen across the collection.</p>
 <nav className="artist-pills" aria-label="Filter by World"><button aria-pressed={!worldId} onClick={()=>setWorldId(null)}>All music</button>{artist.worlds.map(w=><button key={w.id} aria-pressed={worldId===w.id} onClick={()=>setWorldId(w.id)}>{w.title}</button>)}</nav>
 <label className="artist-search">Find a song<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search published music"/></label>
 {view==='atlas'&&songs.length>0&&<ArtistStage artist={artist} songs={songs} selected={selected} playingId={currentTrack?.id} isPlaying={isPlaying} onSelect={setSelectedId}/>}
 {selected&&<div className="artist-listening">{artistArtwork(artist,selected)&&<img className="artist-selected-art" src={artistArtwork(artist,selected)!} alt="Published World artwork" loading="lazy"/>}<div><p className="artist-eyebrow">Selected song · {artistSongState(selected,currentTrack?.id,isPlaying)}</p><h3>{selected.title}</h3><p>{playerRealm(selected.realmId).realmName||'No Realm assigned'}{selected.worldId&&` · ${artist.worlds.find(w=>w.id===selected.worldId)?.title||''}`}</p></div><div>{selected.audioUrl?<button onClick={play}>{currentTrack?.id===`release-${selected.id}`&&isPlaying?'Pause':'Listen'}</button>:<span>Open song for listening access</span>}<Link href={`/listen/${selected.id}`}>Open song →</Link>{selected.worldId&&<Link href={artist.worlds.find(w=>w.id===selected.worldId)!.href}>Enter World →</Link>}</div></div>}
 {view==='atlas'&&songs.length>6&&<p className="artist-muted">Six songs in view. The complete collection is below; selecting any song brings it into the Atlas.</p>}
 <div className="artist-song-list" aria-label="Complete published catalog">{songs.map(t=><button key={t.id} aria-pressed={selected?.id===t.id} onClick={()=>setSelectedId(t.id)}><span>{t.title}</span><small>{`release-${t.id}`===currentTrack?.id?(isPlaying?'Playing · ':'Paused · '):''}{artist.worlds.find(w=>w.id===t.worldId)?.title||'Standalone'} · {playerRealm(t.realmId).realmName||'Unassigned'}</small></button>)}</div>
 {!songs.length&&<p className="artist-empty">{artist.tracks.length?'No published songs match this selection.':'This artist has not shared playable music here yet. Published Worlds and future releases will appear as they are shared.'}</p>}
 </section>;
}
