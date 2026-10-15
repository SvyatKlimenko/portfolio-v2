import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const xml = readFileSync('out/sitemap.xml', 'utf8');
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]));
assert(urls.length > 1, 'Missing project URLs');
for (const url of urls) {
  assert(!url.pathname.startsWith('/preview'), 'Preview in sitemap');
  const html = readFileSync(`out${url.pathname}index.html`, 'utf8');
  assert(html.includes(`rel="canonical" href="${url.href}"`), `Canonical: ${url}`);
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  assert(scripts.length, `No structured data: ${url}`);
  scripts.forEach(m => assert(JSON.parse(m[1])['@graph'].length));
  assert(!/<meta name="robots" content="[^"]*noindex/.test(html));
}
for (const path of ['preview/index.html', 'preview/home/index.html']) {
  assert(/<meta name="robots" content="[^"]*noindex/.test(readFileSync(`out/${path}`, 'utf8')));
}
assert(readFileSync('out/robots.txt', 'utf8').includes(`Sitemap: ${urls[0].origin}/sitemap.xml`));
assert(existsSync('out/resume.pdf'));
console.log(`SEO export checks passed: ${urls.length} public pages; previews noindex.`);
