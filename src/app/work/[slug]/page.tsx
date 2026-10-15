import CaseStudyView from '@/components/CaseStudyView';
import {getProjects} from '@/lib/projects';
import {notFound} from 'next/navigation';
import {getHome} from '@/lib/home';
import {absoluteUrl, personSchema, projectSchema, jsonLd} from '@/lib/seo';

export const dynamicParams=false;
export async function generateStaticParams(){return(await getProjects()).map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 const p=(await getProjects()).find(p=>p.slug===slug);
 if(!p) return {title:'Project'};
 const title=p.seoTitle||p.name;
 const description=p.seoDescription||p.intro;
 return {title,description,alternates:{canonical:`/work/${slug}/`},openGraph:{title,description,url:`/work/${slug}/`,type:'article',images:[p.socialImage||'/social.png']},twitter:{card:'summary_large_image',title,description,images:[p.socialImage||'/social.png']}};
}
export default async function ProjectPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 const projects=await getProjects();
 const p=projects.find(p=>p.slug===slug);
 if(!p) notFound();
 const next=projects[(projects.indexOf(p)+1)%projects.length];
 const home=await getHome();
 const schema={'@context':'https://schema.org','@graph':[personSchema(home),projectSchema(p),{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:absoluteUrl('/')},{'@type':'ListItem',position:2,name:p.name,item:absoluteUrl(`/work/${p.slug}/`)}]}]};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(schema)}}/><CaseStudyView project={p} next={next}/></>;
}
