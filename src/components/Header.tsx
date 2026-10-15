'use client';
import TransitionLink from '@/components/PageTransitions';
import Arrow from '@/components/Arrow';
import {useEffect,useRef,useState} from 'react';
export default function Header(){
 const[open,setOpen]=useState(false);const toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[open]);
 return <header className="site-header"><TransitionLink className="wordmark" href="/" aria-label="Sviat home">sviat<span>✳</span></TransitionLink><nav id="main-navigation" aria-label="Main navigation" className={open?'open':''}><TransitionLink onClick={()=>setOpen(false)} href="/#work">Selected work</TransitionLink><TransitionLink onClick={()=>setOpen(false)} href="/#approach">Approach</TransitionLink><TransitionLink onClick={()=>setOpen(false)} href="/#about">About me</TransitionLink></nav><TransitionLink className="header-contact" onClick={()=>setOpen(false)} href="/#contact">Let’s talk <span><Arrow direction="up-right"/></span></TransitionLink><button ref={toggle} className="menu-toggle" aria-controls="main-navigation" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Close':'Menu'} <span>{open?'−':'+'}</span></button></header>
}
