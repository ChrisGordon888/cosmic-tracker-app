'use client';
import {useState} from 'react';
import ArtistPresentationControl,{type ArtistPresentationRecord} from './ArtistPresentationControl';
import {presenceDiagnostics,type PresenceTrack,type PresenceWorld} from '@/lib/publicPresence';
type Track=ArtistPresentationRecord & PresenceTrack & {realmId?:number|null};
export default function CatalogArtistReview<T extends Track>({tracks,worlds,onListen,onSaved,onManage}:{tracks:T[];worlds:PresenceWorld[];onListen:(track:T)=>void;onSaved:()=>unknown;onManage?:(track:T)=>void}){
 const [active,setActive]=useState(false),[id,setId]=useState('');
 const index=Math.max(0,tracks.findIndex(t=>t.id===id)),track=tracks[index];
 if(!active)return <button type="button" disabled={!tracks.length} onClick={()=>{setId(tracks[0]?.id||'');setActive(true);}}>Listen & curate Artist Universe · {tracks.length} recordings</button>;
 if(!track)return <p>No recordings match the current filters. <button onClick={()=>setActive(false)}>Close review</button></p>;
 const world=worlds.find(w=>w.id===track.releaseWorldId),issues=presenceDiagnostics(track,world);
 return <section aria-label="Artist catalog listening review" style={{border:'1px solid #ffffff33',padding:16,borderRadius:16,overflowWrap:'anywhere',marginBlock:16}}>
  <div style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'center'}}><button style={{minHeight:44}} disabled={index===0} onClick={()=>setId(tracks[index-1].id)}>Previous recording</button><span>{index+1} / {tracks.length} · current filtered order</span><button style={{minHeight:44}} disabled={index===tracks.length-1} onClick={()=>setId(tracks[index+1].id)}>Next recording</button><button style={{minHeight:44}} onClick={()=>setActive(false)}>Close review</button></div>
  <h3>{track.title}</h3><p>Realm {track.realmId??'Unassigned'} · {world?.title||(track.releaseWorldId?'Project link needs review':'Standalone')}</p>
  <button style={{minHeight:44}} disabled={!track.audioUrl&&!track.previewAudioUrl} onClick={()=>onListen(track)}>Listen / pause selected recording</button>
  <ArtistPresentationControl record={track} onSaved={onSaved}/>
  <p>{track.artistUniverseIncluded===false?'Explicitly excluded from your artist page.':issues.length?'Included preference, but not ready for public playback.':'Included preference; recording checks pass. Public identity and delivery still need verification.'}</p>
  {issues.length>0&&<ul>{issues.map(i=><li key={i.code}>{i.message}</li>)}</ul>}
  <button type="button" style={{minHeight:44}} onClick={()=>onManage?.(track)}>Manage public requirements →</button>
  <p>Presentation changes affect only your artist page. Next/Previous moves the review selection; listening stays with the shared player until you choose Listen.</p>
 </section>;
}
