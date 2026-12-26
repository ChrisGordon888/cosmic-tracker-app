'use client';
import {useEffect,useState} from 'react';
import type {CommerceOffer} from '@/lib/commerce';

type Review={
 revision:number;mode?:'inspect-drafts'|'attach-drafts';local:boolean;issues:string[];
 files:{id:string;name:string;size:number;slot:string;valid:boolean;attached:boolean}[];
 orders:{_id:string;state:string;amount:number;createdAt:string;expiresAt?:string;downloadCount:number}[];
};
export default function StudioFiles({offer,disabled,dirty,save}:{offer:CommerceOffer;disabled:boolean;dirty:boolean;save:(path:string,body:object)=>void}){
 const [review,setReview]=useState<Review|null>(null),[selected,select]=useState<string[]>([]);
 const [attempt,retry]=useState(0),[error,fail]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch('/api/commerce/studio/assets/'+offer._id,{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const data:Review=await response.json();
    if(!controller.signal.aborted){
     setReview(data);select(data.files.filter(f=>f.attached).map(f=>f.id));
    }
   }catch{if(!controller.signal.aborted)fail(true);}
  }
  void load();return ()=>controller.abort();
 },[offer._id,attempt]);
 const changed=review?.files.some(f=>selected.includes(f.id)!==f.attached);
 return <section className="studio-disclosure" aria-label="Private Studio delivery">
  <p className="commerce-kicker">Operator only · local review</p>
  <h2>Private delivery</h2>
  <p>Save product edits first. Changing files can suspend access for earlier test orders. Only registered PDFs are available.</p>
  <button type="button" disabled={disabled} onClick={()=>{fail(false);setReview(null);retry(attempt+1);}}>Refresh delivery</button>
  {error?<p role="alert">Could not verify delivery. Refresh before proceeding.</p>:!review?<p role="status">Checking files…</p>:<>
   {review.revision!==offer.revision&&<p role="alert">Product changed. Reopen the saved version.</p>}
   {review.mode&&<p>{review.mode==='inspect-drafts'?'Inspection only · saving disabled.':'Draft attachments only.'} Checkout and buyer access are disabled.</p>}
   <fieldset disabled={disabled||dirty||!review.local||offer.status!=='draft'||review.revision!==offer.revision}>
    <legend>Files for {offer.title}</legend>
    {review.files.map(f=><label key={f.id} style={{overflowWrap:'anywhere'}}>
     <input type="checkbox" checked={selected.includes(f.id)} disabled={!f.valid&&!selected.includes(f.id)}
      onChange={e=>select(e.target.checked?[...selected.filter(id=>review.files.find(x=>x.id===id)?.slot!==f.slot),f.id]:selected.filter(id=>id!==f.id))}/>
     {f.name} · PDF · {(f.size/1024).toFixed(1)} KiB · {f.valid?'Verified':'Unavailable'} · {f.attached?'Attached':'Detached'}
    </label>)}
    <button type="button" disabled={!changed} onClick={()=>save('studio/assets',{id:offer._id,revision:offer.revision,assetIds:selected})}>Save file associations</button>
   </fieldset>
   {review.files.filter(f=>f.valid).map(f=><p key={f.id}><a download href={'/api/commerce/studio/inspect/'+offer._id+'/'+f.id}>Inspect {f.name}</a></p>)}
   {dirty&&<p>Save or reopen the draft to manage files.</p>}
   {review.issues.length?<ul>{review.issues.map(issue=><li key={issue}>{issue}</li>)}</ul>:review.mode?<p>Required PDFs attached and verified.</p>:<p>Sandbox configuration ready. No live payments.</p>}
   {!review.mode&&offer.status==='draft'&&<button type="button" disabled={disabled||dirty||changed||review.revision!==offer.revision||!!review.issues.length}
    onClick={()=>{if(window.confirm('Publish this listing on the local Shop for sandbox checkout? Only the configured buyer can pay with test credentials.'))save('offerings',{...offer,id:offer._id,status:'published',sandboxReview:true});}}>Publish for sandbox testing</button>}
   {!review.mode&&<><h3>Recent sandbox orders</h3>
   {!review.orders.length&&<p>No test orders available.</p>}
   {review.orders.map(order=><p key={order._id}>{new Date(order.createdAt).toLocaleString()} · USD {(order.amount/100).toFixed(2)} · {order.state} · {order.downloadCount} download grants {order.expiresAt&&' · access ends '+new Date(order.expiresAt).toLocaleString()}</p>)}
   </>}
  </>}
 </section>;
}
