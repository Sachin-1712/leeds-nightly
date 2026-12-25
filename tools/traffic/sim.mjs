// node tools/traffic/sim.mjs [minutes=60] [tier=high] : an hour of traffic, alone and with a badly driven player car.
// Fails on: two bodies overlapping, anyone standing still too long, anyone entering on red, different positions in a second run.
import {paintedLines,detector} from './lines.mjs';
import {load} from './load.mjs';const m=await load("export * from './src/city/trafficsim.js';export {kerb} from './src/city/terrain.js';export {paint} from './src/city/ground.js';export {cityCrowd} from './src/city/walkers.js'");
const lines=paintedLines(m);
// people in the way of a car: the short version of people.mjs, alongside
import {spawn} from 'child_process';const folk=process.argv[4]==='nopeople'?null:new Promise(r=>{let o='';const c=spawn(process.execPath,['tools/traffic/people.mjs','quick'],{stdio:['ignore','pipe','inherit']});c.stdout.on('data',d=>o+=d);c.on('close',k=>r([k,o]))});
const MIN=+process.argv[2]||60,tier=process.argv[3]||'high',{makeSim,hit,TICK}=m;console.log('stop lines back by',Object.entries(m.hold).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));let bad=0;
const HOUR=MIN;
function run(name,mode,MIN=HOUR,quality=tier,parked=false){
 const T0=performance.now(),S=makeSim({tier:quality}),watch=detector(m,lines);
 const angle=Math.PI/2-Math.atan(.1741),porsche=parked?{x:-105,n:141.3,ux:Math.sin(angle),un:-Math.cos(angle),hl:2.28,hw:.93,v:0}:null;
 if(parked){if(!S.park(porsche))throw Error('Porsche blocks the lane');S.clean()}
 // Same crossing paths and timetables as in the browser. Unperturbed walkers
 // need neither a renderer nor a rig to report their position to the traffic.
 const people=mode==='crowd'?m.cityCrowd({tier:quality,person:()=>({}),traffic:{cars:()=>[]}}).inRoad:
  mode==='people'?tt=>Math.floor(tt/40)%2?[{x:-34+((tt%40)/40)*4,n:115+(tt%40)*.4,ux:1,un:0,hl:.3,hw:.3}]:[]:null;
 let trips=0,over=0,worst=0,km=0,honk=0;const first=[],last=S.V.map(v=>v.s);
 let r=99;const rnd=()=>(r=r*16807%2147483647)/2147483647;
 // the player: a car that wanders along and across the lanes, stops dead, parks across junctions, reverses; it never drives INTO a vehicle (drive.js owns that)
 let pl=mode===1?{x:-60,n:126,ux:1,un:0,hl:2.28,hw:.93,v:0}:null,goal=[0,120],park=0,off=.1,yaw=Math.PI/2; // off: away at first, so that it never appears inside a bus
 const spots=[[-100,136],[-40,124],[-30,128],[0,121],[60,105],[100,100],[114,100],[118,120],[112,80],[115,160],[-8,194],[40,184],[-28,140],[-150,146],[-200,150],[117,175],[80,107],[-34,122],[-15,117]];
 S.update(0,null,people);
 for(const v of S.V)if(v.on)watch.visit(v,S.body(v),0);
 for(let i=1;i<=MIN*60/TICK;i++){const t=i*TICK,C0=pl?S.V.filter(v=>v.on).map(S.body):null;
  if(pl){if(park>0){park-=TICK;pl.v=0}else if(off>0){off-=TICK;if(off<=0&&C0.some(c=>hit(c,pl,.3)))off=.5}else{const dx=goal[0]-pl.x,dn=goal[1]-pl.n,d=Math.hypot(dx,dn);if(d<4||rnd()<.0006){goal=spots[Math.floor(rnd()*spots.length)];const q=rnd();if(q<.5)park=rnd()<.15?60+rnd()*60:rnd()*20;else if(q<.6)off=5+rnd()*30}
    let want=Math.atan2(dx,dn),e=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));pl.v=Math.min(4+10*rnd(),pl.v+.3);const ny=yaw+Math.max(-1.5,Math.min(1.5,e*3))*TICK*Math.min(1,pl.v/4),nx=pl.x+Math.sin(ny)*pl.v*TICK,nn=pl.n+Math.cos(ny)*pl.v*TICK,q={x:nx,n:nn,ux:Math.sin(ny),un:Math.cos(ny),hl:pl.hl,hw:pl.hw};
    if(C0.some(c=>hit(c,q,.12))){pl.v=0;const e2={...q,x:pl.x-Math.sin(yaw)*.08,n:pl.n-Math.cos(yaw)*.08,ux:Math.sin(yaw),un:Math.cos(yaw)};if(!C0.some(c=>hit(c,e2,.12))){pl.x=e2.x;pl.n=e2.n;pl.v=-1.6}if(rnd()<.02)goal=spots[Math.floor(rnd()*spots.length)];if(rnd()<.004){yaw=rnd()*6.28;const z={...pl,ux:Math.sin(yaw),un:Math.cos(yaw)};if(C0.some(c=>hit(c,z,.12)))yaw=Math.atan2(pl.ux,pl.un);else{pl.ux=z.ux;pl.un=z.un}}}else{yaw=ny;pl.x=q.x;pl.n=q.n;pl.ux=q.ux;pl.un=q.un}}}
  const active=pl&&off<=0?{...pl}:null;S.update(t+1e-8,active,people);
  const B=S.V.filter(v=>v.on).map(v=>({v,b:S.body(v)}));for(let a=0;a<B.length;a++){for(let b=a+1;b<B.length;b++)if(hit(B[a].b,B[b].b,0)){over++;if(over<6)console.log('  OVERLAP',t.toFixed(2),B[a].v.type,B[a].v.R.marks[B[a].v.look].id,(B[a].v.s-B[a].v.R.marks[B[a].v.look].s0).toFixed(1),'x',B[b].v.type,B[b].v.R.marks[B[b].v.look].id,(B[b].v.s-B[b].v.R.marks[B[b].v.look].s0).toFixed(1))}
   watch.visit(B[a].v,B[a].b,t);
   const player=active||porsche;
   if(player&&hit(B[a].b,player,0)){over++;if(over<6)console.log('  PLAYER OVERLAP',t.toFixed(2),B[a].v.type)}}
  for(const v of S.V){
   if(v.honk)honk++;const d=v.s-last[v.i];last[v.i]=v.s;if(d>0)km+=d;
   if(v.on&&v.held>worst){worst=v.held;S.worst=[v.type,v.R.marks[v.look].id,v.why,t.toFixed(0)].join(' ')}
  }
  if(i%1200===0&&!mode)first.push(S.V.map(v=>v.s.toFixed(4)).join())}
 trips=S.V.reduce((s,v)=>s+v.trip,0);
 // after the player leaves everything must flow again
 let rec=0;if(pl){const W2=S.V.map(()=>0);let w=0;for(let i=1;i<=6000;i++){S.update(MIN*60+i*TICK,null);for(const v of S.V){if(!v.on||v.v>.2)W2[v.i]=0;else if((W2[v.i]+=TICK)>w)w=W2[v.i]}}rec=w}
 console.log(`${name}: ${MIN} min, ${S.V.length} vehicles, ${trips} trips, ${(km/1000).toFixed(0)} km, overlaps ${over}, painted lines ${watch.passed}, red lights run ${watch.red}, longest wait ${worst.toFixed(2)} s (${S.worst||''})${pl?`, horn ticks ${honk}, longest wait after player left ${rec.toFixed(0)} s`:''}, ${((performance.now()-T0)/MIN/60/1000*16.7*1000).toFixed(1)} us per frame`);
 // A player can deliberately block traffic for up to 120 s. Check recovery
 // after they leave (three rounds of the lights: nobody slips through on red to
 // clear the queue), and enforce the two-cycle limit for normal traffic.
 if(over||(!pl&&worst>(mode==='people'?200:100))||rec>3*m.CYCLE||trips<MIN*S.V.length*.3||watch.red||!watch.passed){bad++;console.log('  FAILED')}return first}
for(const q of process.argv[3]?[tier]:['high','medium','low']){
 const a=run(q+' alone',0,MIN,q),b=run(q+' again',0,Math.min(MIN,20),q);
 if(a.slice(0,b.length).join()!==b.join()){bad++;console.log('NOT DETERMINISTIC')}else console.log('second run identical');
 run(q+' parked',0,MIN,q,true);
 run(q+' pedestrians','crowd',MIN,q);
 run(q+' pedestrians + parked','crowd',MIN,q,true);
}
{const S=makeSim({tier}),Q=makeSim({tier});for(let t=0;t<200;t+=1/60)S.update(t);Q.update(200);Q.update(20);Q.update(199.99);S.update(199.99);const p=JSON.stringify(S.cars().map(c=>[c.x.toFixed(4),c.z.toFixed(4)])),q=JSON.stringify(Q.cars().map(c=>[c.x.toFixed(4),c.z.toFixed(4)]));if(p!==q){bad++;console.log('SEEK DIFFERS')}else console.log('jumping in time gives the same picture')}
run('bad driver',1);run('people in the road','people',Math.min(MIN,30));
// ---- what the visitor's car can do to them
const overlaps=(S,pl)=>{const B=S.V.filter(v=>v.on).map(v=>({v,b:{...S.body(v)}}));let o=0;for(let a=0;a<B.length;a++){for(let b=a+1;b<B.length;b++)if(hit(B[a].b,B[b].b,-.005)){o++;overlaps.last=B[a].v.type+' '+B[a].v.i+(B[a].v.f?' f':'')+' x '+B[b].v.type+' '+B[b].v.i+(B[b].v.f?' f':'')}if(pl&&hit(B[a].b,pl,-.005)){o++;overlaps.last=B[a].v.type+' x player'}}return o},over=b=>{let k=-9;for(const i of[-1,1])for(const j of[-1,1])k=Math.max(k,m.kerb(b.x+b.ux*b.hl*i-b.un*b.hw*j,b.n+b.un*b.hl*i+b.ux*b.hw*j));return k};
// one town for all of these, put back to its opening state each time
const town=makeSim({tier}),fresh=()=>{town.clean();town.update(0,null);return town};
let clock_=performance.now();const fail=(ok,s)=>{s+=` (${((performance.now()-clock_)/1000).toFixed(1)} s)`;clock_=performance.now();console.log((ok?'':'FAILED ')+s);if(!ok)bad++};
{ // cutting in: the player's car swings in from the right at a given gap and carries on at u m/s along the lane, or stops dead across it
 const O=[];let hits=0,wrong=0,honk=0,flash=0,skid=0,n=0,worst=0;
 for(const across of[0,1])for(const gap of[2,3,4,5,7,10,15])for(const type of['cab','hatch','single']){const S=fresh();let t=0,v=null;for(;t<400;t+=TICK){S.update(t,null);v=S.V.find(v=>v.type===type&&v.on&&v.v>7&&['hE1','hE2'].includes(v.R.marks[v.look].id)&&v.s-v.R.marks[v.look].s0>40&&v.R.marks[v.look].len-(v.s-v.R.marks[v.look].s0)>50&&v.why!=='stop'&&!S.V.some(w=>w!==v&&w.on&&w.s>v.s&&w.s<v.s+45&&w.R.marks[w.look].id===v.R.marks[v.look].id));if(v)break}if(!v)continue;
  const v0=v.v,p=m.pose(v.R,{fo:.8,wb:2.45,len:4.56,wid:1.86},v.s+gap+4.56,0,{}),pl={...p,hl:2.28,hw:.93,v:0};if(across){pl.ux=-p.un;pl.un=p.ux;pl.x-=p.ux*(2.28-.93);pl.n-=p.un*(2.28-.93)}let hitAt=0,last=v.v;
  for(let i=0;i<90;i++){t+=TICK;last=v.v;S.update(t,{...pl});if(v.v<.05&&last-v.v>.6)hitAt=last;honk+=v.honk;flash+=v.flash;skid=Math.max(skid,v.skid);if(overlaps(S,pl))wrong++}
  n++;const can=v0*v0/17+.55<gap;if(hitAt){hits++;worst=Math.max(worst,hitAt);if(can){wrong++;O.push(`${type} gap ${gap} at ${v0.toFixed(1)} hit at ${hitAt.toFixed(1)}`)}}}
 fail(!wrong&&honk&&flash&&skid>.5,`cutting in: ${n} times, no way to stop in ${hits} (hardest ${worst.toFixed(1)} m/s), avoidable contact or overlap ${wrong} ${O.join('; ')}, horn ${honk} and flash ${flash} ticks, skid up to ${skid.toFixed(2)}`)}
{ // a knock from every side in every lane
 let n=0,wrong=0,slow=0,longest=0,furthest=0,kerbs=0,moved={},lost=0;const O=[];
 for(const lane of['hE1','hE2','hW1','hW2','nb','hs','vN1','vN2','vS2','vS3'])for(const[side,jx,jn]of[['left',0,-1],['right',0,1],['rear',1,0],['front',-1,0],['corner',.4,.9]]){const S=fresh();let t=lane.length*3+side.length*7,v=null;for(S.update(t,null);t<700;t+=TICK){S.update(t,null);v=S.V.find(v=>v.on&&v.R.marks[v.look].id===lane&&v.s-v.T.len>v.R.marks[v.look].s0+1&&(n%3===0?v.T.bus:v.type!=='bike'));if(v)break}if(!v){v=null;continue}
  const b=S.body(v),off=side==='corner'?1.6:n%2?.9:-.6,J=11000,x0=b.x,n0=b.n;S.shove(v.i,{x:b.x+b.ux*off,n:b.n+b.un*off,jx:(b.ux*jx-b.un*jn)*J,jn:(b.un*jx+b.ux*jn)*J});n++;let back=0,far=0,trip=v.trip;
  for(let i=1;i<=100/TICK;i++){S.update(t+i*TICK,null);const o=i%3?0:overlaps(S);if(o){wrong++;if(O.length<8)O.push(`${lane} ${side} ${v.type} ${(i*TICK).toFixed(1)}s ${overlaps.last}`)}const q=S.body(v);if(v.trip===trip&&v.on){if(v.f){if(Math.abs(q.x+52)<170&&q.n>68&&q.n<210)kerbs=Math.max(kerbs,over(q));if(v.sh)far=Math.hypot(q.x-x0,q.n-n0)}if(!back&&!v.f)back=i*TICK}else if(!back)back=i*TICK;if(back&&i*TICK>back+6&&i*TICK>28)break}
  (moved[v.T.bus?'bus':'car']??=[]).push(far);if(!back){lost++;O.push(`${lane} ${side} ${v.type} never back: ${v.why} held ${v.held.toFixed(0)} h ${v.f?.h.toFixed(2)} lat ${v.f?.lat.toFixed(2)}`)}longest=Math.max(longest,back);
  const w=Math.max(...S.V.map(v=>v.on?v.held:0));if(w>95){slow++;O.push(`${lane} ${side} somebody still ${w.toFixed(0)} s`)}}
 const mean=a=>a?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'-';fail(!wrong&&!lost&&!slow,`knocks: ${n}, cars moved ${mean(moved.car)} m, buses ${mean(moved.bus)} m, all back in lane within ${longest.toFixed(0)} s, overlaps ${wrong}, never back ${lost}, jams ${slow}, furthest over a kerb ${kerbs.toFixed(2)} m ${O.join('; ')}`)}
{ // hammered: a knock somewhere every few seconds for twenty minutes, then peace
 const S=makeSim({tier});let r=7,wrong=0,k=0;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=1;i<=1200/TICK;i++){if(rnd()<.012){const L=S.V.filter(v=>v.on),v=L[Math.floor(rnd()*L.length)],b=S.body(v),a=rnd()*6.28,J=3000+rnd()*14000;S.shove(v.i,{x:b.x+b.ux*(rnd()*4-2),n:b.n+b.un*(rnd()*4-2),jx:Math.cos(a)*J,jn:Math.sin(a)*J});k++}S.update(i*TICK,null);if(i%2&&overlaps(S)){if(!wrong)console.log('  first at',(i*TICK).toFixed(1),overlaps.last);wrong++}}
 let w=0;for(let i=1;i<=240/TICK;i++){S.update(1200+i*TICK,null);if(i>100/TICK)for(const v of S.V)if(v.on&&v.held>w){w=v.held;S.w=`${v.type} ${v.R.marks[v.look].id} ${(v.s-v.R.marks[v.look].s0).toFixed(1)} why ${v.why} ${v.f?'free h'+v.f.h.toFixed(2)+' lat'+v.f.lat.toFixed(2):''} jam${v.jam} at ${v.box.x.toFixed(0)},${v.box.n.toFixed(0)}`}}fail(!wrong&&w<120&&!S.V.some(v=>v.f&&v.held>30),`hammered: ${k} knocks in 20 min, overlaps ${wrong}, longest wait afterwards ${w.toFixed(0)} s (${S.w})`)}
for(const[name,x,n,a]of[['Briggate junction',-33,125,.7],['Vicar Lane junction',113,100,1.2],['across The Headrow',20,115,1.4],['Harrison Street mouth',116,168,.2],['New Briggate',-27,150,1.2]]){ // parked across a junction for a minute, then gone
 const S=fresh(),pl={x,n,ux:Math.cos(a),un:Math.sin(a),hl:2.28,hw:.93,v:0};let wrong=0,t=60;S.update(t,null);while(S.V.some(v=>v.on&&hit(S.body(v),pl,1)))S.update(t+=TICK,null);for(let i=0;i<1200;i++){S.update(t+=TICK,pl);wrong+=overlaps(S,pl)}let w=0;const trips=S.V.reduce((s,v)=>s+v.trip,0);for(let i=0;i<240/TICK;i++){S.update(t+=TICK,null);wrong+=overlaps(S);for(const v of S.V)if(v.on&&i>60/TICK)w=Math.max(w,v.held)}
 fail(!wrong&&w<110&&S.V.reduce((s,v)=>s+v.trip,0)-trips>8,`blocked for a minute, ${name}: overlaps ${wrong}, longest wait once it had cleared ${w.toFixed(0)} s, ${S.V.reduce((s,v)=>s+v.trip,0)-trips} trips in the next four minutes`)}
if(folk){const[code,text]=await folk;console.log(text.trim());if(code)bad++}
process.exitCode=bad?1:0;console.log(bad?'FAIL':'PASS');
