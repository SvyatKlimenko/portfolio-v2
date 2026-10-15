import type { HomeContent } from './home';
import type { Project } from './projects';

const configured = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://sviat-studio-portfolio-2026.cheerygrape4.chatgpt.site');
if (configured.protocol !== 'https:' || configured.username || configured.password || configured.pathname !== '/' || configured.search || configured.hash) {
  throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTPS origin without a path or credentials');
}
export const siteUrl = configured.origin;
export const absoluteUrl = (path: string) => new URL(path, siteUrl + '/').href;
export const personId = absoluteUrl('/#person');
export function personSchema(home: HomeContent) {
  return {
    '@type': 'Person', '@id': personId, name: home.footerName,
    url: absoluteUrl('/'), jobTitle: 'Web Developer',
    description: [home.aboutBody, home.aboutCurrent].join(' '),
    sameAs: home.socials.map(s => s.url).filter(url => url.startsWith('https://')),
    knowsAbout: home.capabilities.flatMap(c => c.stack.split('/').map(s => s.trim())),
  };
}
export function projectSchema(p: Project) {
  const url = absoluteUrl(`/work/${p.slug}/`);
  return {
    '@type': 'CreativeWork', '@id': url + '#case-study', url,
    name: p.name, description: p.intro, inLanguage: 'en',
    author: { '@id': personId }, keywords: p.tags,
    abstract: [p.challenge, ...p.approach, p.outcome].join(' '),
  };
}
// CMS text must never be able to close the JSON-LD script element.
export const jsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
