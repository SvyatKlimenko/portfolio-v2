import CaseStudyView from '@/components/CaseStudyView';
import {getProjects} from '@/lib/projects';
import {notFound} from 'next/navigation';

export const dynamicParams=false;
export async function generateStaticParams(){return(await getProjects()).map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 const p=(await getProjects()).find(p=>p.slug===slug);
 if(!p) return {title:'Project'};
 const title=p.seoTitle||p.name;
 const description=p.seoDescription||p.intro;
 return {title,description,openGraph:{title,description,images:[p.socialImage||'/social.png']}};
}
export default async function ProjectPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 const projects=await getProjects();
 const p=projects.find(p=>p.slug===slug);
 if(!p) notFound();
 const next=projects[(projects.indexOf(p)+1)%projects.length];
 return <CaseStudyView project={p} next={next}/>;
}
