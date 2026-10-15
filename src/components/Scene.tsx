'use client';
import {useEffect,useRef,useState} from 'react';

export default function Scene(){
 const host=useRef<HTMLDivElement>(null); const [active,setActive]=useState(false); const [paused,setPaused]=useState(false); const pause=useRef(false);
 useEffect(()=>{pause.current=paused},[paused]);
 useEffect(()=>{
  const el=host.current!;let disposed=false;let teardown=()=>{};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches)return;
  const boot=async()=>{
   const T=await import('three');if(disposed)return;
   let renderer:InstanceType<typeof T.WebGLRenderer>;
   try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.55;
   el.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
   const scene=new T.Scene();const camera=new T.PerspectiveCamera(35,1,.1,100);camera.position.set(0,0,11.8);
   scene.add(new T.HemisphereLight(0xfffaf1,0x6c6074,3.2));const light=new T.DirectionalLight(0xffffff,5);light.position.set(-3,5,6);scene.add(light);const rim=new T.DirectionalLight(0xf6a99b,2);rim.position.set(4,-2,2);scene.add(rim);
   const assembly=new T.Group();scene.add(assembly);assembly.rotation.set(.25,-.45,-.14);
   const materials=[new T.MeshPhysicalMaterial({color:0xf7f1e6,roughness:.32,metalness:.12,clearcoat:1}),new T.MeshPhysicalMaterial({color:0xec866f,roughness:.35,metalness:.13,clearcoat:.6}),new T.MeshPhysicalMaterial({color:0xabbfc0,roughness:.27,metalness:.22,clearcoat:1}),new T.MeshPhysicalMaterial({color:0xe9b78e,roughness:.38,metalness:.05})];
   const geometries:InstanceType<typeof T.BufferGeometry>[]=[];
   const rounded=(w:number,h:number,d:number)=>{const s=new T.Shape();const r=.16,x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.055,bevelSize:.055,bevelSegments:3,steps:1});g.center();geometries.push(g);return g;};
   const blocks:InstanceType<typeof T.Mesh>[]=[];
   const add=(w:number,h:number,d:number,x:number,y:number,z:number,m:number)=>{const mesh=new T.Mesh(rounded(w,h,d),materials[m]);mesh.position.set(x,y,z);assembly.add(mesh);blocks.push(mesh);return mesh;};
   add(3.25,2.05,.2,0,.15,-.65,0);add(1.1,2.05,.56,-1.13,.35,.25,1);add(1.8,.72,.4,.48,1.03,.28,0);add(1.8,1.05,.4,.48,-.02,.32,2);add(3.25,.48,.45,0,-1.12,.45,0);
   const inner=new T.Mesh(new T.TorusGeometry(.33,.12,18,60),materials[0]);geometries.push(inner.geometry);inner.position.set(-1.13,.55,.7);assembly.add(inner);
   const orb=new T.Mesh(new T.SphereGeometry(.42,28,28),materials[3]);geometries.push(orb.geometry);orb.position.set(2,1.7,.7);assembly.add(orb);
   const pill=new T.Mesh(rounded(.9,.21,.13),materials[1]);pill.position.set(.4,1.03,.6);assembly.add(pill);
   const stripe=new T.Mesh(rounded(1.02,.12,.05),materials[0]);stripe.position.set(.48,.13,.59);assembly.add(stripe);const stripe2=stripe.clone();stripe2.scale.x=.65;stripe2.position.y=-.12;assembly.add(stripe2);
   const positions=blocks.map(b=>b.position.clone());let targetX=0,targetY=0,visible=true,frame=0,last=0;const start=performance.now();
   const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();
   const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting});io.observe(el);
   const move=(e:PointerEvent)=>{const r=el.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5;};const reset=()=>{targetX=0;targetY=0};el.addEventListener('pointermove',move);el.addEventListener('pointerleave',reset);
   const render=(now:number)=>{if(disposed)return;frame=requestAnimationFrame(render);if(!visible||document.hidden||pause.current||motion.matches||now-last<33)return;last=now;const time=(now-start)/1000;assembly.rotation.y+=(-.45+targetX*.25-assembly.rotation.y)*.05;assembly.rotation.x+=(.25+targetY*.15-assembly.rotation.x)*.05;assembly.position.y=Math.sin(time*.65)*.09;const scroll=Math.min(window.scrollY/window.innerHeight,1);blocks.forEach((b,i)=>{b.position.z=positions[i].z+scroll*(i%2?.38:-.25)});orb.position.y=1.7+Math.sin(time*.9)*.12;renderer.render(scene,camera);};renderer.render(scene,camera);setActive(true);frame=requestAnimationFrame(render);
   teardown=()=>{cancelAnimationFrame(frame);ro.disconnect();io.disconnect();el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
  };boot().catch(()=>setActive(false));return()=>{disposed=true;teardown()};
 },[]);
 return <div className="scene-wrap"><div className={`scene-fallback ${active?'hidden':''}`} aria-hidden="true"><div className="fallback-panel"><i/><i/><i/><i/></div><div className="fallback-orb"/></div><div ref={host} className="scene" role="img" aria-label="A sculptural website assembled from coral, ceramic and blue components"/><div className="scene-note"><span className="tiny-cross">+</span> SMALL COMPONENTS.<br/>THOUGHTFUL CONNECTIONS.</div><div className="scene-bottom"><span>FIG. 01 — A WEBSITE, IN PIECES</span>{active&&<button onClick={()=>setPaused(!paused)} aria-label={paused?'Resume 3D animation':'Pause 3D animation'}>{paused?'Play ↗':'Pause Ⅱ'}</button>}</div></div>
}
