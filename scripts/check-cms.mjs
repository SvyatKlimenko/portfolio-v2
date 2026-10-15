import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {getProjects,projects} from '../src/lib/projects.ts';
delete process.env.WORDPRESS_URL;
assert.deepEqual(await getProjects(),projects);
let response=projects;
let status=200;
const server=createServer((req,res)=>{assert.equal(req.url,'/wp-json/sviat/v1/projects');res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(response));});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
process.env.WORDPRESS_URL=`http://127.0.0.1:${server.address().port}`;
try{
 assert.deepEqual(await getProjects(),projects);
 response=[{...projects[0],slug:'../escape'}];await assert.rejects(getProjects,/Invalid WordPress/);
 response=[{...projects[0],url:'javascript:alert(1)'}];await assert.rejects(getProjects,/HTTPS/);
 response=[projects[0],projects[0]];await assert.rejects(getProjects,/Invalid WordPress/);
 status=503;await assert.rejects(getProjects,/503/);
 console.log('CMS adapter checks passed: local data, valid CMS, invalid slug, unsafe URL, duplicate slug, HTTP error.');
}finally{server.close();delete process.env.WORDPRESS_URL;}
