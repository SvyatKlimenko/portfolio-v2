import HomeView from "@/components/HomeView";
import { getHome } from "@/lib/home";
import { getProjects } from "@/lib/projects";
import { absoluteUrl, personSchema, jsonLd } from '@/lib/seo';
export const metadata = { alternates: { canonical: '/' }, openGraph: { url: '/', type: 'website' as const, images: ['/social.png'] } };
export default async function Home() {
  const [home, projects] = await Promise.all([getHome(), getProjects()]);
  const schema = { '@context': 'https://schema.org', '@graph': [personSchema(home), {
    '@type': 'WebSite', '@id': absoluteUrl('/#website'), url: absoluteUrl('/'), name: `${home.footerName} — Portfolio`, inLanguage: 'en',
  }, { '@type': 'ProfilePage', '@id': absoluteUrl('/#profile'), url: absoluteUrl('/'), mainEntity: { '@id': absoluteUrl('/#person') } }] };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} /><HomeView home={home} projects={projects} /></>;
}
