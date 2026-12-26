'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import styles from '../shop.module.css';

// A bookmarked editorial preview can outlive publication. Only the public API
// can direct a visitor to a currently eligible checkout.
export default function Availability({slug,children}:{slug:string;children:React.ReactNode}){
    const [price,setPrice]=useState('');
    useEffect(()=>{
        const controller=new AbortController();
        async function check(){
            const response=await fetch('/api/commerce/public/'+encodeURIComponent(slug),{cache:'no-store',signal:controller.signal});
            if(!response.ok)return;
            const offer=await response.json();
            if(!controller.signal.aborted && offer.slug===slug && offer.provider==='hosted_digital_product' &&
                offer.sandbox===true && !offer.status && typeof offer.pricing==='string')setPrice(offer.pricing);
        }
        void check().catch(()=>{/* Keep the editorial preview on failure. */});
        return ()=>controller.abort();
    },[slug]);
    return price?<aside><strong>{price}</strong><Link className={styles.purchase} href={'/shop/'+slug}>Review test purchase →</Link></aside>:children;
}
