'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {artistFocusFrame} from '@/lib/artistFocusFrame';
import {artistOrbitPolicy} from '@/lib/artistOrbitControls';
import {artistPortraitDistance} from '@/lib/artistAtlasNavigation';
import {createArtistHierarchy,type ArtistAnchorLink} from '@/lib/artistHierarchy';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { livingUniverse } from '@/lib/livingUniverse';
type Universe = ReturnType<typeof livingUniverse>;
type Props = { onFocusUnavailable?:()=>void; focusRequest?: {id:string;sequence:number}|null; mobile?: boolean; zoomRequest?: {sequence:number;factor:number}; universe: Universe; selectedId: string; onSelect: (id: string) => void; onFailure: () => void; reduced: boolean; overview: number; structure?: {label:string}; presentation?: { connectionLabel: string; songStates: Record<string, string>; artistName?: string; artistArtwork?: string | null; unavailableIds?: string[] }; onPath?: (a: string, b: string) => void; onRealm?: (id: number | null) => void };

/** One renderer per mount. Data reconciliation never replaces the camera or controls. */
export default function UniverseScene(props: Props) {
    const host = useRef<HTMLDivElement>(null), current = useRef(props);
    useEffect(() => { current.current = props; });
    useEffect(() => {
        const mounted = host.current; if (!mounted) return; const element: HTMLDivElement = mounted;
        let renderer: THREE.WebGLRenderer;
        try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
        catch { current.current.onFailure(); return; }
        let disposed = false, frame = 0, dirty = true, visible = true, lastFrame = 0;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, current.current.mobile ? 1 : 1.5)); renderer.setClearColor(0x071322, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.setAttribute('aria-label', 'Musical universe. Drag to orbit, scroll to zoom. Song and connection buttons provide keyboard access.');
        element.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const environment = new RoomEnvironment(), generator = new THREE.PMREMGenerator(renderer), environmentMap = generator.fromScene(environment, .04);
        scene.environment = environmentMap.texture; environment.dispose(); generator.dispose();
        const camera = new THREE.PerspectiveCamera(42, 1, .1, 200); camera.position.set(0, 4, 40);
        const inputSurface:HTMLElement=current.current.presentation?element:renderer.domElement;
        const controls = new OrbitControls(camera, inputSurface);
        controls.enableDamping = false; controls.enablePan = false; controls.enableZoom = true;
        controls.minDistance = 9; controls.maxDistance = 110; controls.minPolarAngle = .3; controls.maxPolarAngle = Math.PI - .3;
        Object.assign(controls,artistOrbitPolicy(!!current.current.mobile,current.current.reduced)); controls.screenSpacePanning=true;
        scene.add(new THREE.HemisphereLight(0xdcefff, 0x142644, 3));
        const key = new THREE.DirectionalLight(0xc7e8ff, 5); key.position.set(4, 12, 10); scene.add(key);
        const rim = new THREE.PointLight(0x729cdc, 80, 55); rim.position.set(-9, 4, -8); scene.add(rim);
        const layer = document.createElement('div'); layer.className = 'universe-label-layer'; element.appendChild(layer);
        type Node = { group: THREE.Group; base: THREE.Vector3; target: THREE.Vector3; face: THREE.MeshStandardMaterial; halo: THREE.MeshBasicMaterial; label: HTMLButtonElement; artwork?: string | null; texture: THREE.Texture; source: Universe['nodes'][number] };
        const nodes = new Map<string, Node>();
        // Neutral structural layer; private Intelligence keeps its own data, camera and evidence edges.
        const anchors = new THREE.Group(); scene.add(anchors);
        const hierarchy = (current.current.presentation || current.current.structure) ? createArtistHierarchy(anchors, current.current.structure ? .6 : 1) : null;
        const realmSpheres = new Map<string, THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>>();
        let publicCoreTexture: THREE.Texture | null = null;
        let artistHalo: THREE.Mesh | null = null;
        let artistCore: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> | null = null;
        let artistLabel: HTMLButtonElement | null = null;
        if (current.current.presentation?.artistName || current.current.structure) {
            artistCore = new THREE.Mesh(new THREE.SphereGeometry(current.current.structure ? 3.2 : 2.5, 40, 32), new THREE.MeshStandardMaterial({color:'#b8c6d8',metalness:.75,roughness:.3,emissive:'#243346',emissiveIntensity:.25}));
            anchors.add(artistCore);
            const artwork=current.current.presentation?.artistArtwork;
            if(artwork && /^https:\/\//.test(artwork))new THREE.TextureLoader().load(artwork,texture=>{if(disposed){texture.dispose();return;}publicCoreTexture=texture;texture.colorSpace=THREE.SRGBColorSpace;artistCore!.material.map=texture;artistCore!.material.needsUpdate=true;dirty=true;},undefined,()=>{});
            const halo = new THREE.Mesh(new THREE.TorusGeometry(current.current.structure ? 3.8 : 3.1,.025,8,80),new THREE.MeshBasicMaterial({color:'#b9cde5',transparent:true,opacity:.35}));artistHalo=halo;halo.rotation.x=.8;halo.rotation.y=.3;anchors.add(halo);
            artistLabel=document.createElement('button');artistLabel.type='button';artistLabel.className='universe-artist-label';artistLabel.textContent=(current.current.structure ? 'COSMIC · Your private catalog' : '') || current.current.presentation?.artistName || ''; artistLabel.tabIndex=-1;artistLabel.style.pointerEvents='none';layer.appendChild(artistLabel);
        }
        const regionLabels = new Map<string, HTMLButtonElement>();
        type Path = { edge: Universe['edges'][number]; curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>; hit: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>; spark: THREE.Mesh; label: HTMLButtonElement; lastA: THREE.Vector3; lastB: THREE.Vector3 };
        let paths: Path[] = [], model: Universe | null = null, pathKey = '', lastFocus = '', lastScale = '', lastContext = '', lastQuiet = false, activated = 0;
        let lastFocusCommand=-1;
        let lastMobile=current.current.mobile;
        let lastZoom = current.current.zoomRequest?.sequence, resized = false;
        let lastOverview = current.current.overview, lastPresentation = current.current.presentation;
        let ambientTime = 0, previousTime = 0;
        let transition = false; const destination = camera.position.clone(), target = controls.target.clone();
        const cameras = new Map<string, { position: THREE.Vector3; target: THREE.Vector3 }>();
        const focusOffset = new THREE.Vector3();
        const free = (object: THREE.Object3D) => object.traverse(o => { const mesh = o as THREE.Mesh; mesh.geometry?.dispose(); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose()); });
        const monogram = (title: string) => {
            const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d')!;
            const gradient = ctx.createLinearGradient(0, 0, 256, 256); gradient.addColorStop(0, '#c4cbd2'); gradient.addColorStop(1, '#151b26'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = '#d8ecff66'; for (let r = 35; r < 180; r += 13) { ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke(); }
            ctx.fillStyle = '#f3f6ff'; ctx.font = '500 86px serif'; ctx.textAlign = 'center'; ctx.fillText(title.slice(0, 1).toUpperCase(), 128, 155);
            const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; return texture;
        };
        function reconcile(next: Universe) {
            const regionIds = new Set(next.regions.map(region => String(region.id)));
            for (const [id, label] of regionLabels) if (!regionIds.has(id)) { label.remove(); regionLabels.delete(id); }
            for (const [id, sphere] of realmSpheres) if (!regionIds.has(id)) { anchors.remove(sphere); free(sphere); realmSpheres.delete(id); }
            for (const region of next.regions) {
                if ((current.current.presentation?.artistName || current.current.structure) && !realmSpheres.has(String(region.id))) {
                    const sphere=new THREE.Mesh(new THREE.SphereGeometry(region.id === null ? 1 : current.current.structure ? 2.1 : 1.8,32,24),new THREE.MeshStandardMaterial({color:region.color,metalness:.55,roughness:.33,emissive:region.color,emissiveIntensity:.15}));
                    if (current.current.structure && region.id !== null) {
                        const halo = new THREE.Mesh(new THREE.TorusGeometry(2.65, .025, 8, 64), new THREE.MeshBasicMaterial({color: region.color, transparent: true, opacity: .24}));
                        halo.rotation.x = .65; halo.rotation.y = .25; sphere.add(halo);
                    }
                    sphere.position.fromArray(region.position);sphere.userData.publicRealm=true;sphere.userData.realmId=region.id;anchors.add(sphere);realmSpheres.set(String(region.id),sphere);
                }
                const key = String(region.id); let label = regionLabels.get(key);
                if (!label) { label = document.createElement('button'); label.type = 'button'; label.className = 'universe-region-label'; label.onclick = () => current.current.onRealm?.(region.id); layer.appendChild(label); regionLabels.set(key, label); }
                label.textContent = `${region.name} · ${region.count}`; label.style.borderColor = region.color;
            }
            const ids = new Set(next.nodes.map(n => n.id));
            for (const [id, n] of nodes) if (!ids.has(id)) { scene.remove(n.group); free(n.group); n.texture.dispose(); n.label.remove(); nodes.delete(id); }
            for (const source of next.nodes) {
                let n = nodes.get(source.id);
                if (!n) {
                    const group = new THREE.Group(); group.position.fromArray(source.position); scene.add(group);
                    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, .2, 48), new THREE.MeshStandardMaterial({ color: 0xa4b7c8, metalness: .85, roughness: .26 })); shell.rotation.x = Math.PI / 2; group.add(shell);
                    const texture = monogram(source.title), face = new THREE.MeshStandardMaterial({ map: texture, roughness: .48, metalness: .15, emissive: new THREE.Color(source.color), emissiveIntensity: .08 });
                    const sleeve = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.52), face); sleeve.position.z = .12; group.add(sleeve);
                    const halo = new THREE.MeshBasicMaterial({ color: source.color, transparent: true, opacity: .6 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, .025, 6, 64), halo); ring.position.z = .11; group.add(ring);
                    group.userData.trackId = ring.userData.trackId = shell.userData.trackId = sleeve.userData.trackId = source.id;
                    const hit=new THREE.Mesh(new THREE.SphereGeometry(1.26,16,12),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));hit.userData.trackId=source.id;group.add(hit);
                    const label = document.createElement('button'); label.type = 'button'; label.className = 'universe-song-label'; label.onclick = () => activateSong(source.id); layer.appendChild(label);
                    n = { group, base: new THREE.Vector3(...source.position), target: new THREE.Vector3(...source.position), face, halo, label, texture, source }; nodes.set(source.id, n);
                }
                n.source = source; n.base.fromArray(source.position); n.label.textContent = source.title; n.label.title = `${source.title} · ${source.realmName}`; n.label.style.borderColor = source.color; n.halo.color.set(source.color); n.face.emissive.set(source.color);
                if (n.artwork !== source.artwork) {
                    n.artwork = source.artwork;
                    if (source.artwork && (/^https?:\/\//.test(source.artwork) || /^\/(?!\/)/.test(source.artwork))) {
                        const owner = n, requested = source.artwork;
                        new THREE.TextureLoader().load(requested, texture => { if (disposed || nodes.get(source.id) !== owner || owner.artwork !== requested) { texture.dispose(); return; } texture.colorSpace = THREE.SRGBColorSpace; owner.texture.dispose(); owner.texture = texture; owner.face.map = texture; owner.face.needsUpdate = true; dirty = true; }, undefined, () => {});
                    } else {
                        n.texture.dispose(); n.texture = monogram(source.title); n.face.map = n.texture; n.face.needsUpdate = true;
                    }
                }
            }
            if(hierarchy && artistCore){
                const structural:ArtistAnchorLink[]=[];
                for(const region of next.regions){
                    const sphere=realmSpheres.get(String(region.id));if(!sphere)continue;
                    if(region.id!==null)structural.push({id:`realm:${region.id}`,kind:'realm',realmId:region.id,from:artistCore.position,to:sphere.position,color:region.color});
                }
                for(const [id,node] of nodes){const realmId=node.source.realmId??null,sphere=realmSpheres.get(String(realmId));if(sphere)structural.push({id:`song:${id}`,kind:'song',realmId,songId:id,from:sphere.position,to:node.group.position,color:node.source.color});}
                hierarchy.reconcile(structural);
            }
            const signature = JSON.stringify(next.edges.map(e => [e.a, e.b, e.kind, e.strong]));
            if (signature !== pathKey) {
                paths.forEach(p => { scene.remove(p.mesh, p.hit, p.spark); free(p.mesh); free(p.hit); free(p.spark); p.label.remove(); }); pathKey = signature;
                paths = next.edges.map(edge => {
                    const a = nodes.get(edge.a)!.group.position.clone(), b = nodes.get(edge.b)!.group.position.clone();
                    const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, 2, 0)), b);
                    const material = new THREE.MeshBasicMaterial({ color: edge.kind === 'authored' ? '#ffffff' : nodes.get(edge.a)!.source.color, transparent: true, opacity: .5, depthWrite: false });
                    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, .03, 5, false), material);
                    const hit = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.userData.path = [edge.a, edge.b];
                    const spark = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#e8f7ff' }));
                    const label = document.createElement('button'); label.type = 'button'; label.className = 'universe-path-label';
                    if (current.current.presentation) { label.tabIndex = -1; label.setAttribute('aria-hidden', 'true'); }
                    label.textContent = current.current.presentation?.connectionLabel ?? (edge.kind === 'authored' ? 'Your Path' : edge.strong ? 'Shared signals' : 'Tentative signals');
                    label.setAttribute('aria-label', `${label.textContent}: ${nodes.get(edge.a)!.source.title} to ${nodes.get(edge.b)!.source.title}`); label.onclick = () => current.current.onPath?.(edge.a, edge.b); layer.appendChild(label); scene.add(mesh, hit, spark);
                    return { edge, curve, mesh, hit, spark, label, lastA: new THREE.Vector3(Infinity, 0, 0), lastB: new THREE.Vector3(Infinity, 0, 0) };
                });
            }
            model = next; dirty = true;
        }
        function frameView() {
            const bounds = new THREE.Box3(); const view = current.current.universe;
            const members = [...nodes.values()].filter(n => view.scale !== 'realm' || (n.source.realmId ?? null) === (view.realmId ?? null));
            members.forEach(n => bounds.expandByPoint(n.base));
            if ((current.current.presentation || current.current.structure) && view.scale === 'universe') { bounds.expandByPoint(new THREE.Vector3()); view.regions.forEach(region=>bounds.expandByPoint(new THREE.Vector3(...region.position))); }
            const region = view.regions.find(r => r.id === (view.realmId ?? null));
            const center = current.current.presentation && view.scale === 'realm' && region ? new THREE.Vector3(...region.position) : members.length ? bounds.getCenter(new THREE.Vector3()) : view.scale === 'realm' && region ? new THREE.Vector3(...region.position) : new THREE.Vector3();
            const size = members.length ? bounds.getSize(new THREE.Vector3()) : new THREE.Vector3(12, 8, 8);
            const distance = current.current.mobile ? artistPortraitDistance(size.x,size.y,size.z,camera.aspect) : Math.min(100, Math.max(20, Math.max(size.y + 7, (size.x + 7) / Math.max(.2, camera.aspect)) / .7 + size.z / 2));
            if(current.current.mobile){controls.maxDistance=Math.max(110,distance*1.5);camera.far=Math.max(200,distance*3);camera.updateProjectionMatrix();}
            return { position: center.clone().add(new THREE.Vector3(0, current.current.mobile?0:3, distance)), target: center };
        }
        const resize = () => { const { width, height } = element.getBoundingClientRect(); renderer.setSize(width, height); camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); resized = true; dirty = true; };
        const observer = new ResizeObserver(resize); observer.observe(element); resize();
        const intersection = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; dirty = true; }); intersection.observe(element);
        const userMove = () => { transition = false; dirty = true; };
        controls.addEventListener('start', userMove); controls.addEventListener('change', () => { dirty = true; });
        const ray = new THREE.Raycaster(); ray.params.Line = { threshold: .45 }; const pointer = new THREE.Vector2(); let down = [0, 0]; const pointers=new Set<number>(); let dragged=false;
        let lastActivation={id:'',time:-Infinity};
        function activateSong(id:string){const time=performance.now();if(!nodes.has(id)||current.current.presentation?.unavailableIds?.includes(id))return;if(lastActivation.id===id&&time-lastActivation.time<300)return;lastActivation={id,time};current.current.onSelect(id);}
        let beganOnControl=false, inertiaUntil=0;
        const pointerDown = (e: PointerEvent) => { pointers.add(e.pointerId);if(pointers.size===1){down=[e.clientX,e.clientY];dragged=performance.now()<inertiaUntil;beganOnControl=e.target instanceof Element&&!!e.target.closest('button,a,input');}else dragged=true; };
        const pointerUp = (e: PointerEvent) => {
            if(dragged)inertiaUntil=performance.now()+180;const known=pointers.has(e.pointerId);pointers.delete(e.pointerId); if(!known||dragged||beganOnControl)return;
            if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
            const rect = renderer.domElement.getBoundingClientRect(); pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1); camera.updateMatrixWorld(); scene.updateMatrixWorld(true); ray.setFromCamera(pointer, camera);
            // Nearest opaque identity wins, including non-song foreground anchors.
            const hit=ray.intersectObjects(([...nodes.values()].map(n=>n.group) as THREE.Object3D[]).concat([...realmSpheres.values()],artistCore?[artistCore]:[]),true)[0];
            if(hit){const id=hit.object.userData.trackId;if(id){activateSong(id);return;}if(hit.object.userData.realmId!==undefined){current.current.onRealm?.(hit.object.userData.realmId);return;}return;}
            const path = ray.intersectObjects(paths.map(p => p.hit))[0]; if (path) current.current.onPath?.(...path.object.userData.path as [string, string]);
        };
        const pointerMove=(e:PointerEvent)=>{if(pointers.has(e.pointerId)&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)dragged=true;};
        const suppressDragClick=(e:MouseEvent)=>{if(dragged&&e.detail!==0){e.preventDefault();e.stopPropagation();}};inputSurface.addEventListener('click',suppressDragClick,true);
        const pointerCancel=()=>{pointers.clear();dragged=true;};
        inputSurface.addEventListener('pointermove',pointerMove);inputSurface.addEventListener('pointercancel',pointerCancel);
        const lost = (e: Event) => { e.preventDefault(); current.current.onFailure(); };
        inputSurface.addEventListener('pointerdown', pointerDown); inputSurface.addEventListener('pointerup', pointerUp); renderer.domElement.addEventListener('webglcontextlost', lost);
        function draw(time: number) {
            if (disposed) return; frame = requestAnimationFrame(draw); if (!visible || document.hidden || time - lastFrame < 32) return; lastFrame = time;
            const { universe, selectedId, reduced: reducedMotion } = current.current;
            const reduced=reducedMotion||!!current.current.mobile; // No idle mobile animation.
            Object.assign(controls,artistOrbitPolicy(!!current.current.mobile,reducedMotion));
            if (lastPresentation !== current.current.presentation) { dirty = true; lastPresentation = current.current.presentation; }
            if (model !== universe) reconcile(universe);
            const mobileChanged=lastMobile!==current.current.mobile;lastMobile=current.current.mobile;if(mobileChanged){renderer.setPixelRatio(Math.min(window.devicePixelRatio,lastMobile?1:1.5));resize();}
            const reframe = mobileChanged || lastOverview !== current.current.overview || (resized && !!current.current.mobile); resized=false; lastOverview = current.current.overview;
            const focused = universe.scale === 'song', focusKey = focused ? selectedId : '';
            if (reframe || focusKey !== lastFocus || universe.scale !== lastScale || universe.contextKey !== lastContext) {
                if (lastScale && lastScale !== 'song') cameras.set(lastContext, { position: camera.position.clone(), target: controls.target.clone() });
                // Public Realm navigation always targets its stable identity, never an interrupted cached transition.
                const saved = reframe || current.current.presentation ? frameView() : cameras.get(universe.contextKey) ?? frameView();
                if (focused) {
                    const base = nodes.get(selectedId)?.base ?? saved.target;
                    focusOffset.copy(camera.position).sub(controls.target).normalize().multiplyScalar(4); focusOffset.y += .8;
                    target.copy(base).add(focusOffset).lerp(saved.target, .22);
                    destination.copy(target).add(camera.position.clone().sub(controls.target).normalize().multiplyScalar(25));
                } else { target.copy(saved.target); destination.copy(saved.position); }
                if(current.current.mobile){controls.enableDamping=false;controls.update();controls.enableDamping=!reducedMotion;}
                transition = true; activated = time; dirty = true; lastFocus = focusKey; lastScale = universe.scale; lastContext = universe.contextKey;
            }
            const command=current.current.focusRequest;
            if(command&&command.sequence!==lastFocusCommand){
                const node=nodes.get(command.id);
                if(!node){lastFocusCommand=command.sequence;current.current.onFocusUnavailable?.();}
                if(node){
                    lastFocusCommand=command.sequence;
                    // Flush residual OrbitControls deltas before taking camera ownership.
                    controls.enableDamping=false;controls.update();
                    const framing=artistFocusFrame(node.group.position,camera.position,controls.target,camera.aspect);
                    target.copy(framing.target);destination.copy(framing.position);
                    transition=true;dirty=true;activated=time;
                }
            }
            if(lastZoom!==current.current.zoomRequest?.sequence){lastZoom=current.current.zoomRequest?.sequence;const offset=camera.position.clone().sub(controls.target);offset.setLength(Math.max(controls.minDistance,Math.min(controls.maxDistance,offset.length()*(current.current.zoomRequest?.factor??1))));camera.position.copy(controls.target).add(offset);transition=false;dirty=true;}
            if(current.current.mobile && !transition && controls.update())dirty=true;
            if (reduced && !dirty && reduced === lastQuiet && !transition) return;
            lastQuiet = reduced; dirty = false;
            if (transition) { camera.position.lerp(destination, reducedMotion ? 1 : .09); controls.target.lerp(target, reducedMotion ? 1 : .09); if (camera.position.distanceTo(destination) < .03 && controls.target.distanceTo(target)<.03) {camera.position.copy(destination);controls.target.copy(target);transition = false;} }
            if(!current.current.mobile||transition)controls.update();
            // Bounded core/halo motion leaves song targets and shared-World curves stable.
            const elapsed=previousTime?Math.min(time-previousTime,64):0;previousTime=time;
            if(!reduced)ambientTime+=elapsed;
            if(artistCore){artistCore.rotation.y=ambientTime*.000035;artistCore.position.y=Math.sin(ambientTime*.00045)*.22;if(artistHalo){artistHalo.rotation.z=ambientTime*.00009;artistHalo.rotation.x=.8+Math.sin(ambientTime*.0003)*.18;}artistCore.material.emissiveIntensity=.2;}
            if(artistLabel)placeArtistLabel();
            function placeArtistLabel(){const point=new THREE.Vector3(0,(current.current.structure ? -4.4 : -3.5)+(artistCore?.position.y??0),0).project(camera);artistLabel!.style.transform=`translate(-50%,-50%) translate(${(point.x*.5+.5)*element.clientWidth}px,${(-point.y*.5+.5)*element.clientHeight}px)`;artistLabel!.style.visibility=point.z>1?'hidden':'visible';}
            const related = new Set(universe.focusIds);
            nodes.forEach((n, id) => {
                const active = (focused || Boolean(current.current.presentation) || Boolean(current.current.structure)) && id === selectedId, near = related.has(id), wide = universe.scale === 'universe';
                n.target.copy(n.base); if (active) n.target.add(focusOffset);
                n.group.position.lerp(n.target, reduced ? 1 : .12); n.group.lookAt(camera.position);
                n.group.scale.lerp(new THREE.Vector3().setScalar(active ? (current.current.presentation ? 1.25 : current.current.structure ? 1.35 : 1.7) : 1), reduced ? 1 : .12);
                n.halo.opacity = active ? 1 : wide || near ? .65 : .12; n.face.emissiveIntensity = active ? .35 : wide || near ? .13 : .015;
                const state = current.current.presentation?.songStates[id];
                if (state) { n.label.textContent = n.source.title; n.label.disabled = current.current.presentation?.unavailableIds?.includes(id) ?? false; n.label.setAttribute('aria-label', `${n.source.title} · ${state}`); n.label.dataset.playback = state; n.face.emissiveIntensity=state==='Playing'?(reduced?.3:.3+Math.sin(time*.0018)*.06):state==='Paused'?.16:.08; }
                n.label.style.opacity = wide || near ? '1' : '.25'; n.label.dataset.selected = String(active); n.label.setAttribute('aria-pressed', String(active));
            });
            if(hierarchy){
                const playingId=current.current.structure ? selectedId : universe.nodes.find(node=>current.current.presentation?.songStates[node.id]==='Playing')?.id;
                const realmFocus=universe.scale==='realm'?(universe.realmId??null):undefined;
                hierarchy.update(realmFocus,playingId);
                for(const [id,sphere] of realmSpheres){const highlighted=realmFocus===undefined||id===String(realmFocus);sphere.material.emissiveIntensity=highlighted?.18:.025; sphere.material.color.set(universe.regions.find(region=>String(region.id)===id)?.color??'#889099').multiplyScalar(highlighted?1:.45);}
            }
            let sparks = 0;
            paths.forEach(p => {
                const a = nodes.get(p.edge.a)!.group.position, b = nodes.get(p.edge.b)!.group.position;
                if (p.lastA.distanceToSquared(a) > .0001 || p.lastB.distanceToSquared(b) > .0001) {
                    p.curve.v0.copy(a); p.curve.v2.copy(b); p.curve.v1.copy(a).lerp(b, .5); p.curve.v1.y += Math.min(3, a.distanceTo(b) * .2) + .5; p.curve.updateArcLengths();
                    p.mesh.geometry.dispose(); p.mesh.geometry = new THREE.TubeGeometry(p.curve, 32, current.current.presentation ? .018 : p.edge.kind === 'authored' ? .085 : p.edge.strong ? .065 : .03, 5, false);
                    p.hit.geometry.dispose(); p.hit.geometry = new THREE.BufferGeometry().setFromPoints(p.curve.getPoints(32)); p.lastA.copy(a); p.lastB.copy(b);
                }
                const active = focused ? p.edge.a === selectedId || p.edge.b === selectedId : universe.scale === 'realm' ? related.has(p.edge.a) || related.has(p.edge.b) : true;
                p.mesh.material.opacity = current.current.presentation ? (active ? .26 : .04) : !active ? .06 : p.edge.kind === 'authored' ? .95 : p.edge.strong ? .8 : .38;
                p.spark.visible = active && sparks++ < 2 && !reduced && time - activated < 5000 && (!current.current.presentation || current.current.presentation.songStates[selectedId]==='Playing');
                if (p.spark.visible) p.spark.position.copy(p.curve.getPoint(((time - activated) * .00015) % 1));
            });
            // Place focused labels first; hide colliding secondary labels, never the keyboard search alternative.
            const occupied: { x: number; y: number; w: number; h: number }[] = [];
            if(artistCore){const center=new THREE.Vector3(0,-1,0).project(camera);occupied.push({x:(center.x*.5+.5)*element.clientWidth,y:(-center.y*.5+.5)*element.clientHeight,w:160,h:130});}
            const place = (label: HTMLElement, position: THREE.Vector3, important = false) => {
                const p = position.clone().project(camera), x = (p.x * .5 + .5) * element.clientWidth, y = (-p.y * .5 + .5) * element.clientHeight;
                const w = label.offsetWidth || 110, h = label.offsetHeight || 28;
                const outside = p.z > 1 || p.z < -1 || Math.abs(p.x) > .96 || Math.abs(p.y) > .94;
                const overlap = !important && occupied.some(r => Math.abs(r.x - x) < (r.w + w) / 2 + 6 && Math.abs(r.y - y) < (r.h + h) / 2 + 5);
                label.style.visibility = outside || overlap ? 'hidden' : 'visible'; label.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
                if (!outside && !overlap) occupied.push({ x, y, w, h });
                return !outside && !overlap;
            };
            for (const region of universe.regions) {
                const label = regionLabels.get(String(region.id))!;
                const location = new THREE.Vector3(...region.position); location.y += region.spread[1] + 2;
                for (const offset of [0, 3, -3, 6]) if (place(label, location.clone().add(new THREE.Vector3(0, offset, 0)))) break;
            }
            let labelCount = 0;
            [...nodes.entries()].sort(([a, n], [b, m]) => Number(b === selectedId) - Number(a === selectedId) || Number(related.has(b)) - Number(related.has(a)) || n.group.position.distanceToSquared(camera.position) - m.group.position.distanceToSquared(camera.position)).forEach(([id, n]) => {
                const active = (focused || Boolean(current.current.presentation) || Boolean(current.current.structure)) && id === selectedId;
                const relevant = universe.scale === 'universe' || related.has(id);
                const distance = camera.position.distanceTo(n.group.position);
                if (!active && (!relevant || labelCount >= 18 || distance > 65)) { n.label.style.visibility = 'hidden'; return; }
                const below = new THREE.Vector3(0, -(active ? 2.5 : 1.5), 0).applyQuaternion(camera.quaternion);
                if (place(n.label, n.group.position.clone().add(below), active)) labelCount++;
            });
            // Connection labels must not cover the musical objects themselves.
            nodes.forEach(n => {
                const center = n.group.position.clone().project(camera);
                const edge = n.group.position.clone().add(new THREE.Vector3(1.25 * n.group.scale.x, 0, 0).applyQuaternion(camera.quaternion)).project(camera);
                const diameter = Math.abs(edge.x - center.x) * element.clientWidth;
                occupied.push({ x: (center.x * .5 + .5) * element.clientWidth, y: (-center.y * .5 + .5) * element.clientHeight, w: diameter, h: diameter });
            });
            paths.forEach(p => { for (const t of [.5, .35, .65]) if (place(p.label, p.curve.getPoint(t))) break; });
            try { renderer.render(scene, camera); } catch { current.current.onFailure(); }
        }
        frame = requestAnimationFrame(draw);
        return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect(); controls.dispose();inputSurface.removeEventListener('click',suppressDragClick,true); inputSurface.removeEventListener('pointermove',pointerMove);inputSurface.removeEventListener('pointercancel',pointerCancel); inputSurface.removeEventListener('pointerdown', pointerDown); inputSurface.removeEventListener('pointerup', pointerUp); renderer.domElement.removeEventListener('webglcontextlost', lost); free(scene); nodes.forEach(n => n.texture.dispose()); publicCoreTexture?.dispose(); environmentMap.dispose(); renderer.dispose(); renderer.domElement.remove(); layer.remove(); };
    }, []);
    return <div ref={host} className="universe-canvas" />;
}
