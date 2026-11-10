'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {playerRealm} from '@/lib/playerRealm';
import {artistQueue,atlasSongs,type ArtistUniverse} from '@/lib/publicCreatorUniverse';

/** Public projection only: no private Intelligence analysis, relationships or queries. */
export default function ArtistAtlas({artist}:{artist:ArtistUniverse}){
 const [worldId,setWorldId]=useState<string|null>(null),[search,setSearch]=useState(''),[selectedId,setSelectedId]=useState(''),[view,setView]=useState<'atlas'|'list'>('atlas');
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const songs=atlasSongs(artist,worldId,search),selected=songs.find(t=>t.id===selectedId)??songs[0];
 const queue=artistQueue(artist),world=artist.worlds.find(w=>w.id===worldId);
 const visible=songs.slice(0,6);if(selected&&!visible.includes(selected)){visible[visible.length-1]=selected;}
 function play(){const track=queue.find(t=>t.id===`release-${selected?.id}`);if(track)void playOrToggleTrack(track,queue);}
 return <section className="artist-catalog" aria-labelledby="artist-catalog-title"><div className="artist-section-heading"><div><p className="artist-eyebrow">Explore the work</p><h2 id="artist-catalog-title">Artist Atlas</h2></div><div className="artist-view" aria-label="Catalog view"><button aria-pressed={view==='atlas'} onClick={()=>setView('atlas')}>Atlas</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}>List</button></div></div>
 <p className="artist-muted">Published songs, connected through their Worlds. Choose a World or listen across the collection.</p>
 <nav className="artist-pills" aria-label="Filter by World"><button aria-pressed={!worldId} onClick={()=>setWorldId(null)}>All music</button>{artist.worlds.map(w=><button key={w.id} aria-pressed={worldId===w.id} onClick={()=>setWorldId(w.id)}>{w.title}</button>)}</nav>
 <label className="artist-search">Find a song<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search published music"/></label>
 {view==='atlas'&&songs.length>0&&<div className="artist-atlas"><svg viewBox="0 0 800 440" aria-hidden="true"><defs><radialGradient id="artist-glow"><stop stopColor="#cbd8f0" stopOpacity=".22"/><stop offset="1" stopColor="#0b1020" stopOpacity="0"/></radialGradient></defs><ellipse cx="400" cy="220" rx="340" ry="205" fill="url(#artist-glow)"/><ellipse cx="400" cy="220" rx="280" ry="140" fill="none" stroke="#bacbe3" strokeOpacity=".16"/>{visible.map((t,i)=>{const angle=i/visible.length*Math.PI*2-Math.PI/2;return <path key={t.id} d={`M400 220 Q${400+Math.cos(angle)*110} ${220+Math.sin(angle)*35} ${400+Math.cos(angle)*280} ${220+Math.sin(angle)*140}`} fill="none" stroke={playerRealm(t.realmId).realmColor} strokeOpacity={selected?.id===t.id?'.6':'.14'}/>;})}</svg><div className="artist-atlas-heart"><span>{world?'World':'Published catalog'}</span><strong>{world?.title||artist.name}</strong>{world&&<Link href={world.href}>Enter World →</Link>}</div>{visible.map((t,i)=>{const angle=i/visible.length*Math.PI*2-Math.PI/2;return <button className="artist-orb" key={t.id} style={{left:`${50+Math.cos(angle)*35}%`,top:`${50+Math.sin(angle)*32}%`,borderColor:playerRealm(t.realmId).realmColor}} aria-pressed={selected?.id===t.id} onClick={()=>setSelectedId(t.id)}><span className="artist-orb-light" style={{background:playerRealm(t.realmId).realmColor}}/><span>{t.title}</span></button>;})}</div>}
 {selected&&<div className="artist-listening"><div><p className="artist-eyebrow">Selected song</p><h3>{selected.title}</h3><p>{playerRealm(selected.realmId).realmName||'No Realm assigned'}{selected.worldId&&` · ${artist.worlds.find(w=>w.id===selected.worldId)?.title||''}`}</p></div><div>{selected.audioUrl?<button onClick={play}>{currentTrack?.id===`release-${selected.id}`&&isPlaying?'Pause':'Listen'}</button>:<span>Open song for listening access</span>}<Link href={`/listen/${selected.id}`}>Open song →</Link>{selected.worldId&&<Link href={artist.worlds.find(w=>w.id===selected.worldId)!.href}>Enter World →</Link>}</div></div>}
 {view==='atlas'&&songs.length>6&&<p className="artist-muted">Six songs in view. The complete collection is below; selecting any song brings it into the Atlas.</p>}
 <div className="artist-song-list" aria-label="Complete published catalog">{songs.map(t=><button key={t.id} aria-pressed={selected?.id===t.id} onClick={()=>setSelectedId(t.id)}><span>{t.title}</span><small>{artist.worlds.find(w=>w.id===t.worldId)?.title||'Standalone'} · {playerRealm(t.realmId).realmName||'Unassigned'}</small></button>)}</div>
 {!songs.length&&<p className="artist-empty">{artist.tracks.length?'No published songs match this selection.':'This artist has not shared playable music here yet. Published Worlds and future releases will appear as they are shared.'}</p>}
 </section>;
}
