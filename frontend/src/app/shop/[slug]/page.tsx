'use client';

import {useEffect,useState} from 'react';
import {useSession} from 'next-auth/react';
import {useParams} from 'next/navigation';
import Link from 'next/link';
import StudioArt from '../StudioArt';
import {studio} from '@/lib/studioCollection';
import OfferPresentation from '@/components/commerce/OfferPresentation';
import CollectionState from '@/components/cohesion/CollectionState';
import type {CommerceOffer} from '@/lib/commerce';
import '@/styles/commerce.css';
import styles from '../shop.module.css';

function Product({slug}:{slug:string}) {
    const {status,data:session}=useSession();
    const [offer,setOffer]=useState<CommerceOffer|null>(null);
    const [error,setError]=useState<'missing'|'failed'|null>(null);
    const [attempt,setAttempt]=useState(0);
    useEffect(()=>{
        const controller=new AbortController();
        async function load(){
            try {
                const response=await fetch('/api/commerce/public/'+encodeURIComponent(slug),{signal:controller.signal});
                if(controller.signal.aborted)return;
                if(response.status===404){setError('missing');return;}
                if(!response.ok)throw Error();
                const data=await response.json();
                if(data?.slug!==slug || !data.title || (!data.href && !data.sandbox && data.status!=='coming_soon'))throw Error();
                if(!controller.signal.aborted)setOffer(data);
            } catch {
                if(!controller.signal.aborted)setError('failed');
            }
        }
        void load();
        return ()=>controller.abort();
    },[slug,attempt]);

    if(error==='missing')return <h1>This offering is unavailable.</h1>;
    if(!offer)return <CollectionState noun="this offering" loading={!error} failed={!!error}
        retry={()=>{setError(null);setAttempt(n=>n+1);}}/>;
    const edition=offer.sandbox && studio.find(item=>item.slug===offer.slug);
    return <><title>{offer.seoTitle||offer.title}</title><meta name="description" content={offer.seoDescription||offer.description}/><OfferPresentation offer={offer} checkoutSession={status} accountKey={session?.user?.id} cover={edition?<StudioArt item={edition}/>:undefined}/></>;
}

export default function OfferPage(){
    const slug=useParams<{slug:string}>()?.slug;
    return <main className={`commerce-shell ${styles.detail}`}>
        <Link className={styles.back} href="/shop">← Back to COSMIC Shop</Link>
        {slug && <Product key={slug} slug={slug}/>}
    </main>;
}
