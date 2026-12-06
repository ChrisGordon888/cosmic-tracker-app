'use client';
import {useRef} from 'react';

/** Native modal supplies focus containment, Escape and inert background without affecting audio. */
export default function ListeningPrivacy({consent,blocked,onChoice}:{consent:boolean;blocked:boolean;onChoice:(allowed:boolean)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 function choose(allowed:boolean){onChoice(allowed);dialog.current?.close();}
 return <aside className="mx-auto max-w-6xl px-4 py-3 text-xs text-slate-400" aria-label="Optional listening measurement">
  <button ref={trigger} onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" className="min-h-11 rounded-full border border-white/10 px-4 hover:border-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200">Listening privacy · {consent&&!blocked?'on':'off'}</button>
  <dialog ref={dialog} onClose={()=>trigger.current?.focus()} aria-labelledby="listening-privacy-title" className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-3xl border border-white/20 bg-slate-950 p-6 text-slate-100 shadow-2xl backdrop:bg-black/70">
   <div className="flex items-start justify-between gap-4"><h2 id="listening-privacy-title" className="text-xl">How your music is heard</h2><button autoFocus onClick={()=>dialog.current?.close()} className="min-h-11 rounded-lg px-3 focus-visible:outline" aria-label="Close listening privacy">Close</button></div>
   <p className="my-4 text-sm leading-6 text-slate-300">Help artists understand how their music is heard. Optional listening statistics support aggregate creator insights. Music works with or without measurement.</p>
   <p className="text-sm leading-6 text-slate-400">No listener email or fingerprint is stored. Random sessions last 30 minutes; measurement records expire after 90 days. These statistics describe consented listening, not everyone who listens.</p>
   {blocked?<p role="status" className="my-5 text-sm text-amber-200">Your browser’s Do Not Track or Global Privacy Control preference disables measurement.</p>:null}<div className="my-5 flex flex-wrap gap-3">{!blocked&&!consent&&<button className="min-h-11 rounded-xl bg-amber-200 px-4 font-medium text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={()=>choose(true)}>Enable optional statistics</button>}<button className="min-h-11 rounded-xl border border-white/30 px-4 focus-visible:outline" onClick={()=>choose(false)}>{consent?'Withdraw consent':'Decline statistics'}</button></div>
   <p className="mt-4 text-xs leading-5 text-slate-400">You can change this choice anytime. It is saved only in this tab session. Withdrawal stops future measurement; previously accepted aggregate contributions are not undone.</p>
  </dialog>
 </aside>;
}
