const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');

// Exercise the real TypeScript parsers without starting Next or a CMS.
function load(relative, imports = {}) {
  const filename = path.resolve(__dirname, '..', relative);
  // Only the pure parsers are evaluated; omit the React component below them.
  const source = fs.readFileSync(filename, 'utf8').split('export default function Preview()')[0].replace(/^import .*;\r?$/gm, '');
  const output = stripTypeScriptTypes(source).replace(/export /g, '');
  const names = [...source.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map(match => match[1]);
  return new Function(...Object.keys(imports), `${output}; return {${names.join(',')}};`)(...Object.values(imports));
}
const projects = load('src/lib/projects.ts');
const home = load('src/lib/home.ts', {defaults:require('../wordpress/home-defaults.json')});
const preview = load('src/app/preview/preview.tsx', {
  isProjectMediaUrl: projects.isProjectMediaUrl,
});
let checks = 0;
function check(description, run) { run(); checks++; console.log(`PASS ${description}`); }
const fixture = projects.projects[0];
check('valid public projects retain their fields', () => assert.deepEqual(projects.parseProjects(projects.projects), projects.projects));
check('unknown CMS fields do not enter the client DTO', () => assert.equal('privateNotes' in projects.parseProjects([{...fixture, privateNotes:'internal'}])[0], false));
check('duplicate addresses are rejected', () => assert.throws(() => projects.parseProjects([fixture, fixture])));
check('oversized collection is rejected', () => assert.throws(() => projects.parseProjects(Array(101).fill(fixture))));
check('oversized content is rejected', () => assert.throws(() => projects.parseProjects([{...fixture, intro:'x'.repeat(10001)}])));
check('oversized tag lists are rejected', () => assert.throws(() => projects.parseProjects([{...fixture, tags:Array(51).fill('tag')}])));
for (const url of ['javascript:alert(1)', 'data:text/html,test', 'https://user:password@example.com', 'http://example.com', 23]) {
  check(`unsafe project URL rejected: ${url}`, () => assert.throws(() => projects.parseProjects([{...fixture,url}])));
}
check('unsafe social image rejected', () => assert.throws(() => projects.parseProjects([{...fixture,socialImage:'javascript:alert(1)'}])));
check('preview traversal address rejected', () => assert.throws(() => preview.parsePreviewProject({...fixture,slug:'../contact'})));
check('empty draft still previews safely', () => assert.equal(preview.parsePreviewProject({}).slug,'draft'));
for (const url of ['//evil.example', '/\\evil.example', 'javascript:alert(1)', '/path with spaces', 'https://example.com\n']) {
  check(`unsafe homepage URL rejected: ${JSON.stringify(url)}`, () => assert.equal(home.safeHomeLink(url),false));
}
check('homepage defaults are valid', () => assert.deepEqual(home.parseHome(home.defaultHome),home.defaultHome));
const originalOrigin = process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN;
try {
  for (const origin of ['*','null','https://cms.example/path','https://cms.example/','http://cms.example']) {
    process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN=origin;
    check(`non-exact or unsafe preview origin rejected: ${origin}`, () => assert.equal(preview.configuredOrigin(),null));
  }
  process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN='https://cms.example';
  check('exact production preview origin accepted', () => assert.equal(preview.configuredOrigin(),'https://cms.example'));
  process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN='http://127.0.0.1:8088';
  check('exact loopback preview origin accepted', () => assert.equal(preview.configuredOrigin(),'http://127.0.0.1:8088'));
} finally {
  if (originalOrigin === undefined) delete process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN;
  else process.env.NEXT_PUBLIC_WORDPRESS_ORIGIN=originalOrigin;
}
console.log(`${checks} content security checks passed.`);
