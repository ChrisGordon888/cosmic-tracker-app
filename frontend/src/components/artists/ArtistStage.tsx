'use client';
import {useState,type CSSProperties} from 'react';
import {chamberPositions,chamberConnection} from '@/lib/orbitStageGeometry';
import {playerRealm} from '@/lib/playerRealm';
import {artistArtwork,artistSongState,stageSongs,type ArtistUniverse,type ArtistSong} from '@/lib/publicCreatorUniverse';

/** Visual projection only; catalog, selection and audio stay with ArtistAtlas/player. */
export default function ArtistStage({artist,songs,selected,playingId,isPlaying,onSelect}:{artist:ArtistUniverse;songs:ArtistSong[];selected?:ArtistSong;playingId?:string;isPlaying:boolean;onSelect:(id:string)=>void}){
 const [paused,setPaused]=useState(false);
 const visible=stageSongs(songs,selected?.id,playingId),positions=chamberPositions(visible.length,.5);
 const active=songs.some(t=>`release-${t.id}`===playingId)&&isPlaying;
 const accent=playerRealm(selected?.realmId).realmColor;
 const art=artistArtwork(artist,selected)||artist.heroUrl;
 return <div className="artist-stage" data-motion={paused?'paused':'on'} data-playing={active} style={{'--artist-accent':accent} as CSSProperties}>
  {art&&<img className="artist-stage-atmosphere" src={art} alt="" loading="lazy"/>}
  <div className="artist-stage-light" aria-hidden="true"/><div className="artist-stage-floor" aria-hidden="true"/>
  <div className="artist-stage-toolbar"><span>Published music · Artist stage</span><button type="button" onClick={()=>setPaused(!paused)} aria-pressed={paused}>{paused?'Resume motion':'Pause motion'}</button></div>
  <div className="artist-stage-space">
   <svg className="artist-stage-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="46" rx="37" ry="31"/><ellipse cx="50" cy="46" rx="32" ry="26"/>{visible.map((song,index)=><path key={song.id} d={chamberConnection(positions[index].x,positions[index].y)} data-active={`release-${song.id}`===playingId&&isPlaying}/>)}</svg>
   <div className="artist-stage-core"><div className="artist-core-sphere">{artist.avatarUrl?<img src={artist.avatarUrl} alt=""/>:<span aria-hidden="true">✦</span>}</div><span className="artist-eyebrow">Artist universe</span><strong>{artist.name}</strong></div>
   <div className="artist-stage-targets">{visible.map((song,index)=>{const position=positions[index],artwork=artistArtwork(artist,song),state=artistSongState(song,playingId,isPlaying);return <button type="button" className="artist-stage-song" key={song.id} aria-pressed={selected?.id===song.id} aria-label={`${song.title} · ${state}`} data-current={`release-${song.id}`===playingId} data-playing={state==='Playing'} onClick={()=>onSelect(song.id)} style={{'--song-x':`${position.x}%`,'--song-y':`${position.y}%`,'--song-depth':position.scale,'--song-color':playerRealm(song.realmId).realmColor} as CSSProperties}><span className="artist-song-art">{artwork?<img src={artwork} alt="" loading="lazy"/>:<span aria-hidden="true">♪</span>}</span><strong>{song.title}</strong><small>{state==='Ready to listen'?(selected?.id===song.id?'Selected':'Select song'):state}</small></button>;})}</div>
  </div>
  <p className="artist-stage-caption">{active?'The stage follows playback.':'A quiet space for the published work.'} Connections represent this artist’s catalog—not inferred song relationships.</p>
 </div>;
}
