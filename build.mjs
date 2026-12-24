// bundles to dist/ (static folder, any host). import {bundle} for in-memory builds
import {build} from 'esbuild';
// kept in the project but never requested by the page
const SPARE=/(fir_sapling|planter_box_01)\.glb$|M18_hair\.webp$|(atmos-sky|pavement_04_r|belfast_sunset|evening_road_01|(red_brick|roof_slates_03|white_plaster_02|concrete_floor_worn_001)_[dnr])\.jpg$/;
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
// OWN="src/a.js,src/b" builds those path prefixes from disk and every other src file from git HEAD, so a
// colleague's half-finished edit cannot break your screenshots. Unset = everything from disk.
const OWN=process.env.OWN?.split(',').map(s=>s.trim());
const head=f=>{const r=path.relative(process.cwd(),f).replace(/\\/g,'/');if(!OWN||OWN.some(o=>r.startsWith(o)))return null;try{return execFileSync('git',['show','HEAD:./'+r],{maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch{return null}};
const src=/[\\/]src[\\/].+\.js$/;
// a city module that a colleague has not written yet counts as empty, so everyone can build from day one
const STUB={'north.js':'export const buildNorth=()=>{}','south.js':'export const buildSouth=()=>{}','furniture.js':'export const buildFurniture=()=>{}','traffic.js':'export const makeTraffic=null','walkers.js':'export const cityCrowd=null','porsche.js':'export const loadPorsche=null','drive.js':'export const makeDrive=null,readInput=null,beamGLSL="",beamUniforms={}'};
const iso={name:'own',setup(b){
 b.onResolve({filter:/^\.\/\w+\.js$/},a=>{const f=path.resolve(a.resolveDir,a.path),n=path.basename(f);if(STUB[n]&&/[\\/]city$/.test(a.resolveDir)&&!fs.existsSync(f)&&head(f)==null)return{path:n,namespace:'stub'}});
 b.onLoad({filter:/.*/,namespace:'stub'},a=>({contents:STUB[a.path],loader:'js'}));
 b.onLoad({filter:src},a=>{if(a.path.includes('node_modules'))return;const c=head(a.path);return c==null?undefined:{contents:c,loader:a.path.endsWith('.json')?'json':'js'}})}};
const wrap=(page,app)=>{const i=page.indexOf('<div id="v">');return'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+page.slice(0,i)+'</head><body>\n'+page.slice(i)+`<script type="module" src="${app}"></script></body></html>\n`};
// files: {name:text}. app.js is the page; districts split off into their own files. dev=true adds dev.html, The Headrow alone.
export async function bundle(minify=false,dev=false){const r=await build({entryPoints:{app:'src/main.js',...(dev?{dev:'src/city/dev.js'}:{})},bundle:true,splitting:true,outdir:'.',chunkNames:'part-[hash]',minify,format:'esm',target:'es2022',write:false,legalComments:'none',logLevel:'error',plugins:[iso]});
 const page=head(path.resolve('src/page.html'))??fs.readFileSync('src/page.html','utf8'),files={'index.html':wrap(page,'app.js')};for(const f of r.outputFiles)files[path.basename(f.path)]=f.text;if(dev)files['dev.html']=wrap('<title>The Headrow, preview</title><style>html,body{margin:0;height:100%;background:#000;color:#ccc;font:14px sans-serif;overflow:hidden}#v canvas{display:block}#st{position:fixed;left:8px;top:8px}</style><div id="v"></div><div id="st"></div>','dev.js');return files}
if(process.argv[1]?.endsWith('build.mjs')){const b=await bundle(true);fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');for(const[n,t]of Object.entries(b))fs.writeFileSync('dist/'+n,t);fs.cpSync('assets','dist/assets',{recursive:true,filter:f=>!SPARE.test(f.replace(/\\/g,'/'))});fs.writeFileSync('dist/assets/CREDITS.txt',fs.readdirSync('docs').filter(f=>f.startsWith('CREDITS')).map(f=>fs.readFileSync('docs/'+f,'utf8').replace(/^\uFEFF/,'')).join('\n\n'));let n=0;for(const f of fs.readdirSync('dist',{recursive:true})){const s=fs.statSync('dist/'+f);if(s.isFile())n+=s.size}console.log('dist',(n/1e6).toFixed(1)+' MB')}
