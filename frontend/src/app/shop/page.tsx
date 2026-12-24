'use client';
import CollectionState from '@/components/cohesion/CollectionState';
import CollectionIntro from '@/components/cohesion/CollectionIntro';
import {usePublicCollection} from '@/components/cohesion/usePublicCollection';
import {useState} from 'react';
import Link from 'next/link';
import {commerceCategories,type CommerceOffer} from '@/lib/commerce';
import '@/styles/commerce.css';
export default function Shop(){
 const {rows:offers,failed:error,retry} = usePublicCollection<CommerceOffer>('offerings');
 const [category,setCategory]=useState('all');
 const rows=offers?.filter(o=>category==='all'||o.category===category).sort((a,b)=>(a.featured||1000)-(b.featured||1000));return <main className="commerce-shell"><CollectionIntro/><nav aria-label="Shop categories"><button aria-pressed={category==='all'} onClick={()=>setCategory('all')}>All</button>{Object.entries(commerceCategories).map(([k,v])=><button key={k} aria-pressed={category===k} onClick={()=>setCategory(k)}>{v}</button>)}</nav>{error || !offers ? <CollectionState noun="the shop" loading={!offers} failed={error} retry={retry}/>:!rows?.length?<section><h2>No offers in this selection.</h2>{category!=='all'&&<button onClick={()=>setCategory('all')}>Clear category</button>}<Link href="/services">Explore existing creative services →</Link></section>:<div className="commerce-grid">{rows.map(o=><article key={o.slug}>{o.artwork&&<img className="commerce-art" src={o.artwork} alt="" loading="lazy" referrerPolicy="no-referrer"/>}<p className="commerce-kicker">{o.featured>0?'Featured · ':''}{commerceCategories[o.category]}</p><h2><Link href={`/shop/${o.slug}`}>{o.title}</Link></h2><p>{o.description.slice(0,200)}</p><p>{o.pricing} · {o.provider.replaceAll('_',' ')}</p>{o.disclosure&&<small>{o.disclosure}</small>}<Link href={`/shop/${o.slug}`}>Explore offering →</Link></article>)}</div>}</main>;}
