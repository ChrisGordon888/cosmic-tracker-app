'use client';

import {useEffect,useState} from 'react';
import {useSession} from 'next-auth/react';
import Link from 'next/link';
import CollectionState from '@/components/cohesion/CollectionState';
import Etching from '@/components/cohesion/Etching';
import {usePublicCollection} from '@/components/cohesion/usePublicCollection';
import {studio, type StudioItem} from '@/lib/studioCollection';
import RecentOrders from './RecentOrders';
import StudioArt from './StudioArt';
import {commerceCategories, shopTopics, type CommerceOffer} from '@/lib/commerce';
import {collections, shopDiscovery, studioDraftCards} from '@/lib/shopDiscovery';
import styles from './shop.module.css';

function OfferCard({offer}: {offer: CommerceOffer}) {
    const edition = !offer.artwork && studio.find(item=>item.slug===offer.slug);
    const group = offer.category === 'selects' && collections.find(c => c.slugs.includes(offer.slug));
    return <article className={styles.card}>
        {edition?<StudioArt item={edition}/>:<div className={styles.art}>
            {offer.artwork ? <img src={offer.artwork} alt="" referrerPolicy="no-referrer" loading="lazy"/> : <Etching/>}
        </div>}
        <div className={styles.copy}>
            <p className={styles.label}>{offer.featured > 0 && 'Featured · '}{offer.shopCollection || (group ? group.name : commerceCategories[offer.category])}</p>
            <h2>{offer.title}</h2>
            <p className={styles.description}>{offer.description}</p>
            <p className={styles.price}>{offer.status==='coming_soon' && 'Coming soon · '}{offer.pricing}</p>
            {offer.disclosure && <small>{offer.disclosure}</small>}
             {offer.status==='draft'?<Link href="/creator/marketplace">Private draft · Manage in Marketplace →</Link>:<Link href={`/shop/${offer.slug}`} aria-label={`${offer.sandbox?'Review test purchase for':'Explore'} ${offer.title}`}>{offer.sandbox?'Review test purchase':'Explore offering'} <span aria-hidden="true">→</span></Link>}
        </div>
    </article>;
}

function Edition({item}:{item:StudioItem}){
    return <article className={styles.card}>
        <StudioArt item={item}/>
        <div className={styles.copy}>
            <p className={styles.label}>{item.status}</p>
            <h2>{item.name}</h2>
            <p className={styles.description}>{item.description}</p>
            <p className={styles.price}>{item.price}</p>
            <Link href={`/shop/studio/${item.slug}`} aria-label={`Preview COSMIC ${item.name}`}>Explore preview <span aria-hidden="true">→</span></Link>
        </div>
    </article>;
}

const shelves = [
    ['Originals','Guides and session tools for building a recording practice of your own.'],
    ['Selects','Independent tools and resources selected by Christopher Gordon.'],
    ['Experiences','Learn the process, from a guided first song to a personal session review.'],
] as const;
const sectionOf=(o:CommerceOffer)=>o.category==='selects'?'Selects':o.category==='services' || o.productType==='course' ||
    (o.shopCollection==='COSMIC Studio' && studio.some(item=>item.slug===o.slug && item.section==='Experiences'))?'Experiences':'Originals';

export default function Shop() {
    const {rows:offers,failed,retry} = usePublicCollection<CommerceOffer>('offerings');
    const [filter,setFilter] = useState('All');
    const [collection,setCollection]=useState('All');
    const {data:session}=useSession();
    const operator=session?.user?.id;
    const [privateView,setPrivateView]=useState<{id:string;items:CommerceOffer[]}|null>(null);
    useEffect(()=>{
        if(process.env.NODE_ENV!=='development'||window.location.origin!=='http://localhost:3000'||!operator||!offers||failed)return;
        const controller=new AbortController();
        fetch('/api/commerce/operator',{cache:'no-store',signal:controller.signal})
            .then(r=>r.ok?r.json():null)
            .then(data=>{
                if(!controller.signal.aborted&&Array.isArray(data?.offerings))
                    setPrivateView({id:operator,items:studioDraftCards(data.offerings,offers,studio.map(item=>item.slug))});
            }).catch(()=>{if(!controller.signal.aborted)setPrivateView(null);});
        return ()=>controller.abort();
    },[operator,offers,failed]);
    const drafts=privateView&&privateView.id===operator?privateView.items:[];
    const {rows} = shopDiscovery([...(offers??[]),...drafts],'all');
    const matches=rows.filter(o=>filter==='All'||(o.topic||'Music & Production')===filter);
    const selected=matches.filter(o=>o.category==='selects');
    const options=shopDiscovery(selected,'all').filters.filter(f=>collections.some(c=>c.name===f.key));
    const active=options.find(f=>f.key===collection);
    const visible=matches.filter(o=>o.category!=='selects'||!active||active.rows.includes(o));
    const previews=studio.filter(item=>(filter==='All'||filter==='Music & Production') &&
        !rows.some(o=>o.slug===item.slug));
    const [film]=studio;
    const lead=visible.find(o=>o.shopCollection==='COSMIC Studio'&&o.featured>0);
    return <main className={styles.shop}>
        <header className={styles.hero}>
            <div>
                <p className={styles.label}>Christopher Gordon / The Exchange</p>
                <h1>COSMIC <em>Shop.</em></h1>
                <p>From the first vocal take to a finished song. Explore original studio resources, selected tools and ways to learn.</p>
            </div>
            <Etching shape={2}/>
        </header>
        {!!drafts.length&&<p className={styles.label}>Operator view · Private drafts are visible only to you</p>}
        <nav className={styles.bar} aria-label="Shop categories">
            {['All',...shopTopics].map(topic=><button key={topic} type="button" aria-pressed={filter===topic} onClick={()=>{setFilter(topic);setCollection('All');}}>{topic}</button>)}
        </nav>
        {operator&&offers?.some(o=>o.sandbox)&&<RecentOrders key={operator}/>}
        <div id="studio">
            {lead?<Link className={styles.feature} href={'/shop/'+lead.slug}>
                {!lead.artwork && studio.some(item=>item.slug===lead.slug)
                    ? <StudioArt item={studio.find(item=>item.slug===lead.slug)!}/>
                    : <div className={styles.art}><img src={lead.artwork} alt="" referrerPolicy="no-referrer"/></div>}
                <div><p className={styles.label}>Featured · COSMIC Studio</p><h2>{lead.title}</h2><p className={styles.description}>{lead.description}</p>
                <strong>{lead.status==='coming_soon'?'Coming soon · ':''}{lead.pricing}{lead.sandbox&&" · Review test purchase"} →</strong></div>
            </Link>:previews.includes(film) && <Link className={styles.feature} href={`/shop/studio/${film.slug}`}>
                <StudioArt item={film}/>
                <div><p className={styles.label}>Featured · COSMIC Studio</p>
                    <h2>{film.name}</h2><p>{film.description}</p>
                    <strong>{film.price} · {film.status} &nbsp; →</strong>
                </div>
            </Link>}
        </div>
        {(failed||!offers) && <CollectionState noun="the live catalog" loading={!offers} failed={failed} retry={retry}/>}
        {offers&&!failed&&!visible.length&&!previews.length && <section className={styles.note} role="status">
            <h2>{filter}</h2><p>No offerings in this category yet.</p>
            <button onClick={()=>setFilter('All')}>Browse all offerings →</button>
        </section>}
        {shelves.map(([name,description])=>{
            const items=visible.filter(o=>o!==lead&&sectionOf(o)===name);
            const editions=previews.filter(item=>(lead||item!==film)&&item.section===name);
            if(!items.length&&!editions.length)return null;
            const solo=items.length===1&&!editions.length?items[0]:null;
            return <section className={styles.shelf} key={name} aria-label={name}>
                <h2>{name}</h2><p>{description}</p>
                {name==='Selects'&&options.length>0&&<nav className={styles.bar} aria-label="Selects collections">
                    <button aria-pressed={!active} onClick={()=>setCollection('All')}>All Selects</button>
                    {options.map(o=><button key={o.key} aria-pressed={active===o} onClick={()=>setCollection(o.key)}>{o.label}</button>)}
                </nav>}
                <div className={styles.grid}>
                    {items.map(offer=><OfferCard key={offer.slug} offer={offer}/>)}
                    {editions.map(item=><Edition key={item.slug} item={item}/>)}
                    {solo?.recommendation && <aside className={styles.note}>
                        <p className={styles.label}>From the studio</p>
                        <h2>Why this selection</h2><p>{solo.recommendation}</p>
                        {solo.merchant && <small>Merchant · {solo.merchant}</small>}
                    </aside>}
                </div>
            </section>;
        })}
        <footer className={styles.footer}>
            <Link href="/services">Work with Christopher ↗</Link>
            <Link href="/media">Studio stories →</Link>
        </footer>
    </main>;
}
