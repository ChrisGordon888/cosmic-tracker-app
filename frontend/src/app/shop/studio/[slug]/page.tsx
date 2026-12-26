import Availability from '../Availability';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {studio} from '@/lib/studioCollection';
import StudioArt from '../../StudioArt';
import styles from '../../shop.module.css';

export function generateStaticParams(){return studio.map(({slug})=>({slug}));}

export default async function StudioPage({params}:{params:Promise<{slug:string}>}){
    const {slug}=await params;
    const item=studio.find(entry=>entry.slug===slug);
    if(!item)notFound();
    const next=studio[(studio.indexOf(item)+1)%studio.length];
    return <main className={styles.detail}>
        <Link className={styles.back} href="/shop#studio">← COSMIC Shop</Link>
        <div className={styles.spread}>
            <StudioArt item={item}/>
            <div>
                <p className={styles.label}>COSMIC Studio · {item.format}</p>
                <h1>COSMIC {item.name}</h1>
                <p>{item.description}</p>
                <Availability key={item.slug} slug={item.slug}><aside><strong>{item.status} · {item.price}</strong><p>{item.availability}</p></aside></Availability>
            </div>
        </div>
        <div className={styles.chapters}>
            {Object.entries({'Learning goal':item.outcome,'Planned contents':item.includes,'What you’ll need':item.requires}).map(([title,text])=>
                <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
        </div>
        <footer className={styles.footer}><Link href="/shop">All offerings</Link><Link href={`/shop/studio/${next.slug}`}>Next · {next.name} →</Link></footer>
    </main>;
}
