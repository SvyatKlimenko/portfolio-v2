'use client';
import {useEffect,useRef,useState} from 'react';
import type * as Three from 'three';

const names:Record<string,string>={hero:'A website, in pieces',mint:'Banking, in layers',peach:'A studio in motion',lavender:'A connected content system',blue:'Inside the technology'};
export default function Sculpture({kind}:{kind:string}){
 const host=useRef<HTMLDivElement>(null), state=useRef({spread:false,paused:false,turn:0}),wake=useRef(()=>{});
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[spread,setSpread]=useState(false),[paused,setPaused]=useState(false);
 useEffect(()=>{state.current.spread=spread;state.current.paused=paused;wake.current()},[spread,paused]);
 useEffect(()=>{
  setReady(false);setFailed(false);setSpread(false);setPaused(false);state.current={spread:false,paused:false,turn:0};
  const el=host.current!;const compact=matchMedia('(max-width: 700px)').matches;let disposed=false,started=false,cleanup=()=>{};
  const boot=async()=>{
   if(started)return;started=true;
   const T=await import('three');if(disposed)return;
   let renderer:Three.WebGLRenderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{setFailed(true);return}
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
   el.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.5,40);camera.position.z=kind==='hero'?10.8:10.4;
   scene.add(new T.HemisphereLight(0xfffaf2,0x687180,3));const key=new T.DirectionalLight(0xffffff,4);key.position.set(-4,6,8);scene.add(key);const rim=new T.DirectionalLight(0xffc7ac,2);rim.position.set(5,-2,4);scene.add(rim);
   const group=new T.Group();scene.add(group);
   const accent=kind==='mint'?0x789d83:kind==='lavender'?0xa79ac5:kind==='blue'?0x7599ae:0xe79070;
   const mats=[0xf5f1e6,accent,0xadc3c2,0x303b36].map(color=>new T.MeshPhysicalMaterial({color,roughness:.3,metalness:.15,clearcoat:1}));
   const geometries:Three.BufferGeometry[]=[],textures:Three.Texture[]=[],extras:Three.Material[]=[];
   const releaseResources=()=>{geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());[...mats,...extras].forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove()};
   cleanup=releaseResources;
   const parts:{mesh:Three.Object3D;pos:Three.Vector3;dir:Three.Vector3}[]=[];
   function part(mesh:Three.Object3D,x:number,y:number,z:number,dx=0,dy=0,dz=.8){mesh.position.set(x,y,z);group.add(mesh);parts.push({mesh,pos:mesh.position.clone(),dir:new T.Vector3(dx,dy,dz)});return mesh}
   function box(w:number,h:number,d:number,m:number,x:number,y:number,z:number,dx=0,dy=0,dz=.8){const s=new T.Shape(),r=Math.min(.12,w/3,h/3),a=-w/2,b=-h/2;s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h);s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:Math.min(.04,w*.12,h*.12,d*.2),bevelThickness:Math.min(.04,d*.2),bevelSegments:3,steps:1});g.center();geometries.push(g);return part(new T.Mesh(g,mats[m]),x,y,z,dx,dy,dz)}
   function label(text:string,w:number,h:number,x:number,y:number,z:number,color='#303b36',owner?:Three.Mesh){const c=document.createElement('canvas');c.width=compact?768:1536;c.height=Math.max(128,Math.round(c.width*h/w));const ctx=c.getContext('2d')!;ctx.fillStyle=color;let fontSize=c.height*.68;ctx.font=`600 ${fontSize}px Arial`;fontSize*=Math.min(1,c.width*.94/ctx.measureText(text).width);ctx.font=`600 ${fontSize}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(compact?4:8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});extras.push(mat);const g=new T.PlaneGeometry(w,h);geometries.push(g);const mesh=new T.Mesh(g,mat);if(!owner)throw new Error('Labels require a supporting surface');return attach(mesh,owner,x,y);}
   // Decals belong to their physical surface, including during layer expansion.
   function attach(mesh:Three.Mesh,owner:Three.Mesh,x:number,y:number){owner.geometry.computeBoundingBox();const front=owner.geometry.boundingBox!.max.z;mesh.position.set(x-owner.position.x,y-owner.position.y,front+.012);owner.add(mesh);return mesh;}

   function ring(r:number,t:number,m:number,x:number,y:number,z:number){const g=new T.TorusGeometry(r,t,16,64);geometries.push(g);return part(new T.Mesh(g,mats[m]),x,y,z,.4,.2,1.3)}
   function screen(w:number,h:number,x:number,y:number,z:number,theme:string,owner:Three.Mesh){
    const c=document.createElement('canvas'),textureScale=compact?1.25:2;c.width=1200*textureScale;c.height=800*textureScale;const a=c.getContext('2d')!;a.scale(textureScale,textureScale);
    const dark=theme==='code';a.fillStyle=dark?'#253b37':'#faf8f0';a.fillRect(0,0,1200,800);
    const rect=(x:number,y:number,w:number,h:number,color:string,r=15)=>{a.fillStyle=color;a.beginPath();a.roundRect(x,y,w,h,r);a.fill()};
    const text=(t:string,x:number,y:number,size:number,color=dark?'#e5eee5':'#303b36')=>{a.fillStyle=color;a.font=`600 ${size}px Arial`;a.fillText(t,x,y)};
    rect(0,0,1200,75,dark?'#304a43':'#e9e9df',0);['#e69b83','#d6c28e','#97b5a2'].forEach((v,i)=>rect(26+i*30,28,14,14,v,7));text(theme==='code'?'components / experience.tsx':theme==='bank'?'FIB / Everyday banking':theme==='cms'?'Workspace / Content systems':theme==='studio'?'qubstudio / Digital experiences':'sviat.studio / Selected experiments',170,48,22);
    if(dark){['const experience = {','  design: "thoughtful",','  content: connected,','  components: reusable,','  performance: essential','};','','export default function Build() {','  return <SomethingGood />','}'].forEach((s,i)=>{text(String(i+1).padStart(2,'0'),35,140+i*58,22,'#718f83');text(s,95,140+i*58,31,i%3===0?'#efb399':'#bcd5c9')})}
    else if(theme==='bank'){text('Good morning.',65,150,30);text('Your everyday, simplified.',65,225,55);rect(65,280,1070,220,'#80a28b');text('TOTAL BALANCE',100,330,22,'#f8faf3');text('12,480.00',100,415,76,'#ffffff');['Send','Receive','Cards'].forEach((t,i)=>{rect(65+i*365,540,335,95,'#e2e9df');text(t,100+i*365,599,30)});text('Recent activity',65,700,28);rect(65,740,850,8,'#d7e0d4')}
    else if(theme==='cms'){rect(25,100,200,665,'#e7e5ef');['Overview','Collections','Media','Languages','Settings'].forEach((t,i)=>text(t,50,155+i*72,23));text('Content, connected.',275,175,55);['CMS','API','WEB'].forEach((t,i)=>{rect(275+i*290,245,265,330,['#d5c5df','#eab69e','#bacfc5'][i]);text(t,305+i*290,310,30);for(let j=0;j<4;j++)rect(305+i*290,365+j*38,180-j*20,10,'#ffffff88')});text('One system. Every touchpoint.',275,660,30);rect(275,700,810,20,'#d7e1d6')}
    else {text(theme==='studio'?'Ideas into':'Thoughtfully',65,205,80);text(theme==='studio'?'experiences.':'built experiences.',65,300,80);text('DESIGN / DEVELOPMENT / ALL THE DETAILS',65,365,20);rect(65,410,295,70,'#303b36',35);text('Explore the work  ↗',95,455,25,'#ffffff');for(let i=0;i<3;i++){rect(65+i*365,540,335,205,['#e9b298','#bed0c3','#c8c5dc'][i]);for(let j=0;j<5;j++)rect(90+i*365+j*47,690-j*23,30,30+j*23,'#ffffff88',6)}}
    // Portrait screens use their own layout, preserving the glyph proportions.
    if(w/h<1){
     const W=720,H=Math.round(W*h/w);c.width=W*textureScale;c.height=H*textureScale;a.setTransform(textureScale,0,0,textureScale,0,0);a.fillStyle=dark?'#18352f':'#faf8f0';a.fillRect(0,0,W,H);
     rect(0,0,W,72,dark?'#284a40':'#e7e9e0',0);text(dark?'experience.tsx':theme==='bank'?'FIB / Banking':'qubstudio',28,46,26);
     if(dark){['const experience = {','  design: "thoughtful",','  content: connected,','  components: reusable,','  performance: essential','};','','export default Build;'].forEach((line,i)=>text(line,30,135+i*72,30,i%3===0?'#ffbf99':'#d4e9dc'));rect(28,H-100,W-56,1,'#55786b');text('TypeScript   •   Ready',30,H-48,24,'#b7d7c5')}
     else if(theme==='bank'){text('Good morning.',36,145,34);text('Everyday banking.',36,205,46);rect(32,250,W-64,250,'#315d49');text('AVAILABLE BALANCE',60,305,24,'#d9edda');text('12,480.00',60,395,66,'#ffffff');text('Personal account',60,455,25,'#d9edda');['Send','Receive','Cards'].forEach((t,i)=>{rect(32+i*225,540,206,110,'#e3eadf');text(t,52+i*225,605,29)});text('Recent activity',36,740,34);['Online payment','Transfer received','Card transaction'].forEach((t,i)=>{text(t,36,820+i*95,28);rect(36,850+i*95,W-72,1,'#c5d3c7')});}
     else{text('Ideas into',36,170,64);text('experiences.',36,250,64);text('Design / Development',36,320,27);rect(36,390,W-72,210,'#e9b298');text('01 / Selected work',60,450,32);text('Digital experiences',60,520,27);rect(36,640,W-72,160,'#bed0c3');text('02 / Our process',60,700,32);text('Explore the studio',36,H-50,28)}
    }else{
     // Interface detail remains part of the screen texture, avoiding overlapping geometry.
     rect(970,92,175,36,'#e0eadf',18);text('●  Connected',985,117,19,'#31503c');
     if(theme==='cms'){text('12 collections',280,745,22);text('EN / DE / FR',760,745,22)}
     else if(!dark&&theme!=='bank'){text('01 / Interface',88,780,20);text('02 / Content',453,780,20);text('03 / Delivery',818,780,20)}
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});extras.push(mat);const geo=new T.PlaneGeometry(w,h);geometries.push(geo);return attach(new T.Mesh(geo,mat),owner,x,y);
   }
   // Compact interface tiles add a second level of detail to the project studies.
   // Their artwork travels with its supporting surface when layers separate.
   function tile(title:string,subtitle:string,rows:string[],w:number,h:number,x:number,y:number,z:number,dx:number,dy:number,dz:number,dark=false){
    const owner=box(w,h,.12,dark?3:0,x,y,z,dx,dy,dz) as Three.Mesh;
    const c=document.createElement('canvas');c.width=1200;c.height=Math.round(1200*h/w);const a=c.getContext('2d')!,W=c.width,H=c.height;
    a.fillStyle=dark?'#253b37':'#faf8f0';a.fillRect(0,0,W,H);
    const ink=dark?'#f4f6eb':'#243b30',muted=dark?'#adcbb9':'#52675c';
    a.fillStyle=muted;a.font='600 44px Arial';a.fillText(subtitle,65,88);
    a.fillStyle=ink;a.font='600 79px Arial';a.fillText(title,65,195);
    rows.forEach((row,i)=>{const yy=285+i*(H-405)/Math.max(1,rows.length-1);a.fillStyle=dark?'#3e6251':'#dce5db';a.beginPath();a.roundRect(65,yy-35,48,48,12);a.fill();a.fillStyle=ink;a.font='500 43px Arial';a.fillText(row,145,yy);a.strokeStyle=dark?'#476454':'#dce3d9';a.beginPath();a.moveTo(145,yy+27);a.lineTo(W-65,yy+27);a.stroke();a.fillStyle=dark?'#527461':'#d8e3d8';a.beginPath();a.roundRect(145,yy+48,W*.43,14,7);a.fill();a.beginPath();a.roundRect(145,yy+76,W*.28,12,6);a.fill();a.fillStyle=dark?'#aed1b4':'#789d83';a.beginPath();a.arc(W-85,yy-10,12,0,Math.PI*2);a.fill()});
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(compact?4:8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});extras.push(mat);const geo=new T.PlaneGeometry(w-.08,h-.08);geometries.push(geo);attach(new T.Mesh(geo,mat),owner,x,y);return owner;
   }
   // Let browser input and first-paint work run between expensive construction stages.
   await new Promise<void>(resolve=>setTimeout(resolve,0));if(disposed)return;
   if(kind==='hero'){
    box(4.25,2.95,.25,3,0,.1,-.35,0,0,-.8);const display=box(4.13,2.83,.1,0,0,.1,-.17,0,0,-.8) as Three.Mesh;screen(3.98,2.65,0,.1,0,'hero',display);
    const code=box(1.65,2.25,.2,3,-1.75,-.55,.7,-.65,-.2,1.1) as Three.Mesh;screen(1.5,2.05,-1.75,-.55,0,'code',code);
    const perf=box(1.7,1.1,.2,0,1.65,-.9,.75,.65,-.3,1.3) as Three.Mesh;label('PERFORMANCE',1.3,.14,1.65,-.6,0,'#303b36',perf);label('Built to feel fast.',1.35,.2,1.65,-.9,0,'#303b36',perf);for(let i=0;i<8;i++)box(.09,.12+i*.025,.06,i>5?1:2,1.12+i*.15,-1.19+i*.01,.94,.65,-.3,1.3);
    const knot=new T.TorusKnotGeometry(.37,.12,120,16);geometries.push(knot);part(new T.Mesh(knot,mats[1]),1.8,1.65,.45,.5,.5,1.3);ring(.38,.07,2,-1.9,1.6,.3);
    const badge=box(2.6,.3,.2,0,.1,-1.65,-.15,0,-.6,.2) as Three.Mesh;label('WORDPRESS  ×  REACT',2.1,.13,.1,-1.65,0,'#303b36',badge);
   }else if(kind==='mint'){
    const phone=box(2.05,3.4,.22,3,.7,.15,-.3,.45,.2,-.4) as Three.Mesh;screen(1.8,3.1,.7,.15,0,'bank',phone);
    const card=box(2.7,1.65,.16,1,-.7,-.6,.7,-.6,-.3,1.3) as Three.Mesh;label('First Iraqi Bank',2.25,.32,-.7,-.18,0,'#ffffff',card);label('••••  2024',1.4,.24,-.6,-1.1,0,'#ffffff',card);label('DEBIT',.44,.10,.22,-1.1,0,'#173b2b',card);label('DIGITAL / PERSONAL',1.35,.09,-.88,-.38,0,'#173b2b',card);
    box(.4,.3,.04,0,-1.5,-.65,.83,-.6,-.3,1.3);for(let i=0;i<5;i++)box(.025,.22,.012,3,-1.64+i*.07,-.65,.87,-.6,-.3,1.3);
    const contactless=ring(.12,.016,0,.25,-.58,.85);parts.find(p=>p.mesh===contactless)!.dir.set(-.6,-.3,1.3);
    box(.45,.055,.03,3,.7,1.66,-.13,.45,.2,-.4);
    tile('Everyday payments','01 / PERSONAL',['Send & receive','Cards & accounts','Payment history'],1.75,1.65,-1.35,1.05,-.05,-.22,.18,.25);
    tile('Transfer complete','02 / CONNECTED',['Account → Account','Payment confirmed'],1.8,1.05,1.45,-1.32,.55,.16,-.08,.65,true);
    const secure=box(1.38,.42,.12,0,1.45,1.7,.1,.12,.12,.45) as Three.Mesh;label('SECURE ACCESS',1.18,.13,1.45,1.7,0,'#31503c',secure);
   }else if(kind==='peach'){
    const desktop=box(3.8,2.65,.2,0,0,0,-.2,0,0,-.5) as Three.Mesh;screen(3.6,2.4,0,0,0,'studio',desktop);
    for(let i=0;i<3;i++){const g=new T.CapsuleGeometry(.23,.65,8,24);geometries.push(g);const mesh=part(new T.Mesh(g,mats[i]),-.4+i*.62,-.65,.48,i*.35-.35,-.3,1+i*.2);mesh.rotation.z=-.5}ring(.32,.12,1,1.8,1.25,.4);
    const mobile=box(1.25,1.65,.14,3,-1.7,-.65,.65,-.5,-.3,1.2) as Three.Mesh;screen(1.12,1.5,-1.7,-.65,0,'studio',mobile);
   }else if(kind==='lavender'){
    const panel=box(3.6,2.6,.18,0,0,0,-.5,0,0,-.7) as Three.Mesh;screen(3.4,2.4,0,0,0,'cms',panel);
    const badge=box(1.3,.8,.15,0,1.3,-1,.8,.5,-.4,1.2) as Three.Mesh;label('PUBLISHED',1,.17,1.3,-.8,0,'#203a2d',badge);label('ALL SYSTEMS READY',1,.075,1.3,-1.29,0,'#31503c',badge);for(let i=0;i<5;i++)box(.12,.12+i*.06,.04,2,.9+i*.2,-1.1,.94,.5,-.4,1.2);ring(.28,.09,1,1.9,1.1,.5);
    tile('Content library','01 / STRUCTURE',['Landing pages','Reusable sections','Shared components'],1.6,1.65,-1.65,.35,.65,-.25,.12,.65);
    tile('Translation sync','02 / LOCALIZATION',['EN → DE → FR','One shared workflow'],1.95,1.05,-.65,-1.32,.9,-.18,-.08,.75,true);
    tile('API delivery','03 / CONNECTED',['Content → Website','Ready to publish'],1.55,1.05,.6,1.38,.3,.1,.16,.4);
   }else{
    box(3.1,3.1,.18,2,0,0,-.5,0,0,-.6);box(2.15,2.15,.28,3,0,0,-.1,0,0,.4);const cap=box(1.8,1.8,.12,0,0,0,.18,0,0,1) as Three.Mesh;label('ambiq',1.4,.42,0,.2,0,'#303b36',cap);label('LESS POWER',1.3,.19,0,-.35,0,'#303b36',cap);label('APOLLO / ULTRA LOW POWER',1.55,.1,0,-.65,0,'#303b36',cap);label('ARM  /  MCU',.9,.09,0,.66,0,'#31503c',cap);
    for(let i=0;i<8;i++)for(const side of [-1,1]){box(.12,.36,.12,0,-.98+i*.28,side*1.35,-.27,0,side*.3,0);box(.36,.12,.12,0,side*1.35,-.98+i*.28,-.27,side*.3,0,0)}
    // Board traces stay with the board; no duplicate pins or coplanar overlays.
    for(let i=0;i<6;i++){const offset=-1.25+i*.5;box(.025,.2,.012,0,offset,1.44,-.36,0,0,-.6);box(.2,.025,.012,0,1.44,offset,-.36,0,0,-.6)}
   }
   await new Promise<void>(resolve=>setTimeout(resolve,0));if(disposed)return;
   // Fine engineering details and orbital paths unify the five studies.
   const orbit=new T.Group();scene.add(orbit);const orbitMaterial=new T.MeshBasicMaterial({color:accent,transparent:true,opacity:.23,depthWrite:false});extras.push(orbitMaterial);
   for(let i=0;i<2;i++){const geo=new T.TorusGeometry(kind==='hero'?2.8:2.2,.008,6,100);geometries.push(geo);const mesh=new T.Mesh(geo,orbitMaterial);mesh.rotation.set(.4+i*.8,.5,-.3);orbit.add(mesh)}
   const dustGeo=new T.SphereGeometry(.035,8,8);geometries.push(dustGeo);for(let i=0;i<14;i++){const mesh=new T.Mesh(dustGeo,mats[i%3]);const angle=i*2.399;mesh.position.set(Math.cos(angle)*2.6,Math.sin(angle)*2.1,Math.sin(i)*.6);orbit.add(mesh)}
   let baseDistance=10.8,bottomLimit=-.65;
   // Fit actual part bounds, not the empty corners of one enclosing box.
   const fitPoints:{mesh:Three.Mesh;local:Three.Vector3;world:Three.Vector3}[]=[];
   group.traverse(object=>{if(!(object instanceof T.Mesh))return;object.geometry.computeBoundingBox();const b=object.geometry.boundingBox!;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])fitPoints.push({mesh:object,local:new T.Vector3(x,y,z),world:new T.Vector3()})});
   function fitCamera(instant=false){
    group.updateMatrixWorld(true);for(const p of fitPoints)p.world.copy(p.local).applyMatrix4(p.mesh.matrixWorld);
    const ty=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tx=ty*camera.aspect,left=-.93,right=.93,top=.82;
    const intervals=(z:number)=>{let xmin=-Infinity,xmax=Infinity,ymin=-Infinity,ymax=Infinity;for(const {world:p} of fitPoints){const dz=z-p.z;if(dz<.55)return null;xmin=Math.max(xmin,p.x-right*tx*dz);xmax=Math.min(xmax,p.x-left*tx*dz);ymin=Math.max(ymin,p.y-top*ty*dz);ymax=Math.min(ymax,p.y-bottomLimit*ty*dz)}return xmin<=xmax&&ymin<=ymax?{x:(xmin+xmax)/2,y:(ymin+ymax)/2}:null};
    let low=.6,high=35;for(let i=0;i<12;i++){const mid=(low+high)/2;if(intervals(mid))high=mid;else low=mid}
    const z=Math.max(baseDistance*.92,high+.08),center=intervals(z)!;
    const blend=instant?1:.12;camera.position.x=T.MathUtils.lerp(camera.position.x,center.x,blend);camera.position.y=T.MathUtils.lerp(camera.position.y,center.y,blend);
    // Stay clear of edges throughout the transition, including a paused rotation.
    let safeZ=z;for(const {world:p} of fitPoints){const x=p.x-camera.position.x,y=p.y-camera.position.y;safeZ=Math.max(safeZ,p.z+x/(tx*(x>=0?right:left)),p.z+y/(ty*(y>=0?top:bottomLimit)))}
    camera.position.z=Math.max(safeZ,T.MathUtils.lerp(camera.position.z,z,blend));
   }
   let initialized=false,visible=true,frame=0,last=0,amount=0,px=0,py=0,drag=false,prev=0,time=1.6,dirty=true,previousTurn=state.current.turn,previousSpread=state.current.spread,previousReduced=false,contextFailed=false;const motion=matchMedia('(prefers-reduced-motion: reduce)');
   const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;dirty=true;const controls=el.parentElement?.querySelector('.sculpture-controls')?.getBoundingClientRect();const hostRect=el.getBoundingClientRect();bottomLimit=controls?1-2*(controls.top-hostRect.top-14)/h:-.65;renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt((compact?1500000:4000000)/(w*h))));renderer.setSize(w,h);camera.aspect=w/h;baseDistance=Math.max(kind==='hero'?10.8:9.1,(kind==='hero'?9.8:8.2)/camera.aspect);camera.position.z=baseDistance;camera.updateProjectionMatrix();fitCamera(true);wake.current()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
   const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake.current()});io.observe(el);
   const move=(e:PointerEvent)=>{if(e.pointerType==='touch')return;const r=el.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;if(drag){state.current.turn+=(e.clientX-prev)*.008;prev=e.clientX;wake.current()}};
   const down=(e:PointerEvent)=>{if(e.pointerType==='touch'||e.button!==0)return;drag=true;prev=e.clientX;el.setPointerCapture(e.pointerId)};
   const up=()=>{drag=false};const leave=()=>{if(!drag){px=0;py=0}};
   el.addEventListener('pointermove',move);el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);el.addEventListener('pointerleave',leave);
   // Dormant scenes do not poll RAF; controls, resize and visibility explicitly wake them.
   const tick=(now:number)=>{frame=0;if(disposed||!initialized||contextFailed||!visible||document.hidden)return;if(now-last<32){wake.current();return;}if(!state.current.paused&&!motion.matches)wake.current();const dt=Math.min((now-last)/1000,.05);last=now;
    const controlRect=el.parentElement?.querySelector('.sculpture-controls')?.getBoundingClientRect();if(controlRect){const rect=el.getBoundingClientRect();bottomLimit=1-2*(controlRect.top-rect.top-14)/rect.height;}
    const turnChanged=state.current.turn!==previousTurn,spreadChanged=state.current.spread!==previousSpread;
    if(motion.matches!==previousReduced)dirty=true;
    previousReduced=motion.matches;
    if(state.current.paused){
     if(turnChanged)group.rotation.y+=state.current.turn-previousTurn;
     if(spreadChanged){amount=state.current.spread?1:0;parts.forEach(({mesh,pos,dir})=>mesh.position.copy(pos).addScaledVector(dir,amount))}
     if(dirty||turnChanged||spreadChanged){fitCamera(true);renderer.render(scene,camera);}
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
    group.rotation.y+=(ry-group.rotation.y)*(motion.matches?1:.065);group.rotation.x+=(rx-group.rotation.x)*(motion.matches?1:.065);group.rotation.z=-.09+Math.sin(time*.5)*.025;group.position.y=Math.sin(time*.8)*.08-intro*.45;group.scale.setScalar(1-intro*.18);orbit.rotation.z=time*.055;orbit.rotation.y=Math.sin(time*.2)*.15;fitCamera(motion.matches);renderer.render(scene,camera)};
   wake.current=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(tick)};
   const visibility=()=>{if(!document.hidden)wake.current()},motionChange=()=>{dirty=true;wake.current()};
   const contextLost=()=>{contextFailed=true;visible=false;cancelAnimationFrame(frame);frame=0;setReady(false);setFailed(true)};
   renderer.domElement.addEventListener('webglcontextlost',contextLost);
   document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',motionChange);
   group.rotation.set(.12,-.32,-.09);fitCamera(true);
   cleanup=()=>{wake.current=()=>{};cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',motionChange);renderer.domElement.removeEventListener('webglcontextlost',contextLost);ro.disconnect();io.disconnect();el.removeEventListener('pointermove',move);el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('lostpointercapture',up);el.removeEventListener('pointerleave',leave);releaseResources()};
   // KHR_parallel_shader_compile avoids blocking interaction on shader compilation.
   await renderer.compileAsync(scene,camera);if(disposed)return;
   initialized=true;renderer.render(scene,camera);setReady(true);wake.current();
  };
  const lazy=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){lazy.disconnect();boot().catch(()=>{cleanup();if(!disposed)setFailed(true)})}},{rootMargin:compact?'160px':'400px'});lazy.observe(el);
  return()=>{disposed=true;lazy.disconnect();cleanup()};
 },[kind]);
 return <div className={`sculpture ${ready?'is-ready':''}`}>{!ready&&<div className="sculpture-loading" role="status"><span className={failed?"":"loading-orbit"}/><span>{failed?"3D preview unavailable on this device":"Preparing the scene"}</span></div>}<div className="sculpture-canvas" ref={host} role="img" aria-label={`${names[kind]||'Interactive project study'}. Decorative 3D illustration; project details are available in the accompanying text.`}/><div className="sculpture-title">{names[kind]}<span>{ready?'EXPLORE LAYERS · ROTATE · PAUSE':'3D PROJECT STUDY'}</span></div>{ready&&<div className="sculpture-controls"><button aria-pressed={spread} onClick={()=>setSpread(!spread)}>{spread?'Assemble −':'Explore layers +'}</button><button aria-label={`Rotate ${names[kind]}`} onClick={()=>{state.current.turn+=Math.PI/4;wake.current()}}>↻</button><button aria-label={paused?'Resume motion':'Pause motion'} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'▶':'Ⅱ'}</button></div>}</div>
}




