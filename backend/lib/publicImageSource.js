const {publicAudioSource}=require('../../shared/publicAudioSource');
function publicImageSource(value){
 if(typeof value!=='string')return null;
 const source=value.trim();
 // Only public raster artwork namespaces, never API/creator routes, SVG or encoded paths.
 if(!source.includes('..')&&/^\/(?:images\/(?:[A-Za-z0-9_-]+\/)*)?[A-Za-z0-9][A-Za-z0-9 _.-]*\.(?:png|jpg|jpeg|webp|avif)$/i.test(source))return source;
 const reference=publicAudioSource(source);return reference.kind==='https'?reference.url:null;
}
module.exports={publicImageSource};
