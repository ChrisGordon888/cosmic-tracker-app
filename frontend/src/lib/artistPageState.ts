import {presenceDiagnostics,type PresenceTrack,type PresenceWorld} from './publicPresence';
export type ArtistPageEvidence={loading:boolean;failed:boolean;available:boolean;ids:ReadonlySet<string>};
export type ArtistPageState={label:string;reason?:string;href?:string;retry?:boolean};
export function artistPageState(track:PresenceTrack & {artistUniverseIncluded?:boolean|null},world:PresenceWorld|undefined,evidence:ArtistPageEvidence):ArtistPageState {
 if(track.artistUniverseIncluded===false)return {label:'Not on Artist Page'};
 const issue=presenceDiagnostics(track,world)[0];
 if(issue){
  const reasons:Record<string,string>={'excluded':'Recording is archived, Vault or Sandbox.','visibility':'Recording must be Public or Listed.','unsupported':'Choose Playable or Preview access.','date':'Recording opens on a future date.','missing-world':'Project link needs repair.','world-private':'Parent World is not public.','world-lifecycle':`Parent World is ${world?.status||'unavailable'}; activate it first.`,'access':'Recording requires protected access.','missing-audio':track.playbackStatus==='preview'?'Preview audio is missing.':'Public audio is missing.','unsupported-audio':'Audio source configuration is unsupported.','invalid-audio':'Audio source is not a valid public URL.'};
  return {label:'Needs setup',reason:reasons[issue.code]||issue.message,href:issue.action==='world'&&world?.slug?`/creator/releases/${encodeURIComponent(world.slug)}/publish`:issue.action==='recording'&&world?.slug?`/releases/${encodeURIComponent(world.slug)}/board?track=${encodeURIComponent(track.id)}#tracks`:undefined};
 }
 if(evidence.loading)return {label:'Checking Artist Page…'};
 if(evidence.failed)return {label:'Could not verify Artist Page',reason:'Retry the public eligibility check.',retry:true};
 if(!evidence.available)return {label:'Needs setup',reason:'Public artist identity or creator activation needs review.',href:'/creator/onboarding/profile'};
 if(!evidence.ids.has(track.id))return {label:'Needs setup',reason:'Public catalog eligibility needs review.'};
 return {label:'On Artist Page'};
}
