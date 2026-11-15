'use client';
import Link from 'next/link';
import {playerRealm} from '@/lib/playerRealm';
import {useState} from 'react';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {artistWorldQueue,type ArtistUniverse,type ArtistWorld} from '@/lib/publicCreatorUniverse';
export default function ArtistWorldCard({artist,world}:{artist:ArtistUniverse;world:ArtistWorld}){
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const [failedArtwork,setFailedArtwork]=useState<string|null>(null);
 const queue=artistWorldQueue(artist,world.id),lead=queue[0];
 const realmIds=[...new Set(artist.tracks.filter(track=>track.worldId===world.id).map(track=>track.realmId))];
 const accent=realmIds.length===1?playerRealm(realmIds[0]).realmColor:undefined;
 const current=queue.find(track=>track.id===currentTrack?.id);
 return <article className="artist-world">{world.artwork&&failedArtwork!==world.artwork?<img src={world.artwork} alt={`${world.title} artwork`} loading="lazy" onError={()=>setFailedArtwork(world.artwork)}/>:<div className="artist-world-placeholder" style={{borderBottom:`2px solid ${accent||'#8795b0'}`}} aria-label="World artwork unavailable">{world.title}</div>}<div><p className="artist-eyebrow">{artist.featuredWorldIds?.includes(world.id)?'Featured · ':''}{world.releaseType}</p><h3>{world.title}</h3><p>{world.summary}</p><div className="artist-pills"><button type="button" disabled={!lead} aria-label={`${current?(isPlaying?'Pause':'Resume'):'Play'} ${world.title}`} onClick={()=>{if(lead)void playOrToggleTrack(current??lead,queue);}}>{!lead?'Playback unavailable':current?(isPlaying?'Pause':'Resume'):'Play'}</button><Link href={world.href}>Enter World →</Link></div>{queue.length>0&&<details className="artist-world-tracklist"><summary>Tracklist · {queue.length}</summary><ol>{queue.map(track=><li key={track.id}><button type="button" aria-label={`${currentTrack?.id===track.id?(isPlaying?'Pause':'Resume'):'Play'} ${track.trackTitle}`} onClick={()=>void playOrToggleTrack(track,queue)}><span>{artist.tracks.find(song=>`release-${song.id}`===track.id)?.trackNumber} · {track.trackTitle}</span>{currentTrack?.id===track.id&&<small>{isPlaying?'Playing':'Paused'}</small>}</button></li>)}</ol></details>}</div></article>;
}
