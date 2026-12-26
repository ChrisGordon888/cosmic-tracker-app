'use client';
import Link from 'next/link';
import {useCommercialAccess} from '@/components/creator/CommercialAccess';
import {useEffect,useState} from 'react';
import {useSession} from 'next-auth/react';
import {listeningEndpoint} from '@/lib/listeningClient';
import ListeningPerformance from '@/components/listening/ListeningPerformance';
import type {ListeningReport as Report} from '@/lib/listeningInsights';
export default function ListeningDashboard(){
 const commercial=useCommercialAccess();
 const {data:session,status}=useSession();const [days,setDays]=useState(7),[report,setReport]=useState<(Report & {requestIdentity:string})|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[refresh,setRefresh]=useState(0);
 useEffect(()=>{if(status==='loading')return;const abort=new AbortController();setLoading(true);setError('');setReport(null);
 if(!session?.accessToken){setError('Sign in with your creator account to view private listening insights.');setLoading(false);return;}
 void fetch(`${listeningEndpoint()}/report?days=${days}`,{headers:{Authorization:`Bearer ${session.accessToken}`},cache:'no-store',signal:abort.signal}).then(async response=>{if(!response.ok)throw Error(response.status===403?'Creator access required.':response.status===401?'Your session expired. Sign in again.':'Listening insights are unavailable or not configured.');const data=await response.json();if(!abort.signal.aborted)setReport({...data,daysSeries:data.days,requestIdentity:session.accessToken!});}).catch(e=>{if(!abort.signal.aborted)setError(e.message||'Could not load insights.');}).finally(()=>{if(!abort.signal.aborted)setLoading(false);});return()=>abort.abort();
 },[days,session?.accessToken,status,refresh]);
 return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-slate-100"><header><p className="text-xs uppercase tracking-widest text-amber-200/70">Private creator insights</p><h1 className="mt-2 text-2xl">Listening Intelligence</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Explore consented listening and your goals. These measurements cover only listeners who opted in.</p>
 <nav className="workspace-index" aria-label="Return to creative work">
   <Link href="/creator/library#catalog">Recordings →</Link>
   <Link href="/creator/projects">Projects →</Link>
   <Link href="/creator/intelligence">Creative Intelligence →</Link>
   {commercial.allowed&&<Link href="/creator/marketplace/report">Offer activity and inquiries →</Link>}
 </nav></header><div className="flex flex-wrap items-center gap-4"><label>Range <select className="ml-2 rounded-lg border border-white/20 bg-slate-900 p-3" value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(d=><option key={d} value={d}>{d} days</option>)}</select></label><button className="rounded-lg border border-white/20 px-4 py-3" onClick={()=>setRefresh(n=>n+1)}>Refresh</button></div>
 {loading?<p role="status">Loading private listening insights…</p>:error?<p role="alert" className="rounded-xl border border-amber-300/30 p-5">{error} Use Refresh to retry.</p>:report?.requestIdentity!==session?.accessToken?<p role="status">Loading private listening insights…</p>:report&&<ListeningPerformance key={session?.accessToken} report={report} owner={session?.user?.id}/>}
 </main>;
}
