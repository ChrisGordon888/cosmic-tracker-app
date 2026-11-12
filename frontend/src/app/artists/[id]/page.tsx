'use client';
import {gql,useQuery} from '@apollo/client';
import {useParams} from 'next/navigation';
import Link from 'next/link';
import ArtistFeatured from '@/components/artists/ArtistFeatured';
import ArtistAtlas from '@/components/artists/ArtistAtlas';
import MediaPresentation from '@/components/media/MediaPresentation';
import {blankMedia} from '@/lib/creativeMedia';
import type {ArtistUniverse} from '@/lib/publicCreatorUniverse';
import '@/styles/artistUniverse.css';
import '@/styles/commerce.css';
const PUBLIC_CREATOR_UNIVERSE=gql`query PublicCreatorUniverse($creatorId:ID!){publicCreatorUniverse(creatorId:$creatorId){id name tagline bio avatarUrl heroUrl featuredWorldId worlds{id title slug releaseType summary artwork href} tracks{id title worldId realmId trackNumber isFocusTrack publicCanon audioUrl} media{id title description url thumbnail topic} offers{title href}}}`;
export default function PublicArtistPage(){
 const params=useParams<{id:string}>();const {data,loading,error,refetch}=useQuery<{publicCreatorUniverse:ArtistUniverse|null}>(PUBLIC_CREATOR_UNIVERSE,{variables:{creatorId:params?.id},skip:!params?.id,fetchPolicy:'network-only'});
 if(loading)return <main className="artist-universe" role="status">Opening the artist’s universe…</main>;
 if(error)return <main className="artist-universe"><h1>Could not load this universe</h1><p>Please try again.</p><button onClick={()=>void refetch()}>Retry</button></main>;
 const artist=data?.publicCreatorUniverse;if(!artist)return <main className="artist-universe"><h1>This universe is not public</h1><p>The artist may not have shared it yet.</p><Link href="/nexus">Explore Nexus →</Link></main>;
 const hero=artist.heroUrl||artist.worlds.find(w=>w.id===artist.featuredWorldId)?.artwork||artist.worlds.find(w=>w.artwork)?.artwork;
 const worlds=[...artist.worlds].sort((a,b)=>Number(b.id===artist.featuredWorldId)-Number(a.id===artist.featuredWorldId));
 return <main className="artist-universe"><header className="artist-identity">{hero&&<img className="artist-hero-image" src={hero} alt=""/>}<div><Link href="/nexus" className="artist-eyebrow">COSMIC · Artist universe</Link>{artist.avatarUrl&&<img className="artist-avatar" src={artist.avatarUrl} alt=""/>}<h1>{artist.name}</h1>{artist.tagline&&<p className="artist-tagline">{artist.tagline}</p>}{artist.bio&&<p className="artist-bio">{artist.bio}</p>}<nav className="artist-pills" aria-label="Artist sections"><a href="#music">Explore music</a><a href="#worlds">Enter the Worlds</a>{artist.media.length>0&&<a href="#media">Inside the work</a>}</nav></div><ArtistFeatured artist={artist}/></header>
 <div id="music"><ArtistAtlas artist={artist}/></div>
 <section id="worlds"><p className="artist-eyebrow">Projects with a life of their own</p><h2>Release Worlds</h2><div className="artist-worlds">{worlds.map(w=><Link key={w.id} href={w.href} className="artist-world">{w.artwork?<img src={w.artwork} alt="" loading="lazy"/>:<div className="artist-world-placeholder" aria-hidden="true">◌</div>}<div><p className="artist-eyebrow">{w.id===artist.featuredWorldId?'Featured · ':''}{w.releaseType}</p><h3>{w.title}</h3><p>{w.summary}</p><span>Enter World →</span></div></Link>)}</div>{!worlds.length&&<p className="artist-empty">No published Worlds yet. This space grows with the work.</p>}</section>
 {artist.media.length>0&&<section id="media"><h2>Inside the work</h2><div className="artist-worlds">{artist.media.map(m=><MediaPresentation key={m.id} item={{...blankMedia,...m,thumbnail:m.thumbnail||'',status:'published'}}/>)}</div></section>}
 {artist.offers.length>0&&<section><h2>Work with {artist.name}</h2><p className="artist-muted">Explore the artist’s published offerings.</p><nav className="artist-pills">{artist.offers.map(o=><Link key={o.href} href={o.href}>{o.title} →</Link>)}</nav></section>}
 </main>;
}
