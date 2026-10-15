'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {createContext,useContext,useEffect,useRef,useState,type ComponentProps,type ReactNode} from 'react';

const Navigation=createContext<(href:string)=>void>(()=>{});
const ease='cubic-bezier(.76,0,.24,1)';
const titles:Record<string,string>={'/':'Selected work','/work/fib-bank/':'FIB Bank','/work/qubstudio/':'Qubstudio','/work/saas-platforms/':'Behind the SaaS','/work/ambiq/':'Ambiq'};
export function PageTransitions({children}:{children:ReactNode}){
 const pathname=usePathname(),router=useRouter(),curtain=useRef<HTMLDivElement>(null);
 const [label,setLabel]=useState('Selected work');
 const busy=useRef(false),animations=useRef<Animation[]>([]),timer=useRef<ReturnType<typeof setTimeout>|null>(null),initial=useRef(true);
 const cancel=()=>{animations.current.forEach(a=>a.cancel());animations.current=[];if(timer.current)clearTimeout(timer.current)};
 const play=(element:Element|null,frames:Keyframe[],options:KeyframeAnimationOptions)=>{const a=element?.animate(frames,options);if(a)animations.current.push(a);return a};
 useEffect(()=>{
  const covered=busy.current;cancel();busy.current=false;
  if(initial.current){initial.current=false;return cancel;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return cancel;
  const main=document.querySelector('main');
  if(covered){
   busy.current=true;
   const reveal=play(curtain.current,[{transform:'translateY(0)'},{transform:'translateY(-101%)'}],{duration:650,easing:ease,fill:'forwards'});
   if(reveal)reveal.onfinish=()=>{busy.current=false};
  }
  play(main,[{opacity:.25,transform:'translateY(55px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:850,easing:'cubic-bezier(.16,1,.3,1)',delay:covered?140:0});
  play(main?.querySelector('h1')??null,[{opacity:0,transform:'translateY(40px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0% 0)'}],{duration:850,delay:covered?280:100,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
  return cancel;
 },[pathname]);
 const navigate=async(href:string)=>{
  if(busy.current)return;cancel();busy.current=true;
  const url=new URL(href,location.href);setLabel(titles[url.pathname]||'Sviat studio');
  play(document.querySelector('main'),[{opacity:1,transform:'translateY(0) scale(1)'},{opacity:.35,transform:'translateY(-30px) scale(.98)'}],{duration:460,easing:ease,fill:'forwards'});
  const cover=play(curtain.current,[{transform:'translateY(101%)'},{transform:'translateY(0)'}],{duration:460,easing:ease,fill:'forwards'});
  try{await cover?.finished}catch{return}
  // Recover if navigation fails; never leave the screen behind the curtain.
  timer.current=setTimeout(()=>{cancel();busy.current=false},6000);
  router.push(href);
 };
 return <Navigation.Provider value={navigate}>{children}<div className="page-curtain" ref={curtain} aria-hidden="true"><span className="curtain-kicker">SVIAT / SELECTED WORK</span><span className="curtain-label">{label}<i>✳</i></span><span className="curtain-foot">THOUGHTFULLY BUILT.</span></div></Navigation.Provider>;
}
export default function TransitionLink(props:ComponentProps<typeof Link>){
 const navigate=useContext(Navigation);
 return <Link {...props} prefetch={props.target==='_blank'?false:props.prefetch} onNavigate={e=>{
  props.onNavigate?.(e);const href=String(props.href),url=new URL(href,location.href);
  if(url.pathname===location.pathname||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();navigate(href);
 }}/>;
}
