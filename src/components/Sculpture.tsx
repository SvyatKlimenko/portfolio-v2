'use client';
import {useEffect,useRef,useState} from 'react';
import type * as Three from 'three';

const names:Record<string,string>={hero:'A website, in pieces',mint:'Banking, in layers',peach:'A studio in motion',lavender:'A connected content system',blue:'Inside the technology'};
export default function Sculpture({kind}:{kind:string}){
 const host=useRef<HTMLDivElement>(null), state=useRef({spread:false,paused:false,turn:0});
 const [ready,setReady]=useState(false),[spread,setSpread]=useState(false),[paused,setPaused]=useState(false);
 useEffect(()=>{state.current.spread=spread;state.current.paused=paused},[spread,paused]);
 useEffect(()=>{
  const el=host.current!;let disposed=false,started=false,cleanup=()=>{};
  const boot=async()=>{
   if(started)return;started=true;
   const T=await import('three');if(disposed)return;
   let renderer:Three.WebGLRenderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{return}
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
   el.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,80);camera.position.z=kind==='hero'?11.8:12.8;
   scene.add(new T.HemisphereLight(0xfffaf2,0x687180,3));const key=new T.DirectionalLight(0xffffff,4);key.position.set(-4,6,8);scene.add(key);const rim=new T.DirectionalLight(0xffc7ac,2);rim.position.set(5,-2,4);scene.add(rim);
   const group=new T.Group();scene.add(group);
   const accent=kind==='mint'?0x789d83:kind==='lavender'?0xa79ac5:kind==='blue'?0x7599ae:0xe79070;
   const mats=[0xf5f1e6,accent,0xadc3c2,0x303b36].map(color=>new T.MeshPhysicalMaterial({color,roughness:.3,metalness:.15,clearcoat:1}));
   const geometries:Three.BufferGeometry[]=[],textures:Three.Texture[]=[],extras:Three.Material[]=[];
   const parts:{mesh:Three.Object3D;pos:Three.Vector3;dir:Three.Vector3}[]=[];
   function part(mesh:Three.Object3D,x:number,y:number,z:number,dx=0,dy=0,dz=.8){mesh.position.set(x,y,z);group.add(mesh);parts.push({mesh,pos:mesh.position.clone(),dir:new T.Vector3(dx,dy,dz)});return mesh}
   function box(w:number,h:number,d:number,m:number,x:number,y:number,z:number,dx=0,dy=0,dz=.8){const s=new T.Shape(),r=Math.min(.12,w/3,h/3),a=-w/2,b=-h/2;s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h);s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,steps:1});g.center();geometries.push(g);return part(new T.Mesh(g,mats[m]),x,y,z,dx,dy,dz)}
   function label(text:string,w:number,h:number,x:number,y:number,z:number,color='#303b36'){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.font='500 100px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,128,960);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});extras.push(mat);const g=new T.PlaneGeometry(w,h);geometries.push(g);const surface=[...parts].sort((a,b)=>a.pos.distanceToSquared(new T.Vector3(x,y,z))-b.pos.distanceToSquared(new T.Vector3(x,y,z)))[0];return part(new T.Mesh(g,mat),x,y,z+.12,surface?.dir.x??0,surface?.dir.y??0,surface?.dir.z??.8)}
   function ring(r:number,t:number,m:number,x:number,y:number,z:number){const g=new T.TorusGeometry(r,t,16,64);geometries.push(g);return part(new T.Mesh(g,mats[m]),x,y,z,.4,.2,1.3)}
   if(kind==='hero'){
    box(3.5,2.7,.18,0,0,0,-.6,0,0,-.7);box(1,2.1,.45,1,-1.1,.12,.15,-.55,0,1);box(1.85,.65,.35,0,.5,.85,.2,.45,.4,.7);box(1.85,1.2,.35,2,.5,-.2,.2,.45,-.25,1);box(3.25,.32,.25,0,0,-1.22,.3,0,-.55,.5);ring(.27,.1,0,-1.1,.35,.5);label('build',1.4,.35,.5,.85,.42);label('with intent',1.5,.3,.5,-.2,.42);
    const g=new T.IcosahedronGeometry(.45,2);geometries.push(g);part(new T.Mesh(g,mats[1]),2,1.65,.5,.5,.5,1.2);ring(.22,.07,2,-2,-1.2,.7);
   }else if(kind==='mint'){
    box(2.05,3.4,.22,3,.7,.15,-.3,.45,.2,-.4);box(1.85,3.1,.06,0,.7,.15,-.12,.45,.2,-.4);label('FIB',1.1,.4,.7,1.3,.0);box(1.5,.9,.1,1,.7,.4,.04,.4,.2,.5);label('Everyday banking',1.35,.25,.7,.4,.12);for(let i=0;i<3;i++)box(1.4,.15,.08,2,.7,-.4-i*.35,.04,0,-.2,.6);
    box(2.7,1.65,.16,1,-.7,-.6,.7,-.6,-.3,1.3);label('First Iraqi Bank',2.25,.32,-.7,-.18,.81,'#ffffff');box(.4,.3,.04,0,-1.5,-.65,.82,-.4,0,1);label('••••  2024',1.4,.24,-.6,-1.1,.81,'#ffffff');
   }else if(kind==='peach'){
    box(3.8,2.65,.2,0,0,0,-.2,0,0,-.5);label('qubstudio',1.6,.35,-.85,.93,-.07);label('Design with impact.',3.2,.5,0,.25,-.06);for(let i=0;i<3;i++){const g=new T.CapsuleGeometry(.28,.65,8,24);geometries.push(g);const mesh=part(new T.Mesh(g,mats[i]),-.6+i*.6,-.65,.4,i*.35-.35,-.3,1+i*.2);mesh.rotation.z=-.5}ring(.32,.12,1,1.8,1.25,.4);
   }else if(kind==='lavender'){
    box(3.6,2.6,.18,0,0,0,-.5,0,0,-.7);box(.65,2.3,.1,3,-1.35,0,-.3,-.3,0,0);label('Content workspace',2.3,.32,.35,.85,-.31);for(let i=0;i<3;i++){box(.7,1.1,.28,i===1?2:1,-.45+i*.85,-.1,.05,(i-1)*.5,-.15,1+i*.25);label(['CMS','API','WEB'][i],.6,.18,-.45+i*.85,-.1,.23)}box(2.4,.25,.16,2,.3,-.95,.05,0,-.5,.6);ring(.28,.09,1,1.9,1.1,.5);
   }else{
    box(3.1,3.1,.18,2,0,0,-.5,0,0,-.6);box(2.15,2.15,.28,3,0,0,-.1,0,0,.4);box(1.8,1.8,.12,0,0,0,.14,0,0,1);label('ambiq',1.4,.42,0,.2,.24);label('LESS POWER',1.3,.19,0,-.35,.24);for(let i=0;i<8;i++)for(const side of [-1,1]){box(.12,.4,.12,0,-1.15+i*.33,side*1.35,-.3,0,side*.3,0);box(.4,.12,.12,0,side*1.35,-1.15+i*.33,-.3,side*.3,0,0)}ring(2.15,.018,1,0,0,-.8);
   }
   let visible=true,frame=0,last=0,amount=0,px=0,py=0,drag=false,prev=0,time=0;const motion=matchMedia('(prefers-reduced-motion: reduce)');
   const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2200000/(w*h))));renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
   const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});io.observe(el);
   const move=(e:PointerEvent)=>{const r=el.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;if(drag){state.current.turn+=(e.clientX-prev)*.008;prev=e.clientX}};
   const down=(e:PointerEvent)=>{if(e.pointerType==='touch')return;drag=true;prev=e.clientX;el.setPointerCapture(e.pointerId)};
   const up=()=>{drag=false};const leave=()=>{if(!drag){px=0;py=0}};
   el.addEventListener('pointermove',move);el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',leave);
   const tick=(now:number)=>{if(disposed)return;frame=requestAnimationFrame(tick);if(!visible||document.hidden||now-last<32)return;const dt=Math.min((now-last)/1000,.05);last=now;if(!state.current.paused&&!motion.matches)time+=dt;
    const moving=!state.current.paused&&!motion.matches;const scroll=kind==='hero'?Math.max(0,Math.min(1,-el.getBoundingClientRect().top/window.innerHeight))*.7:0;
    const target=state.current.spread?1: moving?scroll:0;amount=motion.matches?target:amount+(target-amount)*.07;
    parts.forEach(({mesh,pos,dir})=>mesh.position.copy(pos).addScaledVector(dir,amount));
    const intro=moving?Math.max(0,1-time/1.6):0;
    const ry=-.35+state.current.turn+(moving?px*.65:0),rx=.17+(moving?py*.3:0);
    group.rotation.y+=(ry-group.rotation.y)*(motion.matches?1:.07);group.rotation.x+=(rx-group.rotation.x)*(motion.matches?1:.07);group.rotation.z=-.1+Math.sin(time*.5)*.025;group.position.y=Math.sin(time*.8)*.08-intro*.4;group.scale.setScalar(1-intro*.12);renderer.render(scene,camera)};
   frame=requestAnimationFrame(tick);setReady(true);
   cleanup=()=>{cancelAnimationFrame(frame);ro.disconnect();io.disconnect();el.removeEventListener('pointermove',move);el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('pointerleave',leave);geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());[...mats,...extras].forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove()};
  };
  const lazy=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){lazy.disconnect();boot().catch(()=>setReady(false))}},{rootMargin:'200px'});lazy.observe(el);
  return()=>{disposed=true;lazy.disconnect();cleanup()};
 },[kind]);
 return <div className={`sculpture ${ready?'is-ready':''}`}><div className="sculpture-fallback" aria-hidden="true"><div/><div/><div/></div><div className="sculpture-canvas" ref={host} role="img" aria-label={names[kind]}/><div className="sculpture-title">{names[kind]}<span>{ready?'DRAG TO ROTATE · OR USE CONTROLS':'3D PROJECT STUDY'}</span></div>{ready&&<div className="sculpture-controls"><button aria-pressed={spread} onClick={()=>setSpread(!spread)}>{spread?'Assemble −':'Explore layers +'}</button><button aria-label={`Rotate ${names[kind]}`} onClick={()=>{state.current.turn+=Math.PI/4}}>↻</button><button aria-label={paused?'Resume motion':'Pause motion'} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'▶':'Ⅱ'}</button></div>}</div>
}

