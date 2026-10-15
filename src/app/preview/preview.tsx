'use client';

import {useEffect, useState} from 'react';
import CaseStudyView from '@/components/CaseStudyView';
import {isProjectMediaUrl, type Project} from '@/lib/projects';

export function configuredOrigin(): string | null {
 const value=process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN;
 if (!value) return null;
 try {
  const url=new URL(value);
  return url.origin===value && isProjectMediaUrl(value) ? value : null;
 } catch { return null; }
}

// Accept a bounded, plain content record, never markup or executable instructions.
export function parsePreviewProject(input: unknown): Project {
 if (!input || typeof input!=='object' || Array.isArray(input)) throw new Error('Invalid case study data.');
 const data=input as Record<string,unknown>;
 const text=(key:string,fallback='',limit=10000):string=>{
  if (data[key]===undefined) return fallback;
  if (typeof data[key]!=='string' || data[key].length>limit) throw new Error(`Invalid ${key} field.`);
  return data[key].trim()||fallback;
 };
 const list=(key:string):string[]=>{
  if (data[key]===undefined) return [];
  if (!Array.isArray(data[key]) || data[key].length>50 || !data[key].every(item=>typeof item==='string' && item.length<=5000)) throw new Error(`Invalid ${key} list.`);
  return data[key].map(item=>item.trim()).filter(Boolean);
 };
 const color=text('color','mint',30);
 if (!['mint','peach','lavender','blue'].includes(color)) throw new Error('Choose a supported 3D scene.');
 const url=text('url','',2048);
 if (url) {
  let valid=false;
  try {const parsed=new URL(url); valid=parsed.protocol==='https:' && !parsed.username && !parsed.password;} catch {}
  if (!valid) throw new Error('The project website must use a valid HTTPS URL.');
 }
 const socialImage=text('socialImage','',2048);
 const slug=text('slug','draft',200);
 if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid project address.');
 if (socialImage && !isProjectMediaUrl(socialImage)) throw new Error('Invalid social image URL.');
 if (socialImage && new URL(socialImage).protocol==='http:' && new URL(socialImage).origin!==configuredOrigin()) throw new Error('Local preview media must come from the configured WordPress origin.');
 if (data.order!==undefined && (typeof data.order!=='number' || !Number.isFinite(data.order))) throw new Error('Invalid project order.');
 return {
  slug,name:text('name','Untitled case study',300),
  category:text('category','Category',300),year:text('year','Period',100),
  role:text('role','Your role',500),intro:text('intro','Add a short introduction.'),
  challenge:text('challenge','Describe the challenge.'),outcome:text('outcome','Describe the outcome.'),
  approach:list('approach'),tags:list('tags'),color,url,socialImage,
  seoTitle:text('seoTitle','',300),seoDescription:text('seoDescription','',1000),
 };
}

export default function Preview() {
 const [project,setProject]=useState<Project|null>(null);
 const [message,setMessage]=useState('Preparing editorial preview…');
 const [error,setError]=useState(false);
 useEffect(()=>{
  const origin=configuredOrigin();
  if (!origin) {setMessage('Preview is unavailable: configure the WordPress origin for this frontend.');setError(true);return;}
  if (window.parent===window) {setMessage('Open this preview from the WordPress case study editor.');return;}
  setMessage('Waiting for the case study from WordPress…');
  const receive=(event:MessageEvent)=>{
   if (event.origin!==origin || event.source!==window.parent || !event.data || event.data.type!=='sviat-preview-data') return;
   try {
    if (new TextEncoder().encode(JSON.stringify(event.data)).length>100000) throw new Error('Preview content exceeds the size limit.');
    const next=parsePreviewProject(event.data.project);
    setProject(next);setError(false);setMessage('Draft preview · Changes here are not published.');
   } catch (cause) {
    setProject(null);setError(true);setMessage(cause instanceof Error?cause.message:'Unable to display this preview.');
   }
  };
  window.addEventListener('message',receive);
  window.parent.postMessage({type:'sviat-preview-ready'},origin);
  return ()=>window.removeEventListener('message',receive);
 },[]);
 return <>
  <div role={error?'alert':'status'} aria-live="polite" style={{position:'sticky',top:0,zIndex:100,padding:'12px 20px',background:error?'#fde7e0':'#f4dbc9',color:'#252820',fontSize:14,textAlign:'center',borderBottom:'1px solid #cfbcae'}}>{message}</div>
  {project?<CaseStudyView project={project}/>:<main id="main" tabIndex={-1} className="section-shell" style={{minHeight:'50vh',paddingTop:80}}><h1>Editorial preview</h1><p>{message}</p></main>}
 </>;
}
