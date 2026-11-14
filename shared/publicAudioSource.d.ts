export type PublicAudioSource = {kind:'missing'|'same-origin'|'https'|'unsupported'|'invalid';url:string|null};
export function publicAudioSource(value:unknown):PublicAudioSource;
