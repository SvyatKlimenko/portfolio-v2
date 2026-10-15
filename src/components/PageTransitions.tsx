'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {createContext,useContext,useEffect,useRef,useState,type ComponentProps,type ReactNode} from 'react';

type NavigationOptions={replace?:boolean;scroll?:boolean};
const Navigation=createContext<((href:string,options:NavigationOptions)=>void)|null>(null);
const ease='cubic-bezier(.76,0,.24,1)';
const titles:Record<string,string>={'/':'Selected work','/work/fib-bank/':'FIB Bank','/work/qubstudio/':'Qubstudio','/work/saas-platforms/':'Behind the SaaS','/work/ambiq/':'Ambiq'};
export function PageTransitions({children}:{children:ReactNode}){
 const pathname=usePathname(),router=useRouter(),curtain=useRef<HTMLDivElement>(null);
 const [label,setLabel]=useState('Selected work');

 const title=useRef<HTMLSpanElement>(null),star=useRef<HTMLElement>(null);
 const busy=useRef(false),animations=useRef<Animation[]>([]),timer=useRef<ReturnType<typeof setTimeout>|null>(null),initial=useRef(true);
 const cancel=()=>{animations.current.forEach(a=>a.cancel());animations.current=[];if(timer.current){clearTimeout(timer.current);timer.current=null}};
 const play=(element:Element|null,frames:Keyframe[],options:KeyframeAnimationOptions)=>{const a=element?.animate(frames,options);if(a)animations.current.push(a);return a};
 useEffect(()=>{
  const covered=busy.current;cancel();busy.current=false;
  if(initial.current){initial.current=false;return cancel;}
  const heading=document.querySelector<HTMLElement>('main h1');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return cancel;
  const main=document.querySelector('main');
  if(covered){
   busy.current=true;
   play(title.current,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-28px)'}],{duration:360,delay:180,easing:'ease-in',fill:'forwards'});
   play(star.current,[{opacity:1,transform:'rotate(0deg) scale(1)',offset:0},{opacity:1,transform:'rotate(145deg) scale(1.08)',offset:.65},{opacity:0,transform:'rotate(225deg) scale(.95)',offset:1}],{duration:830,easing:'linear',fill:'forwards'});
   const reveal=play(curtain.current,[{transform:'translateY(0)'},{transform:'translateY(-101%)'}],{duration:650,delay:180,easing:ease,fill:'both'});
   if(reveal)reveal.onfinish=()=>{busy.current=false};
  }
  play(main,[{opacity:.25,transform:'translateY(55px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:850,easing:'cubic-bezier(.16,1,.3,1)',delay:covered?320:0});
  play(main?.querySelector('h1')??null,[{opacity:0,transform:'translateY(40px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0% 0)'}],{duration:850,delay:covered?460:100,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
  return cancel;
 },[pathname]);
 const navigate=async(href:string,options:NavigationOptions)=>{
  if(busy.current)return;cancel();busy.current=true;
  const url=new URL(href,location.href),path=url.pathname.replace(/\/?$/,'/');setLabel(titles[path]||'Sviat studio');
  play(title.current,[{opacity:0,transform:'translateY(34px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0% 0)'}],{duration:360,delay:70,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
  play(star.current,[{opacity:0,transform:'rotate(-65deg) scale(.65)'},{opacity:1,transform:'rotate(0deg) scale(1)'}],{duration:400,delay:40,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
  play(document.querySelector('main'),[{opacity:1,transform:'translateY(0) scale(1)'},{opacity:.35,transform:'translateY(-30px) scale(.98)'}],{duration:460,easing:ease,fill:'forwards'});
  const cover=play(curtain.current,[{transform:'translateY(101%)'},{transform:'translateY(0)'}],{duration:460,easing:ease,fill:'forwards'});
  try{await cover?.finished}catch{return}
  // Recover if navigation fails; never leave the screen behind the curtain.
  timer.current=setTimeout(()=>{cancel();busy.current=false},6000);
  if(options.replace)router.replace(href,{scroll:options.scroll});else router.push(href,{scroll:options.scroll});
 };
 return <Navigation.Provider value={navigate}>{children}<div className="page-curtain" ref={curtain} aria-hidden="true"><span className="curtain-kicker">SVIAT / SELECTED WORK</span><span className="curtain-label"><span ref={title}>{label}</span><i ref={star}>✳</i></span><span className="curtain-foot">THOUGHTFULLY BUILT.</span></div></Navigation.Provider>;
}
export default function TransitionLink(props:ComponentProps<typeof Link>){
 const navigate=useContext(Navigation);
 return <Link {...props} prefetch={props.target==='_blank'?false:props.prefetch} onClick={e=>{
  props.onClick?.(e);
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(props.target&&props.target!=='_self')||props.download||typeof props.href!=='string')return;
  const url=new URL(props.href,location.href);
  if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
  let id:string;try{id=decodeURIComponent(url.hash.slice(1))}catch{return}
  const target=document.getElementById(id);if(!target)return;
  e.preventDefault();
  let prevented=false;props.onNavigate?.({preventDefault:()=>{prevented=true}});if(prevented)return;
  // The router can skip an unchanged hash. Scroll explicitly on every activation.
  // Avoid adding duplicate history entries when the same section is clicked again.
  if(url.href!==location.href){if(props.replace)history.replaceState(null,'',url.href);else history.pushState(null,'',url.href)}
  if(props.scroll===false)return;
  requestAnimationFrame(()=>{
   const previous=target.getAttribute('tabindex');
   if(previous===null){target.tabIndex=-1;target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true})}
   target.focus({preventScroll:true});
   target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  });
 }} onNavigate={e=>{
  let prevented=false;props.onNavigate?.({preventDefault:()=>{prevented=true;e.preventDefault()}});
  if(prevented||!navigate||typeof props.href!=='string')return;
  const href=props.href,url=new URL(href,location.href);
  if(url.pathname===location.pathname||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();navigate(href,{replace:props.replace,scroll:props.scroll});
 }}/>;
}
