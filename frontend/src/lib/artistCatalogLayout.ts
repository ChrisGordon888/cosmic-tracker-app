import {realmRegion} from './universeLayout';
/** Stable ID ordering, generous halo/label clearance. No semantic distance implied. */
export function spacedArtistPositions(songs:{id:string;realmId:number|null;title:string}[]) {
 const positions=new Map<string,[number,number,number]>();
 for(const realm of new Set(songs.map(s=>s.realmId))){
  const members=songs.filter(s=>s.realmId===realm).sort((a,b)=>a.id.localeCompare(b.id)),center=realmRegion(realm).position;
  const radius=Math.max(6, members.length*1.2);
  members.forEach((song,index)=>{const angle=index/Math.max(1,members.length)*Math.PI*2;positions.set(song.id,[center[0]+Math.cos(angle)*radius,center[1]+Math.sin(angle)*radius,center[2]+(index%2?1:-1)]);});
 }
 // Resolve inter-Realm collisions deterministically too; camera projection can still
 // overlap at extreme angles, so accessible labels/list remain the alternative.
 const placed:[number,number,number][]=[];
 for(const id of [...positions.keys()].sort()){
  const base=positions.get(id)!;let candidate=base;
  for(let step=0;step<256&&placed.some(p=>Math.hypot(candidate[0]-p[0],candidate[1]-p[1],candidate[2]-p[2])<6);step++){
   const angle=step*2.399963;const radius=2+Math.sqrt(step)*2;
   candidate=[base[0]+Math.cos(angle)*radius,base[1]+Math.sin(angle)*radius,base[2]];
  }
  positions.set(id,candidate);placed.push(candidate);
 }
 return positions;
}
