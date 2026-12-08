import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {build} from 'vite';

const read = async path => JSON.parse(await readFile(path,'utf8'));
const root = resolve('dist');
const source = await readFile(join(root,'index.html'),'utf8');
const items = await read('src/routes.json');
const places = await read('src/destinations.json');
const photos = await read('src/photos.json');
const envUrl = process.env.SITE_URL || process.env.URL;
const site = envUrl ? new URL(envUrl) : null;
if (site && !site.pathname.endsWith('/')) site.pathname += '/';
const publicUrl = path => site ? new URL(path.replace(/^\//, ''), site).href : path;
const escape = text => String(text).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

const bundle = await build({configFile:false,build:{ssr:'src/editorial.ts',write:false,minify:false}});
const module = bundle.output.find(item=>item.type==='chunk');
const {stories}=await import('data:text/javascript;base64,'+Buffer.from(module.code).toString('base64'));
for(const place of places) items['/discover/'+place.slug]=[place.name,place.description,place.images[0]];
for(const story of stories) items['/culture/'+story.slug]=[story.title,story.deck,story.photo];

function htmlFor(path,[title,description,photo],indexable=true) {
  const fullTitle=title+' | Kohima Tourism';
  const canonical=publicUrl(path);
  const graphic=publicUrl('/social/'+(path==='/'?'campaign':photo)+'.jpg');
  const place=places.find(place=>path==='/discover/'+place.slug);
  const structured=place?{'@context':'https://schema.org','@type':'TouristAttraction',name:place.name,description,image:graphic,url:canonical,geo:{'@type':'GeoCoordinates',latitude:place.coordinates[0],longitude:place.coordinates[1]}}:path==='/'?{'@context':'https://schema.org','@type':'WebSite',name:'Beyond the Hills | Kohima Tourism',url:canonical,description}:null;
  const tags=[
    '<title>'+escape(fullTitle)+'</title>',
    '<meta name="description" content="'+escape(description)+'">',
    ...(indexable ? ['<link rel="canonical" href="'+escape(canonical)+'">'] : ['<meta name="robots" content="noindex">']),
    '<meta property="og:type" content="'+(path.startsWith('/culture/')?'article':'website')+'">',
    '<meta property="og:site_name" content="Kohima Tourism">',
    '<meta property="og:title" content="'+escape(fullTitle)+'">',
    '<meta property="og:description" content="'+escape(description)+'">',
    '<meta property="og:image" content="'+escape(graphic)+'">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="'+escape(path==='/'?'Beyond the Hills campaign lettering over Dzükou Valley':photos[photo]?.alt??title)+'">',
    '<meta property="og:url" content="'+escape(canonical)+'">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...(path==='/'?['<link rel="preload" as="image" href="'+escape(publicUrl('/photos/valley-1280.webp'))+'" imagesrcset="'+[640,1280,1920].map(size=>escape(publicUrl(`/photos/valley-${size}.webp`))+' '+size+'w').join(', ')+'" imagesizes="100vw">']:[]),
    ...(structured?['<script type="application/ld+json">'+JSON.stringify(structured).replaceAll('<','\\u003c')+'</script>']:[])
  ].join('\n');
  return source.replace(/<!-- page-meta -->[\s\S]*?<!-- \/page-meta -->/,()=>tags);
}
for(const [path,details] of Object.entries(items)) {
  const folder=join(root,...path.split('/').filter(Boolean));
  await mkdir(folder,{recursive:true});
  await writeFile(join(folder,'index.html'),htmlFor(path,details));
}
await writeFile(join(root,'404.html'),htmlFor('/404',['Page unavailable','Return to the Kohima Tourism destination guide.','city'],false));
const urls=Object.keys(items).filter(path=>!['/planner','/saved'].includes(path));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(path=>'\n  <url><loc>'+escape(publicUrl(path))+'</loc></url>').join('')+'\n</urlset>\n';
await writeFile(join(root,'sitemap.xml'),sitemap);
await writeFile(join(root,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /saved\nDisallow: /planner\n'+(site?'Sitemap: '+publicUrl('/sitemap.xml')+'\n':''));
console.log('Generated '+(Object.keys(items).length)+' pages with route-specific metadata and a custom 404.');
if(!site) console.log('Set SITE_URL for absolute canonical, social image and sitemap URLs in your deployment build.');
