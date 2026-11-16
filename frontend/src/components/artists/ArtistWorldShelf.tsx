'use client';
import Link from 'next/link';
import {useState} from 'react';
import ArtistWorldCard from './ArtistWorldCard';
import type {ArtistUniverse} from '@/lib/publicCreatorUniverse';
export default function ArtistWorldShelf({artist,isOwner=false}:{artist:ArtistUniverse;isOwner?:boolean}){
 const [search,setSearch]=useState('');
 const featured=(artist.featuredWorldIds??[]).flatMap(id=>{const world=artist.worlds.find(w=>w.id===id);return world?[world]:[];});
 const remaining=artist.worlds.filter(w=>!featured.some(f=>f.id===w.id)&&w.title.toLowerCase().includes(search.trim().toLowerCase()));
 return <section id="worlds"><h2>Release Worlds</h2>{featured.length>0&&<section aria-label="Featured Release Worlds"><h3>Featured Worlds</h3><div className="artist-featured-shelf" role="region" aria-label="Featured Worlds carousel" tabIndex={0}>{featured.map(world=><ArtistWorldCard key={world.id} artist={artist} world={world}/>)}</div></section>}
 {isOwner&&featured.length===0&&<p className="artist-owner-hint">No eligible Worlds are featured on your Artist Page yet. <Link href="/creator/projects#public-featured-worlds">Choose featured Worlds in Projects →</Link></p>}
 <details className="artist-all-worlds"><summary>All Release Worlds ({artist.worlds.length-featured.length})</summary><label>Find a World<input type="search" value={search} onChange={event=>setSearch(event.target.value)}/></label><div className="artist-worlds artist-worlds-compact">{remaining.map(world=><ArtistWorldCard key={world.id} artist={artist} world={world}/>)}</div>{!remaining.length&&<p>No additional Worlds match this view.</p>}</details></section>;
}
