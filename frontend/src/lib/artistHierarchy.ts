import * as THREE from 'three';
export type ArtistAnchorLink = {
 id:string; kind:'realm'|'song'; realmId:number|null; songId?:string;
 from:THREE.Vector3; to:THREE.Vector3; color:string;
};
/** Structural membership only; independent of public projection or analytical relationships. */
export function createArtistHierarchy(parent:THREE.Group,intensity=1){
 const links=new Map<string,{source:ArtistAnchorLink;line:THREE.Line<THREE.BufferGeometry,THREE.LineBasicMaterial>}>();
 function reconcile(sources:ArtistAnchorLink[]){
  const ids=new Set(sources.map(source=>source.id));
  for(const [id,item] of links)if(!ids.has(id)){parent.remove(item.line);item.line.geometry.dispose();item.line.material.dispose();links.delete(id);}
  for(const source of sources){
   let item=links.get(source.id);
   if(!item){
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:source.color,transparent:true,opacity:.2,depthWrite:false}));
    line.frustumCulled=false;line.userData.artistStructure=source.kind;parent.add(line);item={source,line};links.set(source.id,item);
   }
   item.source=source;item.line.material.color.set(source.color);
  }
 }
 function update(focus:number|null|undefined,playingId?:string){
  let playingRealm:number|null|undefined;
  if(playingId)for(const {source} of links.values())if(source.songId===playingId)playingRealm=source.realmId;
  for(const {source,line} of links.values()){
   const position=line.geometry.getAttribute('position') as THREE.BufferAttribute;
   position.setXYZ(0,source.from.x,source.from.y,source.from.z);position.setXYZ(1,source.to.x,source.to.y,source.to.z);position.needsUpdate=true;
   const active=source.kind==='realm'?playingRealm!==undefined&&source.realmId===playingRealm:source.songId===playingId&&!!playingId;
   const focused=focus!==undefined&&source.realmId===focus,subdued=focus!==undefined&&!focused;
   line.material.opacity=(active?.72:focused?.42:subdued?.09:source.kind==='realm'?.25:.16)*intensity;
  }
 }
 return {reconcile,update};
}
