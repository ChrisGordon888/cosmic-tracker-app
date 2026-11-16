'use client';
import Link from 'next/link';
import {useMusicPlayer} from '@/hooks/useMusicPlayer';
import {artistQueue,type ArtistUniverse} from '@/lib/publicCreatorUniverse';
export default function ArtistFeatured({artist}:{artist:ArtistUniverse}){
 const world=artist.worlds.find(w=>w.id===artist.featuredWorldId)||artist.worlds[0];
 const songs=world?artist.tracks.filter(t=>t.worldId===world.id).sort((a,b)=>a.trackNumber-b.trackNumber):artist.tracks;
 const queue=artistQueue({...artist,tracks:songs}),lead=queue.find(t=>songs.find(s=>`release-${s.id}`===t.id)?.isFocusTrack)||queue[0];
 const {playOrToggleTrack,currentTrack,isPlaying}=useMusicPlayer();
 if(!world&&!lead)return <a className="artist-featured-empty" href="#music">Step inside the artist’s published collection ↓</a>;
 return <aside className="artist-featured">{world?.artwork?<img src={world.artwork} alt={`${world.title} artwork`}/>:<div className="artist-featured-symbol" aria-hidden="true">◌</div>}<div><p className="artist-eyebrow">Featured published experience</p><h2>{world?.title||lead?.trackTitle}</h2>{world?.summary&&<p>{world.summary}</p>}<div className="artist-pills">{lead&&<button onClick={()=>void playOrToggleTrack(lead,queue)}>{currentTrack?.id===lead.id&&isPlaying?'Pause':'Listen'}</button>}{world&&<Link href={world.href}>Enter World →</Link>}</div></div></aside>;
}
