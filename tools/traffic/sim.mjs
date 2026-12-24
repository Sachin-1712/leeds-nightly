// node tools/traffic/sim.mjs [minutes=60] [tier=high] : an hour of traffic, alone and with a badly driven player car.
// Fails on: two bodies overlapping, anyone standing still too long, anyone entering on red, different positions in a second run.
import {load} from './load.mjs';const m=await load("export * from './src/city/trafficsim.js';export {kerb,PATHS} from './src/city/terrain.js'");
const MIN=+process.argv[2]||60,tier=process.argv[3]||'high',{makeSim,hit,TICK}=m;console.log('stop lines back by',Object.entries(m.hold).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));let bad=0;
const box=(c)=>({x:c.x,n:-c.z,ux:Math.sin(c.yaw),un:-Math.cos(c.yaw),hl:c.len/2,hw:c.wid/2});
function run(name,mode){const T0=performance.now(),S=makeSim({tier}),W=S.V.map(()=>0);let red=0,trips=0,over=0,worst=0,near=9,maxJerk=0,still=0,dist=0,km=0,honk=0,min=1e9;const first=[];let last=S.V.map(v=>v.s);
 let r=99;const rnd=()=>(r=r*16807%2147483647)/2147483647;
 // the player: a car that wanders along and across the lanes, stops dead, parks across junctions, reverses; it never drives INTO a vehicle (drive.js owns that)
 let pl=mode===1?{x:-60,n:126,ux:1,un:0,hl:2.28,hw:.93,v:0}:null,goal=[0,120],park=0,off=0,yaw=Math.PI/2;
 const spots=[[-100,136],[-40,124],[-30,128],[0,121],[60,105],[100,100],[114,100],[118,120],[112,80],[115,160],[-8,194],[40,184],[-28,140],[-150,146],[-200,150],[117,175],[80,107],[-34,122],[-15,117]];
 for(let i=1;i<=MIN*60/TICK;i++){const t=i*TICK,C0=pl?S.cars().map(box):0;
  if(pl){if(park>0){park-=TICK;pl.v=0}else if(off>0){off-=TICK;if(off<=0&&C0.some(c=>hit(c,pl,.3)))off=.5}else{const dx=goal[0]-pl.x,dn=goal[1]-pl.n,d=Math.hypot(dx,dn);if(d<4||rnd()<.0006){goal=spots[Math.floor(rnd()*spots.length)];const q=rnd();if(q<.5)park=rnd()<.15?60+rnd()*60:rnd()*20;else if(q<.6)off=5+rnd()*30}
    let want=Math.atan2(dx,dn),e=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));pl.v=Math.min(4+10*rnd(),pl.v+.3);const ny=yaw+Math.max(-1.5,Math.min(1.5,e*3))*TICK*Math.min(1,pl.v/4),nx=pl.x+Math.sin(ny)*pl.v*TICK,nn=pl.n+Math.cos(ny)*pl.v*TICK,q={x:nx,n:nn,ux:Math.sin(ny),un:Math.cos(ny),hl:pl.hl,hw:pl.hw};
    if(C0.some(c=>hit(c,q,.12))){pl.v=0;const e2={...q,x:pl.x-Math.sin(yaw)*.08,n:pl.n-Math.cos(yaw)*.08,ux:Math.sin(yaw),un:Math.cos(yaw)};if(!C0.some(c=>hit(c,e2,.12))){pl.x=e2.x;pl.n=e2.n;pl.v=-1.6}if(rnd()<.02)goal=spots[Math.floor(rnd()*spots.length)];if(rnd()<.004){yaw=rnd()*6.28;const z={...pl,ux:Math.sin(yaw),un:Math.cos(yaw)};if(C0.some(c=>hit(c,z,.12)))yaw=Math.atan2(pl.ux,pl.un);else{pl.ux=z.ux;pl.un=z.un}}}else{yaw=ny;pl.x=q.x;pl.n=q.n;pl.ux=q.ux;pl.un=q.un}}}
  const active=pl&&off<=0?pl:null;S.update(t,active,mode==='people'?tt=>Math.floor(tt/40)%2?[{x:-34+((tt%40)/40)*4,n:115+(tt%40)*.4,ux:1,un:0,hl:.3,hw:.3}]:[]:null);
  const B=S.V.filter(v=>v.on).map(v=>({v,b:m.pose(v.R,v.T,v.s,v.lat,{})}));for(let a=0;a<B.length;a++){for(let b=a+1;b<B.length;b++)if(hit(B[a].b,B[b].b,0)){over++;if(over<6)console.log('  OVERLAP',t.toFixed(2),B[a].v.type,B[a].v.R.marks[B[a].v.look].id,(B[a].v.s-B[a].v.R.marks[B[a].v.look].s0).toFixed(1),'x',B[b].v.type,B[b].v.R.marks[B[b].v.look].id,(B[b].v.s-B[b].v.R.marks[B[b].v.look].s0).toFixed(1))}
   if(active&&hit(B[a].b,active,0)){over++;if(over<6)console.log('  PLAYER OVERLAP',t.toFixed(2),B[a].v.type)}}
  for(const v of S.V){const M=v.R.marks,mk=v.on&&M[v.look],p=mk&&M[v.look-1];if(mk&&mk.turn&&v.s-mk.s0<v.v*TICK+.01&&v.s-mk.s0>=0&&v.v>.1){const id=mk.id,j=m.PATHS[id].junction,yl=['hW2>nb','vS2>hW2'].includes(id);if(j&&m.signal(j,p.id,t)==='red'&&m.signal(j,p.id,t-(yl?6:1.2))==='red')red++}
   if(v.honk)honk++;const d=v.s-last[v.i];last[v.i]=v.s;if(d>0)km+=d;if(!v.on||v.v>.2||pl)W[v.i]=0;else{W[v.i]+=TICK;if(W[v.i]>worst){worst=W[v.i];S.worst=[v.type,v.R.marks[v.look].id,v.why,t.toFixed(0)].join(' ')}}}
  if(i%1200===0&&!mode)first.push(S.V.map(v=>v.s.toFixed(4)).join())}
 trips=S.V.reduce((s,v)=>s+v.trip,0);
 // after the player leaves everything must flow again
 let rec=0;if(pl){const W2=S.V.map(()=>0);let w=0;for(let i=1;i<=6000;i++){S.update(MIN*60+i*TICK,null);for(const v of S.V){if(!v.on||v.v>.2)W2[v.i]=0;else if((W2[v.i]+=TICK)>w)w=W2[v.i]}}rec=w}
 console.log(`${name}: ${MIN} min, ${S.V.length} vehicles, ${trips} trips, ${(km/1000).toFixed(0)} km, overlaps ${over}, red lights run ${red}, longest wait ${worst.toFixed(0)} s (${S.worst||''})${pl?`, horn ticks ${honk}, longest wait after player left ${rec.toFixed(0)} s`:''}, ${((performance.now()-T0)/MIN/60/1000*16.7*1000).toFixed(1)} us per frame`);
 if(over||worst>(mode==='people'?200:150)||rec>95||trips<MIN*S.V.length*.3||red){bad++;console.log('  FAILED')}return first}
const a=run('alone',0),b=run('again',0);if(a.join()!==b.join()){bad++;console.log('NOT DETERMINISTIC')}else console.log('second run identical');
{const S=makeSim({tier}),Q=makeSim({tier});for(let t=0;t<200;t+=1/60)S.update(t);Q.update(200);Q.update(20);Q.update(199.99);S.update(199.99);const p=JSON.stringify(S.cars().map(c=>[c.x.toFixed(4),c.z.toFixed(4)])),q=JSON.stringify(Q.cars().map(c=>[c.x.toFixed(4),c.z.toFixed(4)]));if(p!==q){bad++;console.log('SEEK DIFFERS')}else console.log('jumping in time gives the same picture')}
run('bad driver',1);run('people in the road',  'people');process.exitCode=bad?1:0;console.log(bad?'FAIL':'PASS');
