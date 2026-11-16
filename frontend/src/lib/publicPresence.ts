import {publicAudioSource} from '../../../shared/publicAudioSource';
/** Advisory only: never grants publication or proves delivery/rights. */
export type PresenceTrack = {id:string; title:string; status:string; visibility?:string|null; catalogTreatment?:string|null; playbackStatus?:string; accessTier?:string|null; audioUrl?:string|null; previewAudioUrl?:string|null; unlockDate?:string|null; dropDate?:string|null; releaseWorldId?:string|null};
export type PresenceWorld = {id:string;title:string;slug?:string;visibility:string;status?:string};
export type PresenceIssue = {code:string; message:string; action:'catalog'|'visibility'|'recording'|'world'|'placement'; label:string};
export function presenceDiagnostics(t:PresenceTrack,w?:PresenceWorld,now=Date.now()):PresenceIssue[]{
 const issues:PresenceIssue[]=[];
 const add=(code:string,message:string,action:PresenceIssue['action'],label:string)=>issues.push({code,message,action,label});
 if(t.status==='archived'||['vault','test'].includes(t.catalogTreatment||''))add('excluded',`${t.title}: Archived, Vault or Sandbox recordings are excluded.`, 'catalog','Review catalog / rights');
 if(!['public','listed'].includes(t.visibility||''))add('visibility',`${t.title}: visibility must be Public or Listed.`, 'visibility','Review visibility choices');
 if(!['playable','preview'].includes(t.playbackStatus||''))add('unsupported',`${t.title}: unsupported public playback configuration (${t.playbackStatus||'unset'}). Choose Playable or Preview deliberately.`, 'recording','Review playback settings');
 const opens=t.unlockDate||t.dropDate;
 if(opens&&new Date(opens).getTime()>now)add('date',`${t.title}: the recording opening date is still in the future.`, 'recording','Review listener dates');
 if(t.releaseWorldId){
  if(!w)add('missing-world',`${t.title}: the associated owned World could not be resolved. Reload before repairing its project link.`, 'placement','Review project link');
  else if(w.visibility!=='public')add('world-private',`World ${w.title||w.id}: World visibility is ${w.visibility}; Public is required.`, 'world','Review World publication');
  else if(!['active','released'].includes(w.status||''))add('world-lifecycle',`World ${w.title||w.id}: Public visibility does not complete activation. Lifecycle is ${w.status||'unknown'}; Active or Released is required.`, 'world',w.status==='draft'?'Review World activation':'Review World lifecycle');
 }
 if(t.accessTier&&t.accessTier!=='public')add('access',`${t.title}: audio is restricted and requires ${t.accessTier} access. Artist Universe uses anonymous public access.`, 'recording','Review recording access');
 if(['playable','preview'].includes(t.playbackStatus||'')){
  const audio=t.playbackStatus==='preview'?t.previewAudioUrl:t.audioUrl||t.previewAudioUrl;
  const source=publicAudioSource(audio);
  if(source.kind==='missing')add('missing-audio',`${t.title}: missing ${t.playbackStatus==='preview'?'preview':'public playback'} source. Full audio does not substitute for Preview.`, 'recording','Review audio source');
  else if(source.kind==='unsupported')add('unsupported-audio',`${t.title}: unsupported/private source configuration. Use an existing canonical /music/realms/ recording or a stable public HTTPS URL without query credentials, expiry or redirects.`, 'recording','Review audio source');
  else if(source.kind==='invalid')add('invalid-audio',`${t.title}: the selected source is not a valid public HTTPS URL or allowed same-origin recording path.`, 'recording','Review audio source');
 }
 return issues;
}
