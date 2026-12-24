'use client';
import CollectionState from '@/components/cohesion/CollectionState';
import CollectionIntro from '@/components/cohesion/CollectionIntro';
import {usePublicCollection} from '@/components/cohesion/usePublicCollection';
import {useState} from 'react';

import MediaPresentation from '@/components/media/MediaPresentation';
import type {CreativeMedia} from '@/lib/creativeMedia';
import '@/styles/commerce.css';
export default function Media(){

 const {rows:items,failed:error,retry} = usePublicCollection<CreativeMedia>('items');
 const [topic,setTopic]=useState('');
 return <main className="commerce-shell"><CollectionIntro media/>{error || !items?.length ? <CollectionState noun="studio stories" loading={!items} failed={error} retry={retry}/>:<><label>Explore by topic<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="">All creative work</option>{[...new Set(items.map(i=>i.topic).filter(Boolean))].map(t=><option key={t}>{t}</option>)}</select></label>{items.filter(i=>!topic||i.topic===topic).map(item=><MediaPresentation key={item.slug} item={item}/>)}</>}</main>;
}
