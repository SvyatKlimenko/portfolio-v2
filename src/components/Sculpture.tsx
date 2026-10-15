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
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,80);camera.position.z=kind==='hero'?10.8:10.4;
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
   function screen(w:number,h:number,x:number,y:number,z:number,theme:string,dx=0,dy=0,dz=.8){
    const c=document.createElement('canvas');c.width=1200;c.height=800;const a=c.getContext('2d')!;
    const dark=theme==='code';a.fillStyle=dark?'#253b37':'#faf8f0';a.fillRect(0,0,1200,800);
    const rect=(x:number,y:number,w:number,h:number,color:string,r=15)=>{a.fillStyle=color;a.beginPath();a.roundRect(x,y,w,h,r);a.fill()};
    const text=(t:string,x:number,y:number,size:number,color=dark?'#e5eee5':'#303b36')=>{a.fillStyle=color;a.font=`500 ${size}px Arial`;a.fillText(t,x,y)};
    rect(0,0,1200,75,dark?'#304a43':'#e9e9df',0);['#e69b83','#d6c28e','#97b5a2'].forEach((v,i)=>rect(26+i*30,28,14,14,v,7));text(theme==='code'?'components / experience.tsx':theme==='bank'?'FIB / Everyday banking':theme==='cms'?'Workspace / Content systems':theme==='studio'?'qubstudio / Digital experiences':'sviat.studio / Selected experiments',170,48,22);
    if(dark){['const experience = {','  design: "thoughtful",','  content: connected,','  components: reusable,','  performance: essential','};','','export default function Build() {','  return <SomethingGood />','}'].forEach((s,i)=>{text(String(i+1).padStart(2,'0'),35,140+i*58,22,'#718f83');text(s,95,140+i*58,31,i%3===0?'#efb399':'#bcd5c9')})}
    else if(theme==='bank'){text('Good morning.',65,150,30);text('Your everyday, simplified.',65,225,55);rect(65,280,1070,220,'#80a28b');text('TOTAL BALANCE',100,330,22,'#f8faf3');text('12,480.00',100,415,76,'#ffffff');['Send','Receive','Cards'].forEach((t,i)=>{rect(65+i*365,540,335,95,'#e2e9df');text(t,100+i*365,599,30)});text('Recent activity',65,700,28);rect(65,740,850,8,'#d7e0d4')}
    else if(theme==='cms'){rect(25,100,200,665,'#e7e5ef');['Overview','Collections','Media','Languages','Settings'].forEach((t,i)=>text(t,50,155+i*72,23));text('Content, connected.',275,175,55);['CMS','API','WEB'].forEach((t,i)=>{rect(275+i*290,245,265,330,['#d5c5df','#eab69e','#bacfc5'][i]);text(t,305+i*290,310,30);for(let j=0;j<4;j++)rect(305+i*290,365+j*38,180-j*20,10,'#ffffff88')});text('One system. Every touchpoint.',275,660,30);rect(275,700,810,20,'#d7e1d6')}
    else {text(theme==='studio'?'Ideas into':'Thoughtfully',65,205,80);text(theme==='studio'?'experiences.':'built experiences.',65,300,80);text('DESIGN / DEVELOPMENT / ALL THE DETAILS',65,365,20);rect(65,410,295,70,'#303b36',35);text('Explore the work  ↗',95,455,25,'#ffffff');for(let i=0;i<3;i++){rect(65+i*365,540,335,205,['#e9b298','#bed0c3','#c8c5dc'][i]);for(let j=0;j<5;j++)rect(90+i*365+j*47,690-j*23,30,30+j*23,'#ffffff88',6)}}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);const mat=new T.MeshBasicMaterial({map:tex});extras.push(mat);const geo=new T.PlaneGeometry(w,h);geometries.push(geo);return part(new T.Mesh(geo,mat),x,y,z,dx,dy,dz);
   }
   if(kind==='hero'){
    box(4.25,2.95,.25,3,0,.1,-.35,0,0,-.8);box(4.13,2.83,.1,0,0,.1,-.17,0,0,-.8);screen(3.98,2.65,0,.1,-.07,'hero',0,0,-.8);
    box(1.65,2.25,.2,3,-1.75,-.55,.7,-.65,-.2,1.1);screen(1.5,2.05,-1.75,-.55,.91,'code',-.65,-.2,1.1);
    box(1.7,1.1,.2,0,1.65,-.9,.75,.65,-.3,1.3);label('PERFORMANCE',1.3,.14,1.65,-.6,.88);label('Built to feel fast.',1.35,.2,1.65,-.9,.88);for(let i=0;i<8;i++)box(.09,.12+i*.025,.06,i>5?1:2,1.12+i*.15,-1.19+i*.01,.92,.65,-.3,1.3);
    const knot=new T.TorusKnotGeometry(.37,.12,120,16);geometries.push(knot);part(new T.Mesh(knot,mats[1]),1.8,1.65,.45,.5,.5,1.3);ring(.38,.07,2,-1.9,1.6,.3);
    box(2.6,.3,.2,0,.1,-1.65,-.15,0,-.6,.2);label('WORDPRESS  ×  REACT',2.1,.13,.1,-1.65,-.02);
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
   if(kind==='mint'){screen(1.7,2.85,.7,.15,.3,'bank',.45,.2,-.4);for(let i=0;i<6;i++)box(.04,.22,.025,3,-1.65+i*.065,-.65,.89,-.6,-.3,1.3);ring(.12,.016,0,.25,-.58,.85);ring(.17,.016,0,.25,-.58,.85);box(.45,.055,.03,3,.7,1.66,.35,.45,.2,-.4)}
   if(kind==='peach'){screen(3.6,2.4,0,0,.12,'studio',0,0,-.5);box(1.25,1.65,.14,3,-1.7,-.65,.65,-.5,-.3,1.2);screen(1.12,1.5,-1.7,-.65,.83,'studio',-.5,-.3,1.2);label('PIXEL / PERFECT',1.4,.18,.65,-1.52,.4);}
   if(kind==='lavender'){screen(3.4,2.4,0,0,.43,'cms',0,0,-.7);box(1.3,.8,.15,0,1.3,-1,.8,.5,-.4,1.2);label('PUBLISHED',1,.17,1.3,-.8,.91);for(let i=0;i<5;i++)box(.12,.12+i*.06,.04,2,.9+i*.2,-1.1,.92,.5,-.4,1.2)}
   if(kind==='blue'){for(let i=0;i<6;i++){const offset=-1.3+i*.5;box(.025,.48,.015,0,offset,1.45,-.35);box(.48,.025,.015,0,1.45,offset,-.35);for(const sign of [-1,1]){box(.15,.07,.08,3,sign*1.36,offset,-.28);box(.07,.15,.08,3,offset,sign*1.36,-.28)}}for(let i=0;i<4;i++){const x=i%2?1.4:-1.4,y=i<2?1.4:-1.4;ring(.07,.025,0,x,y,-.32)}label('APOLLO / ULTRA LOW POWER',1.7,.1,0,-.65,.25);}
   // Fine engineering details and orbital paths unify the five studies.
   const orbit=new T.Group();scene.add(orbit);const orbitMaterial=new T.MeshBasicMaterial({color:accent,transparent:true,opacity:.23});extras.push(orbitMaterial);
   for(let i=0;i<2;i++){const geo=new T.TorusGeometry(kind==='hero'?2.8:2.2,.008,6,100);geometries.push(geo);const mesh=new T.Mesh(geo,orbitMaterial);mesh.rotation.set(.4+i*.8,.5,-.3);orbit.add(mesh)}
   const dustGeo=new T.SphereGeometry(.035,8,8);geometries.push(dustGeo);for(let i=0;i<14;i++){const mesh=new T.Mesh(dustGeo,mats[i%3]);const angle=i*2.399;mesh.position.set(Math.cos(angle)*2.6,Math.sin(angle)*2.1,Math.sin(i)*.6);orbit.add(mesh)}
   let visible=true,frame=0,last=0,amount=0,px=0,py=0,drag=false,prev=0,time=0,dirty=true,previousTurn=state.current.turn,previousSpread=state.current.spread,previousReduced=false;const motion=matchMedia('(prefers-reduced-motion: reduce)');
   const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;dirty=true;renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2800000/(w*h))));renderer.setSize(w,h);camera.aspect=w/h;camera.position.z=Math.max(kind==='hero'?10.8:9.1,(kind==='hero'?9.8:8.2)/camera.aspect);camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
   const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});io.observe(el);
   const move=(e:PointerEvent)=>{const r=el.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;if(drag){state.current.turn+=(e.clientX-prev)*.008;prev=e.clientX}};
   const down=(e:PointerEvent)=>{if(e.pointerType==='touch'||e.button!==0)return;drag=true;prev=e.clientX;el.setPointerCapture(e.pointerId)};
   const up=()=>{drag=false};const leave=()=>{if(!drag){px=0;py=0}};
   el.addEventListener('pointermove',move);el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);el.addEventListener('pointerleave',leave);
   const tick=(now:number)=>{if(disposed)return;frame=requestAnimationFrame(tick);if(!visible||document.hidden||now-last<32)return;const dt=Math.min((now-last)/1000,.05);last=now;
    const turnChanged=state.current.turn!==previousTurn,spreadChanged=state.current.spread!==previousSpread;
    if(motion.matches!==previousReduced)dirty=true;
    previousReduced=motion.matches;
    if(state.current.paused){
     if(turnChanged)group.rotation.y+=state.current.turn-previousTurn;
     if(spreadChanged){amount=state.current.spread?1:0;parts.forEach(({mesh,pos,dir})=>mesh.position.copy(pos).addScaledVector(dir,amount))}
     if(dirty||turnChanged||spreadChanged)renderer.render(scene,camera);
     previousTurn=state.current.turn;previousSpread=state.current.spread;dirty=false;return;
    }
    if(motion.matches&&!dirty&&!turnChanged&&!spreadChanged)return;
    previousTurn=state.current.turn;previousSpread=state.current.spread;dirty=false;
    if(!motion.matches)time+=dt;
    const moving=!state.current.paused&&!motion.matches;const bounds=el.getBoundingClientRect();const progress=Math.max(0,Math.min(1,(window.innerHeight-bounds.top)/(window.innerHeight+bounds.height)));const scroll=kind==='hero'?Math.max(0,Math.min(1,-bounds.top/window.innerHeight))*1.8:Math.max(0,.45-progress)*1.8;
    const target=state.current.spread?1: moving?scroll:0;amount=motion.matches?target:amount+(target-amount)*.07;
    parts.forEach(({mesh,pos,dir})=>mesh.position.copy(pos).addScaledVector(dir,amount));
    const intro=moving?Math.max(0,1-time/1.6):0;
    const ry=-.32+state.current.turn+(moving?px*.55+scroll*.45+intro*.6:0),rx=.12+(moving?py*.25+scroll*.2:0);
    group.rotation.y+=(ry-group.rotation.y)*(motion.matches?1:.065);group.rotation.x+=(rx-group.rotation.x)*(motion.matches?1:.065);group.rotation.z=-.09+Math.sin(time*.5)*.025;group.position.y=Math.sin(time*.8)*.08-intro*.45;group.scale.setScalar(1-intro*.18);orbit.rotation.z=time*.055;orbit.rotation.y=Math.sin(time*.2)*.15;renderer.render(scene,camera)};
   frame=requestAnimationFrame(tick);setReady(true);
   cleanup=()=>{cancelAnimationFrame(frame);ro.disconnect();io.disconnect();el.removeEventListener('pointermove',move);el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('lostpointercapture',up);el.removeEventListener('pointerleave',leave);geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());[...mats,...extras].forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove()};
  };
  const lazy=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){lazy.disconnect();boot().catch(()=>setReady(false))}},{rootMargin:'200px'});lazy.observe(el);
  return()=>{disposed=true;lazy.disconnect();cleanup()};
 },[kind]);
 return <div className={`sculpture ${ready?'is-ready':''}`}><div className="sculpture-fallback" aria-hidden="true"><div/><div/><div/></div><div className="sculpture-canvas" ref={host} role="img" aria-label={names[kind]}/><div className="sculpture-title">{names[kind]}<span>{ready?'DRAG TO ROTATE · OR USE CONTROLS':'3D PROJECT STUDY'}</span></div>{ready&&<div className="sculpture-controls"><button aria-pressed={spread} onClick={()=>setSpread(!spread)}>{spread?'Assemble −':'Explore layers +'}</button><button aria-label={`Rotate ${names[kind]}`} onClick={()=>{state.current.turn+=Math.PI/4}}>↻</button><button aria-label={paused?'Resume motion':'Pause motion'} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'▶':'Ⅱ'}</button></div>}</div>
}



