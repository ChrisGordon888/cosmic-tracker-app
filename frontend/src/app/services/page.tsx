import PublicAtmosphere from '@/components/public/PublicAtmosphere';
import StudioPlate from '@/components/services/StudioPlate';
import Link from 'next/link';
import Image from 'next/image';
import { SERVICE_OFFERS, serviceIntent } from '@/lib/serviceOffers';
import '@/styles/servicesPage.css';

const directions = [
    ['creative-direction-session','Bring one song at any stage. Work with Christopher on its writing, structure or delivery and decide which ideas to keep developing.', 'Request a session'],
    ['song-project-development-pack','Have a hook but no second verse? A beat that needs a vocal arrangement? Share the recording and the part you want to work on together.', 'Request a quote'],
    ['artist-world-audit','Give the music a place to live. Explore a release experience, a website or an artist identity shaped around the record.', 'Request a quote'],
    ['music-daw-workflow-lesson','Walk through a recording session, a production technique or a creative workflow. Tell me what you use and where you get stuck.', 'Discuss a lesson'],
];

export default function ServicesPage() {
    return <main className="studio public-surface">
        <PublicAtmosphere source="/cosmic-lava-lamp.mp4" tone="services" />
        <div className="public-width">
            <header className="studio-stage metal-panel">
                <div>
                    <p className="metal-label">COSMIC Studio &nbsp; / &nbsp; Christopher Gordon</p>
                    <h1>From a song<br/>to a <em>world.</em></h1>
                    <p>Bring a rough voice memo, a nearly finished record or a vision for your release. Let’s find the right way to develop it together.</p>
                    <div className="metal-actions">
                        <a href="#services" className="metal-button">Explore services ↓</a>
                        <Link href="/services/inquire?offer=not-sure" className="metal-link">Ask a question →</Link>
                    </div>
                </div>
                <div className="studio-master"><StudioPlate /></div>
            </header>
            <section id="services" aria-labelledby="offer-title">
                <p className="metal-label">01 &nbsp; / &nbsp; Services</p>
                <h2 id="offer-title">Where are you in the work?</h2>
                <div className="studio-grid">
                    {directions.map(([slug,description,action],index)=>{
                        const offer=SERVICE_OFFERS.find(item=>item.slug===slug)!;
                        return <article className="metal-panel" key={slug} id={index===0?'session':undefined}>
                            <StudioPlate variant={index}/>
                            <p className="metal-label">{index===0?offer.price:"Custom scope"}</p>
                            <h3>{offer.label}</h3>
                            <p>{description}</p>
                            <Link className="metal-link" href={`/services/inquire?offer=${slug}&intent=${serviceIntent(slug)}`}
                                aria-label={`${action} · ${offer.label}`}>{action} ↗</Link>
                        </article>;
                    })}
                </div>
                <p>One introductory session focuses on one song. Production, engineering, mixing, mastering and digital builds are scoped separately.</p>
            </section>
            <section className="studio-work metal-panel" aria-labelledby="work-title">
                <Image src="/sirensInNeverland.jpg" width={600} height={600} alt="SIRENS in Neverland cover art"/>
                <div>
                    <p className="metal-label">02 &nbsp; / &nbsp; Christopher’s music</p>
                    <h2 id="work-title">SIRENS in Neverland</h2>
                    <p>Hear the record in its Release World. Explore how the artwork, sequence and setting frame the songs.</p>
                    <Link className="metal-button" href="/releases/sirens-in-neverland">Enter the World ↗</Link>
                    <Link href="/demo/world" className="metal-link">Low Tide · fictional World demo →</Link>
                </div>
            </section>
            <section aria-labelledby="process-title">
                <p className="metal-label">03 &nbsp; / &nbsp; Working together</p>
                <h2 id="process-title">From first note to session.</h2>
                <ol>
                    <li><h3>Share the starting point</h3>Send a few notes and optional links. Keep your inquiry reference for follow-up.</li>
                    <li><h3>Agree on the work</h3>We’ll discuss fit, scope, deliverables, timing and price by email. An inquiry reserves no time.</li>
                    <li><h3>Confirm your session</h3>Payment and scheduling happen separately after approval. Never put card details in your inquiry.</li>
                </ol>
                <div className="metal-actions">
                    <Link className="metal-button" href="/services/inquire?offer=not-sure">Help me choose →</Link>
                    <Link className="metal-link" href="/nexus">Discover music</Link>
                    <Link className="metal-link" href="/shop">Explore the shop</Link>
                    <Link className="metal-link" href="/creator">Build my own</Link>
                </div>
            </section>
        </div>
    </main>;
}
