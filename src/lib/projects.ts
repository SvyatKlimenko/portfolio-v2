export type Project = { slug: string; name: string; category: string; year: string; role: string; intro: string; tags: string[]; color: string; url?: string; challenge: string; approach: string[]; outcome: string; seoTitle?: string; seoDescription?: string; socialImage?: string; order?: number; };
export const projects: Project[] = [
 {slug:'saas-platforms',name:'Behind the SaaS',category:'CMS · PERFORMANCE · INTEGRATIONS',year:'2025–now',role:'Web Developer at iTrinity',intro:'The engineering behind several production SaaS websites. An AI-first workflow with Claude Code, backed by hands-on development, code review and testing.',tags:['React','Astro','Node.js','Cloudflare','Payload CMS','Claude Code','AI-assisted development','API integrations'],color:'lavender',challenge:'Support a portfolio of SaaS websites across multiple platforms while improving the way content is built and delivered.',approach:['Use Claude Code as my main AI development tool to explore solutions, build features and refactor code. Review the output and test changes before release.','Use multi-agent workflows to review implementation and investigate issues from different angles.','Led migration from ACF layouts to custom React-powered Gutenberg blocks and worked on WordPress-to-Astro migrations.','Reworked image handling and frontend performance; collaborated with DevOps on GitLab CI and Cloudflare Workers.','Used Payload CMS for over a year in production SaaS content workflows.','Developed middleware and API integrations connecting websites with services such as Intercom, EmailListVerify and HubSpot.'],outcome:'Ongoing development and maintenance across several production websites, with reusable components and integrated content workflows.'},
 {slug:'fib-bank',name:'FIB Bank',category:'WORDPRESS · MULTILINGUAL',year:'2024',role:'WordPress Developer at BinarGear',intro:'A custom digital home for a bank. Built for different languages, reading directions and editorial needs.',tags:['WordPress','Gutenberg','React','RTL'],color:'mint',url:'https://fib.iq',challenge:'Build a custom banking website from scratch, with right-to-left layouts and Kurdish multilingual content.',approach:['Developed a custom WordPress theme and reusable Gutenberg and ACF components.','Implemented RTL support and multilingual content presentation.','Integrated an OpenAI-powered chatbot and optimized PageSpeed and Core Web Vitals.'],outcome:'Delivered a custom website combining an editable content system, multilingual layouts and integrated services.'},
 {slug:'qubstudio',name:'Qubstudio',category:'FRONTEND · REFACTOR',year:'2023–24',role:'Frontend / WordPress Developer at Qubstudio',intro:'A website redesign with approximately 80% of the codebase refactored, plus reusable Gutenberg blocks and ACF components.',tags:['Gutenberg','PHP','Figma','Performance'],color:'peach',url:'https://qubstudio.com',challenge:'Implement a redesign while modernizing the existing WordPress codebase and its reusable components.',approach:['Refactored approximately 80% of the website codebase.','Built interactive Gutenberg blocks and ACF components for the redesigned pages.','Worked with designers on responsive Figma implementation, technical SEO and page performance.'],outcome:'Implemented the redesign with a refactored codebase and new reusable editorial components.'},
 {slug:'ambiq',name:'Ambiq',category:'CREATIVE DEVELOPMENT · WORDPRESS',year:'2020–22',role:'WordPress Developer at Bambuk Design Studio',intro:'A technical product, brought to life. Custom WordPress development with a more expressive frontend.',tags:['WordPress','Three.js','SVG','PHP'],color:'blue',url:'https://ambiq.com',challenge:'Build a custom marketing website and evolve it as client requirements and designs changed.',approach:['Built and maintained the website using a custom WordPress theme.','Delivered new sections and redesigns over the course of the engagement.','Created SVG and Three.js animations and worked on PageSpeed optimization.'],outcome:'A custom WordPress website supported through ongoing design changes and interactive frontend development.'},
];

// The CMS is queried only during a build. Missing credentials never reach the browser.
// An explicitly configured but broken CMS fails the build instead of publishing stale content.
export async function getProjects(): Promise<Project[]> {
 const base = process.env.WORDPRESS_URL;
 if (!base) return projects;
 const url = new URL('/wp-json/sviat/v1/projects', base);
 const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
 if (!response.ok) throw new Error(`WordPress returned ${response.status}`);
 const data: unknown = await response.json();
 return parseProjects(data);
}

// Validate the CMS boundary and forward only documented public fields to client components.
export function parseProjects(data: unknown): Project[] {
 if (!Array.isArray(data) || data.length === 0 || data.length > 100) throw new Error('WordPress returned an invalid project list');
 const slugs = new Set<string>();
 for (const p of data) {
  if (!p || typeof p !== 'object' || !['slug','name','category','year','role','intro','color','challenge','outcome'].every(k=>typeof p[k]==='string' && p[k].length>0) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) || !['mint','peach','lavender','blue'].includes(p.color) || !Array.isArray(p.tags) || !p.tags.every((t: unknown)=>typeof t==='string') || !Array.isArray(p.approach) || !p.approach.every((t: unknown)=>typeof t==='string') || slugs.has(p.slug)) throw new Error('Invalid WordPress project data');
  if (['slug','name','category','year','role','intro','color','challenge','outcome'].some(k=>p[k].length>10000) || p.slug.length>200 || p.tags.length>50 || p.approach.length>50 || [...p.tags,...p.approach].some(t=>t.length>5000)) throw new Error('WordPress project content exceeds its limits');
  if(p.url !== undefined && p.url !== '') {
   let valid=false;
   try {const link=new URL(p.url); valid=typeof p.url==='string' && p.url.length<=2048 && link.protocol==='https:' && !link.username && !link.password;} catch {}
   if (!valid) throw new Error('Project links must use a valid HTTPS URL');
  }
  for (const key of ['seoTitle','seoDescription','socialImage']) {
   if (p[key] !== undefined && (typeof p[key] !== 'string' || p[key].length > 10000)) throw new Error('Invalid optional project metadata');
  }
  if (p.order !== undefined && (typeof p.order !== 'number' || !Number.isSafeInteger(p.order) || p.order < 0)) throw new Error('Invalid project order');
  if (p.socialImage && !isProjectMediaUrl(p.socialImage)) throw new Error('Invalid project social image URL');
  slugs.add(p.slug);
 }
 return data.map(p=>({slug:p.slug,name:p.name,category:p.category,year:p.year,role:p.role,intro:p.intro,color:p.color,challenge:p.challenge,outcome:p.outcome,tags:p.tags,approach:p.approach,
  ...(p.url ? {url:p.url} : {}),...(p.seoTitle ? {seoTitle:p.seoTitle} : {}),...(p.seoDescription ? {seoDescription:p.seoDescription} : {}),...(p.socialImage ? {socialImage:p.socialImage} : {}),...(p.order !== undefined ? {order:p.order} : {})}));
}

// HTTP media is allowed only for local WordPress development.
export function isProjectMediaUrl(value: string): boolean {
 try {
  const url = new URL(value);
  return !url.username && !url.password && (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)));
 } catch { return false; }
}
