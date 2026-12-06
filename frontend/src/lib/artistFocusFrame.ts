import {Vector3} from 'three';
/** Preserve the visitor's viewing direction; frame the real node without altering spatial data. */
export function artistFocusFrame(node:Vector3,camera:Vector3,currentTarget:Vector3,aspect:number){
 const direction=camera.clone().sub(currentTarget);
 if(direction.lengthSq()<.0001)direction.set(0,0,1);
 direction.normalize();
 const target=node.clone();
 const distance=Math.max(12,Math.min(24,9/Math.max(.3,aspect)));
 return {target,position:target.clone().addScaledVector(direction,distance)};
}
