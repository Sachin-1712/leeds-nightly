// node tools/cinefind.mjs : finds, for every trailer shot, moments when the Porsche meets green lights and touches nobody; prints T0s
import {load} from './traffic/load.mjs';const m=await load("export * from './src/city/trafficsim.js';export * from './src/city/cine.js'");const {makeSim,hit,signal,SHOTS,carAt,PARK,TICK}=m;
const S=makeSim({tier:'high'}),out={};const box=(c,g=0)=>({x:c.x,n:c.n,ux:Math.sin(c.yaw),un:-Math.cos(c.yaw),hl:2.28+g,hw:.93+g,v:c.v});
const LIGHT={chase:[['briggate','hE1',219]],corner:[['vicar','hE2',367]],bars:[['briggate','hE1',219]],pass:[],wheel:[]};
for(const s of SHOTS){const good=[];for(let T=12;T<400&&good.length<60;T+=1){S.clean();const c0=s.car?carAt(s.car,0):null,parked=!s.car||s.car.park;if(parked)S.park(box(carAt({line:'east',s:PARK.s,v:0,park:1,from:99},0)));else S.park(null);S.clean();S.update(T);let ok=true,min=99,vis=0;
  for(let t=0;t<=s.d;t+=TICK){const c=s.car?carAt(s.car,t):null;if(c&&c.v>.3)S.park(null);S.update(T+t,c&&c.v>.3?box(c):null);const cars=S.cars();if(c)for(const q of cars){const b={x:q.x,n:-q.z,ux:Math.sin(q.yaw),un:-Math.cos(q.yaw),hl:q.len/2,hw:q.wid/2};if(hit(b,box(c),.35)){ok=false;break}min=Math.min(min,Math.hypot(q.x-c.x,-q.z-c.n))}
   for(const[j,l,at]of LIGHT[s.id]||[])if(s.car&&t===0||s.car&&Math.abs(c.dist-at)<.6)if(!/green|amber/.test(signal(j,l,T+t)))ok=false;if(!ok)break;
   if(s.cam){const k=t/s.d,v=s.cam(k,t,c);if(cars.some(q=>Math.hypot(q.x-v[0],q.z-v[2])<4.2)){ok=false;break}if(t<TICK)vis=cars.filter(q=>Math.hypot(q.x-v[3],q.z-v[5])<55).length}}
  if(ok)good.push([T,min.toFixed(1),vis])}
 out[s.id]=good;console.log(s.id.padEnd(8),good.length,good.sort((a,b)=>b[2]-a[2]||a[1]-b[1]).slice(0,9).map(g=>g.join('/')).join('  '))}
