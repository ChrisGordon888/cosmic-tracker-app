'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import '@/styles/commerce.css';
type Report={studioOrders?:{_id:string;orders:number;grants:number}[]|null;days:number;activity:{_id:{slug:string;kind:string;campaign:string};count:number}[];inquiries:{_id:{slug:string;mode:string};count:number}[]};
export default function CommerceReport(){const [data,setData]=useState<Report|null>(null),[error,setError]=useState('');useEffect(()=>{fetch('/api/commerce/report').then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setData(d);}).catch(e=>setError(e.message));},[]);return <main className="commerce-shell"><Link href="/creator/marketplace">← Marketplace</Link><h1>Observed activity</h1><p>Optional first-party counts over 90 days. These are events, not unique people, attributable revenue or verified external sales. Bot/repeat activity can affect counts.</p>{error?<p role="alert">{error}</p>:!data?<p>Loading authorized report…</p>:<><h2>Offer activity</h2>{!data.activity.length?<p>Insufficient data. No consented events recorded.</p>:<div className="commerce-table"><table><thead><tr><th>Offer</th><th>Action</th><th>Campaign</th><th>Count</th></tr></thead><tbody>{data.activity.map((r,i)=><tr key={i}><td>{r._id.slug}</td><td>{r._id.kind}</td><td>{r._id.campaign}</td><td>{r.count}</td></tr>)}</tbody></table></div>}<h2>Persisted service inquiries</h2>{!data.inquiries.length?<p>No tagged service inquiries recorded.</p>:data.inquiries.map((r,i)=><p key={i}>{r._id.slug} · {r._id.mode} mode · {r.count} inquiries</p>)}<p>Inquiry references are submitted by the visitor and checked against a published service offering. They are not proof of causal conversion. Retries retain one engagement.</p><section>
 <h2>Studio test orders</h2>
 <p>Orders created in the past {data.days} days, grouped by current status. Download grants count authorized requests, including repeats. Test orders are excluded from revenue.</p>
 {!data.studioOrders?<p>Test order reporting is unavailable in this environment.</p>:data.studioOrders.length===0?<p>No test orders in this period.</p>:
 <dl className="studio-order-metrics">{data.studioOrders.map(row=><div key={row._id}><dt>{row._id}</dt><dd>{row.orders} orders · {row.grants} download grants</dd></div>)}</dl>}
 </section>
 <nav className="workspace-index" aria-label="Review next steps">
 <Link href="/creator/engagements">Follow up on service inquiries →</Link>
 <Link href="/creator/listening">Review listening and goals →</Link>
 <Link href="/creator/marketplace#catalog">Manage offerings →</Link>
 </nav></>}</main>;}
