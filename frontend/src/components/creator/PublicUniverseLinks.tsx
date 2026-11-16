'use client';
import Link from 'next/link';
import {useState} from 'react';
/** href is supplied by the server's public-profile + eligible-owner check. */
export default function PublicUniverseLinks({href,copy=false}:{href?:string|null;copy?:boolean}){
 const [message,setMessage]=useState(''),[manual,setManual]=useState('');
 if(!href||!/^\/artists\/[a-f\d]{24}$/i.test(href))return null;
 async function copyLink(){const url=new URL(href!,window.location.origin).href;try{await navigator.clipboard.writeText(url);setMessage('Public link copied.');setManual('');}catch{setMessage('Select and copy your public link:');setManual(url);}}
 return <div className="public-universe-links"><Link href={href}>View Public Universe ↗</Link>{copy&&<button type="button" onClick={()=>void copyLink()}>Copy Public Link</button>}<span role="status">{message}</span>{manual&&<input aria-label="Public Universe link" readOnly value={manual} onFocus={e=>e.currentTarget.select()}/>}</div>;
}
