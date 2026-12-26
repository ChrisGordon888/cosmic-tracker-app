'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {shopTopics,type CommerceOffer,type CommerceProvider} from '@/lib/commerce';
import styles from './catalog.module.css';

type Result={row:number;slug:string;action:string;column?:string;error?:string;fields?:string[]};
type Preview={results:Result[];token:string|null;expires:number};
type Log={createdAt:string;state:string;created:number;updated:number;unchanged:number;failedRow?:number};
async function request(path:string,body?:object){
 const response=await fetch('/api/commerce/catalog/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 if(!response.ok)throw Error((await response.json().catch(()=>null))?.error||'Catalog request failed. Reload before retrying.');
 return response.json();
}
function readiness(o:CommerceOffer,providers:CommerceProvider[]){
 if(o.privateReview)return 'Private review only';
 if(o.status==='coming_soon')return 'Announcement only';
 if(o.provider==='hosted_digital_product')return o.assetIds?.length?o.assetIds.length+' attached · review delivery':'Needs registered PDFs';
 if(!o.description||!o.artwork)return 'Add description and cover';
 const provider=providers.find(p=>p.type===o.provider);
 if(!provider?.enabled)return 'Provider disabled';
 if(!o.destination&&!provider.destination)return 'Needs destination';
 if(o.provider==='affiliate_external'&&(!o.affiliateConfirmed||!o.merchant||!o.recommendation))return 'Review affiliation';
 return o.cta&&o.pricing?'Check public eligibility in preview':'Needs pricing and action';
}
export default function CatalogPanel({offers,providers,edit,reload,disabled}:{offers:CommerceOffer[];providers:CommerceProvider[];edit:(o:CommerceOffer)=>void;reload:()=>Promise<void>;disabled:boolean}){
 const [query,search]=useState(''),[status,filter]=useState(''),[topic,category]=useState('');
 const [csv,file]=useState(''),[plan,show]=useState<Preview|null>(null),[logs,history]=useState<Log[]>([]);
 const [message,note]=useState(''),[busy,lock]=useState(false),[historyError,report]=useState(false);
 async function refresh(){
  try{const result=await request('history');if(!Array.isArray(result?.history))throw Error();history(result.history);report(false);}catch{report(true);}
 }
 useEffect(()=>{void refresh();},[]);
 async function run(action:'export'|'preview'|'apply'){
  lock(true);note('');
  try{
   if(action==='export'){
    const data=await request(action);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data.csv],{type:'text/csv;charset=utf-8'}));
    a.download='cosmic-catalog.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   }else if(action==='preview'){
    show(null);show(await request(action,{csv}));
   }else if(plan?.token){
    const result=await request(action,{csv,confirm:true,token:plan.token,expires:plan.expires});
    note(`Saved ${result.created} new and ${result.updated} updated drafts. Reopen any previously selected product before editing.`);
   }
  }catch(e){note(e instanceof Error?e.message:'Reload before retrying.');}
  finally{if(action==='apply'){show(null);await Promise.all([reload(),refresh()]);}lock(false);}
 }
 const rows=offers.filter(o=>(!status||o.status===status)&&(!topic||(o.topic||shopTopics[0])===topic)&&[o.title,o.slug,o.tags,o.shopCollection,o.merchant].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <div className={styles.panel}>
  <details><summary>Spreadsheet import &amp; export</summary>
   <p>Download a fresh export to edit drafts. Keep IDs, slugs and revisions intact. Blank cells preserve values. Use [CLEAR] to remove optional content. Asset and destination references are omitted on export.</p>
   <fieldset disabled={disabled||busy}>
    <div className={styles.tools}><button onClick={()=>run('export')}>Export catalog CSV</button>
     <a download href="/catalog/studio.csv">Starter CSV</a><a download href="/catalog/studio.xlsx">Excel template</a></div>
    <label>Upload UTF-8 CSV · up to 250 rows, 384 KiB<input type="file" accept=".csv,text/csv" onChange={async e=>{
     const f=e.target.files?.[0];file('');show(null);note('');
     if(!f)return;
     if(f.size>384*1024)return note('File exceeds 384 KiB.');
     lock(true);try{file(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));}catch{note('Choose a UTF-8 CSV file.');}finally{lock(false);}
    }}/></label>
    <button disabled={!csv} onClick={()=>run('preview')}>Preview changes</button>
    {plan&&<>
     <div className={styles.scroll} role="region" aria-label="Catalog results" tabIndex={0}><table><thead><tr><th>Row</th><th>Product</th><th>Action</th><th>Fields or issue</th></tr></thead>
     <tbody>{plan.results.map(r=><tr key={r.row}><td>{r.row}</td><td>{r.slug}</td><td>{r.action}</td><td>{r.error?`${r.column} · ${r.error}`:r.fields?.join(', ')}</td></tr>)}</tbody></table></div>
     {plan.token?<><p>Only drafts will change. No rows are deleted. If a save fails, previous rows remain saved. Preview expires in ten minutes.</p>
     <button onClick={()=>run('apply')}>Confirm import of {plan.results.filter(r=>r.action!=='unchanged').length} drafts</button></>:<p>Nothing to save or conflicts require correction.</p>}
    </>}
   </fieldset>
   <p role="status">{busy?'Processing…':message}</p>
   <h3>Recent imports</h3>
   {historyError?<button onClick={refresh}>History unavailable · retry</button>:logs.length?logs.map(l=><p key={l.createdAt}>{new Date(l.createdAt).toLocaleString()} · {l.state} · {l.created} created · {l.updated} updated · {l.unchanged} unchanged {l.failedRow&&' · stopped at row '+l.failedRow}</p>):<p>No imports recorded.</p>}
  </details>
  <div className={styles.tools}>
   <label>Search<input type="search" placeholder="Title, slug, merchant, tags" value={query} onChange={e=>search(e.target.value)}/></label>
   <label>Category<select value={topic} onChange={e=>category(e.target.value)}><option value="">All categories</option>{shopTopics.map(t=><option key={t}>{t}</option>)}</select></label>
   <label>Status<select value={status} onChange={e=>filter(e.target.value)}><option value="">All states</option><option value="draft">Draft</option><option value="coming_soon">Coming soon</option><option value="published">Published</option></select></label>
  </div>
  <div className={styles.scroll} role="region" aria-label="Catalog results" tabIndex={0}><table><caption>{rows.length} matching offerings</caption><thead><tr><th>Product</th><th>State</th><th>Readiness</th><th>Manage</th></tr></thead>
   <tbody>{rows.map(o=><tr key={o._id}><td>{o.title}<small>{o.productType||o.provider} · {o.topic||shopTopics[0]} {o.featured>0&&' · Featured '+o.featured}</small></td>
    <td data-label="State">{o.status.replaceAll('_',' ')}</td><td data-label="Readiness">{readiness(o,providers)}</td>
    <td><button disabled={disabled||busy} aria-label={'Edit '+o.title} onClick={()=>edit(o)}>Edit</button> <Link aria-label={'Preview '+o.title} href={'/creator/marketplace/preview?id='+o._id}>Preview</Link></td></tr>)}</tbody>
  </table></div>
 </div>;
}
