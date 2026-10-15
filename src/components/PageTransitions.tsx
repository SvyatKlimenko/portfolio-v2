'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {createContext,useContext,useEffect,useRef,type ComponentProps,type ReactNode} from 'react';

const Navigation=createContext<(href:string)=>void>(()=>{});
export function PageTransitions({children}:{children:ReactNode}){
 const pathname=usePathname(),router=useRouter();
 const busy=useRef(false),animation=useRef<Animation|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),initial=useRef(true);
 useEffect(()=>{
  busy.current=false;if(timer.current)clearTimeout(timer.current);animation.current?.cancel();
  if(initial.current){initial.current=false;return;}
  const main=document.querySelector('main');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)animation.current=main?.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,easing:'cubic-bezier(.2,.7,.2,1)'})??null;
  return()=>{animation.current?.cancel();if(timer.current)clearTimeout(timer.current)};
 },[pathname]);
 const navigate=async(href:string)=>{
  if(busy.current)return;busy.current=true;
  const main=document.querySelector('main');
  animation.current?.cancel();
  const exit=main?.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-10px)'}],{duration:180,easing:'ease-in',fill:'forwards'});
  animation.current=exit??null;
  try{await exit?.finished}catch{return}
  router.push(href);
  // A failed or interrupted navigation must never leave the current page hidden.
  timer.current=setTimeout(()=>{animation.current?.cancel();busy.current=false},6000);
 };
 return <Navigation.Provider value={navigate}>{children}</Navigation.Provider>;
}
export default function TransitionLink(props:ComponentProps<typeof Link>){
 const navigate=useContext(Navigation);
 return <Link {...props} onNavigate={e=>{
  props.onNavigate?.(e);const href=String(props.href),url=new URL(href,location.href);
  if(url.pathname===location.pathname||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();navigate(href);
 }}/>;
}
