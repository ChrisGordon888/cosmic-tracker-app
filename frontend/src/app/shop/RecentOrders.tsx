'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import styles from './shop.module.css';

type Order={id:string;title:string;state:string;createdAt:string};

export default function RecentOrders(){
    const [orders,setOrders]=useState<Order[]|null>(null);
    const [failed,setFailed]=useState(false);
    const [retry,setRetry]=useState(0);
    useEffect(()=>{
        const controller=new AbortController();
        async function load(){
            const response=await fetch('/api/commerce/studio/buyer/orders',{cache:'no-store',signal:controller.signal});
            if(response.status===401||response.status===403)return;
            if(!response.ok)throw Error();
            const data=await response.json();
            if(!Array.isArray(data.orders))throw Error();
            if(!controller.signal.aborted)setOrders(data.orders);
        }
        load().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
        return ()=>controller.abort();
    },[retry]);
    if(failed)return <p role="alert">Could not load recent orders. <button className="metal-link" onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Retry</button></p>;
    if(!orders?.length)return null;
    return <details className={styles.orders}>
        <summary>My recent test orders ({orders.length})</summary>
        {orders.map(order=><Link key={order.id} href={'/shop/orders/'+order.id}>
            <span>{order.title} · {new Date(order.createdAt).toLocaleDateString()}</span>
            <strong>{order.state} →</strong>
        </Link>)}
    </details>;
}
