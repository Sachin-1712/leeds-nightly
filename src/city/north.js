// North side of The Headrow, from Dortmund Square to Vicar Lane. OWNER: north
// Outlines and roof heights are surveyed (north-plan.js). See docs/CREDITS-north.md for what is invented.
import {groundAt} from './terrain.js';
import {frame} from './north-kit.js';
import {FP} from './north-plan.js';
import {broadgate} from './north-broadgate.js';
import {sports,paw,vicarS,vicarN} from './north-east.js';
import {bars} from './north-bars.js';
import {west,stjohns,square} from './north-square.js';
const PARTS={broadgate,bars,sports,paw,vicarS,vicarN,west,stjohns};
export function buildNorth(K,S,E,LP){
  LP.solid=LP.solid||[];const N={},count=()=>{let n=0;for(const x of K.b.values())n+=x.n/3;return n};let t0=count();const mark=k=>{const t=count();N[k]=t-t0;t0=t};
  for(const[k,b]of Object.entries(FP)){LP.solid.push({poly:b.p});if(PARTS[k]){PARTS[k](K,S,E,LP);mark(k);continue}const p=b.p;
    for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],y=Math.min(groundAt(...a).y,groundAt(...c).y),f=frame(a,c);K.at(f.m,()=>K.box(b.m,0,f.L,y-.6,b.top,-.4,0,b.c,'bd',0))}}
  square(K,S,E,LP);mark('square');
  if(typeof location!=='undefined'&&/count/.test(location.search))console.warn('north triangles',JSON.stringify(N),JSON.stringify(Object.fromEntries([...K.b].map(([k,x])=>[k,Math.round(x.n/3)]).sort((a,b)=>b[1]-a[1]).slice(0,14))),'signs y',S.y,'grime y',K.G.y+K.G.rh),console.warn('signs mine',[...S.m].map(([k,r])=>k.slice(0,22)+'|'+Math.round((r.u1-r.u0)*4096)).join('; ')),setTimeout(()=>console.warn('signs all y',S.y,'of 3072, grime all',K.G.y+K.G.rh),8000);
}
