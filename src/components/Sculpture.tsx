'use client';
import {useEffect,useRef,useState} from 'react';
import type {SceneController,SceneSize,SceneState} from '@/lib/sculpture-engine';

const names:Record<string,string>={hero:'A website, in pieces',mint:'Banking, in layers',peach:'A studio in motion',lavender:'A connected content system',blue:'Inside the technology'};

export default function Sculpture({kind}:{kind:string}){
 const host=useRef<HTMLDivElement>(null),send=useRef(()=>{});
 const input=useRef<SceneState>({spread:false,paused:false,turn:0,px:0,py:0,scroll:0,visible:true,reduced:false});
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[spread,setSpread]=useState(false),[paused,setPaused]=useState(false);
 useEffect(()=>{input.current.spread=spread;input.current.paused=paused;send.current()},[spread,paused]);
 useEffect(()=>{
  const el=host.current!,compact=matchMedia('(max-width:700px)').matches,motion=matchMedia('(prefers-reduced-motion:reduce)');
  let disposed=false,started=false,fallingBack=false,worker:Worker|undefined,local:SceneController|undefined,canvas:HTMLCanvasElement|undefined,visible=true,measureFrame=0,drag=false,previousX=0,startX=0,startY=0,touchAxis:'pending'|'horizontal'|'vertical'='pending',activePointer:number|null=null;
  let size:SceneSize={width:1,height:1,pixelRatio:1,bottomLimit:-.65};
  input.current={spread:false,paused:false,turn:0,px:0,py:0,scroll:0,visible:true,reduced:motion.matches};
  setReady(false);setFailed(false);setSpread(false);setPaused(false);
  const update=()=>{if(disposed)return;input.current.visible=visible&&!document.hidden;input.current.reduced=motion.matches;worker?.postMessage({type:'update',state:input.current});local?.update({...input.current})};
  send.current=update;
  const measure=()=>{
   measureFrame=0;if(disposed)return;
   const bounds=el.getBoundingClientRect(),controls=el.parentElement?.querySelector('.sculpture-controls')?.getBoundingClientRect();
   const next={width:el.clientWidth,height:el.clientHeight,pixelRatio:devicePixelRatio,bottomLimit:controls?1-2*(controls.top-bounds.top-14)/Math.max(1,bounds.height):-.65};
   if(next.width&&next.height&&(next.width!==size.width||next.height!==size.height||next.pixelRatio!==size.pixelRatio||Math.abs(next.bottomLimit-size.bottomLimit)>.001)){
    size=next;worker?.postMessage({type:'resize',size});local?.resize(size);
   }
   const progress=Math.max(0,Math.min(1,(innerHeight-bounds.top)/(innerHeight+bounds.height)));
   input.current.scroll=kind==='hero'?Math.max(0,Math.min(1,-bounds.top/innerHeight))*1.8:Math.max(0,.45-progress)*1.8;update();
  };
  const scheduleMeasure=()=>{if(!measureFrame)measureFrame=requestAnimationFrame(measure)};
  const showReady=()=>{if(disposed)return;el.dataset.renderer=worker?'worker':'main';setReady(true);setFailed(false);scheduleMeasure()};
  const fail=()=>{if(!disposed){setReady(false);setFailed(true)}};
  const newCanvas=()=>{canvas?.remove();canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.width='100%';canvas.style.height='100%';el.appendChild(canvas);return canvas};
  const fallback=async()=>{
   if(disposed||fallingBack)return;fallingBack=true;worker?.terminate();worker=undefined;setReady(false);
   const replacement=newCanvas();
   try{const {createSculpture}=await import('@/lib/sculpture-engine');if(disposed)return;local=createSculpture(replacement,kind,compact,showReady,fail);local.resize(size);local.update({...input.current})}catch{fail()}
  };
  const start=()=>{
   if(started||disposed)return;started=true;measure();const target=newCanvas();
   if(typeof Worker!=='undefined'&&typeof target.transferControlToOffscreen==='function'){
    try{
     worker=new Worker(new URL('../lib/sculpture.worker.ts',import.meta.url));
     worker.onmessage=(event:MessageEvent<{type:string}>)=>{if(event.data.type==='ready')showReady();else if(event.data.type==='failed')void fallback()};
     worker.onerror=(event)=>{event.preventDefault();void fallback()};
     const offscreen=target.transferControlToOffscreen();
     worker.postMessage({type:'init',canvas:offscreen,kind,compact,size,state:input.current},[offscreen]);
    }catch{void fallback()}
   }else void fallback();
  };
  const resize=new ResizeObserver(scheduleMeasure);resize.observe(el);
  // Reserve space for controls when they appear after shader warmup.
  const controlsObserver=new MutationObserver(scheduleMeasure);controlsObserver.observe(el.parentElement!,{childList:true});
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});visibility.observe(el);
  const lazy=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){lazy.disconnect();start()}},{rootMargin:compact?'160px':'400px'});lazy.observe(el);
  const move=(event:PointerEvent)=>{
   if(event.pointerType==='touch'){
    if(!drag||event.pointerId!==activePointer)return;
    const dx=event.clientX-startX,dy=event.clientY-startY;
    if(touchAxis==='pending'){
     if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
     touchAxis=Math.abs(dx)>Math.abs(dy)*1.25?'horizontal':'vertical';
    }
    // Leave vertical/diagonal gestures to native scrolling. Never preventDefault.
    if(touchAxis!=='horizontal')return;
    input.current.turn+=(event.clientX-previousX)*.008;previousX=event.clientX;update();return;
   }
   const r=el.getBoundingClientRect();input.current.px=(event.clientX-r.left)/r.width-.5;input.current.py=(event.clientY-r.top)/r.height-.5;
   if(drag&&event.pointerId===activePointer){input.current.turn+=(event.clientX-previousX)*.008;previousX=event.clientX}update();
  };
  const down=(event:PointerEvent)=>{
   if(event.button!==0||!event.isPrimary||activePointer!==null)return;
   drag=true;activePointer=event.pointerId;startX=previousX=event.clientX;startY=event.clientY;touchAxis='pending';
   if(event.pointerType!=='touch')el.setPointerCapture(event.pointerId);
  };
  const up=()=>{drag=false;activePointer=null;touchAxis='pending'};
  const leave=()=>{if(!drag){input.current.px=0;input.current.py=0;update()}};
  el.addEventListener('pointermove',move);el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);el.addEventListener('pointerleave',leave);
  window.addEventListener('scroll',scheduleMeasure,{passive:true});window.addEventListener('resize',scheduleMeasure,{passive:true});document.addEventListener('visibilitychange',update);motion.addEventListener('change',update);
  return()=>{disposed=true;send.current=()=>{};cancelAnimationFrame(measureFrame);lazy.disconnect();visibility.disconnect();resize.disconnect();controlsObserver.disconnect();worker?.terminate();local?.dispose();canvas?.remove();window.removeEventListener('scroll',scheduleMeasure);window.removeEventListener('resize',scheduleMeasure);document.removeEventListener('visibilitychange',update);motion.removeEventListener('change',update);el.removeEventListener('pointermove',move);el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('lostpointercapture',up);el.removeEventListener('pointerleave',leave)};
 },[kind]);
 return <div className={`sculpture ${ready?'is-ready':''}`}>{!ready&&<div className="sculpture-loading" role="status"><span className={failed?'':'loading-orbit'}/><span>{failed?'3D preview unavailable on this device':'Preparing the scene'}</span></div>}<div className="sculpture-canvas" ref={host} role="img" aria-label={`${names[kind]||'Interactive project study'}. Decorative 3D illustration; project details are available in the accompanying text.`}/><div className="sculpture-title">{names[kind]}<span>{ready?'SWIPE TO ROTATE · OR USE CONTROLS':'3D PROJECT STUDY'}</span></div>{ready&&<div className="sculpture-controls"><button aria-pressed={spread} onClick={()=>setSpread(!spread)}>{spread?'Assemble −':'Explore layers +'}</button><button aria-label={`Rotate ${names[kind]}`} onClick={()=>{input.current.turn+=Math.PI/4;send.current()}}><span aria-hidden="true">↻</span><span className="control-label">Rotate</span></button><button aria-label={paused?'Resume motion':'Pause motion'} aria-pressed={paused} onClick={()=>setPaused(!paused)}><span aria-hidden="true">{paused?'▶':'Ⅱ'}</span><span className="control-label">{paused?'Play':'Pause'}</span></button></div>}</div>;
}
