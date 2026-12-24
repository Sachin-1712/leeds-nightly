// node tools/kerbcheck.mjs : every metre of road edge must have a kerb stone facing the road
import {build} from 'esbuild';import fs from 'fs';
const r=await build({stdin:{contents:"export {surfaces} from './src/city/ground.js';export {kerb} from './src/city/terrain.js'",resolveDir:'.'},bundle:true,format:'esm',write:false,logLevel:'error',define:{'location.search':'""'}});fs.writeFileSync('.k.tmp.mjs',r.outputFiles[0].text);
globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});const t=await import('../.k.tmp.mjs');fs.unlinkSync('.k.tmp.mjs');
const f=t.surfaces(1);console.log('lines',f.lines.map(L=>L.length+'@'+L[0].map(v=>v.toFixed(0))+'>'+L.at(-1).map(v=>v.toFixed(0))).join('  '));
const P=f.lines.flat(),miss=[];const seen=new Set();for(let i=0;i<f.road.k.length;i+=4){if(f.road.k[i]!==0)continue;const x=f.road.p[i/4*3],n=-f.road.p[i/4*3+2],k=x.toFixed(1)+n.toFixed(1);if(seen.has(k))continue;seen.add(k);let d=9;for(const p of P)d=Math.min(d,Math.hypot(p[0]-x,p[1]-n));if(d>.8)miss.push([x.toFixed(1),n.toFixed(1),d.toFixed(1)])}
console.log('edge points',seen.size,'without kerb',miss.length,miss.slice(0,12).join(' | '));
let wrong=0;for(const L of f.lines)for(let i=1;i<L.length-1;i++){const a=L[i-1],b=L[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,g=[(b[1]-a[1])/l,-(b[0]-a[0])/l];if(t.kerb(L[i][0]+g[0]*.4,L[i][1]+g[1]*.4)>.1)wrong++}console.log('facing away',wrong);
