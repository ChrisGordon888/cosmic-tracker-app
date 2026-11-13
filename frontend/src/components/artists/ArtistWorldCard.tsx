'use client';
import Link from 'next/link';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {artistWorldQueue,type ArtistUniverse,type ArtistWorld} from '@/lib/publicCreatorUniverse';
export default function ArtistWorldCard({artist,world}:{artist:ArtistUniverse;world:ArtistWorld}){
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 const queue=artistWorldQueue(artist,world.id),lead=queue[0];
 const current=queue.find(track=>track.id===currentTrack?.id);
 return <article className="artist-world">{world.artwork?<img src={world.artwork} alt="" loading="lazy"/>:<div className="artist-world-placeholder" aria-hidden="true">◌</div>}<div><p className="artist-eyebrow">{world.id===artist.featuredWorldId?'Featured · ':''}{world.releaseType}</p><h3>{world.title}</h3><p>{world.summary}</p><div className="artist-pills"><button type="button" disabled={!lead} aria-label={`${current?(isPlaying?'Pause':'Resume'):'Play'} ${world.title}`} onClick={()=>{if(lead)void playOrToggleTrack(current??lead,queue);}}>{!lead?'Playback unavailable':current?(isPlaying?'Pause':'Resume'):'Play'}</button><Link href={world.href}>Enter World →</Link></div></div></article>;
}
