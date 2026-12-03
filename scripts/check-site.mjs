import {createServer} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {createServer as createHttpServer} from 'node:http';
const publicBase=process.env.CHECK_BASE || '/';
const prefix=publicBase.replace(/\/$/,'');
const stripPrefix=url=>prefix&&url.startsWith(prefix+'/')?url.slice(prefix.length):url;
const http=createHttpServer();
const server=await createServer({configFile:false,base:publicBase,server:{middlewareMode:true,hmr:{server:http}},appType:'custom'});
globalThis.location={pathname:prefix+'/experience',search:'',hash:''};
globalThis.matchMedia=()=>({matches:true});
globalThis.sessionStorage={getItem:()=> '1'};
globalThis.localStorage={getItem:()=> 'accepted'};
try {
 const data=await server.ssrLoadModule('/src/siteData.js');
 const imageManifest=JSON.parse(fs.readFileSync('src/imageManifest.json','utf8'));
 let optimizedAssets=0;
 for(const info of Object.values(imageManifest)){
  for(const variant of info.variants){assert(fs.existsSync(path.join('public',variant.src)),`Missing optimized photo ${variant.src}`);optimizedAssets++;}
  if(info.drawing){
   const drawing=JSON.parse(fs.readFileSync(path.join('public',info.drawing),'utf8'));
   assert(fs.existsSync(path.join('public',drawing.edge)),`Missing drawing ${drawing.edge}`);
   assert(drawing.width>0&&drawing.height>0&&drawing.outline.startsWith('M'));
  }
 }
 const {default:App}=await server.ssrLoadModule('/src/CatalogApp.jsx');
 const routes=new Set([data.base,data.href('catalog'),...data.directions.map(d=>data.href('catalog/'+d.id)),...data.companyPages.map(p=>data.href(p[0])),...data.otherPages.map(p=>data.href(p[0])),data.href('sitemap'),...data.models.map(data.urlFor),...data.news.map(data.urlFor)]);
 for(const d of data.directions)for(const p of data.categoriesFor(d))routes.add(data.urlFor(p));
 for(const p of data.sourcePages.values())if(data.isCatalogPage(p)&&p.kind!=='product')routes.add(data.urlFor(p));
 let links=0,assets=0;
 for(const route of routes){
  globalThis.location={pathname:route,search:'',hash:''};
  const html=renderToString(React.createElement(App));
  assert(html.includes('<h1'),route+' lacks heading');
  assert(!html.includes('Здесь пока нет дороги'),route+' is 404');
  assert(!/href="https?:\/\/(www\.)?becema\.ru/.test(html),route+' has outbound factory link');
  if(prefix)for(const [,url] of html.matchAll(/(?<![\w-])(?:src|href)="(\/[^"]*)"/g))assert(url.startsWith(prefix+'/'),route+' escapes Pages prefix: '+url);
  for(const [,url] of html.matchAll(/(?:src|href)="(\/[^"#?]+)(?:[?#][^"]*)?"/g)){
   if(/\.(png|jpe?g|webp|gif|svg|pdf|docx?|zip)$/i.test(url)){
    assert(fs.existsSync(path.join(process.cwd(),'public',stripPrefix(url))),route+' missing asset '+url);assets++;
   } else if(url.startsWith(data.base)) {assert(routes.has(url),route+' broken route '+url);links++;}
  }
 }
 for(const p of data.models){assert(p.specs?.length||p.paragraphs?.length||p.needsSpecification,p.title+' has unmarked missing source data');}
 const tank=data.heroProducts.tanker.page;
 assert(tank.specs.some(([k,v])=>k.includes('тележку')&&v==='22 000'));
 assert(tank.specs.some(([k,v])=>k.includes('объем')&&v==='32'));
 globalThis.location={pathname:prefix+'/experience/does-not-exist',search:'',hash:''};
 assert(renderToString(React.createElement(App)).includes('Здесь пока нет дороги'));
 const report={routes:routes.size,models:data.models.length,checkedInternalLinks:links,checkedLocalAssets:assets,checkedOptimizedImages:optimizedAssets,unknownRoute:'404',factoryRedirects:0,missingFactorySpecifications:data.models.filter(p=>p.needsSpecification).map(p=>p.title)};
 if(!prefix)fs.writeFileSync('previews/site-routes.json',JSON.stringify([...routes],null,2));
 fs.writeFileSync(prefix?'previews/site-checks-pages.json':'previews/site-checks.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
} finally {await server.close();}
