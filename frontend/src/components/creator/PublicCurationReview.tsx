'use client';
import Link from 'next/link';
import ProjectCanonControl from './ProjectCanonControl';
import { useEffect, useState } from 'react';
import { gql, useMutation } from '@apollo/client';
type Track={id:string;title:string;updatedAt:string;visibility?:string|null;isPublic?:boolean|null;publicCanon?:boolean|null;catalogTreatment?:string|null;status:string;playbackStatus?:string;accessTier?:string|null;audioUrl?:string|null;previewAudioUrl?:string|null;dropDate?:string|null;unlockDate?:string|null;realmId?:number|null;showInNexus?:boolean;legacyRegistryId?:string|null;releaseWorldId?:string|null};
type World={id:string;title:string;slug?:string;visibility:string;status?:string;publicCanon?:boolean|null;updatedAt?:string|null};
const CURATE=gql`mutation CuratePublicTrack($id:ID!,$expectedUpdatedAt:String!,$choice:String!,$confirmImpact:Boolean!){curatePublicTrack(id:$id,expectedUpdatedAt:$expectedUpdatedAt,choice:$choice,confirmImpact:$confirmImpact){id publicCanon visibility isPublic showInNexus nexusReviewStatus catalogTreatment updatedAt}}`;
const reasons=(t:Track,world?:World)=>{
 if(t.status==='archived'||['vault','test'].includes(t.catalogTreatment||''))return [];
 const shareable=['public','listed'].includes(t.visibility||'')||(t.visibility==null&&t.isPublic);
 return [shareable&&'Shareable visibility',shareable&&world?.visibility==='public'&&'Public project',t.showInNexus&&t.publicCanon!==false&&world?.publicCanon!==false&&'Nexus',shareable&&(!t.releaseWorldId||world?.visibility==='public')&&'Public catalog visibility'].filter(Boolean);
};
/** Advisory assessment from the authorized Library response; public identity still needs verification. */
export function presenceIssues(t:Track,world?:World,now=Date.now()){
 const issues:string[]=[];
 if(t.status==='archived'||['vault','test'].includes(t.catalogTreatment||''))issues.push('Archived, Vault or Sandbox recordings are excluded.');
 if(!['public','listed'].includes(t.visibility||''))issues.push('Recording visibility must be Public or Listed.');
 if(!['playable','preview'].includes(t.playbackStatus||''))issues.push('Playback must be Playable or Preview.');
 const opens=t.unlockDate||t.dropDate;if(opens&&new Date(opens).getTime()>now)issues.push('The recording opening date is still in the future.');
 if(t.releaseWorldId&&(!world||world.visibility!=='public'||!['active','released'].includes(world.status||'')))issues.push('The associated World must exist and be Public with Active or Released status.');
 if(t.accessTier&&t.accessTier!=='public')issues.push('Audio is restricted: the public Universe cannot play this recording.');
 const audio=t.playbackStatus==='preview'?t.previewAudioUrl:t.audioUrl||t.previewAudioUrl;
 try{const url=new URL(audio||'');if(url.protocol!=='https:'||url.username||url.password)throw new Error();}catch{issues.push('No approved public HTTPS audio source is available.');}
 return issues;
}
export default function PublicCurationReview({tracks,worlds,onSaved,focusTrackId,onClearFocus}:{onClearFocus?:()=>void;focusTrackId?:string|null;tracks:Track[];worlds:World[];onSaved:()=>Promise<unknown>}){
 const [save,{loading}]=useMutation(CURATE);
 useEffect(()=>{if(!focusTrackId)return;const panel=document.getElementById('public-presence');let parent=panel?.parentElement;while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement;}panel?.scrollIntoView({block:'start'});panel?.focus({preventScroll:true});},[focusTrackId]);
 const [message,setMessage]=useState(''),[all,setAll]=useState(false);
 const queue=tracks.filter(t=>focusTrackId?t.id===focusTrackId:all||reasons(t,worlds.find(w=>w.id===t.releaseWorldId)).length).sort((a,b)=>Number(a.publicCanon!=null)-Number(b.publicCanon!=null));
 async function choose(t:Track,choice:string){
 const world=worlds.find(w=>w.id===t.releaseWorldId);
 const effect=choice==='canon'?'Allow this work in your current public identity. Existing playback/access rules still apply; no Nexus submission or featuring.':choice==='listed'?'Keep this song in public Realm/catalog browsing and direct links, below Canon priority. Remove editorial submission and reset Nexus review.':`Make this track private${choice==='sandbox'?' and move it to Test / Sandbox':''}, remove Nexus inclusion and reset review.`;
 if(!window.confirm(`${t.title}: ${effect}${world?.visibility==='public'?` It belongs to published project ${world.title}. Private/Sandbox removes listener access to this track; the project stays published.`:''} Files and project links stay intact. Copied media URLs cannot be revoked.`))return;
 setMessage('');try{await save({variables:{id:t.id,expectedUpdatedAt:t.updatedAt,choice,confirmImpact:true}});await onSaved();setMessage(`${t.title}: ${choice} saved. You can choose again to correct it; Nexus editorial placement is not automatically restored.`);}catch(e){setMessage(e instanceof Error?e.message:'Save failed. Reload before retrying.');}
 }
 return <details tabIndex={-1} id="public-presence" open={focusTrackId?true:undefined} className="catalog-intelligence"><summary>{focusTrackId?`Manage ${queue[0]?.title||'recording'}`:'Public Presence · recording curation'}</summary>
 <p>{tracks.filter(t=>t.publicCanon===true&&t.visibility==='public'&&t.status!=='archived'&&!['vault','test'].includes(t.catalogTreatment||'')).length} Canon · {tracks.filter(t=>t.visibility==='listed').length} Listed · {tracks.filter(t=>t.visibility==='private'&&t.catalogTreatment!=='test').length} Private · {tracks.filter(t=>t.catalogTreatment==='test').length} Sandbox</p>
 <details><summary>How public presence works</summary><p>Canon highlights current representative work; Listed remains public catalog music. Neither means Nexus editorial approval. Unreviewed legacy exposure stays unchanged until you decide. Private preserves creative history; it does not archive the lifecycle.</p>
 <p>Visibility is only one requirement. Playback access, opening dates, catalog treatment, public artist identity and the parent World’s published state still apply. No new audio upload is needed.</p><p><Link href="/creator/onboarding/profile">Public identity &amp; Universe preview →</Link></p>
 </details>
 {focusTrackId?<button type="button" onClick={onClearFocus}>Clear song focus</button>:<label><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> Include all private / protected music</label>}
 <p role="status">{message}</p>
 {queue.map(t=><div key={t.id} style={{overflowWrap:'anywhere',padding:'12px 0',borderBottom:'1px solid #ffffff22'}}><strong>{t.title}</strong><p>Recording: {t.visibility||'Unknown visibility'} · {t.playbackStatus||'Unknown playback'} · {t.status} · Realm {t.realmId??'Unassigned'}</p><details><summary>Technical &amp; editorial details</summary><p>Nexus flag: {t.showInNexus?'set (not proof of Artist Universe eligibility)':'not set'}. Official soundtrack and Nexus placement are independent.</p></details><p>Public Artist Universe: {t.visibility==='private'||['vault','test'].includes(t.catalogTreatment||'')||t.status==='archived'?'Private or intentionally excluded':presenceIssues(t,worlds.find(w=>w.id===t.releaseWorldId)).length?'Needs attention':'Recording eligible; public identity/account needs verification'}.</p><ul>{presenceIssues(t,worlds.find(w=>w.id===t.releaseWorldId)).map(reason=><li key={reason}>{reason}</li>)}</ul><p><Link href={worlds.find(w=>w.id===t.releaseWorldId)?.slug?`/releases/${worlds.find(w=>w.id===t.releaseWorldId)!.slug}/board?track=${encodeURIComponent(t.id)}`:`/creator/library?track=${encodeURIComponent(t.id)}`}>Overview &amp; organization →</Link> · <Link href="/creator/onboarding/profile">Verify public artist identity →</Link></p>{worlds.filter(w=>w.id===t.releaseWorldId&&w.slug).map(w=><p key={w.id}>World: {w.title} · <Link href={`/creator/releases/${w.slug}/publish`}>Manage World →</Link></p>)}<details><summary>Advanced curation</summary><p>{t.publicCanon==null?'Needs review':t.publicCanon?'Canon selected':'Outside Canon'} · {t.visibility||'Legacy visibility'} · {reasons(t,worlds.find(w=>w.id===t.releaseWorldId)).join(' · ')||'Private catalog'}</p><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{[['canon','Canon'],['listed','Listed / public catalog'],['private','Private'],['sandbox','Test / Sandbox']].map(([choice,label])=><button type="button" style={{minHeight:44}} key={choice} disabled={loading} onClick={()=>void choose(t,choice)}>{label}</button>)}</div>{['public','listed'].includes(t.visibility||'')&&<a href={`/listen/${t.id}`} target="_blank" rel="noreferrer">Open shareable track →</a>}</details></div>)}
 <details><summary>Release World presentation</summary>{worlds.filter(w=>!focusTrackId||queue.some(t=>t.releaseWorldId===w.id)).map(w=><details key={w.id}><summary>{w.title} · {w.visibility} · {w.status||'Status unavailable'} · {w.publicCanon?'Canon':'Non-Canon'}</summary>{w.slug&&<Link href={`/creator/releases/${w.slug}/publish`}>Manage this World →</Link>}<p>Nexus and Realm Discovery are independently selected; eligibility is not placement.</p><ProjectCanonControl world={w} onSaved={onSaved}/></details>)}</details>
 </details>;
}
