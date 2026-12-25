// People on The Headrow: walking the pavements, crossing when the green man shows, waiting for buses, standing outside the bars.
// Written against person(id,point,yaw,clip,rain,arc,speed) of life.js: a walker is a path, point(s) with s = t*speed. So that nobody
// has to stop at the lights, each round trip takes a whole number of signal cycles and meets both crossings on green. OWNER: traffic
import * as T from 'three';
import {ROADS,along,groundAt,kerb} from './terrain.js';import {CROSSINGS,STOPS,atKerb} from './streetplan.js';import {JUNCTIONS,CYCLE} from './trafficsim.js';
const V=T.Vector3,mod=(a,b)=>((a%b)+b)%b,road=ROADS[0],cl=(x,a,b)=>x<a?a:x>b?b:x;
const Hn=x=>{const P=road.pts;let i=1;while(i<P.length-1&&P[i][0]<x)i++;const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])};
// b metres behind the kerb on the north (side 1) or south (-1) pavement
const pave=(x,side,b)=>{const p=atKerb(x,Hn(x)+side*(5.5+b),b);return[p.x,p.n]};
const rounded=P=>{for(let r=0;r<3;r++){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}P=o}return P};
// closed loop with even speed; at(s) -> x,n
export function loop(P){P=rounded(P);const A=along([...P,P[0]]);return{len:A.len,at:s=>A.at(mod(s,A.len)),P}}
const lane=(xa,xb,side,b)=>{const o=[],d=Math.sign(xb-xa);for(let x=xa;(xb-x)*d>.01;x+=d*4)o.push(pave(x,side,b));o.push(pave(xb,side,b));return o};
const jn=(j,x)=>CROSSINGS.filter(c=>c.j===j).sort((p,q)=>Math.abs(p.a[0]-x)-Math.abs(q.a[0]-x))[0];
const start=(j)=>mod(JUNCTIONS[j].ped[0]+JUNCTIONS[j].off,CYCLE);
// a round trip over two crossings. d1,d2 = how far past the crossing someone strolls before turning back, found so that the timing fits
function trip(cA,cB,bn,bs,west){const wA=cA.a[1]>cA.b[1]?cA:{...cA,a:cA.b,b:cA.a},wB=cB.a[1]>cB.b[1]?cB:{...cB,a:cB.b,b:cB.a}; // a = north end
 const make=(d1,d2)=>{const xa=wA.a[0],xb=wB.a[0],xa2=wA.b[0],xb2=wB.b[0];const P=[wA.b,wA.a,...(west&&d1>1?[...lane(xa-1.2,xa-d1/2,1,bn+.8),...lane(xa-d1/2,xb,1,bn)]:lane(xa+1.5,xb+(west?0:d1/2),1,bn)),wB.a,wB.b,...lane(xb2-1.5,xa2-d2/2,-1,bs),...(d2>1?[pave(xa2-d2/2,-1,bs-.9),pave(xa2-1.2,-1,bs-.9)]:[])],L=loop(P);
   const enter=(p)=>{let b=1e9,s=0;for(let q=0;q<L.len;q+=.25){const c=L.at(q),d=Math.hypot(c.x-p[0],c.n-p[1]);if(d<b){b=d;s=q}}return s};return{L,sA:enter(wA.b),sB:enter(wB.a)}};
 const tA=start(cA.j),tB=start(cB.j),need=mod(tB-tA,CYCLE);let best=null;
 for(let v=1.06;v<=1.5;v+=.02)for(let i=1;i<6;i++)for(let k=i+1;k<9;k++){const m=make(0,0),D1=(need+i*CYCLE)*v-mod(m.sB-m.sA,m.L.len),D2=k*CYCLE*v-m.L.len-D1;if(D1<-.4||D2<-.4)continue;const c=D1+D2+(D1>0&&D1<4?3:0)+k*2;if(!best||c<best.c)best={c,v,k,i,d1:Math.max(0,D1),d2:Math.max(0,D2)};if(D2>=0)break}
 // corner rounding shortens the path a little: correct, then take up the last of it in the speed
 let{v,k,i,d1,d2}=best,m=make(d1,d2);for(let r=0;r<24;r++){const e1=(need+i*CYCLE)*v-mod(m.sB-m.sA,m.L.len),e2=k*CYCLE*v-m.L.len-e1;d1=Math.max(0,d1+e1);d2=Math.max(0,d2+e2);m=make(d1,d2)}
 return{...m,v:m.L.len/(k*CYCLE),k,i,d1,d2,j:[cA.j,cB.j],t0:tA}}
export const TRIPS=(()=>{const o=[];for(const[a,b,n,bn,bs]of[[jn('lands',-128),jn('briggate',-51),0,4.7,4.6],[jn('briggate',-19),jn('vicar',98),1,5.0,4.5]]){o.push(trip(a,b,bn,bs,!n));o.push(trip(a,b,bn+.8,bs-.7,!n))}return o})();
// ---- round the furniture. A walker's line and timetable stay as they are; where a shelter, a bench, a post or somebody standing is in it, he walks beside it, by
// the shortest way round. Worked out once per line. at(s) -> x,n,tx,tn for s in 0..len. `want` = how far to the left he
// likes to be while passing, so that streams keep apart. Answers s -> metres to the left, and exactly 0 where nothing is in the way
export function skirt(at,len,blocked,loop=false,want=0){const h=.3,O=.12,M=34,C=2*M+1,N=Math.ceil(len/h),off=new Float32Array(N+1),edge=[],ix=i=>loop?mod(i,N):cl(i,0,N),B=.34,hits=[];
 const bad=(i,k)=>{const p=at(ix(i)*h),o=(k-M)*O,x=p.x-p.tn*o,n=p.n+p.tx*o;if(Math.abs(o)>.5){const E=edge[ix(i)]??=[-4.2,-2.1,0,2.1,4.2].map(d=>kerb(p.x-p.tn*d,p.n+p.tx*d)),u=(o+4.2)/2.1,j=Math.min(3,u|0);if(E[j]+(E[j+1]-E[j])*(u-j)<.3)return true}return blocked(x,n,B)}; // the kerb is as good as straight between five points
 for(let i=0;i<=N;i++)if(bad(i,M))hits.push(i);
 for(let q=0;q<hits.length;){const a=hits[q];let b=a;while(++q<hits.length&&hits[q]-b<48)b=hits[q];
  const i0=loop?a-32:Math.max(0,a-32),i1=loop?b+32:Math.min(N,b+32),W=i1-i0+1,from=new Int8Array(W*C);let c=new Float64Array(C).fill(1e9);c[M]=0;
  for(let i=1;i<W;i++){const d=new Float64Array(C).fill(1e9),r=Math.min(i,W-1-i),beside=want&&bad(i0+i,M);for(let k=Math.max(0,M-r);k<=Math.min(C-1,M+r);k++){let m=1e9,w=0;for(const e of[0,-1,1]){const v=(c[k+e]??1e9)+(e?.4:0);if(v<m){m=v;w=e}}if(m>=1e9)continue;d[k]=m+(beside?4*Math.abs((k-M)*O-want)/O:Math.abs(k-M))+(bad(i0+i,k)?400:0);from[i*C+k]=w}c=d}
  for(let i=W-1,k=M;i>=0;i--){const j=ix(i0+i);if(Math.abs((k-M)*O)>Math.abs(off[j]))off[j]=(k-M)*O;k+=from[i*C+k]}}
 if(hits.length)for(let r=0;r<2;r++){const o=off.slice();for(let i=0;i<=N;i++)off[i]=(o[ix(i-1)]+o[i]+o[ix(i+1)])/3}
 return s=>{const u=(loop?mod(s,len):cl(s,0,len))/h,i=Math.min(N-1,Math.floor(u));return off[i]+(off[i+1]-off[i])*(u-i)}}
// ---- how people take the visitor's driving. Nobody has any state here until a car comes near, and it is dropped again when he has gone
// back to what he was doing, so an undisturbed street stays a function of time alone. No graphics: tools/traffic/people.mjs proves it in node
const hsh=(a,b)=>{let h=Math.imul(a+17,374761393)+Math.imul(b+5,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),inRing=(p,x,n)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>n)!==(b[1]>n)&&x<(b[0]-a[0])*(n-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
export const MODE={calm:0,flee:1,wait:2,back:3,round:4,kerb:5};
// solids: {poly} and {x,z,r} of the district; people(): everyone, each {p:Vector3,walk,point,speed,i,cross,r}; traffic: makeTraffic's object
export function makeReactor({solids=[],traffic=null,people=()=>[]}){
 const cell=4,grid=new Map(),key=(x,n)=>Math.floor(x/cell)*4096+Math.floor(n/cell),W=.93,L=2.28,K=12,DT=.2;
 for(const s of solids){let x0,x1,n0,n1;if(s.poly){const X=s.poly.map(p=>p[0]),N=s.poly.map(p=>p[1]);x0=Math.min(...X);x1=Math.max(...X);n0=Math.min(...N);n1=Math.max(...N)}else{x0=s.x-s.r;x1=s.x+s.r;n0=-s.z-s.r;n1=-s.z+s.r}if(s.r===0)continue;const o=s.poly?{poly:s.poly}:{x:s.x,n:-s.z,r:s.r};
  for(let i=Math.floor((x0-.6)/cell);i<=Math.floor((x1+.6)/cell);i++)for(let j=Math.floor((n0-.6)/cell);j<=Math.floor((n1+.6)/cell);j++){const k=i*4096+j;(grid.get(k)||grid.set(k,[]).get(k)).push(o)}}
 // is a body of radius r at x,n in a wall or a post?
 const wall=(x,n,r)=>{const g=grid.get(key(x,n));if(g)for(const o of g){if(o.poly){if(inRing(o.poly,x,n))return true;const P=o.poly;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dn=b[1]-a[1],t=cl(((x-a[0])*dx+(n-a[1])*dn)/(dx*dx+dn*dn||1),0,1);if((x-a[0]-dx*t)**2+(n-a[1]-dn*t)**2<r*r)return true}}else if((x-o.x)**2+(n-o.n)**2<(o.r+r)**2)return true}
  return n<112&&x>-84&&x<-20&&(x<-45||x>-27.5)};
 // slide a point out of posts and walls
 const O=[0,0],out=(x,n,r)=>{for(let k=0;k<3;k++){const g=grid.get(key(x,n));let hit=false;if(g)for(const o of g){if(o.poly){const P=o.poly,ins=inRing(P,x,n);let bd=1e9,bx=0,bn=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dn=b[1]-a[1],t=cl(((x-a[0])*dx+(n-a[1])*dn)/(dx*dx+dn*dn||1),0,1),qx=a[0]+dx*t,qn=a[1]+dn*t,d=(x-qx)**2+(n-qn)**2;if(d<bd){bd=d;bx=qx;bn=qn}}const d=Math.sqrt(bd);if(ins||d<r){const m=ins?-(r+d):r-d,l=d||1;x+=(x-bx)/l*m;n+=(n-bn)/l*m;hit=true}}
    else{const dx=x-o.x,dn=n-o.n,d=Math.hypot(dx,dn);if(d<o.r+r){const m=(o.r+r-d)/(d||1);x+=dx*m||r;n+=dn*m;hit=true}}}if(!hit)break}O[0]=x;O[1]=n;return O};
 // ---- what is coming: the visitor's car, and one vehicle that it has sent sliding
 const mk=()=>({on:false,v:0,x:0,n:0,ux:1,un:0,hw:W,hl:L,reach:0,P:Array.from({length:K+1},()=>({x:0,n:0,ux:1,un:0}))}),car=mk(),slider=mk(),C={here:false,noise:0,R:0,show:false},crowd=[];let T_=0,cars=[];
 function foresee(c,vx,vn,w,acc){let x=c.x,n=c.n,ux=c.ux,un=c.un;for(let k=0;k<=K;k++){const o=c.P[k];o.x=x;o.n=n;o.ux=ux;o.un=un;const a=w*DT,s=Math.sin(a),q=Math.cos(a),v=Math.hypot(vx,vn),f=acc>0?1+Math.min(acc,6)*DT/Math.max(v,2):1,X=(vx*q-vn*s)*f,Y=(vn*q+vx*s)*f;x+=(vx+X)/2*DT;n+=(vn+Y)/2*DT;vx=X;vn=Y;const U=ux*q-un*s;un=un*q+ux*s;ux=U;w*=.8}c.reach=Math.hypot(x-c.x,n-c.n)+5}
 // seconds until a car is at x,n (mx, ml metres of room beside and before it), or -1
 const meets=(c,x,n,mx,ml)=>{if(!c.on||(x-c.x)**2+(n-c.n)**2>(c.reach+mx)**2)return-1;const l=c.hl+ml+c.v*DT*.5;for(let k=0;k<=K;k++){const o=c.P[k],dx=x-o.x,dn=n-o.n;if(Math.abs(dx*-o.un+dn*o.ux)<c.hw+mx&&Math.abs(dx*o.ux+dn*o.un)<l)return k*DT}return-1};
 const danger=(x,n,mx,ml)=>{const a=meets(car,x,n,mx,ml);if(!slider.on)return a;const b=meets(slider,x,n,mx,ml);return a<0?b:b<0?a:Math.min(a,b)};
 const inBody=(c,x,n,e)=>{const dx=x-c.x,dn=n-c.n;return Math.abs(dx*c.ux+dn*c.un)<c.hl+e&&Math.abs(dx*-c.un+dn*c.ux)<c.hw+e};
 const byVehicle=(x,n,e)=>{for(const c of cars){const dx=x-c.x,dn=n+c.z;if(dx*dx+dn*dn>49)continue;const s=Math.sin(c.yaw),k=-Math.cos(c.yaw);if(Math.abs(dx*s+dn*k)<c.len/2+e&&Math.abs(dx*-k+dn*s)<c.wid/2+e)return true}return false};
 let last=null;
 // once per picture, before anybody is placed
 function begin(t,pl){const D=globalThis.LEEDS?.drive;let dt=last===null?0:t-last;last=t;if(dt<0||dt>1)for(const p of people()){p.r=null;p.late=0}T_=cl(dt,0,.1);cars=traffic?.cars?.()||[];crowd.length=0;C.here=C.show=C.driving=false;C.noise=C.R=0;car.on=slider.on=false;
  if(!pl||D?.held)return;const k=pl.car,inCar=pl.inCar;if(!k&&!inCar)return;const st=pl.state||D?.state||{};car.x=k?k.x:pl.p.x;car.n=k?k.n:-pl.p.z;const yaw=k?k.yaw:pl.yaw;car.ux=Math.sin(yaw);car.un=-Math.cos(yaw);
  const vx=inCar?pl.v?.x||0:0,vn=inCar?-(pl.v?.z||0):0;car.v=Math.hypot(vx,vn);C.driving=!!inCar;C.here=inCar||!!traffic?.sim?.dirty;if(!C.here)return;
  car.on=true;foresee(car,vx,vn,cl(st.rate||0,-1.5,1.5),st.ax||0);
  if(inCar){const horn=pl.horn||st.events?.some?.(e=>e.type==='horn'),slip=Math.max(st.slip||0,...(st.wheels||[]).map(w=>Math.max(w.lock||0,w.slip||0,w.spin||0)));C.noise=horn?36:slip>.4&&(car.v>3||slip>.75)?30:st.rpm>5400&&(st.throttle??st.load)>.5?22:car.v>13?16:0}
  C.show=car.v<2.6;C.R=Math.max(car.reach+2,C.noise,C.show?9:0);
  let b=null,q=1e9;for(const c of cars)if(c.hazard&&Math.hypot(c.vx||0,c.vn||0)>.6){const d=(c.x-car.x)**2+(c.z+car.n)**2;if(d<q){q=d;b=c}}if(b){slider.on=true;slider.x=b.x;slider.n=-b.z;slider.ux=Math.sin(b.yaw);slider.un=-Math.cos(b.yaw);slider.hl=b.len/2;slider.hw=b.wid/2;slider.v=Math.hypot(b.vx,b.vn);foresee(slider,b.vx*.6,b.vn*.6,0,0);C.R=Math.max(C.R,Math.sqrt(q)+12)}
  const R=C.R+7;for(const p of people())if(p.r||(p.p.x-car.x)**2+(p.p.z+car.n)**2<R*R)crowd.push(p)}
 const taken=(me,x,n,r)=>{for(const q of crowd){if(q===me)continue;const dx=q.p.x-x,dn=-q.p.z-n;if(dx*dx+dn*dn<r*r&&!(q.r?.mode===1))return true;const g=q.r;if(g&&g.mode===1&&(g.tx-x)**2+(g.tn-n)**2<r*r)return true}return false};
 // somewhere to jump to: to the side of the car's path, on the pavement rather than in the road, not where anyone or anything is
 function refuge(p,r,x,n,when){const th=slider.on&&meets(slider,x,n,.7,.8)>=0&&meets(car,x,n,.7,.8)<0?slider:car,o=th.P[Math.min(K,Math.round(when/DT))],dx=x-o.x,dn=n-o.n,la=dx*-o.un+dn*o.ux,al=dx*o.ux+dn*o.un,first=la>=0?1:-1,road=kerb(x,n)<0;let best=null,bc=1e9;
  for(let pass=0;pass<3&&!best;pass++)for(const side of[first,-first])for(const off of pass<2?[.86,1.25,1.9,2.8]:[.55,3.6])for(const a of[0,.8,-.8,1.7,-1.7,2.8]){const l=side*(th.hw+off),X=o.x+o.ux*(al+a)-o.un*l,N=o.n+o.un*(al+a)+o.ux*l,d=Math.hypot(X-x,N-n);let c=d+Math.abs(a)*.25+(side===first?0:1.4+(when<.8?3:0));if(c>=bc)continue;const k=kerb(X,N);if(k<.35)c+=road?1.1:2.6;if(c>=bc)continue;
    if(danger(X,N,pass<2?.5:.3,.6)>=0||wall(X,N,.30)||byVehicle(X,N,.4)||taken(p,X,N,pass?.42:.62))continue;let ok=true;for(let i=1,m=Math.ceil(d/.4);i<m;i++)if(wall(x+(X-x)*i/m,n+(N-n)*i/m,.12)){ok=false;break}if(!ok)continue;best=[X,N,d];bc=c}
  if(!best){const l=first*(th.hw+1.1);best=[o.x+o.ux*al-o.un*l,o.n+o.un*al+o.ux*l,0];best[2]=Math.hypot(best[0]-x,best[1]-n)}
  r.tx=best[0];r.tn=best[1];r.mode=1;r.sp=cl(best[2]/Math.max(.16,when-.42),car.v<3&&th===car?1.5:2.4,5.6);r.leap=best[2]<2.7&&r.sp>2.9;r.d0=best[2];r.plan=t0+.12;r.leapV=r.leap&&!r.air?Math.min(.24,.07+.05*best[2]):r.leapV}
 let t0=0;
 // before the base position is worked out: people who are held up fall behind their own timetable, and catch up later
 function lagOf(p){const r=p.r;if(!r)return p.late||0;const full=CYCLE*p.speed;r.lag=Math.max(0,r.lag+r.pace*p.speed*T_);
  // far behind on a walk that crosses at the lights: he settles for being one whole cycle late, and is in step with the green man again
  if(p.cross&&r.lag>=full){p.late=(p.late||0)+full;r.lag-=full}return r.lag+(p.late||0)}
 // x,n,yaw = where p would be if nobody were driving about. Returns p.r with the real place, or null
 function react(p,x,n,yaw,t){let r=p.r;t0=t;const ex=r?r.x:x,en=r?r.n:n,d=C.here?Math.hypot(car.x-ex,car.n-en):1e9;if(!r&&(!C.here||d>C.R&&!slider.on||n<111&&x>-84&&x<-20))return null;
  const near=C.here&&(d<car.reach+2||slider.on),dng=near&&(car.v>.5||slider.on)?danger(ex,en,.56,.8):-1,h=p.h1??=hsh(p.i,1),h2=p.h2??=hsh(p.i,2);
  // a fast car close by: a step back from the kerb
  const brush=dng<0&&near&&car.v>6&&(!r||r.mode===0||r.mode===5)&&kerb(ex,en)<1.5&&kerb(ex,en)>0?meets(car,ex,en,1.5,1):-1;
  const fan=C.show&&d<8.5&&h<.42&&!p.walk,stir=dng>=0||brush>=0||C.noise&&d<C.noise||fan||C.show&&d<6&&h2<.5||near&&d<9&&car.v>6;
  let hold=false;
  if(p.cross&&(r||near)){ // at the kerb: not in front of a moving car, and if late, not on red
   const s=p.s,k0=kerb(ex,en);if(k0>-.05&&k0<1.5){const a=p.point(s+1.05);if(kerb(a.x,-a.z)<0&&k0>kerb(a.x,-a.z)){if(near&&car.v>.8)for(let q=1.2;q<13;q+=1.4){const b=p.point(s+q);if(kerb(b.x,-b.z)>.3)break;const w=danger(b.x,-b.z,.9,1.2);if(w>=0&&w<q/p.speed+1.6){hold=true;break}}
      if(!hold&&r&&r.lag>.9*p.speed){const j=Math.abs(ex+128)<12?'lands':ex<40?'briggate':'vicar',c=mod(t-JUNCTIONS[j].off,CYCLE)-JUNCTIONS[j].ped[0];if(c<0||c>2.6)hold=true}}}}
  if(!r){if(!stir&&!hold)return null;r=p.r={mode:0,lag:0,pace:0,ox:0,on:0,x,n,yaw,vx:0,vn:0,sp:0,tx:x,tn:n,until:0,plan:0,look:0,lookT:-9,heard:t,head:0,leap:false,leapV:0,air:0,hop:0,go:0,trav:0,extra:0,w:0,film:0,side:0,lean:0}}
  if(stir){if(t>r.lookT)r.heard=t;r.lookT=t+1.4+2.2*h2+(fan?2.5:0)}
  const back=Math.hypot(r.ox,r.on);
  if(dng>=0||brush>=0){if(r.mode!==1){if(brush>=0&&dng<0){const e=.2,gx=(kerb(ex+e,en)-kerb(ex-e,en))/2/e,gn=(kerb(ex,en+e)-kerb(ex,en-e))/2/e,X=ex+gx*.75,N=en+gn*.75;if(!wall(X,N,.3)&&!taken(p,X,N,.5)&&!byVehicle(X,N,.3)){r.tx=X;r.tn=N;r.mode=1;r.sp=1.9;r.leap=false;r.d0=.75;r.plan=t+.2}}else refuge(p,r,ex,en,dng)}else if(t>r.plan&&dng>=0&&danger(r.tx,r.tn,.4,.5)>=0)refuge(p,r,ex,en,dng)
    else if(dng>=0&&r.mode===1){const m=Math.hypot(r.tx-ex,r.tn-en);r.sp=Math.max(r.sp,cl(m/Math.max(.12,dng-.35),0,5.8))}}
  let gx=0,gn=0,top=0;r.pace=0;
  if(r.mode===1){const dx=r.tx-ex,dn=r.tn-en,m=Math.hypot(dx,dn);r.pace=1;if(m<.05||t>r.plan+4){r.mode=2;r.until=t+1+2.4*h2}else{gx=dx/m;gn=dn/m;top=Math.min(r.sp,m*9+.25)}}
  else if(r.mode===2){r.pace=1;if(t>r.until){const safe=!C.here||danger(x,n,.9,1.2)<0&&!inBody(car,x,n,.62)&&(!slider.on||d>6)&&(car.v<1.5||d>4);if(safe&&!byVehicle(x,n,.35))r.mode=3;else r.until=t+.3}}
  if(r.mode===0||r.mode===3||r.mode===4||r.mode===5){
   if(hold){r.mode=5;r.pace=1}else if(r.mode===5)r.mode=back>.03?3:0;
   // round a car that is standing in the way
   let want=null;if(p.walk&&C.here&&car.v<1.6&&d<8&&!hold){const hx=Math.sin(yaw),hn=-Math.cos(yaw),dx=car.x-x,dn=car.n-n,ca=dx*hx+dn*hn,cs=dx*-hn+dn*hx,c=Math.abs(hx*car.ux+hn*car.un),s=Math.sqrt(Math.max(0,1-c*c)),ea=car.hl*c+car.hw*s,es=car.hl*s+car.hw*c+.52;
     if(ca+ea>-.55&&ca-ea<3.4&&cs-es<0&&cs+es>0){const f=1-smooth_(1.0,3.4,ca-ea);let u=[cs+es,cs-es];if(r.side?r.side<0:Math.abs(u[1])<Math.abs(u[0]))u=[u[1],u[0]];for(const q of u){let ok=true;for(const a of[Math.max(0,ca-ea),Math.max(0,ca),Math.max(0,ca+ea)]){const X=x+hx*a-hn*q,N=n+hn*a+hx*q;if(wall(X,N,.24)||byVehicle(X,N,.3)){ok=false;break}}if(ok){want=[-hn*q*f,hx*q*f];r.side=Math.sign(q)||1;break}}
       if(!want&&ca-ea<1.1){r.pace=1;want=[r.ox,r.on]}if(want)r.mode=4}}
   if(!want){r.side=0;if(r.mode===4)r.mode=back>.03?3:0}
   if(!r.pace&&r.lag>0&&p.walk)r.pace=p.cross&&r.lag>.45*CYCLE*p.speed?.3:-.42;
   const dx=(want?want[0]:0)-r.ox,dn=(want?want[1]:0)-r.on,m=Math.hypot(dx,dn);if(m>.012){gx=dx/m;gn=dn/m;top=Math.min(p.walk?want?1.7:.9:1.25,m*4+.06)}else if(!want){r.ox=r.on=0;if(r.mode===3)r.mode=0}}
  // the step itself: quick off the mark, never through anything
  const q=1-Math.exp(-T_*(r.mode===1?16:7));r.vx+=(gx*top-r.vx)*q;r.vn+=(gn*top-r.vn)*q;if(!top&&r.mode!==1&&back<.012)r.vx=r.vn=0;
  let X=x+r.ox+r.vx*T_,N=n+r.on+r.vn*T_;const moved=back>.01||r.mode===1;
  if(moved||r.mode===2){let sx=0,sn=0;if(r.mode!==1||!r.air)for(const o of crowd){if(o===p)continue;const dx=X-o.p.x,dn=N+o.p.z,l=dx*dx+dn*dn;if(l<.27&&l>1e-6){const m=Math.sqrt(l);sx+=dx/m*(.52-m);sn+=dn/m*(.52-m)}}const l=Math.hypot(sx,sn);if(l>0){const m=Math.min(1,1.5*T_/l);X+=sx*m;N+=sn*m}
    if(wall(X,N,.24)){out(X,N,.25);const m=Math.hypot(O[0]-X,O[1]-N),g=Math.min(1,(4*T_+.002)/(m||1));X+=(O[0]-X)*g;N+=(O[1]-N)*g}
    if(C.here&&inBody(car,X,N,.46)){const dx=X-car.x,dn=N-car.n,a=dx*car.ux+dn*car.un,b=dx*-car.un+dn*car.ux,mb=(car.hw+.47-Math.abs(b))*(b<0?-1:1),ma=(car.hl+.47-Math.abs(a))*(a<0?-1:1),lat=Math.abs(mb)<Math.abs(ma)+1.2,m=Math.min(Math.abs(lat?mb:ma),5.5*T_)*Math.sign(lat?mb:ma);X+=lat?-car.un*m:car.ux*m;N+=lat?car.ux*m:car.un*m}
    {const m=Math.hypot(X-r.x,N-r.n),g=6.4*T_+1e-4;if(m>g){X=r.x+(X-r.x)*g/m;N=r.n+(N-r.n)*g/m}} // nobody is faster than a sprint
    r.ox=X-x;r.on=N-n}
  const mx=X-r.x,mn=N-r.n,go=T_>0?Math.hypot(mx,mn):0,v=T_>0?go/T_:0;r.x=X;r.n=N;r.go+=(Math.min(v,7)-r.go)*(1-Math.exp(-T_*12));if(p.walk)r.extra+=go-(1-r.pace)*p.speed*T_;r.trav+=go;
  // feet back in step with his own timetable
  if(p.walk&&p.stride&&r.mode===0&&r.lag===0){r.extra-=Math.round(r.extra/p.stride)*p.stride;const m=.22*T_;r.extra=Math.abs(r.extra)<m?0:r.extra-Math.sign(r.extra)*m}
  // a leap is one short flight from start to finish
  if(r.mode===1&&r.leap){const f=1-cl(Math.hypot(r.tx-X,r.tn-N)/Math.max(.3,r.d0),0,1);r.air=1;r.hop=r.leapV*4*f*(1-f)}else{r.air=0;r.hop*=Math.exp(-T_*14);if(r.hop<.002)r.hop=0}
  // ---- where he looks
  const seen=C.here&&t<r.lookT&&t>r.heard+(dng>=0?0:.08+.38*h);r.look+=((seen?1:0)-r.look)*(1-Math.exp(-T_*(seen?dng>=0?14:7:2.6)));const bear=C.here?Math.atan2(car.x-X,-(car.n-N)):r.yaw;
  let face=yaw,rate=5;const run=r.go>.45&&(r.mode===1||r.mode===3||r.mode===4)&&moved;
  if(r.mode===1&&!r.leap&&r.sp>2.1){face=Math.atan2(r.vx,-r.vn);rate=15}else if(r.mode===1||r.mode===2){face=bear;rate=r.mode===1?11:6}else if(run&&!p.walk){face=Math.atan2(r.vx,-r.vn);rate=8}
  else if(run&&p.walk&&T_>0&&go>1e-4){face=Math.atan2(mx,-mn);rate=7}else if(!p.walk&&r.look>.3){const e=wrap(bear-yaw);face=yaw+Math.sign(e)*Math.max(0,Math.abs(e)-.75);rate=4.5}
  r.yaw=wrap(r.yaw+wrap(face-r.yaw)*(1-Math.exp(-T_*rate)));const e=wrap(bear-r.yaw);r.head+=((Math.abs(e)<2.3?cl(e,-1.2,1.2):0)*r.look-r.head)*(1-Math.exp(-T_*10));
  r.lean+=((r.mode===1&&!r.leap?cl(r.go*.045,0,.2):0)-r.lean)*(1-Math.exp(-T_*9));
  r.w+=((r.go>.16&&!r.air?1:0)-r.w)*(1-Math.exp(-T_*(r.go>1.5?16:8)));r.film+=((fan&&seen&&t>r.heard+1.1?1:0)-r.film)*(1-Math.exp(-T_*3.2));
  if(r.mode===0&&r.lag===0&&r.ox===0&&r.on===0&&Math.abs(r.extra)<1e-6&&r.look<.015&&r.film<.02&&r.hop===0&&Math.abs(wrap(r.yaw-yaw))<.02&&!stir&&!hold){p.r=null;return null}
  return r}
 return{begin,react,lagOf,danger,wall,car,C,get dt(){return T_}}}
const smooth_=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// tier: how many extra people
const COUNT={high:40,medium:24,low:10};
export function cityCrowd(o){const{person,traffic}=o,tier=o.cfg?.name||o.tier||'high',max=COUNT[tier]??24,cross=[];let left=max;const api={player:null,crossers:cross,count:0,react:o.people?makeReactor({solids:o.solids,traffic,people:o.people}):null};
 const gy=(x,n)=>groundAt(x,n).y+.005;
 // stepping aside: a quick, smooth shove away from whatever is about to pass. Zero unless something is really close
 const dodger=()=>{const s={x:0,n:0,t:null};return(x,n,ux,un,t)=>{let gx=0,gn=0;const cars=traffic?.cars?.()||[];
   for(const c of cars){if(Math.abs(c.x-x)>14||Math.abs(-c.z-n)>14)continue;const fx=Math.sin(c.yaw),fn=-Math.cos(c.yaw),dx=x-c.x,dn=n+c.z,al=dx*fx+dn*fn,la=dx*-fn+dn*fx,ahead=al-c.len/2,reach=.6+c.v*.9,near=c.wid/2+.55;if(al<-c.len/2-.4||ahead>reach||Math.abs(la)>near)continue;if(c.v<.5&&kerb(x,n)<0){const g=Math.sign(al)*cl(c.len/2+.5-Math.abs(al),0,1.7);gx+=fx*g;gn+=fn*g;continue} // round the end of a car that is standing on the crossing
    const k=(near-Math.abs(la)+.15)*(1-cl(ahead/reach,0,1)*.5),sd=la>=0?1:-1;gx+=-fn*sd*k;gn+=fx*sd*k;if(kerb(x,n)<0){gx+=ux*.5;gn+=un*.5}}
   const l=Math.hypot(gx,gn);if(l>1.7){gx*=1.7/l;gn*=1.7/l}const dt=s.t===null?1:Math.abs(t-s.t);if(dt>1){s.x=gx;s.n=gn}else{const q=1-Math.exp(-dt*(l>.01?7:1.6));s.x+=(gx-s.x)*q;s.n+=(gn-s.n)*q}s.t=t;return s}};
 const walk=(L,s0,v,side=0,rain=0)=>{if(left--<=0)return null;let K=null;const D=dodger(),f=s=>{if(api.round)K??=api.round(q=>{const p=L.at(q);p.x-=p.tn*side;p.n+=p.tx*side;return p},L.len,true);const p=L.at(s+s0),o=side+(K?K(s+s0):0),x=p.x-p.tn*o,n=p.n+p.tx*o,d=D(x,n,p.tx,p.tn,s/v),r=new V(x+d.x,0,-(n+d.n));r.y=gy(r.x,-r.z);r.flat=1;return r};const who=person(0,f,0,'walk',rain,2,v);api.count++;return{who,pos:t=>{const p=L.at(t*v+s0);return[p.x-p.tn*side,p.n+p.tx*side]}}};
 const stand=(x,n,yaw,clip,rain=0)=>{if(left--<=0)return;const p=new V(x,gy(x,n),-n),h=p.clone(),D=dodger();person(0,p,yaw,clip,rain,2);api.count++;api.still.push({p,h,D})};api.still=[];
 // yaw that looks from a to b
 const look=(x,n,a,b)=>Math.atan2(a-x,-(b-n));
 // 1 crossing parties, spread over the cycles of their round trip
 const party=(tr,c,q,side,rain)=>{const w=walk(tr.L,tr.sA-(tr.t0+.9+q+c*CYCLE)*tr.v,tr.v,side,rain);if(w){if(w.who?.p)w.who.cross=true;cross.push({...w,tr})}};
 const stops=STOPS.map(s=>({...atKerb(s.px??s.x,s.n,.6),s}));
 const queue=(i,n)=>{const p=stops[i],rx=-p.un,rn=p.ux;/* along the kerb */for(let k=0;k<n;k++){const u=[-1.3,-.55,.35,1.15,-2.9][k],b=[1.35,1.2,1.45,1.15,.7][k],x=p.x-p.ux*b+rx*u,m=p.n-p.un*b+rn*u;stand(x,m,Math.atan2(p.ux,-p.un)+[.5,-.4,.2,-.7,.3][k],k===4?'umbrella':k%3===1?'cell':'idle',k===4?1+i%4:0)}};
 const group=(x,n,c,r=.62)=>c.forEach((k,i)=>{const a=i/c.length*6.283+x,X=x+Math.cos(a)*r,N=n+Math.sin(a)*r;stand(X,N,look(X,N,x,n),k)});
 const nb=(s,b)=>{const A=along(ROADS[1].pts),q=A.at(s);return atKerb(q.x+q.tn*(2.8+b),q.n-q.tx*(2.8+b),b)};
 // ordered by how much each adds to the picture, so that low settings keep the best
 const[a0,a1,b0,b1]=TRIPS,ov=(xa,xb,side,b1,b2)=>loop([...lane(xa,xb,side,b1),...lane(xb,xa,side,b2)]),W=ov(-212,-58,1,5.7,4.4),E=ov(-14,94,1,5.9,4.5),SW=ov(-98,-50,-1,5.0,4.1),SE=ov(-6,92,-1,5.0,4.2);
 party(a0,0,0,.25);party(b0,1,0,.25);queue(1,2);party(a1,1,.7,-.3);walk(W,20,1.24);group(...Object.values(nb(28,2.6)).slice(0,2),['gestic','idle','cell']);
 party(b1,2,.4,0);party(a0,2,.2,.35);party(a0,2,.5,-.35,2);walk(SE,60,1.31);walk(W,190,1.15);queue(2,3);queue(4,2);walk(E,30,1.4);walk(SW,40,1.2,0,3);
 group(...Object.values(nb(40,2.4)).slice(0,2),['idle','gestic']);party(b0,3,.3,.3);party(b0,3,.8,-.3);
 party(a1,3,0,.2);party(a1,0,1.1,.4);walk(W,120,1.3);walk(W,118.6,1.3,-.55);queue(0,3);walk(E,150,1.2);walk(SE,150,1.22,.0,1);party(b1,0,.6,.3);party(b1,0,1.0,-.35);walk(W,260,1.45);walk(E,95,1.17);walk(SW,75,1.33);queue(5,2);
 // everybody stands where he stands: from here on the walkers go round them, and round the furniture
 if(api.react){const S=api.still.map(q=>[q.h.x,-q.h.z]),block=(x,n,r)=>n>112-60*(x>-20||x<-84)&&(api.react.wall(x,n,r)||S.some(q=>(q[0]-x)**2+(q[1]-n)**2<(r+.2)**2));api.round=(at,len,loop,want)=>skirt(at,len,block,loop,want)}
 // people in the road, for the drivers. Only those on a crossing can ever be there
 api.inRoad=t=>{const L=[];for(const c of cross){const r=c.who?.r,[x,n]=r?[r.x,r.n]:c.who?.late?[c.who.p.x,-c.who.p.z]:c.pos(t);if(kerb(x,n)<.15)L.push({x,n,ux:1,un:0,hl:.28,hw:.28})}
  // and those a car has chased into the road, or who are late getting off it
  if(api.react&&traffic?.sim?.dirty)for(const p of o.people())if(p.r&&!p.cross&&kerb(p.r.x,p.r.n)<.15)L.push({x:p.r.x,n:p.r.n,ux:1,un:0,hl:.28,hw:.28});return L};if(traffic)traffic.people=api.inRoad;
 // call every frame: moves those who stand still when a car comes too near. player = {p,v,yaw,inCar}
 api.update=(t,dt,player)=>{api.player=player||null;api.react?.begin(t,player);for(const q of api.still){const d=q.D(q.h.x,-q.h.z,0,0,t);q.p.set(q.h.x+d.x,0,q.h.z-d.n);q.p.y=gy(q.p.x,-q.p.z)}};
 return api}
