'use client';
import {useParams} from 'next/navigation';
import Link from 'next/link';
import {useSession} from 'next-auth/react';
import {useEffect,useState} from 'react';
import styles from '../../shop.module.css';

type Receipt={title:string;state:string;expiresAt?:string;files:{index:number;name:string;size:number}[]};
function ReceiptView({id}:{id:string}){
 const [order,setOrder]=useState<Receipt|null>(null),[attempt,refresh]=useState(0),[error,fail]=useState('');
 const url='/api/commerce/studio/buyer/orders/'+encodeURIComponent(id);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch(url,{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const receipt=await response.json();
    if(!controller.signal.aborted)setOrder(receipt);
   }catch{if(!controller.signal.aborted)fail('Order unavailable. Sign in with the purchasing test account or contact the operator.');}
  }
  void load();return ()=>controller.abort();
 },[attempt,url]);
 return <section className={styles.note}>
  <p className={styles.label}>Stripe sandbox · no live charge</p>
  <h1>{order?.title||'Test order'}</h1>
  {order?.state==='paid'&&order.expiresAt&&<p>Repeat downloads are available until <time dateTime={order.expiresAt}>{new Date(order.expiresAt).toLocaleString()}</time>. Save your copies before access ends.</p>}
  <p role="status">{error||(!order?'Checking payment…':order.state==='pending'?'Payment has not been verified. Refresh after confirmation.':order.state==='paid'?'Payment verified.':order.state==='unavailable'?'Downloads are unavailable. The 24-hour window may have ended. Ask the operator to review this receipt before retrying.':'Access unavailable · '+order.state)}</p>
  {order?.state==='paid'&&order.files.map(file=><a key={file.index} href={url+'/'+file.index} download>{file.name} · {(file.size/1024).toFixed(1)} KiB ↓</a>)}
  <button onClick={()=>{setOrder(null);fail('');refresh(attempt+1);}}>Refresh order</button>
 </section>;
}
export default function ReceiptPage(){
 const {data,status}=useSession();
 const {id}=useParams<{id:string}>()||{};
 return <main className={styles.detail}><Link href="/shop">← COSMIC Shop</Link>{status==='loading'?<p role="status">Checking sign-in…</p>:!data?.user?<Link href={'/auth?callbackUrl='+encodeURIComponent('/shop/orders/'+id)}>Sign in with the purchasing account →</Link>:id&&<ReceiptView key={id+data.user.id} id={id}/>}</main>;
}
