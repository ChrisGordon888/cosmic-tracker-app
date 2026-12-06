import {TOUCH} from 'three';
/** Mobile-only policy; desktop retains the established orbit settings. */
export function artistOrbitPolicy(mobile:boolean,reduced:boolean){return {
 enableRotate:true,enablePan:mobile,enableDamping:mobile&&!reduced,dampingFactor:.12,
 minPolarAngle:mobile?.45:.3,maxPolarAngle:mobile?Math.PI-.45:Math.PI-.3,
 rotateSpeed:mobile?.5:.65,zoomSpeed:.7,
 touches:{ONE:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN},
};}
