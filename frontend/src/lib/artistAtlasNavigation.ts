import type {ArtistUniverse} from './publicCreatorUniverse';
export function atlasDestination(artist:ArtistUniverse,params:URLSearchParams){
 const requested=params.get('world'),raw=params.get('realm');
 return {worldId:requested&&artist.worlds.some(w=>w.id===requested)?requested:null,realm:raw==='unassigned'||['0','44','55','101','202','303'].includes(raw??'')?raw!:'all'};
}
export function atlasSharePath(artist:ArtistUniverse,worldId:string|null,realm:string){
 const safe=atlasDestination(artist,new URLSearchParams({world:worldId??'',realm})),params=new URLSearchParams();
 if(safe.worldId)params.set('world',safe.worldId);if(safe.realm!=='all')params.set('realm',safe.realm);
 return `/artists/${encodeURIComponent(artist.id)}${params.size?'?'+params.toString():''}#music`;
}
/** 42-degree perspective fit, including node/halo margin; independent of selection and zoom. */
export function artistPortraitDistance(width:number,height:number,depth:number,aspect:number){
 const halfFov=Math.tan(21*Math.PI/180);
 return Math.max(20,Math.max((width+7)/Math.max(.2,aspect),height+7)/(2*halfFov)+depth/2+2);
}
