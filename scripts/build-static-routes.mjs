import fs from 'node:fs';
import path from 'node:path';
// Each demo URL receives an index file, so direct links work on static hosts.
const routes=JSON.parse(fs.readFileSync('previews/site-routes.json','utf8'));
const html=fs.readFileSync('dist/index.html','utf8');
for(const route of [...routes,'/archive/first','/archive/experience','/archive/polupritsepy-cisterny','/preview/bcm-110-1','/polupritsepy-cisterny']) {
 const dir=path.join('dist',route.replace(/^\//,''));
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);
}
fs.writeFileSync('dist/404.html',html);
console.log(`Prepared ${routes.length} direct-entry pages for static hosting.`);
