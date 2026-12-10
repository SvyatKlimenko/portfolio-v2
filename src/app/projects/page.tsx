import type { Metadata } from 'next';
import TransitionLink from '@/components/PageTransitions';
import Arrow from '@/components/Arrow';
import { labProjects } from '@/lib/lab';
import { getHome } from '@/lib/home';
import { absoluteUrl, personSchema, jsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Projects archive',
  description: 'Personal projects and test assignments: plain PHP, WordPress plugins and themes, Vue. Open source, runnable with Docker.',
  alternates: { canonical: '/projects/' },
};

export default async function ProjectsArchive() {
  const home = await getHome();
  const url = absoluteUrl('/projects/');
  const schema = { '@context': 'https://schema.org', '@graph': [
    personSchema(home),
    { '@type': 'CollectionPage', '@id': url, url, name: 'Projects archive', inLanguage: 'en', author: { '@id': absoluteUrl('/#person') },
      hasPart: labProjects.map(p => ({ '@type': 'SoftwareSourceCode', name: p.name, url: absoluteUrl(`/projects/${p.slug}/`), codeRepository: p.repo })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Projects', item: url } ] },
  ] };
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <main id="main" tabIndex={-1} className="lab">
      <section className="lab-heading section-shell">
        <TransitionLink className="text-link" href="/#work"><Arrow direction="left" /> Selected client work</TransitionLink>
        <p className="eyebrow lab-label">ARCHIVE / OPEN SOURCE <span>{labProjects.length} PROJECTS</span></p>
        <h1>Projects<span className="coral">.</span></h1>
        <p className="lab-intro">Personal projects and test assignments. Smaller than the client work, but every one is open source, reviewed for security and runnable with one command.</p>
      </section>
      <section className="section-shell lab-list-wrap" aria-label="Projects">
        <ol className="lab-list" role="list">
          {labProjects.map((p, i) => (
            <li key={p.slug}>
              <TransitionLink href={`/projects/${p.slug}/`} className="lab-row">
                <span className="lab-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className={`lab-swatch ${p.color}`} aria-hidden="true" />
                <span className="lab-main">
                  <span className="lab-kind">{p.kind}</span>
                  <span className="lab-name">{p.name}</span>
                  <span className="lab-summary">{p.summary}</span>
                </span>
                <span className="tags lab-tags">{p.stack.slice(0, 4).map(t => <span key={t}>{t}</span>)}</span>
                <span className="lab-open" aria-hidden="true"><Arrow direction="up-right" /></span>
              </TransitionLink>
            </li>
          ))}
        </ol>
      </section>
    </main>
    </>
  );
}
