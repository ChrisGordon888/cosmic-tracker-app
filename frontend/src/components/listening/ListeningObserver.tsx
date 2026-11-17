'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {useMusicPlayerContext} from '@/context/MusicPlayerProvider';
import {createListeningClient,listeningAllowed,listeningSurface,listeningTransport,type Surface} from '@/lib/listeningClient';
const enabled=process.env.NEXT_PUBLIC_LISTENING_ENABLED==='true';
export default function ListeningObserver(){
 const player=useMusicPlayerContext(),path=usePathname()||'';
 const [consent,setConsent]=useState(false),[privacyBlocked,setPrivacyBlocked]=useState(false);
 const current=useRef({player,path});current.current={player,path};
 const surface=useRef<Surface|null>(null),lastKey=useRef('');
 useEffect(()=>{if(!enabled)return;try{setConsent(sessionStorage.getItem('cosmic:listening-consent:v1')==='yes');}catch{}setPrivacyBlocked(!listeningAllowed(true,navigator));},[]);
 useEffect(()=>{
  if(!enabled||!listeningAllowed(consent,navigator))return;
  const audio=current.current.player.getAudioElement();if(!audio||!crypto.subtle)return;
  const client=createListeningClient(listeningTransport,()=>performance.now(),()=>crypto.randomUUID());
  let dead=false,starting=false,renewing=false,retryAfter=0,lastMode='',lastPosition=audio.currentTime,ended=false;
  async function begin(reason='transition'){
   if(starting||dead||client.halted||performance.now()<retryAfter)return;
   const {player:p}=current.current,track=p.currentTrack;
   if(!track||track.source==='demo'||p.queueSource==='catalog'||p.queueSource==='vault')return;
   const key=`${track.id}:${track.trackUrl}`;
   if(lastKey.current!==key){lastKey.current=key;}
   // Private routes cannot originate measured listening. Existing public playback may navigate anywhere.
   if(!surface.current||!/^release-[a-f\d]{24}$/i.test(track.id))return;
   starting=true;
   try{const url=new URL(track.trackUrl,location.origin);const source=track.trackUrl.startsWith('/')?track.trackUrl:url.href;
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source)))).map(b=>b.toString(16).padStart(2,'0')).join('');
    if(!dead){await client.begin(track.id.slice(8),surface.current,digest,reason);if(current.current.player.currentTrack?.trackUrl!==track.trackUrl||current.current.player.currentTrack?.id!==track.id)client.withdraw();if(!client.active)retryAfter=performance.now()+30000;lastMode='';}
   }catch{}finally{starting=false;}
  }
  const mode=(next:string)=>{if(lastMode!==next){client.event(next);lastMode=next;}};
  const playing=()=>{mode('playing');};
  const pause=()=>mode('pause'),wait=()=>mode('buffering'),seek=()=>mode('seeking');
  const conditions=()=>mode(audio.muted||audio.volume===0||audio.playbackRate!==1?'pause':'playing');
  const end=()=>{client.event('sample',audio.currentTime);client.finish('ended');ended=true;lastMode='';};
  const error=()=>{client.finish('error');lastMode='';};
  const close=()=>{client.finish('navigation');void client.flush();};
  const restart=()=>{client.finish('source-replaced');void begin('restart');lastMode='';};
  const next=()=>{if(!ended)client.finish('skip');lastMode='';};
  const origin=()=>{client.resetFailure();retryAfter=0;surface.current=listeningSurface(location.pathname);if(!surface.current){client.finish('navigation');}};
  const listeners:[string,EventListener][]=[['playing',playing],['pause',pause],['waiting',wait],['stalled',wait],['seeking',seek],['ended',end],['error',error],['volumechange',conditions],['ratechange',conditions]];
  for(const [event,handler]of listeners)audio.addEventListener(event,handler);
  window.addEventListener('cosmic:listening-origin',origin);window.addEventListener('pagehide',close);window.addEventListener('cosmic:listening-restart',restart);window.addEventListener('cosmic:listening-next',next);
  let observedKey=`${current.current.player.currentTrack?.id}:${current.current.player.currentTrack?.trackUrl}`;
  const timer=setInterval(()=>{
   if(!listeningAllowed(consent,navigator)){client.withdraw();setPrivacyBlocked(true);return;}
   const p=current.current.player,key=`${p.currentTrack?.id}:${p.currentTrack?.trackUrl}`;
   if(key!==observedKey){client.finish('source-replaced');observedKey=key;lastKey.current=key;lastMode='';client.resetFailure();retryAfter=0;}
   if(audio.paused||audio.ended||audio.seeking||audio.readyState<3||audio.muted||audio.volume===0||audio.playbackRate!==1){mode(audio.seeking?'seeking':'pause');return;}
   if(!client.active&&!starting){void begin(ended?'replay':'transition');ended=false;}
   if(client.active&&performance.now()>client.active.expires){if(!renewing){renewing=true;void client.renew().finally(()=>{renewing=false;if(!client.active)retryAfter=performance.now()+30000;});}return;}
   if(audio.currentTime<lastPosition){mode('seeking');lastMode='';}
   mode('playing');client.event('sample',audio.currentTime);lastPosition=audio.currentTime;
  },500);
  const flush=setInterval(()=>void client.flush(),10000);
  surface.current=listeningSurface(current.current.path);lastKey.current=observedKey;
  return()=>{dead=true;client.withdraw();clearInterval(timer);clearInterval(flush);for(const [event,handler]of listeners)audio.removeEventListener(event,handler);window.removeEventListener('cosmic:listening-origin',origin);window.removeEventListener('pagehide',close);window.removeEventListener('cosmic:listening-restart',restart);window.removeEventListener('cosmic:listening-next',next);};
 },[consent,player.getAudioElement]);
 if(!enabled)return null;
 return <aside className="mx-auto max-w-5xl px-4 py-3 text-xs text-slate-400" aria-label="Optional listening measurement"><details><summary className="cursor-pointer py-2">Listening privacy · {consent&&!privacyBlocked?'measurement on':'measurement off'}</summary><p className="max-w-2xl leading-6">Optional listening measurement helps artists understand plays and listening time. Music works without it. No listener account, email or fingerprint is included. Random sessions last 30 minutes; measurement records expire after 90 days. Reports describe consented measured listening, not all listeners.</p>{privacyBlocked?<p>Your browser privacy preference disables measurement.</p>:<button className="my-2 rounded border border-slate-600 px-4 py-3" onClick={()=>{const next=!consent;setConsent(next);try{sessionStorage.setItem('cosmic:listening-consent:v1',next?'yes':'no');}catch{}}}>{consent?'Withdraw listening measurement consent':'Allow optional listening measurement'}</button>}<p>Withdrawing stops future measurement; previously accepted aggregate contributions are not undone. Preference is retained only in this tab session.</p></details></aside>;
}
