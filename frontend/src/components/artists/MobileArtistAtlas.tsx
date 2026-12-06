'use client';
import {useEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import Link from 'next/link';
import {publicArtistScene} from '@/lib/publicArtistScene';
import {fieldView,pinchView,type FieldPoint,type FieldView} from '@/lib/mobileAtlasField';
import {artistArtwork,artistSongState,type ArtistSong,type ArtistUniverse} from '@/lib/publicCreatorUniverse';
import {playerRealm} from '@/lib/playerRealm';

/** Public projection adapter. The parent remains the only selection/queue/audio authority. */
export default function MobileArtistAtlas({artist,songs,selected,playingId,isPlaying,onSelect,onWorld,worldId,focusRequest,universe}:{universe:ReturnType<typeof publicArtistScene>;realmFilter?:string;focusRequest?:{id:string;sequence:number}|null;artist:ArtistUniverse;songs:ArtistSong[];selected?:ArtistSong;playingId?:string;isPlaying:boolean;onSelect:(id:string)=>void;onWorld:(id:string|null)=>void;worldId:string|null}){
 const [view,setView]=useState<FieldView>({x:0,y:0,zoom:.4}),[gesturing,setGesturing]=useState(false),[hint,setHint]=useState(true);
 const layout=useMemo(()=>{const songs=new Map(universe.nodes.map(n=>[n.id,{x:n.position[0]*10,y:-n.position[1]*10}]));const extent=Math.max(160,...[...songs.values()].flatMap(p=>[Math.abs(p.x)+70,Math.abs(p.y)+70]));return {songs,extent};},[universe]);
 const surface=useRef<HTMLDivElement>(null),points=useRef(new Map<number,FieldPoint>()),gesture=useRef<{view:FieldView;mid:FieldPoint;distance:number}|null>(null),suppress=useRef(false);
 const focused=artist.worlds.find(w=>w.id===worldId);
 const overview=()=>fieldView(0,0,Math.max(.08,Math.min(.5,140/layout.extent)),layout.extent);
 function focus(p:FieldPoint,zoom=.85){setView(fieldView(-p.x*zoom,-p.y*zoom,zoom,layout.extent));}
 useEffect(()=>{setView(fieldView(0,0,Math.max(.08,Math.min(.5,130/layout.extent)),layout.extent));},[layout]);
 useEffect(()=>{if(!focusRequest)return;const p=layout.songs.get(focusRequest.id);if(p)setView(fieldView(-p.x*.85,-p.y*.85,.85,layout.extent));},[focusRequest,layout]);
 function coordinate(e:PointerEvent<HTMLDivElement>){const r=e.currentTarget.getBoundingClientRect();return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};}
 function measure(){const p=[...points.current.values()];return {mid:p.length>1?{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}:p[0],distance:p.length>1?Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y):0};}
 function rebase(v:FieldView){const m=measure();gesture.current=m.mid?{view:v,...m}:null;}
 const items=songs.filter(s=>layout.songs.has(s.id)).map(song=>({id:song.id,title:song.title,p:layout.songs.get(song.id)!,color:playerRealm(song.realmId).realmColor,art:artistArtwork(artist,song),song}));
 const shown=items;
 function choose(item:typeof items[number]){onSelect(item.id);}
 return <div className="artist-touch-atlas artist-living-atlas">
 <div className="artist-touch-controls"><button aria-label="Recenter Atlas" onClick={()=>setView(overview())}>Recenter</button><button aria-label="Zoom out Atlas" onClick={()=>setView(v=>pinchView(v,{x:0,y:0},{x:0,y:0},.8,layout.extent))}>−</button><button aria-label="Zoom in Atlas" onClick={()=>setView(v=>pinchView(v,{x:0,y:0},{x:0,y:0},1.25,layout.extent))}>+</button></div>
 <div ref={surface} className="artist-touch-window" data-gesture={gesturing} aria-label="Interactive Artist Atlas" onKeyDownCapture={()=>{suppress.current=false;}} onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button!==0)return;points.current.set(e.pointerId,coordinate(e));rebase(view);suppress.current=false;setGesturing(true);}} onPointerMove={e=>{if(!points.current.has(e.pointerId)||!gesture.current)return;points.current.set(e.pointerId,coordinate(e));const m=measure(),g=gesture.current;if(Math.hypot(m.mid.x-g.mid.x,m.mid.y-g.mid.y)>7||m.distance&&Math.abs(m.distance-g.distance)>7){suppress.current=true;setHint(false);e.currentTarget.setPointerCapture(e.pointerId);setView(g.distance&&m.distance?pinchView(g.view,g.mid,m.mid,m.distance/g.distance,layout.extent):fieldView(g.view.x+m.mid.x-g.mid.x,g.view.y+m.mid.y-g.mid.y,g.view.zoom,layout.extent));}}} onPointerUp={e=>{points.current.delete(e.pointerId);rebase(view);setGesturing(points.current.size>0);}} onPointerCancel={()=>{points.current.clear();gesture.current=null;setGesturing(false);suppress.current=true;}} onClickCapture={e=>{if(suppress.current){e.preventDefault();e.stopPropagation();suppress.current=false;}}}>
 <svg className="artist-field-lines" viewBox="-160 -170 320 340" aria-hidden="true">{shown.map(item=><line key={item.id} x1={(universe.regions.find(r=>r.id===item.song.realmId)?.position[0]??0)*10*view.zoom+view.x} y1={-(universe.regions.find(r=>r.id===item.song.realmId)?.position[1]??0)*10*view.zoom+view.y} x2={item.p.x*view.zoom+view.x} y2={item.p.y*view.zoom+view.y} stroke={item.color} strokeOpacity={.2}/>)}{universe.regions.map(r=><g key={String(r.id)}><line x1={view.x} y1={view.y} x2={r.position[0]*10*view.zoom+view.x} y2={-r.position[1]*10*view.zoom+view.y} stroke={r.color} strokeOpacity={.25}/><circle cx={r.position[0]*10*view.zoom+view.x} cy={-r.position[1]*10*view.zoom+view.y} r={7} fill={r.color}/></g>)}</svg>
 <div className="artist-field-core" style={{transform:`translate(calc(-50% + ${view.x}px),calc(-50% + ${view.y}px))`}}>✦<strong>{artist.name}</strong></div>
 {shown.map(item=><button key={item.id} className="artist-field-node is-song" data-detail={view.zoom>.5||selected?.id===item.id} disabled={!item.song.audioUrl} aria-label={`${item.title} · ${artistSongState(item.song,playingId,isPlaying)}`} aria-pressed={selected?.id===item.id} style={{left:`calc(50% + ${item.p.x*view.zoom+view.x}px)`,top:`calc(50% + ${item.p.y*view.zoom+view.y}px)`,'--node-color':item.color} as CSSProperties} onClick={()=>choose(item)}><span className="artist-field-art" aria-hidden="true" style={item.art?{backgroundImage:`url(${JSON.stringify(item.art)})`}:undefined}>♪</span><strong>{item.title}</strong></button>)}
 </div>
 {focused&&<div className="artist-world-focus"><strong>{focused.title}</strong><Link href={focused.href}>Enter World →</Link><button onClick={()=>onWorld(null)}>All Worlds</button></div>}
 {hint&&<p className="artist-touch-hint">Drag to explore · Pinch to zoom · Tap to listen</p>}
 <details className="artist-field-index"><summary>Find a song · {items.length}</summary><div>{items.map(item=><button key={item.id} onClick={()=>{focus(item.p);}}>{item.title}</button>)}</div></details>
 </div>;
}
