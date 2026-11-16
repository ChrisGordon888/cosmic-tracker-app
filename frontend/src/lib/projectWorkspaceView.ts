/** Presentation groups only: never infer provenance from a title or format. */
export type ProjectWorkspaceView = 'all' | 'active' | 'drafts' | 'starred' | 'singles' | 'other';
export function projectWorkspaceGroup(world: {status:string;visibility:string}) {
  if(world.status==='archived')return 'archived';
  return world.visibility==='public'||['active','released','scheduled'].includes(world.status)?'active':'drafts';
}
export function projectRealmIds(tracks: {releaseWorldId?:string|null;realmId?:number|null}[], worldId:string) {
  return Array.from(new Set(tracks.filter(track=>track.releaseWorldId===worldId).map(track=>track.realmId??null)));
}
