/** Supplemental telemetry only. Never owns or controls audio. */
export type Surface='artist'|'world'|'nexus'|'realm'|'shared'|'finder';
export function listeningSurface(path:string):Surface|null {
 if(/^\/artists\/[^/]+\/?$/.test(path))return 'artist';
 if(/^\/releases\/[^/]+\/?$/.test(path))return 'world';
 if(path==='/nexus')return 'nexus';
 if(/^\/realms\/(0|44|55|101|202|303)(\/entry)?\/?$/.test(path))return 'realm';
 if(/^\/listen\/[^/]+\/?$/.test(path))return 'shared';
 return path==='/find-your-realm'?'finder':null;
}
export function listeningAllowed(consent:boolean,privacy:{doNotTrack?:string|null;globalPrivacyControl?:boolean}){return consent&&privacy.doNotTrack!=='1'&&!privacy.globalPrivacyControl;}
export type Evidence={type:string;seq:number;atMs:number;positionSeconds?:number;userInitiated?:boolean};
type Attempt={id:string;credential:string;origin:number;seq:number;lastAt:number;events:Evidence[];closed:boolean;expires:number;surface:Surface;trackId:string};
type Transport=(path:string,body:unknown,credential?:string)=>Promise<Record<string,unknown>>;
export function createListeningClient(send:Transport,clock:()=>number,uuid:()=>string){
 let pending=0,halted=false;
 let active:Attempt|null=null,generation=0,sessionToken:string|undefined,previous:Attempt|null=null;
 let chain:Promise<void>=Promise.resolve();
 function flush(attempt=active){
  if(!attempt||!attempt.events.length)return chain;
  const events=attempt.events.splice(0,128),epoch=generation;
  if(pending>=4)return chain;
  pending++;
  chain=chain.then(async()=>{
   for(let retry=0;retry<3;retry++){
    if(epoch!==generation)return;
    try{await send('/checkpoints',{attemptId:attempt.id,consent:true,events},attempt.credential);return;}
    catch(error){const status=(error as {status?:number}).status;if(status===401||status===404||status===400){if(active===attempt){active=null;halted=true;}return;}if(status&&status!==409&&status<500&&status!==429)return;}
   }
   // Missing evidence is dropped, never extrapolated or queued indefinitely.
  }).finally(()=>{pending--;});return chain;
 }
 function event(type:string,positionSeconds?:number){
  if(!active||active.closed)return;
  const atMs=Math.max(active.lastAt+0.001,clock()-active.origin);active.lastAt=atMs;
  active.events.push({type,seq:active.seq++,atMs,...(positionSeconds===undefined?{}:{positionSeconds}),...(type==='skip'?{userInitiated:true}:{})});
  if(active.events.length>=20)void flush();
 }
 function finish(reason:string){if(!active||active.closed)return;event(reason);active.closed=true;previous=active;void flush();active=null;}
 async function begin(trackId:string,surface:Surface,sourceDigest:string,reason='transition'){
  const epoch=generation;
  // Drain the preceding final checkpoint before linking a new attempt.
  await chain;
  if(epoch!==generation)return;
  const prior=previous;
  const input={attemptId:uuid(),trackId,surface,consent:true,consentVersion:'listening-consent-v1',sessionToken,
   ...(prior?{previousAttemptId:prior.id,previousCredential:prior.credential,reason}:{})};
  try{
   let response;try{response=await send('/attempts',input);}catch(error){if((error as {status?:number}).status!==401)throw error;sessionToken=undefined;response=await send('/attempts',{...input,sessionToken:undefined,previousAttemptId:undefined,previousCredential:undefined});}
   if(epoch!==generation)return;
   if(response.sourceDigest!==sourceDigest)return; // No raw media URL sent; reject a stale/wrong adapter source.
   sessionToken=String(response.sessionToken);
   active={id:input.attemptId,credential:String(response.credential),origin:clock(),seq:0,lastAt:-1,events:[],closed:false,expires:clock()+(typeof response.renewAfterMs==='number'?response.renewAfterMs:14*60000),surface,trackId};
  }catch{/* Analytics availability never escapes into playback. */}
 }
 async function renew(){
  const attempt=active;if(!attempt)return;
  try{await flush(attempt);const response=await send('/renew',{attemptId:attempt.id,consent:true},attempt.credential);if(active===attempt)attempt.expires=clock()+(typeof response.renewAfterMs==='number'?response.renewAfterMs:14*60000);}catch{if(active===attempt){finish('navigation');halted=true;}}
 }
 function withdraw(){generation++;active=null;previous=null;sessionToken=undefined;}
 return {begin,event,finish,flush,renew,withdraw,get active(){return active;},get halted(){return halted;},resetFailure(){halted=false;}};
}
export const listeningEndpoint=()=>`${(process.env.NEXT_PUBLIC_GRAPHQL_URL||'http://localhost:4000/graphql').replace(/\/graphql\/?$/,'')}/listening`;
export const listeningTransport:Transport=async(path,body,credential)=>{
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
 try{const response=await fetch(listeningEndpoint()+path,{method:'POST',headers:{'Content-Type':'application/json',...(credential?{Authorization:`Bearer ${credential}`}:{})},body:JSON.stringify(body),signal:controller.signal,credentials:'omit'});
  if(!response.ok)throw Object.assign(Error('Measurement unavailable'),{status:response.status});return await response.json();
 }finally{clearTimeout(timeout);}
};
