'use client';
import Link from 'next/link';
import type {ArtistPageState} from '@/lib/artistPageState';
import {gql,useMutation} from '@apollo/client';
import {useEffect,useState} from 'react';
export type ArtistPresentationRecord={id:string;title:string;status?:string;visibility?:string|null;updatedAt?:string|null;artistUniverseIncluded?:boolean|null};
export const TRACK_PRESENTATION=gql`mutation SetTrackArtistPresentation($id:ID!,$included:Boolean!,$expectedUpdatedAt:String!){setTrackArtistPresentation(id:$id,included:$included,expectedUpdatedAt:$expectedUpdatedAt){id artistUniverseIncluded updatedAt}}`;
export const WORLD_PRESENTATION=gql`mutation SetWorldArtistPresentation($id:ID!,$included:Boolean!,$expectedUpdatedAt:String!){setWorldArtistPresentation(id:$id,included:$included,expectedUpdatedAt:$expectedUpdatedAt){id artistUniverseIncluded updatedAt}}`;
export default function ArtistPresentationControl({record,kind='track',onSaved,presentation,onResolve,onRetry}:{presentation?:ArtistPageState;onResolve?:()=>void;onRetry?:()=>unknown;record:ArtistPresentationRecord;kind?:'track'|'world';onSaved?:()=>unknown}){
 const [save,{loading}]=useMutation(kind==='track'?TRACK_PRESENTATION:WORLD_PRESENTATION);
 const [message,setMessage]=useState('');
 useEffect(()=>setMessage(''),[record.id]);
 async function change(){
  if(!record.updatedAt||loading)return;
  const included=record.artistUniverseIncluded===false;
  setMessage('');
  try{await save({variables:{id:record.id,included,expectedUpdatedAt:record.updatedAt}});await onSaved?.();setMessage(included?'Preference saved.':'Removed from Artist Page.');}
  catch{setMessage('Could not confirm the saved presentation. Reload and retry; no publication changes were requested.');}
 }
 return <div className="artist-presentation-control" style={{maxWidth:'100%',overflowWrap:'anywhere'}}>
  <span>{presentation?.label??`Artist Page: ${record.artistUniverseIncluded===false?'Excluded':'Included'}`}</span>{' '}
  <button type="button" style={{minHeight:44,whiteSpace:'normal'}} disabled={loading||!record.updatedAt} aria-label={`${record.artistUniverseIncluded===false?'Include':'Exclude'} ${record.title} ${kind==='world'?'World card':'song'} ${record.artistUniverseIncluded===false?'in':'from'} Artist Universe`} onClick={()=>void change()}>{loading?'Saving…':record.artistUniverseIncluded===false?'Include':'Exclude'}</button>
  {presentation?.reason&&<small style={{display:'block'}}>{presentation.reason} {presentation.retry?<button type="button" onClick={()=>void onRetry?.()}>Retry</button>:presentation.href?<Link href={presentation.href}>Resolve →</Link>:<button type="button" onClick={onResolve}>Review →</button>}</small>}
  {kind==='world'&&<p>{record.visibility!=='public'||!['active','released'].includes(record.status||'')?'Not currently eligible: World must be Public and Active/Released. ':''}World card only. Included songs remain independent; its published World URL stays unchanged.</p>}
  {!record.updatedAt&&<p>Reload to obtain the current version before saving.</p>}
  <span role="status">{message}</span>
 </div>;
}
