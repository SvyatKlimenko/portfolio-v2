import type * as Three from 'three';

export type SceneState={spread:boolean;paused:boolean;turn:number;px:number;py:number;scroll:number;visible:boolean;reduced:boolean};
export type SceneSize={width:number;height:number;pixelRatio:number;bottomLimit:number};
export type SceneController={update:(state:SceneState)=>void;resize:(size:SceneSize)=>void;dispose:()=>void};

function makeCanvas(){return typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')}
async function yieldToBrowser(){
 const scheduler=(globalThis as typeof globalThis & {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
 if(scheduler?.yield)await scheduler.yield();else await new Promise<void>(resolve=>setTimeout(resolve,0));
}

// One renderer implementation is shared by the worker and the compatibility fallback.
// Geometry, shaders, texture dimensions and camera fitting are identical in both.
export function createSculpture(canvas:HTMLCanvasElement|OffscreenCanvas,kind:string,compact:boolean,onReady:()=>void,onFailure:()=>void):SceneController{
 let disposed=false,cleanup=()=>{},resizeScene=()=>{};
 let size:SceneSize={width:1,height:1,pixelRatio:1,bottomLimit:-.65};
 const state={current:{spread:false,paused:false,turn:0,px:0,py:0,scroll:0,visible:true,reduced:false} as SceneState},wake={current:()=>{}};
 const boot=async()=>{
   const T=await import('three');if(disposed)return;
   let renderer:Three.WebGLRenderer;try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{onFailure();return}
   renderer.outputColorSpace=T.SRGBColorSpace;
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.06;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.5,50);
   const group=new T.Group();scene.add(group);
   const materials=new Set<Three.Material>(),textures:Three.Texture[]=[],geometries=new Set<Three.BufferGeometry>();
   function register<M extends Three.Material>(material:M){materials.add(material);return material}
   function mesh<G extends Three.BufferGeometry>(g:G,m:Three.Material){
    geometries.add(g);return new T.Mesh(g,m);
   }
   let released=false;
   const releaseResources=()=>{
    if(released)return;released=true;
    geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());
    materials.forEach(m=>m.dispose());scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});renderer.dispose();
   };
   cleanup=releaseResources;
   function paint(width:number,height:number,scale=1){
    const c=makeCanvas();c.width=Math.round(width*scale);c.height=Math.round(height*scale);
    const a=c.getContext('2d')! as CanvasRenderingContext2D;
    a.scale(c.width/width,c.height/height);
    const rect=(x:number,y:number,w:number,h:number,color:string|CanvasGradient,r=0)=>{
     a.fillStyle=color;a.beginPath();a.roundRect(x,y,w,h,r);a.fill();
    };
    const text=(value:string,x:number,y:number,size:number,color='#142b2a',font='Arial',weight=600)=>{
     a.fillStyle=color;a.font=weight+' '+size+'px '+font;a.fillText(value,x,y);
    };
    const gradient=(...colors:string[])=>{
     const g=a.createLinearGradient(0,0,width,height);
     colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
    };
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(texture);
    return {a,rect,text,gradient,texture};
   }
   // Three prefilters this tiny panoramic studio once for all polished surfaces.
   const studio=paint(256,128);
   studio.rect(0,0,256,128,studio.gradient('#83919d','#32373d','#b6b3a6'));
   for(const x of [10,86,148,219]){
    studio.rect(x,14,22,61,'#ffffff');studio.rect(x+25,14,3,61,'#f5e5d6');
   }
   studio.rect(0,90,256,9,'#171f2a');
   studio.texture.mapping=T.EquirectangularReflectionMapping;
   scene.environment=studio.texture;scene.environmentIntensity=1.45;
   const accent=kind==='mint'?0x43bb8f:kind==='lavender'?0x9778f4:kind==='blue'?0x65beff:0xff7044;
   const key=new T.DirectionalLight(0xfff4e6,3.1),rim=new T.DirectionalLight(accent,4);
   key.position.set(-4,6,5);rim.position.set(4,2,-3);
   scene.add(key,rim,new T.HemisphereLight(0xfffaff,0x59657c,1.05));
   const finish=(color:number,metalness:number,roughness:number,clearcoat=0)=>
    register(new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat,clearcoatRoughness:.17}));
   const alloy=finish(0xc2c6c9,.94,.24),ink=finish(0x141b23,.58,.25,.45),porcelain=finish(0xf7f2e9,.14,.32,.3);
   const gold=finish(0xffc264,.79,.24),enamel=finish(accent,.22,.22,.8);
   const parts:{mesh:Three.Object3D;pos:Three.Vector3;dir:Three.Vector3}[]=[];
   function part(x:number,y:number,z:number,dx:number,dy:number,dz:number,tilt=0,yaw=0){
    const root=new T.Group();root.position.set(x,y,z);root.rotation.set(0,yaw,tilt);
    group.add(root);parts.push({mesh:root,pos:root.position.clone(),dir:new T.Vector3(dx,dy,dz)});return root;
   }
   function rounded(w:number,h:number,r:number){
    const s=new T.Shape(),x=w/2-r,y=h/2-r;
    for(let i=0;i<4;i++)s.absarc(i===0||i===3?x:-x,i<2?y:-y,r,i*Math.PI/2,(i+1)*Math.PI/2,false);
    s.closePath();return s;
   }
   function body(root:Three.Object3D,w:number,h:number,d:number,r:number,m:Three.Material,z=0,x=0,y=0){
    const b=Math.min(.038,d*.29,r*.45);
    const g=new T.ExtrudeGeometry(rounded(w-2*b,h-2*b,r-b),{
     depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:5
    });
    g.center();const item=mesh(g,m);item.position.set(x,y,z);root.add(item);return item;
   }
   function face(root:Three.Object3D,w:number,h:number,r:number,z:number,width=1024,reflective=false){
    const height=width*h/w;
    const art=paint(width,height,Math.min(1,(compact?768:1280)/Math.max(width,height)));
    const geometry=new T.ShapeGeometry(rounded(w,h,r),8);
    const {position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/w+.5,position.getY(i)/h+.5);
    const material=reflective?new T.MeshStandardMaterial({map:art.texture,roughness:.31,metalness:.58}):
     new T.MeshBasicMaterial({map:art.texture,toneMapped:false});
    const surface=mesh(geometry,register(material));surface.position.z=z;root.add(surface);
    return {...art,width,height};
   }
   // Transparent penumbra behind each layer, excluded from the camera fit.
   const shade=paint(128,128);
   for(let i=0;i<24;i++)shade.rect(1+i,1+i,126-i*2,126-i*2,'rgba(12,20,34,.025)',25);
   const shadowMat=register(new T.MeshBasicMaterial({map:shade.texture,transparent:true,depthWrite:false,toneMapped:false,opacity:.37}));
   const quad=new T.PlaneGeometry(1,1);
   function shadow(root:Three.Object3D,w:number,h:number,z:number){
    const plane=mesh(quad,shadowMat);plane.scale.set(w*1.25,h*1.29,1);
    plane.position.set(.05,-.12,z);root.add(plane);
   }
   function device(root:Three.Group,w:number,h:number){
    const phone=h>w,r=phone?.27:.16;
    body(root,w,h,.19,r,alloy);
    body(root,w-.035,h-.035,.055,r-.015,ink,.105);
    shadow(root,w,h,-.11);
    if(phone){
     body(root,.045,.46,.085,.02,alloy,0,w/2,.47);
     body(root,.54,.54,.095,.14,ink,-.136,w/2-.4,h/2-.4);
     for(const offset of [-.12,.12])body(root,.2,.2,.05,.099,alloy,-.2,w/2-.4,h/2-.4+offset);
    }
    const art=face(root,w-.16,h-.16,r-.07,.135,phone?640:1280);
    const {rect,text,width:W,height:H,gradient}=art;
    rect(0,0,W,H,'#fffaf1');
    if(phone){
     rect(W/2-67,19,134,35,'#11151a',20);rect(W/2+30,28,16,16,'#34445b',8);
     rect(W/2-91,H-29,182,10,'#191d21',5);
    }else{
     rect(0,0,W,78,'#e8e7e3');
     ['#f57455','#f3b341','#5bb892'].forEach((color,i)=>rect(32+i*31,29,19,19,color,10));
     rect(233,14,814,50,'#ffffff',25);
     text(kind==='peach'?'qubstudio / Digital experiences':kind==='lavender'?'Workspace / Content systems':'sviat.studio / Selected experiments',269,48,25);
    }
    const glare=()=>rect(0,0,W,H,gradient('#ffffff35','#ffffff00','#ffffff09','#ffffff00'));
    return {...art,glare};
   }
   await yieldToBrowser();if(disposed)return;
   if(kind==='hero'||kind==='peach'){
    const hero=kind==='hero';
    function design(root:Three.Group,mobile=false){
     const {a,rect,text,width:W,height:H,glare}=device(root,mobile?1.5:4.48,mobile?2.95:2.96);
     const base=mobile?0:78;
     rect(0,base,W,H-base,hero?'#f4efe4':'#fa6841');
     const x=mobile?42:hero?70:236,y=mobile?144:169;
     text(hero?'DESIGN  /  DEVELOPMENT':'qubstudio',x,y,hero?25:40);
     text(hero?'Thoughtfully':'Ideas into',x,y+133,mobile?81:hero?84:94,'#132120','Arial',700);
     text(hero?'built experiences.':'experiences.',x,y+239,mobile?81:hero?84:94,'#132120','Arial',700);
     if(!mobile){
      rect(hero?322:x,y+292,302,73,'#172724',40);text('Explore the work   ↗',(hero?322:x)+31,y+340,26,'white');
     }
     // Folded print motif shared by the desktop and its responsive layout.
     a.save();a.translate(mobile?320:1040,mobile?770:445);a.scale(mobile?1:.74,mobile?1:.82);a.rotate(-.87);
     for(let i=0;i<15;i++){
      a.rotate(.134);const g=a.createLinearGradient(-186,-180,164,190);
      g.addColorStop(0,hero?'#ffb774':'#fff6df');g.addColorStop(.46,hero?'#f46034':'#ffd5b8');g.addColorStop(1,hero?'#693027':'#7b2441');
      rect(-70,-268,135,363,g,67);
     }
     a.restore();
     text(hero?'01  /  Interface      02  /  Content      03  /  Delivery':'01  /  Selected work',hero?341:x,H-83,mobile?34:22);
     glare();
    }
    design(part(0,.22,-.22,0,.16,-1,hero?.025:-.06));
    if(hero){
     const code=part(-2.05,-.78,.53,-.65,.44,1.24,.07,.22);
     body(code,1.83,1.64,.105,.125,ink);shadow(code,1.83,1.64,-.06);
     const {rect,text,gradient}=face(code,1.77,1.58,.095,.055,720);
     rect(0,0,720,660,gradient('#263c3b','#0b171e'));
     text('‹ / ›',40,74,49,'#ff915d');text('experience.tsx',175,70,36,'#fffaf1','Consolas');
     rect(35,105,650,2,'#59716c');
     ['const experience = {','  design: "thoughtful",','  content: connected,','  components: reusable,','  performance: essential','};','','export default Build;'].forEach((line,i)=>
      text(line,37,179+i*55,43,i===0||i===7?'#ff986a':'#c4e9d8','Consolas'));
     const perf=part(1.91,-.82,.6,.58,-.09,1.12,-.04,.11);
     body(perf,1.74,1.15,.14,.15,porcelain);shadow(perf,1.74,1.15,-.09);
     const ui=face(perf,1.69,1.1,.13,.072,640);
     ui.rect(0,0,640,430,'#fffdf5');ui.text('PERFORMANCE',45,71,35);ui.text('Built to feel fast.',45,152,63);
     for(let i=0;i<10;i++)body(perf,.108,.085+i*.03,.048,.04,i<6?alloy:enamel,.104,-.66+.147*i,-.41+i*.015);
     const badge=part(-.08,-1.76,.16,0,-.45,.48);
     body(badge,2.44,.4,.09,.19,ink);
     const tag=face(badge,2.38,.36,.17,.048,700);
     tag.rect(0,0,700,110,'#182723');tag.text('WORDPRESS  ×  REACT',54,72,52,'#fff9ed');
    }else{
     design(part(-2.17,-.66,.62,-.54,-.12,1.4,.11,.25),true);
     const capsule=new T.CapsuleGeometry(.195,.74,8,24);
     [porcelain,enamel,ink].forEach((m,i)=>{
      const root=part(.58+i*.51,-1.19,.4+i*.12,(i-1)*.48,-.51,i*.48+.54,-.6);
      root.add(mesh(capsule,m));shadow(root,.45,1.14,-.2);
     });
    }
   }else if(kind==='mint'){
    const phone=part(.83,.03,-.16,.53,.11,-.85,-.04,.08);
    const {rect,text,glare,height:H}=device(phone,2.1,4.08);
    text('FIB / Banking',43,136,32);text('Everyday banking.',40,222,60);
    rect(32,273,576,252,'#154838',42);
    text('PERSONAL ACCOUNT',71,359,29,'#bef2cf');text('••••  ••••  2024',71,465,55,'white');
    ['Send','Receive','Cards'].forEach((v,i)=>{
     rect(33+196*i,558,180,149,'#d8ecdb',28);text(['↗','↙','▤'][i],98+i*196,625,52);text(v,64+196*i,674,31);
    });
    text('Recent activity',43,798,43);
    ['Online payment','Transfer received','Card transaction'].forEach((v,i)=>{
     rect(41,850+i*105,61,61,'#bde5cb',30);text(v,130,895+i*105,37);
    });
    glare();
    const card=part(-.95,-.56,.75,-.65,-.45,1.5,.16,.24);
    body(card,2.87,1.8,.065,.16,gold);shadow(card,2.87,1.8,-.05);
    const ui=face(card,2.85,1.78,.15,.034,1080);
    ui.rect(0,0,1080,680,ui.gradient('#144940','#0d312e','#267d62'));
    const a=ui.a;
    for(let i=0;i<42;i++){
     a.beginPath();a.ellipse(936,420,178+i*8,430,i*.019,0,Math.PI*2);
     a.strokeStyle='#8deec374';a.lineWidth=2;a.stroke();
    }
    ui.text('First Iraqi Bank',56,119,75,'#fffce4');ui.text('DIGITAL  /  PERSONAL',60,180,29,'#9ae0bc');
    ui.text('••••  ••••  ••••  2024',57,571,59,'#fff3d3','Consolas');ui.text('DEBIT',849,569,42,'#fff3d3');
    body(card,.45,.35,.019,.062,gold,.045,-1,.01);
    for(let i=-1;i<=1;i++)body(card,.17,.012,.008,.005,ink,.056,-1,i*.084);
    for(let i=0;i<4;i++){
     a.beginPath();a.arc(250,330,39+i*21,-.75,.75);a.strokeStyle='#fff1bd';a.lineWidth=9;a.stroke();
    }
    const secure=part(-1.04,1.04,.24,-.3,.45,.67,.03);
    body(secure,2.13,.57,.1,.28,porcelain);shadow(secure,2.13,.57,-.06);
    const tag=face(secure,2.08,.52,.25,.052,640);
    tag.rect(0,0,640,160,'#fffdf3');tag.rect(36,24,112,112,'#167453',56);
    tag.text('✓',65,107,72,'white');tag.text('SECURE ACCESS',177,98,47);
   }else if(kind==='lavender'){
    const panel=part(0,.16,-.38,0,.15,-.95);
    const {rect,text,glare}=device(panel,4.62,3.06);
    rect(0,78,1280,760,'#f5f1ff');text('Content, connected.',147,229,84,'#291f44');
    rect(150,416,990,7,'#aa91ec');
    ['CMS','API','WEB'].forEach((title,i)=>{
     const x=153+i*345;
     rect(x,298,272,243,['#c5abff','#332257','#fca884'][i],44);
     text(title,x+51,443,76,i===1?'#ffffff':'#271f40');
     if(i<2)rect(x+294,405,27,27,'#6e44d9',14);
    });
    text('One system. Every touchpoint.',155,653,37);glare();
    function moduleTile(root:Three.Group,heading:string,line:string,dark=false){
     body(root,2.03,.92,.115,.128,dark?ink:porcelain);shadow(root,2.03,.92,-.07);
     const art=face(root,1.99,.88,.113,.06,760);
     art.rect(0,0,760,350,dark?'#281e45':'#fffcf4');
     art.text(heading,44,94,58,dark?'white':'#2f2353');
     art.rect(45,136,670,3,dark?'#675888':'#e0dfee');
     art.rect(45,188,91,91,'#af91ff',27);art.text('✓',66,255,60);
     art.text(line,167,250,45,dark?'#dbceff':'#543e85');
    }
    moduleTile(part(-1.59,-1.18,.52,-.43,-.32,1.31,.06,.12),'Content library','Reusable sections');
    moduleTile(part(1.18,-1.28,.78,.54,-.26,1.44,-.03,.16),'Translation sync','EN  →  DE  →  FR',true);
    moduleTile(part(1.66,1.72,.4,.5,.45,.91,.1,.15),'API delivery','Ready to publish');
   }else{
    const board=part(0,0,-.52,0,-.36,-1.43);
    body(board,3.91,3.91,.16,.18,ink);shadow(board,3.91,3.91,-.12);
    const pcb=face(board,3.87,3.87,.16,.083,1100,true);
    pcb.rect(0,0,1100,1100,pcb.gradient('#295776','#092337','#215276'));
    const a=pcb.a;a.translate(550,550);
    for(let edge=0;edge<4;edge++){
     a.rotate(Math.PI/2);
     for(let i=-9;i<=9;i++){
      const x=i*38,y=407+Math.abs(i%3)*38;
      a.beginPath();a.moveTo(x,-275);a.lineTo(x,-361);a.lineTo(x+i*7,-402);a.lineTo(x+i*7,-y);
      a.strokeStyle='#78caff';a.lineWidth=5;a.stroke();
      pcb.rect(x+i*7-10,-y-10,20,20,'#ffd28d',10);
     }
     pcb.rect(422,422,91,91,'#d1dbdf',46);pcb.rect(440,440,55,55,'#101d32',28);
    }
    const chip=part(0,0,-.15,0,0,0);
    body(chip,2.49,2.49,.35,.115,ink);shadow(chip,2.49,2.49,-.19);
    // One draw call for the entire lead frame.
    const pins=new T.InstancedMesh(new T.BoxGeometry(.078,.39,.087),gold,64);
    geometries.add(pins.geometry);chip.add(pins);
    const matrix=new T.Matrix4();
    for(let i=0;i<64;i++){
     matrix.makeRotationZ(Math.floor(i/16)*Math.PI/2);
     matrix.multiply(new T.Matrix4().makeTranslation((i%16-7.5)*.145,1.34,-.105));
     pins.setMatrixAt(i,matrix);
    }
    pins.computeBoundingBox();
    const die=face(chip,2.03,2.03,.07,.18,512,true);
    die.rect(0,0,512,512,die.gradient('#976026','#332155','#237587'));
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
     die.rect(18+i*40,18+j*40,36,36,(i+j)%4?'#171b36aa':'#9cd7ff66',3);
    }
    const lid=part(0,0,.13,-.5,.62,1.64);
    body(lid,2.23,2.23,.16,.13,alloy);body(lid,2.03,2.03,.045,.09,ink,.084);
    const cap=face(lid,2,2,.08,.11,768,true);
    cap.rect(0,0,768,768,cap.gradient('#6689a2','#112743','#0a172b','#466683'));
    cap.text('ARM  /  MCU',62,111,35,'#cde8ff');
    cap.text('ambiq',63,408,211,'white');cap.text('LESS POWER',71,492,43,'#95dfff');
    cap.text('APOLLO  /  ULTRA LOW POWER',68,686,39,'white');
    body(lid,.081,.081,.012,.04,gold,.114,.74,.74);
   }
   await yieldToBrowser();if(disposed)return;
   let baseDistance=10.8,bottomLimit=-.65;
   // Fit actual part bounds, not the empty corners of one enclosing box.
   const fitPoints:{mesh:Three.Mesh;local:Three.Vector3;world:Three.Vector3}[]=[];
   group.traverse(object=>{if(!(object instanceof T.Mesh)||object.material===shadowMat)return;
    object.geometry.computeBoundingBox();
    const b=object instanceof T.InstancedMesh?object.boundingBox!:object.geometry.boundingBox!;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])fitPoints.push({mesh:object,local:new T.Vector3(x,y,z),world:new T.Vector3()})});
   function fitCamera(instant=false){
    group.updateMatrixWorld(true);for(const p of fitPoints)p.world.copy(p.local).applyMatrix4(p.mesh.matrixWorld);
    const ty=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tx=ty*camera.aspect,left=-.93,right=.93,top=kind==='hero'?.60:.83;
    const intervals=(z:number)=>{let xmin=-Infinity,xmax=Infinity,ymin=-Infinity,ymax=Infinity;for(const {world:p} of fitPoints){const dz=z-p.z;if(dz<.55)return null;xmin=Math.max(xmin,p.x-right*tx*dz);xmax=Math.min(xmax,p.x-left*tx*dz);ymin=Math.max(ymin,p.y-top*ty*dz);ymax=Math.min(ymax,p.y-bottomLimit*ty*dz)}return xmin<=xmax&&ymin<=ymax?{x:(xmin+xmax)/2,y:(ymin+ymax)/2}:null};
    let low=.6,high=46;for(let i=0;i<12;i++){const mid=(low+high)/2;if(intervals(mid))high=mid;else low=mid}
    const z=Math.max(baseDistance*(compact?.65:.92),high+.08),center=intervals(z)!;
    const blend=instant?1:.12;camera.position.x=T.MathUtils.lerp(camera.position.x,center.x,blend);camera.position.y=T.MathUtils.lerp(camera.position.y,center.y,blend);
    // Stay clear of edges throughout the transition, including a paused rotation.
    let safeZ=z;for(const {world:p} of fitPoints){const x=p.x-camera.position.x,y=p.y-camera.position.y;safeZ=Math.max(safeZ,p.z+x/(tx*(x>=0?right:left)),p.z+y/(ty*(y>=0?top:bottomLimit)))}
    camera.position.z=Math.max(safeZ,T.MathUtils.lerp(camera.position.z,z,blend));
   }
   let deadline=0;
   let initialized=false,frame=0,last=0,amount=0,time=0,dirty=true,previousTurn=state.current.turn,previousSpread=state.current.spread,previousReduced=false,contextFailed=false;
   resizeScene=()=>{const {width:w,height:h,pixelRatio}=size;if(!w||!h)return;dirty=true;bottomLimit=size.bottomLimit;renderer.setPixelRatio(Math.min(pixelRatio,2,Math.sqrt((compact?1500000:4000000)/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;baseDistance=Math.max(kind==='hero'?10.8:9.1,(kind==='hero'?9.8:8.2)/camera.aspect);camera.position.z=baseDistance;camera.updateProjectionMatrix();fitCamera(true);wake.current()};resizeScene();
   // Dormant scenes do not poll RAF; controls, resize and visibility explicitly wake them.
   const tick=(now:number)=>{frame=0;if(disposed||!initialized||contextFailed||!state.current.visible)return;
    if(now<deadline&&!state.current.reduced&&!state.current.paused){wake.current();return;}
    const period=1000/(compact?32:60);
    deadline=(deadline+period<now?now:deadline)+period;if(!state.current.paused&&!state.current.reduced)wake.current();const dt=Math.min((now-last)/1000,.05);last=now;
    const turnChanged=state.current.turn!==previousTurn,spreadChanged=state.current.spread!==previousSpread;
    if(state.current.reduced!==previousReduced)dirty=true;
    previousReduced=state.current.reduced;
    if(state.current.paused){
     if(turnChanged)group.rotation.y+=state.current.turn-previousTurn;
     if(spreadChanged){amount=state.current.spread?1:0;parts.forEach(({mesh,pos,dir})=>mesh.position.copy(pos).addScaledVector(dir,amount))}
     if(dirty||turnChanged||spreadChanged){fitCamera(true);renderer.render(scene,camera);}
     previousTurn=state.current.turn;previousSpread=state.current.spread;dirty=false;return;
    }
    if(state.current.reduced&&!dirty&&!turnChanged&&!spreadChanged)return;
    previousTurn=state.current.turn;previousSpread=state.current.spread;dirty=false;
    if(!state.current.reduced)time+=dt;
    const moving=!state.current.paused&&!state.current.reduced,scroll=state.current.scroll;
    const target=state.current.spread?1:moving?Math.min(1,scroll):0;
    const step=dt/.72;
    amount=moving?amount+T.MathUtils.clamp(target-amount,-step,step):target;
    parts.forEach(({mesh,pos,dir},i)=>{
     const phase=T.MathUtils.smootherstep(amount,i*.045,.85+i*.045);
     mesh.position.copy(pos).addScaledVector(dir,phase);
    });
    const intro=moving?Math.pow(Math.max(0,1-time/.92),3):0;
    const damp=moving?1-Math.exp(-8*dt):1;
    const yaw=kind==='blue'?-.51:-.36;
    const pitch=kind==='blue'?.47:.14;
    const ry=yaw+state.current.turn+(moving?state.current.px*.52+scroll*.29+Math.sin(time*.64)*.038:0);
    const rx=pitch+(moving?state.current.py*.27+scroll*.14+Math.sin(time*.85)*.016:0);
    group.rotation.y+=(ry-group.rotation.y)*damp;
    group.rotation.x+=(rx-group.rotation.x)*damp;
    group.rotation.z=(kind==='blue'?-.32:-.07)+(moving?Math.sin(time*.55)*.016:0);
    group.scale.setScalar(1-intro*.12);
    fitCamera(state.current.reduced);renderer.render(scene,camera)};
   wake.current=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(tick)};
   const contextLost=()=>{contextFailed=true;cleanup();onFailure()};
   canvas.addEventListener('webglcontextlost',contextLost);
   group.rotation.set(kind==='blue'?.47:.14,kind==='blue'?-.51:-.36,kind==='blue'?-.32:-.07);fitCamera(true);
   cleanup=()=>{wake.current=()=>{};cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextlost',contextLost);releaseResources()};
   // Upload each full-resolution texture in its own task. The first visible render
   // otherwise uploads every canvas and generates all mipmaps in one blocking frame.
   for(const texture of textures){await yieldToBrowser();if(disposed)return;renderer.initTexture(texture)}
   await yieldToBrowser();if(disposed)return;
   // KHR_parallel_shader_compile avoids blocking interaction on shader compilation.
   await renderer.compileAsync(scene,camera);if(disposed||contextFailed)return;
   initialized=true;tick(performance.now());onReady();wake.current();
 };
 void boot().catch(()=>{cleanup();if(!disposed)onFailure()});
 return {
  update(next){const changed=state.current.reduced!==next.reduced;state.current=next;if(changed)resizeScene();wake.current()},
  resize(next){size=next;resizeScene()},
  dispose(){disposed=true;cleanup()},
 };
}
