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
    texture.anisotropy=Math.min(compact?4:8,renderer.capabilities.getMaxAnisotropy());textures.push(texture);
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
    const art=paint(width,height,Math.min(1,(compact?1024:1536)/Math.max(width,height)));
    const geometry=new T.ShapeGeometry(rounded(w,h,r),8);
    const {position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/w+.5,position.getY(i)/h+.5);
    const material=reflective?new T.MeshStandardMaterial({map:art.texture,roughness:.31,metalness:.58}):
     new T.MeshBasicMaterial({map:art.texture,toneMapped:false});
    // Favor finer mip levels for lettering, keeping trilinear filtering at grazing angles.
    material.onBeforeCompile=shader=>{
     const map=T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -0.65 )');
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',map);
    };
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
   // Back faces use their own local frame so the artwork reads correctly when turned.
   function reverse(parent:Three.Group){
    const back=new T.Group();back.rotation.y=Math.PI;parent.add(back);return back;
   }
   const quarter=Math.PI/2;
   // Repeat small parts in one draw per geometry and finish.
   function batch(parent:Three.Group,g:Three.BufferGeometry,m:Three.Material,count:number,
    place:(item:Three.Object3D,index:number)=>void){
    const instances=new T.InstancedMesh(g,m,count);
    geometries.add(g);parent.add(instances);
    const item=new T.Object3D();
    for(let i=0;i<count;i++){
     place(item,i);item.updateMatrix();instances.setMatrixAt(i,item.matrix);
    }
    instances.computeBoundingBox();
   }

   // Each back plate has its own inlay. Keep these smaller than the front UI.
   function inlay(root:Three.Group,w:number,h:number,r:number,depth:number,colors:string[],width=512){
    const back=reverse(root);
    const art=face(back,w,h,r,depth,width,true);
    art.rect(0,0,width,art.height,art.gradient(...colors));
    return {...art,back};
   }
   function displayBack(root:Three.Group,w:number,h:number,r:number,phone:boolean){
    const mint=kind==='mint',studio=kind==='peach',cms=kind==='lavender';
    const colors=mint?['#8ed6af','#246856','#164239']:studio?['#ffba86','#f4532d','#ac2c17']:
     cms?['#bbb0fa','#6a58ab','#312655']:['#58726b','#283d3e','#112328'];
    const {a,back,rect,width:W,height:H}=inlay(root,w-.046,h-.046,r-.02,.098,colors,phone?384:768);
    a.save();a.translate(W/2,H/2);
    a.strokeStyle='#ffffff33';a.lineWidth=1.5;
    for(let i=0;i<13;i++){
     a.beginPath();a.ellipse(0,0,W*.31+i*6,W*.11+i*4,-.46+i*.033,0,Math.PI*2);a.stroke();
    }
    a.restore();
    if(phone){
     const x=-w/2+.4,y=h/2-.45;
     body(back,.53,.72,.075,.165,ink,.136,x,y);
     const glass=finish(0x172347,.51,.13,1);
     for(const v of [-.163,.163]){
      body(back,.295,.295,.066,.147,alloy,.19,x,y+v);
      body(back,.243,.243,.034,.121,ink,.224,x,y+v);
      body(back,.164,.164,.019,.081,glass,.244,x,y+v);
      body(back,.039,.039,.009,.019,porcelain,.255,x-.032,y+v+.037);
     }
     body(back,.093,.093,.018,.046,porcelain,.11,x+.364,y+.143);
     body(back,.045,.31,.08,.02,alloy,0,w/2,.61);
     body(back,.045,.21,.08,.02,alloy,0,w/2,.27);
     rect(W*.34,H*.86,W*.32,3,'#ffffffaa',1);
    }else{
     // Slotted vents and a recessed connector strip on the lower edge.
     batch(back,new T.BoxGeometry(.031,.114,.012),ink,40,(o,i)=>{
      o.position.set((i-19.5)*.084,h*.389,.101);
     });
     body(back,1.84,.24,.03,.08,ink,.109,0,-h*.376);
     for(let i=-1;i<=1;i++){
      body(back,.38,.108,.022,.048,alloy,.132,.54*i,-h*.376);
      body(back,.32,.068,.016,.031,ink,.146,.54*i,-h*.376);
     }
     body(root,.048,.048,.012,.023,ink,.134,0,h/2-.045);
    }
    // A small raised emblem follows each project's visual language.
    if(mint||studio){
     const ring=new T.TorusGeometry(.19,.038,10,36);
     for(const side of [-1,1]){
      const arc=mesh(ring,mint?gold:porcelain);
      arc.position.set(side*.086,side*.066,.142);back.add(arc);
     }
    }else if(cms){
     for(let i=-1;i<=1;i++)body(back,.64,.132,.047,.06,i?porcelain:enamel,.133,i*.11,i*.2);
    }else{
     for(let i=0;i<6;i++)body(back,.127,1.03,.05,.062,porcelain,.13+i*.001).rotation.z=i*Math.PI/6;
    }
   }
   function device(root:Three.Group,w:number,h:number){
    const phone=h>w,r=phone?.27:.16;
    body(root,w,h,.19,r,alloy);
    body(root,w-.035,h-.035,.055,r-.015,ink,.105);
    shadow(root,w,h,-.26);
    displayBack(root,w,h,r,phone);
    if(phone){
     body(root,.045,.46,.085,.02,alloy,0,w/2,.47);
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
     text(kind==='peach'?'qubstudio / Digital experiences':kind==='lavender'?'Workspace / Content systems':'sviat.studio / Selected experiments',269,51,31);
    }
    const glare=()=>rect(0,0,W,H,gradient('#ffffff19','#ffffff00','#ffffff05','#ffffff00'));
    return {...art,glare};
   }
   await yieldToBrowser();if(disposed)return;
   if(kind==='hero'||kind==='peach'){
    const hero=kind==='hero';
    function design(root:Three.Group,mobile=false){
     const {a,rect,text,width:W,height:H,glare}=device(root,mobile?1.5:4.48,mobile?2.95:2.96);
     const base=mobile?0:78;
     rect(0,mobile?80:base,W,H-(mobile?126:base),hero?'#f4efe4':'#fa6841');
     const x=mobile?42:hero?70:236,y=mobile?163:174;
     text(hero?'DESIGN  /  DEVELOPMENT':'qubstudio',x,y,hero?32:48);
     text(hero?'Thoughtfully':'Ideas into',x,y+133,mobile?81:hero?84:94,'#132120','Arial',700);
     text(hero?'built experiences.':'experiences.',x,y+239,mobile?81:hero?84:94,'#132120','Arial',700);
     if(!mobile){
      rect(hero?322:x,y+292,302,73,'#172724',40);text('Explore the work   ↗',(hero?322:x)+31,y+340,26,'white');
     }
     // Ribbed loop drawn in the screen's own coordinate system.
     a.save();a.translate(mobile?320:1032,mobile?772:433);
     if(!mobile)a.scale(.75,.82);
     a.rotate(-.72);
     for(let i=0;i<64;i++){
      const t=i*Math.PI/32;
      a.save();a.translate(153*Math.cos(t),179*Math.sin(t));
      a.rotate(t+.5*Math.sin(t*2));
      const g=a.createLinearGradient(-95,0,95,0);
      g.addColorStop(0,hero?'#79241d':'#842533');
      g.addColorStop(.48,hero?'#ff5423':'#ffba8f');
      g.addColorStop(1,hero?'#ffbc71':'#fff9df');
      rect(-94,-29,188,58,g,28);
      a.strokeStyle='#fff8e488';a.lineWidth=2;a.stroke();a.restore();
     }
     a.restore();
     text(hero?'01 / Interface   02 / Content   03 / Delivery':'01  /  Selected work',hero?315:x,H-99,mobile?34:24);
     glare();
    }
    design(part(0,.22,-.22,0,.16,-1,hero?.025:-.06));
    if(hero){
     const code=part(-2.05,-.78,.53,-.95,.44,1.24,.07,.22);
     body(code,1.83,1.64,.105,.125,ink);shadow(code,1.83,1.64,-.06);
     const editor=inlay(code,1.78,1.59,.11,.055,['#36534b','#122227']);
     editor.text('</>',72,284,220,'#ffa67a','Consolas',700);
     const {rect,text,gradient}=face(code,1.77,1.58,.095,.055,720);
     rect(0,0,720,660,gradient('#263c3b','#0b171e'));
     text('‹ / ›',40,74,49,'#ff915d');text('experience.tsx',175,70,43,'#fffaf1','Consolas');
     rect(35,105,650,2,'#59716c');
     ['const experience = {','  design: "thoughtful",','  content: connected,','  components: reusable,','  performance: essential','};','','export default Build;'].forEach((line,i)=>
      text(line,37,179+i*55,43,i===0||i===7?'#ff986a':'#c4e9d8','Consolas'));
     const perf=part(1.91,-.82,.6,1.03,-.29,1.12,-.04,.11);
     body(perf,1.74,1.15,.14,.15,porcelain);shadow(perf,1.74,1.15,-.09);
     const meter=inlay(perf,1.69,1.1,.13,.073,['#fcf7ea','#c0c6bd']);
     for(let i=0;i<5;i++)meter.rect(92+i*70,186-i*21,45,48+i*21,'#163e38',17);
     const ui=face(perf,1.69,1.1,.13,.072,640);
     ui.rect(0,0,640,430,'#fffdf5');ui.text('PERFORMANCE',45,71,43);ui.text('Built to feel fast.',45,152,63);
     for(let i=0;i<10;i++)body(perf,.108,.085+i*.03,.048,.04,i<6?alloy:enamel,.104,-.66+.147*i,-.41+i*.015);
     const badge=part(-.08,-1.76,.16,0,-.45,.48);
     body(badge,2.44,.4,.09,.19,ink);
     const reverseTag=inlay(badge,2.38,.36,.17,.048,['#344846','#122727']);
     reverseTag.text('WORDPRESS  ×  REACT',42,54,38,'#fff9ed');
     const tag=face(badge,2.38,.36,.17,.048,700);
     tag.rect(0,0,700,110,'#182723');tag.text('WORDPRESS  ×  REACT',54,72,52,'#fff9ed');
    }else{
     design(part(-2.17,-.66,.62,-1.04,-.12,1.4,.11,.25),true);
     const capsule=new T.CapsuleGeometry(.195,.74,8,24);
     const band=new T.TorusGeometry(.194,.014,8,32);
     [porcelain,enamel,ink].forEach((m,i)=>{
      const root=part(.58+i*.51,-1.19,.4+i*.12,(i-1)*.48,-.94,i*.48+.54,-.6);
      root.add(mesh(capsule,m));
      const trim=mesh(band,alloy);trim.rotation.x=quarter;trim.position.y=-.17;root.add(trim);
      shadow(root,.45,1.14,-.2);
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
     rect(41,850+i*105,61,61,'#bde5cb',30);
     text(['↗','↙','▤'][i],55,894+i*105,35);
     text(v,130,895+i*105,37);
     rect(130,928+i*105,452,2,'#cbdbd2');
    });
    glare();
    const card=part(-.95,-.56,.75,-.65,-.45,1.5,.16,.24);
    body(card,2.87,1.8,.065,.16,gold);shadow(card,2.87,1.8,-.05);
    const stripe=inlay(card,2.85,1.78,.15,.034,['#236355','#092d29','#0e443b'],768);
    stripe.rect(0,55,768,101,'#101b21');
    stripe.rect(43,191,495,78,'#fcf8de',9);
    for(let i=0;i<17;i++)stripe.rect(53+i*28,203,13,54,'#d1e3cb',4);
    stripe.text('First Iraqi Bank',210,416,45,'#fff4ce');
    stripe.text('DEBIT',602,414,33,'#fff4ce');
    body(stripe.back,.33,.218,.009,.05,alloy,.041,.969,.04);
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
    body(card,.411,.308,.009,.049,ink,.057,-1,.01);
    for(let i=0;i<6;i++)body(card,.19,.088,.009,.019,gold,.064,-1+(i%2?1:-1)*.104,.01+((i>>1)-1)*.102);
    body(card,.144,.145,.012,.034,ink,.072,-1,.01);
    body(card,.115,.116,.01,.026,gold,.08,-1,.01);
    for(let i=0;i<4;i++){
     a.beginPath();a.arc(250,330,39+i*21,-.75,.75);a.strokeStyle='#fff1bd';a.lineWidth=9;a.stroke();
    }
    const secure=part(-1.04,1.04,.24,-.3,.45,.67,.03);
    body(secure,2.13,.57,.1,.28,porcelain);shadow(secure,2.13,.57,-.06);
    const lock=inlay(secure,2.08,.52,.25,.052,['#0a352a','#387559']);
    lock.text('SECURE ACCESS',59,81,45,'#fffdf3');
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
     rect(x,312,272,243,'#cfc4ed',44);
     rect(x,298,272,243,['#c5abff','#332257','#fca884'][i],44);
     for(let j=0;j<3;j++)rect(x+42+j*24,336,13,13,i===1?'#c4bcf9':'#39275a',7);
     text(title,x+51,462,76,i===1?'#ffffff':'#271f40');
     if(i<2)rect(x+294,405,27,27,'#6e44d9',14);
    });
    text('One system. Every touchpoint.',155,653,37);glare();
    function moduleTile(root:Three.Group,heading:string,line:string,dark=false){
     body(root,2.03,.92,.115,.128,dark?ink:porcelain);shadow(root,2.03,.92,-.07);
     const rear=inlay(root,1.99,.88,.113,.06,dark?['#452e76','#25193f']:['#e3d9fe','#9987ca']);
     rear.text(heading,39,94,42,dark?'#ffffff':'#261747');
     for(let i=0;i<7;i++)body(rear.back,.083,.145,.025,.024,gold,.081,(i-3)*.178,-.193);
     const art=face(root,1.99,.88,.113,.06,760);
     art.rect(0,0,760,350,dark?'#281e45':'#fffcf4');
     art.text(heading,44,94,63,dark?'white':'#2f2353');
     art.rect(45,136,670,3,dark?'#675888':'#e0dfee');
     art.rect(45,188,91,91,'#af91ff',27);art.text('✓',66,255,60);
     art.text(line,167,250,45,dark?'#dbceff':'#543e85');
    }
    moduleTile(part(-1.59,-1.18,.52,-.43,-.89,1.31,.06,.12),'Content library','Reusable sections');
    moduleTile(part(1.18,-1.28,.78,.54,-.88,1.44,-.03,.16),'Translation sync','EN  →  DE  →  FR',true);
    moduleTile(part(1.66,1.72,.4,.5,.74,.91,.1,.15),'API delivery','Ready to publish');
   }else{
    const board=part(0,0,-.52,.32,-.4,-1.52);
    const laminate=finish(0x163c53,.38,.43),copper=finish(0xcc7542,.74,.27);
    body(board,3.91,3.91,.16,.18,laminate);shadow(board,3.91,3.91,-.22);
    const rear=reverse(board);
    function radial(item:Three.Object3D,side:number,x:number,y:number,z:number){
     item.rotation.set(0,0,side*quarter);
     item.position.set(x,y,z).applyQuaternion(item.quaternion);
    }
    function routing(parent:Three.Group,back:boolean){
     const pcb=face(parent,3.87,3.87,.16,.083,1100,true);
     pcb.rect(0,0,1100,1100,pcb.gradient('#326487','#0b314c','#215276'));
     const a=pcb.a;a.translate(550,550);
     for(let edge=0;edge<4;edge++){
      a.rotate(quarter);
      for(let i=0;i<16;i++){
       const k=i-7.5,x=k*(back?24:41.2),y=back?301+(i%4)*28:481+(i%3)*26;
       const end=k*(back?42:48),start=back?183:438;
       a.beginPath();a.moveTo(x,back?-135:-331);a.lineTo(x,-start);
       a.lineTo(end,-start-Math.abs(end-x)*.7);a.lineTo(end,-y);
       a.strokeStyle=i%3?'#6eb4d2':'#c1e9f5';a.lineWidth=back?3:4;a.stroke();
       pcb.rect(end-9,-y-9,18,18,'#ffc56b',9);pcb.rect(end-4,-y-4,8,8,'#091f34',4);
       if(!back)pcb.rect(x-14,-442,28,81,'#e0c098',6);
      }
      pcb.rect(414,414,107,107,'#081b2b',54);
      pcb.rect(419,419,97,97,'#cca467',49);
      pcb.rect(-358,-537,716,2,'#98cadd');
      if(back){
       for(let j=0;j<7;j++)pcb.rect(397+j*17,-356,7,240-j*13,'#5389a5',3);
       pcb.rect(-312,-465,624,3,'#72acc6');
      }
     }
     if(back){
      pcb.text('ambiq',-120,-478,83,'#ffffff');
      pcb.text('APOLLO  /  ULTRA LOW POWER',-224,525,30,'#dbf3ff');
     }
     // Recessed screw heads and their machined collars.
     batch(parent,new T.TorusGeometry(.13,.026,8,28),alloy,4,(o,i)=>radial(o,i,1.644,1.644,.107));
     batch(parent,new T.CylinderGeometry(.102,.112,.047,24),ink,4,(o,i)=>{
      radial(o,i,1.644,1.644,.108);o.rotateX(quarter);
     });
     batch(parent,new T.BoxGeometry(.128,.024,.008),alloy,4,(o,i)=>{
      radial(o,i,1.644,1.644,.133);o.rotateZ(.45);
     });
    }
    routing(board,false);routing(rear,true);
    // Ceramic capacitors with separate metal end caps on all four banks.
    batch(rear,new T.BoxGeometry(.12,.19,.083),porcelain,32,(o,i)=>
     radial(o,i>>3,(i%8-3.5)*.274,1.43,.127));
    batch(rear,new T.BoxGeometry(.134,.055,.095),alloy,64,(o,i)=>
     radial(o,i>>4,((i>>1)%8-3.5)*.274,1.43+(i%2?1:-1)*.091,.13));
    body(rear,1.36,1.36,.055,.095,ink,.11);
    batch(rear,new T.CylinderGeometry(.047,.055,.037,12),gold,81,(o,i)=>{
     o.position.set((i%9-4)*.14,(Math.floor(i/9)-4)*.14,.154);o.rotation.x=quarter;
    });
    const chip=part(0,0,-.221,0,0,0);
    body(chip,2.49,2.49,.35,.115,ink);shadow(chip,2.49,2.49,-.18);
    // Bent gull-wing leads sit flush on the board solder lands.
    const profile=new T.Shape();
    profile.moveTo(1.18,-.02);profile.lineTo(1.3,-.02);
    profile.quadraticCurveTo(1.35,-.02,1.38,-.085);
    profile.lineTo(1.412,-.142);profile.lineTo(1.544,-.142);
    profile.lineTo(1.544,-.178);profile.lineTo(1.39,-.178);
    profile.lineTo(1.32,-.06);profile.lineTo(1.18,-.06);profile.closePath();
    const lead=new T.ExtrudeGeometry(profile,{depth:.074,bevelSegments:2,bevelSize:.007,bevelThickness:.007,curveSegments:4});
    lead.rotateY(quarter);lead.rotateX(quarter);lead.translate(-.037,0,0);
    batch(chip,lead,gold,64,(o,i)=>radial(o,i>>4,(i%16-7.5)*.145,0,0));
    const underside=reverse(chip);
    body(underside,1.84,1.84,.025,.08,copper,.177);
    batch(underside,new T.BoxGeometry(.386,.386,.022),gold,16,(o,i)=>
     o.position.set((i%4-1.5)*.426,(Math.floor(i/4)-1.5)*.426,.199));
    body(chip,1.55,1.55,.065,.045,alloy,.212);
    const die=face(chip,1.51,1.51,.032,.246,512,true);
    die.rect(0,0,512,512,die.gradient('#de9f56','#49367b','#45c8be'));
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const x=12+i*123,y=12+j*123;
     die.rect(x,y,118,118,(i+j)%3?'#11193abb':'#468faaa8',2);
     for(let k=0;k<13;k++)die.rect(x+7,y+7+k*8,102,3,k%4?'#96d5ff88':'#e7bc68');
    }
    batch(chip,new T.BoxGeometry(.05,.32,.024),gold,48,(o,i)=>{
     radial(o,Math.floor(i/12),(i%12-5.5)*.126,.926,.208);o.rotateX(-.19);
    });
    const lid=part(0,0,.16,-.67,.72,1.75);
    const inner=reverse(lid);
    body(inner,1.99,1.99,.03,.08,copper,.089);
    body(inner,1.63,1.63,.02,.065,alloy,.11);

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
    const ty=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tx=ty*camera.aspect,left=-.93,right=.93,top=kind==='hero'?.60:kind==='blue'&&!compact?.74:.83;
    const intervals=(z:number)=>{let xmin=-Infinity,xmax=Infinity,ymin=-Infinity,ymax=Infinity;for(const {world:p} of fitPoints){const dz=z-p.z;if(dz<.55)return null;xmin=Math.max(xmin,p.x-right*tx*dz);xmax=Math.min(xmax,p.x-left*tx*dz);ymin=Math.max(ymin,p.y-top*ty*dz);ymax=Math.min(ymax,p.y-bottomLimit*ty*dz)}return xmin<=xmax&&ymin<=ymax?{x:(xmin+xmax)/2,y:(ymin+ymax)/2}:null};
    let low=.6,high=46;for(let i=0;i<12;i++){const mid=(low+high)/2;if(intervals(mid))high=mid;else low=mid}
    const z=Math.max(baseDistance*(compact?.65:.92),high+.08),center=intervals(z)!;
    const blend=instant?1:.12;camera.position.x=T.MathUtils.lerp(camera.position.x,center.x,blend);camera.position.y=T.MathUtils.lerp(camera.position.y,center.y,blend);
    // Stay clear of edges throughout the transition, including a paused rotation.
    let safeZ=z;for(const {world:p} of fitPoints){const x=p.x-camera.position.x,y=p.y-camera.position.y;safeZ=Math.max(safeZ,p.z+x/(tx*(x>=0?right:left)),p.z+y/(ty*(y>=0?top:bottomLimit)))}
    camera.position.z=Math.max(safeZ,T.MathUtils.lerp(camera.position.z,z,blend));
   }
   const [pitch,yaw,roll]=kind==='blue'?[.31,-.4,-.06]:[.14,-.36,-.07];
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
    const ry=yaw+state.current.turn+(moving?state.current.px*.52+scroll*.29+Math.sin(time*.64)*.038:0);
    const rx=pitch+(moving?state.current.py*.27+scroll*.14+Math.sin(time*.85)*.016:0);
    group.rotation.y+=(ry-group.rotation.y)*damp;
    group.rotation.x+=(rx-group.rotation.x)*damp;
    group.rotation.z=roll+(moving?Math.sin(time*.55)*.016:0);
    group.scale.setScalar(1-intro*.12);
    fitCamera(state.current.reduced);renderer.render(scene,camera)};
   wake.current=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(tick)};
   const contextLost=()=>{contextFailed=true;cleanup();onFailure()};
   canvas.addEventListener('webglcontextlost',contextLost);
   group.rotation.set(pitch,yaw,roll);fitCamera(true);
   cleanup=()=>{wake.current=()=>{};cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextlost',contextLost);releaseResources()};
   // Upload each full-resolution texture in its own task. The first visible render
   // otherwise uploads every canvas and generates all mipmaps in one blocking frame.
   for(const texture of textures){await yieldToBrowser();if(disposed||contextFailed)return;renderer.initTexture(texture)}
   await yieldToBrowser();if(disposed||contextFailed)return;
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
