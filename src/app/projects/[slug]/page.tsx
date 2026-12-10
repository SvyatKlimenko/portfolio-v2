import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TransitionLink from '@/components/PageTransitions';
import Arrow from '@/components/Arrow';
import { labProjects } from '@/lib/lab';
import { getHome } from '@/lib/home';
import { absoluteUrl, personSchema, personId, jsonLd } from '@/lib/seo';

export const dynamicParams = false;
export function generateStaticParams() { return labProjects.map(p => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = labProjects.find(p => p.slug === slug);
  if (!p) return { title: 'Project' };
  return { title: p.name, description: p.summary, alternates: { canonical: `/projects/${slug}/` } };
}

export default async function LabProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = labProjects.find(p => p.slug === slug);
  if (!p) notFound();
  const next = labProjects[(labProjects.indexOf(p) + 1) % labProjects.length];
  const home = await getHome();
  const url = absoluteUrl(`/projects/${p.slug}/`);
  const schema = { '@context': 'https://schema.org', '@graph': [
    personSchema(home),
    { '@type': 'SoftwareSourceCode', '@id': url + '#project', url, name: p.name, description: p.summary, inLanguage: 'en',
      codeRepository: p.repo, programmingLanguage: p.stack, author: { '@id': personId }, ...(p.demo ? { targetProduct: { '@type': 'WebApplication', url: p.demo } } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Projects', item: absoluteUrl('/projects/') },
      { '@type': 'ListItem', position: 3, name: p.name, item: url } ] },
  ] };
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <main id="main" className="case lab-case" tabIndex={-1}>
      <section className="case-heading section-shell">
        <TransitionLink className="text-link" href="/projects/"><Arrow direction="left" /> All projects</TransitionLink>
        <div className="case-label eyebrow">{p.kind} <span>OPEN SOURCE</span></div>
        <h1>{p.name}<span className="coral">.</span></h1>
        <p className="case-intro">{p.summary}</p>
        <div className="case-facts">
          <div><small>STACK</small><p>{p.stack.join(' · ')}</p></div>
          <div className="lab-actions">
            {p.demo && <a className="button dark" href={p.demo} target="_blank" rel="noreferrer" aria-label={`Open the ${p.name} live demo (opens in a new tab)`}>Live demo <Arrow direction="up-right" /></a>}
            <a className={`button ${p.demo ? 'outline' : 'dark'}`} href={p.repo} target="_blank" rel="noreferrer" aria-label={`View the ${p.name} source on GitHub (opens in a new tab)`}>Source on GitHub <Arrow direction="up-right" /></a>
          </div>
        </div>
      </section>
      <section className="case-body section-shell">
        <div><p className="eyebrow">01 / WHAT IT DOES</p><h2>Features.</h2></div>
        <ol role="list">{p.features.map((f, i) => <li key={i}><span aria-hidden="true">0{i + 1}</span>{f}</li>)}</ol>
        <div><p className="eyebrow">02 / MY PART</p><h2>What I built.</h2></div>
        <p>{p.built}{p.note && <><br /><small className="lab-note">{p.note}</small></>}</p>
        <div><p className="eyebrow">03 / DECEMBER 2026</p><h2>What was<br />improved.</h2></div>
        <ol role="list">{p.improved.map((f, i) => <li key={i}><span aria-hidden="true">0{i + 1}</span>{f}</li>)}</ol>
        <div><p className="eyebrow">04 / RUN IT</p><h2>Run locally.</h2></div>
        <div className="lab-run"><code>{p.run}</code><p>Full instructions are in the repository README.</p></div>
      </section>
      <section className="next-case section-shell"><p className="eyebrow">NEXT PROJECT</p><TransitionLink href={`/projects/${next.slug}/`}>{next.name} <span><Arrow direction="up-right" /></span></TransitionLink></section>
    </main>
    </>
  );
}
