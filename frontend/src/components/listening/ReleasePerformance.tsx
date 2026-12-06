'use client';
import Link from 'next/link';
import {useSearchParams,useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import type {ListeningReport,Metric} from '@/lib/listeningInsights';
import styles from './listeningPerformance.module.css';
export function PerformanceSnapshot({row,days,kind}:{row?:Metric;days:number;kind:string}){
 if(!row)return <p className={styles.muted}>No matching entry in this {days}-day report. It may have no measured activity or fall outside the report’s top 100 entries. This is not proof of zero audience or ownership.</p>;
 return <div className={styles.achievement}><div><h3>{row.label||'Recording'} · {kind} · {days} days</h3><p>{row.plays} qualified plays · {(row.seconds/60).toFixed(1)} minutes · {row.starts} starts · {row.skips} explicit skips</p><small>Current source attribution and track-to-World mapping are not included in this aggregate. Review them in the existing catalog. World totals reflect membership when the attempt began.</small></div></div>;
}
export default function ReleasePerformance({report,onView}:{report:ListeningReport;onView?:(view:string)=>void}){
 const [selection,setSelection]=useState('');const params=useSearchParams();const router=useRouter();const track=params?.get('track'),world=params?.get('world');useEffect(()=>{setSelection(track?`track:${track}`:world?`world:${world}`:'');onView?.(track||world?'release':'trends');},[track,world,onView]);
 const [kind,key]=selection.split(':');const rows=kind==='world'?report.worlds:report.songs;
 return <section className={styles.panel} id="release-performance"><p className={styles.eyebrow}>From your catalog</p><h2>Release performance snapshot</h2><label>Recording or World<select value={selection} onChange={e=>{const value=e.target.value;setSelection(value);const [kind,id]=value.split(':');router.replace(value?`/creator/listening?${kind}=${encodeURIComponent(id)}#release-performance`:'/creator/listening',{scroll:false});if(!value)onView?.('trends');}}><option value="">Choose a measured recording or World…</option>{selection&&!rows.some(r=>String(r.key)===key)&&<option value={selection}>Requested entry · no report match</option>}<optgroup label="Recordings">{report.songs.map(row=><option key={String(row.key)} value={`track:${row.key}`}>{row.label}</option>)}</optgroup><optgroup label="Release Worlds">{report.worlds.filter(r=>r.key!==null).map(row=><option key={String(row.key)} value={`world:${row.key}`}>{row.label}</option>)}</optgroup></select></label>{selection&&<PerformanceSnapshot row={rows.find(r=>String(r.key)===key)} days={report.rangeDays} kind={kind}/>}<p className={styles.muted}><Link href={kind==='world'?'/creator/projects':'/creator/library'}>Return to {kind==='world'?'Projects':'Library'} →</Link> · This view reuses the same owner-authorized report; no separate analytics query.</p></section>;
}
