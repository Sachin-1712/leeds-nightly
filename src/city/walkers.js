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
// tier: how many extra people
const COUNT={high:40,medium:24,low:10};
export function cityCrowd(o){const{person,traffic}=o,tier=o.cfg?.name||o.tier||'high',max=COUNT[tier]??24,cross=[];let left=max;const api={player:null,crossers:cross,count:0};
 const gy=(x,n)=>groundAt(x,n).y+.005;
 // stepping aside: a quick, smooth shove away from whatever is about to pass. Zero unless something is really close
 const dodger=()=>{const s={x:0,n:0,t:null};return(x,n,ux,un,t)=>{let gx=0,gn=0;const seen=[];if(api.player?.inCar){const p=api.player;seen.push({x:p.p.x,n:-p.p.z,yaw:p.yaw,len:4.6,wid:1.95,v:Math.hypot(p.v?.x||0,p.v?.z||0),me:1})}const cars=traffic?.cars?.()||[];for(const c of cars)if(Math.abs(c.x-x)<14&&Math.abs(-c.z-n)<14)seen.push({x:c.x,n:-c.z,yaw:c.yaw,len:c.len,wid:c.wid,v:c.v});
   for(const c of seen){const fx=Math.sin(c.yaw),fn=-Math.cos(c.yaw),dx=x-c.x,dn=n-c.n,al=dx*fx+dn*fn,la=dx*-fn+dn*fx,ahead=al-c.len/2,reach=.6+c.v*(c.me?1.3:.9),near=c.wid/2+(c.me?1.15:.55);if(al<-c.len/2-.4||ahead>reach||Math.abs(la)>near)continue;if(c.v<.5&&!c.me&&kerb(x,n)<0){const g=Math.sign(al)*cl(c.len/2+.5-Math.abs(al),0,1.7);gx+=fx*g;gn+=fn*g;continue} // round the end of a car that is standing on the crossing
    const k=(near-Math.abs(la)+.15)*(1-cl(ahead/reach,0,1)*.5),sd=la>=0?1:-1;gx+=-fn*sd*k;gn+=fx*sd*k;if(kerb(x,n)<0){gx+=ux*.5;gn+=un*.5}}
   const l=Math.hypot(gx,gn);if(l>1.7){gx*=1.7/l;gn*=1.7/l}const dt=s.t===null?1:Math.abs(t-s.t);if(dt>1){s.x=gx;s.n=gn}else{const q=1-Math.exp(-dt*(l>.01?7:1.6));s.x+=(gx-s.x)*q;s.n+=(gn-s.n)*q}s.t=t;return s}};
 const walk=(L,s0,v,side=0,rain=0)=>{if(left--<=0)return null;const D=dodger(),f=s=>{const p=L.at(s+s0),x=p.x-p.tn*side,n=p.n+p.tx*side,d=D(x,n,p.tx,p.tn,s/v),r=new V(x+d.x,0,-(n+d.n));r.y=gy(r.x,-r.z);r.flat=1;return r};person(0,f,0,'walk',rain,2,v);api.count++;return{pos:t=>{const p=L.at(t*v+s0);return[p.x-p.tn*side,p.n+p.tx*side]}}};
 const stand=(x,n,yaw,clip,rain=0)=>{if(left--<=0)return;const p=new V(x,gy(x,n),-n),h=p.clone(),D=dodger();person(0,p,yaw,clip,rain,2);api.count++;api.still.push({p,h,D})};api.still=[];
 // yaw that looks from a to b
 const look=(x,n,a,b)=>Math.atan2(a-x,-(b-n));
 // 1 crossing parties, spread over the cycles of their round trip
 const party=(tr,c,q,side,rain)=>{const w=walk(tr.L,tr.sA-(tr.t0+.9+q+c*CYCLE)*tr.v,tr.v,side,rain);if(w)cross.push({...w,tr})};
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
 // people in the road, for the drivers. Only those on a crossing can ever be there
 api.inRoad=t=>{const L=[];for(const c of cross){const[x,n]=c.pos(t);if(kerb(x,n)<.15)L.push({x,n,ux:1,un:0,hl:.28,hw:.28})}return L};if(traffic)traffic.people=api.inRoad;
 // call every frame: moves those who stand still when a car comes too near. player = {p,v,yaw,inCar}
 api.update=(t,dt,player)=>{api.player=player||null;for(const q of api.still){const d=q.D(q.h.x,-q.h.z,0,0,t);q.p.set(q.h.x+d.x,0,q.h.z-d.n);q.p.y=gy(q.p.x,-q.p.z)}};
 return api}
