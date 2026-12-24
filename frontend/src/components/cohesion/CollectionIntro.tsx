import Link from 'next/link';
import Etching from './Etching';

export default function CollectionIntro({media=false}:{media?:boolean}){
    return <header className="collection-intro metal-panel">
        <div>
            <p className="metal-label">{media?'COSMIC Media':'The COSMIC Exchange'}</p>
            <h1>{media?'Inside the work.':'Made for the work.'}</h1>
            <p>{media?'Follow the decisions behind a song, from a studio session to its Release World.':'Explore music, studio services and creative tools. Each offer identifies who handles the purchase.'}</p>
            <nav aria-label="Studio destinations">
                <Link className="metal-link" href="/services">Work with Christopher ↗</Link>
                <Link className="metal-link" href={media?'/shop':'/media'}>{media?'Creative resources':'Studio stories'} →</Link>
            </nav>
        </div>
        <Etching shape={media?1:2}/>
    </header>;
}
