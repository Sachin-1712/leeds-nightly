// Where the street furniture of The Headrow stands. Plain data, shared by furniture.js (posts, housings) and traffic.js (the lamps that change). OWNER: traffic
import {ROADS,PATHS,along,kerb,groundAt} from './terrain.js';import {STOPS,PELICAN,XING,hold} from './trafficsim.js';
// nearest point `back` metres behind the kerb; ux,un = unit vector pointing at the road
export function atKerb(x,n,back=.6){const g=(x,n)=>{const e=.25,a=(kerb(x+e,n)-kerb(x-e,n))/2/e,b=(kerb(x,n+e)-kerb(x,n-e))/2/e,l=Math.hypot(a,b)||1;return[a/l,b/l]};for(let i=0;i<14;i++){const d=back-kerb(x,n),v=g(x,n);x+=v[0]*d*.8;n+=v[1]*d*.8;if(Math.abs(d)<.004)break}const v=g(x,n);return{x,n,ux:-v[0],un:-v[1]}}
const R=id=>ROADS.find(r=>r.id===id),road=(id,s,side,back)=>{const r=R(id),A=along(r.pts),q=A.at(s),o=(r.w/2+back)*side;return{...atKerb(q.x-q.tn*o,q.n+q.tx*o,back),s,side,tx:q.tx,tn:q.tn}};
const J=[[-33.8,124.3,13],[114,99.4,13],[-6,194.8,8],[117.8,169.2,10]],clear=(p,k=1)=>J.every(([x,n,r])=>Math.hypot(p.x-x,p.n-n)>r*k);
export const LAMPS=(()=>{const O=[];const L=along(R('headrow').pts).len;
 for(let s=33;s<L-8;s+=26)for(const side of[1,-1]){let p=road('headrow',s,side,.65);if(!clear(p)||side<0&&p.x>-47&&p.x<-27)p=null;if(p&&Math.abs(p.x-PELICAN.x)<4)p=null;if(p)O.push({...p,h:9,arm:1.5,tall:1,row:O.length})}
 for(const[id,st,h]of[['newbriggate',17,6],['harrison',24,6],['north',22,6],['vicar',26,8]]){const A=along(R(id).pts);let k=0;for(let s=id==='vicar'?8:14;s<A.len-6;s+=st)for(const side of id==='vicar'?[1,-1]:[k++%2?1:-1]){const p=road(id,s,side,.6);if(clear(p,.8)&&kerb(p.x,p.n)>.4&&!(p.x>82&&p.x<106&&p.n>160))O.push({...p,h,arm:.9,tall:0})}}
 for(const p of O){p.y=groundAt(p.x,p.n).y;p.lx=p.x+p.ux*p.arm;p.ln=p.n+p.un*p.arm;p.ly=p.y+p.h}return O})();
// signal heads. Each: post x,n; yaw it faces (towards the drivers it speaks to); kind 'car'|'ped'
export const HEADS=[],POSTS=[];
{const post=(x,n,back=.55)=>{const p=atKerb(x,n,back),q={...p,y:groundAt(p.x,p.n).y,heads:[]};POSTS.push(q);return q},
 car=(p,j,lane,fx,fn,y=2.65,off=0)=>{const yaw=Math.atan2(fx,-fn);const h={kind:'car',j,lane,x:p.x+fx*.17,n:p.n+fn*.17,y:p.y+y,yaw,post:p};p.heads.push(h);HEADS.push(h)},man=(p,j,fx,fn,y=2.28)=>{const l=Math.hypot(fx,fn);fx/=l;fn/=l;const h={kind:'ped',j,x:p.x+fx*.17,n:p.n+fn*.17,y:p.y+y,yaw:Math.atan2(fx,-fn),post:p};p.heads.push(h);HEADS.push(h)};
 for(const[j,lane]of[['briggate','hE1'],['briggate','hW2'],['vicar','hE2'],['vicar','vN1'],['vicar','vS2']]){const A=along(PATHS[lane].pts),e=A.at(A.len-hold[lane]+1.3),k=2.6;
  const a=post(e.x-e.tn*k,e.n+e.tx*k);car(a,j,lane,-e.tx,-e.tn);man(a,j,-(-e.tn),-e.tx); // nearside, and a green man facing across the road
  const b=post(e.x+e.tn*(k+6),e.n-e.tx*(k+6));car(b,j,lane,-e.tx,-e.tn);man(b,j,-e.tn,e.tx)}
 for(const[lane,s]of Object.entries(PELICAN.at)){const A=along(PATHS[lane].pts),e=A.at(s-2.7),k=2.6;const a=post(e.x-e.tn*k,e.n+e.tx*k);car(a,'lands',lane,-e.tx,-e.tn);man(a,'lands',e.tn,-e.tx);const f=A.at(s+2.6),b=post(f.x-f.tn*k,f.n+f.tx*k);man(b,'lands',f.tn,-f.tx)}}
// where people cross: [from,to] just behind each kerb
export const CROSSINGS=(()=>{const O=[],add=(j,q,w)=>{const a=atKerb(q.x-q.tn*(w/2+.4),q.n+q.tx*(w/2+.4),.5),b=atKerb(q.x+q.tn*(w/2+.4),q.n-q.tx*(w/2+.4),.5);O.push({j,a:[a.x,a.n],b:[b.x,b.n]})};
 const pel=along(ROADS[0].pts);let s=0;while(pel.at(s).x<PELICAN.x)s+=.1;add('briggate',XING.hE1,11);add('briggate',XING.hW2,11);add('lands',pel.at(s),11);add('vicar',XING.hE2,11);return O})();
export {STOPS};
