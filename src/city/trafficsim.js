// Traffic logic of The Headrow: signals, routes, car following, junctions, bus stops. No graphics, runs in node too
// (tools/traffic/sim.mjs proves an hour of it). OWNER: traffic
// The world advances in fixed ticks from t = 0, so with nobody in the way every position is a function of t alone.
import {PATHS,ROADS,along,heightAt,kerb,KERB} from './terrain.js';
export const TICK=.05,CYCLE=48;
// m = mass (kg); len, wid, hgt, wheelbase, front overhang (metres); a, b = comfortable acceleration and braking
export const TYPES={
 decker:{len:10.9,m:12400,wid:2.55,hgt:4.3,wb:5.8,fo:2.6,bus:1,a:1.05,b:1.5},single:{len:10.8,m:11200,wid:2.55,hgt:3.05,wb:5.6,fo:2.65,bus:1,a:1.1,b:1.5},
 cab:{len:4.58,m:1950,wid:1.79,hgt:1.83,wb:2.89,fo:.8,a:1.7,b:2.1},van:{len:5.35,m:2150,wid:2.02,hgt:2.42,wb:3.3,fo:.95,a:1.6,b:2},
 hatch:{len:4.26,m:1280,wid:1.79,hgt:1.47,wb:2.62,fo:.86,a:1.9,b:2.2},saloon:{len:4.7,m:1520,wid:1.84,hgt:1.44,wb:2.85,fo:.83,a:2,b:2.2},suv:{len:4.46,m:1850,wid:1.86,hgt:1.67,wb:2.68,fo:.88,a:1.9,b:2.1},
 mini:{len:3.62,m:1130,wid:1.66,hgt:1.5,wb:2.38,fo:.7,a:1.7,b:2.1},estate:{len:4.68,m:1580,wid:1.83,hgt:1.49,wb:2.72,fo:.9,a:1.8,b:2.1},bike:{len:1.75,m:95,wid:.66,hgt:1.75,wb:1.06,fo:.34,a:1.2,b:1.8,vmax:6.9}};
const FLEET={high:'decker cab hatch single decker saloon van suv bike decker estate cab mini single decker cab',medium:'decker cab hatch single decker saloon van suv bike estate',low:'decker cab hatch single decker saloon'};
export const fleet=n=>(FLEET[n]||FLEET.high).split(' ');
export const BUSROUTES=[['1','HEADINGLEY'],['49','BRAMLEY'],['6','HOLT PARK'],['16','PUDSEY'],['28','ADEL'],['56','WHINMOOR'],['5','HALTON MOOR'],['19','GARFORTH']];
// ---- signals. green [from,to] in the cycle for each vehicle phase, ped = green man, black = green man off, finish crossing
export const JUNCTIONS={
 briggate:{off:0,veh:[{lanes:['hE1','hW2'],g:[0,29]}],ped:[35,42],black:46},
 vicar:{off:21,veh:[{lanes:['hE2'],g:[0,11]},{lanes:['vN1','vS2'],g:[16,30]}],ped:[35,42],black:46},
 lands:{off:33,veh:[{lanes:['hE1','hW1'],g:[0,29]}],ped:[35,42],black:46}}; // pelican crossing by Lands Lane
const mod=(a,b)=>((a%b)+b)%b;
export function signal(j,lane,t){const J=JUNCTIONS[j],c=mod(t-J.off,CYCLE),p=J.veh.find(v=>v.lanes.includes(lane));if(!p)return'red';const[a,b]=p.g;
 return c>=a&&c<b?'green':c>=b&&c<b+3?'amber':mod(a-c,CYCLE)<=2?'redamber':'red'}
export const ped=(j,t)=>{const J=JUNCTIONS[j],c=mod(t-J.off,CYCLE);return c>=J.ped[0]&&c<J.ped[1]};
// seconds left to finish crossing once the green man has gone, or 0
export const pedLeft=(j,t)=>{const J=JUNCTIONS[j],c=mod(t-J.off,CYCLE);return c>=J.ped[1]&&c<J.black?Math.ceil(J.black-c):0};
export const nextPed=(j,t)=>t+mod(JUNCTIONS[j].ped[0]-(t-JUNCTIONS[j].off),CYCLE);
// ---- network
const LEN={},JN=id=>PATHS[id].junction||{'nb>no':'mark','hs>no':'mark'}[id]||'loop',lanes=Object.values(PATHS).filter(p=>p.kind==='lane'),turns=Object.values(PATHS).filter(p=>p.kind==='turn');
for(const p of Object.values(PATHS))LEN[p.id]=along(p.pts).len;
const near=(id,x,n)=>{const A=along(PATHS[id].pts);let b=1e9,s=0;for(let q=0;q<=A.len;q+=.5){const p=A.at(q),d=Math.hypot(p.x-x,p.n-n);if(d<b){b=d;s=q}}return s};
export const STOPS=[['hW1',-85,121,1],['hW1',-57,116,0],['hE2',48,122,0],['hE2',68,118,1],['hW2',-14,108,2],['hW2',58,96,2]].map(([path,x,n,set])=>({path,x,n,set,px:x===-57?-61:x,s:near(path,x,n)+(x===-57?9.6:3.2)}));
export const PELICAN={x:-128,at:{hE1:near('hE1',-128,146),hW1:near('hW1',-128,138)}};
// the painted crossings (ground.js) that belong to each signalled lane; its stop line lies 3.6 m before the middle of the crossing
const roadAt=(id,f,offset=0)=>{const A=along(ROADS.find(r=>r.id===id).pts);if(f.s!==undefined)return A.at(f.s+offset);let lo=0,hi=A.len;for(let i=0;i<40;i++){const m=(lo+hi)/2;A.at(m).x<f.x?lo=m:hi=m}return A.at(lo+offset)};
const approaches={hE1:{x:-51.5},hW2:{x:-19},hE2:{x:99},vN1:{s:22.5},vS2:{s:53}};
export const XING={};
const stripes={};
function stripe(road,c,dir){
 const p=roadAt(road,c,-dir*3.6);
 return {x:p.x,n:p.n,tx:p.tx*dir,tn:p.tn*dir}
}
for(const [id,c] of Object.entries(approaches)){
 const road=id[0]==='v'?'vicar':'headrow';
 XING[id]=roadAt(road,c);
 stripes[id]=stripe(road,c,id==='hW2'||id==='vS2'?-1:1)
}
// The centre of the bumper, projected onto the direction of travel at the paint.
// The virtual holding point may be more than a metre behind this stripe.
const before=(b,p)=>(p.x-b.x-b.hl*b.ux)*p.tx+(p.n-b.n-b.hl*b.un)*p.tn>0;
const GATES={hE1:{s:PELICAN.at.hE1-4,lane:'hE1'},hW1:{s:PELICAN.at.hW1-4,lane:'hW1'}};
for(const g of Object.values(GATES))g.line=stripe('headrow',PELICAN,g.lane==='hE1'?1:-1);
const red=(j,l,t)=>signal(j,l,t).startsWith('red')||signal(j,l,t+TICK).startsWith('red');
const ENTRY=['hE1','vN1','vS3'];
export const ROUTES=(()=>{const O=[],walk=(id,r)=>{r=[...r,id];const nx=PATHS[id].next;if(!nx.length)O.push(r);for(const k of nx)walk(k,r)};ENTRY.forEach(e=>walk(e,[]));return O.map(mkRoute)})();
function mkRoute(ids){const P=[],marks=[];let L=0;const first=along(PATHS[ids[0]].pts),a=first.at(0),pre=16;
 for(const id of ids){marks.push({id,s0:L,len:LEN[id],turn:PATHS[id].kind==='turn',v:PATHS[id].speed});L+=LEN[id]}
 // resample every half metre, then round off the joints so that nothing turns its wheels in an instant
 const raw=s=>{if(s<0)return[a.x+a.tx*s,a.n+a.tn*s];let m=marks[marks.length-1];for(const k of marks)if(s<=k.s0+k.len){m=k;break}const A=m.A??=along(PATHS[m.id].pts),q=A.at(s-m.s0),o=Math.max(0,s-m.s0-m.len);return[q.x+q.tx*o,q.n+q.tn*o]},N=Math.ceil((L+pre*2)*2);
 let X=new Float64Array(N+1),Y=new Float64Array(N+1);for(let i=0;i<=N;i++){const q=raw(i/2-pre);X[i]=q[0];Y[i]=q[1]}
 for(let r=0;r<6;r++){const x=X.slice(),y=Y.slice();for(let i=1;i<N;i++){X[i]=x[i]*.5+(x[i-1]+x[i+1])*.25;Y[i]=y[i]*.5+(y[i-1]+y[i+1])*.25}}
 for(const m of marks)delete m.A;
 return{ids,marks,len:L,pre,X,Y,N,at(s,o){const f=Math.min(N-1e-6,Math.max(0,(s+pre)*2)),i=f|0,t=f-i;o[0]=X[i]+(X[i+1]-X[i])*t;o[1]=Y[i]+(Y[i+1]-Y[i])*t;const i0=Math.max(0,i-1),i1=Math.min(N,i+2),dx=X[i1]-X[i0],dy=Y[i1]-Y[i0],l=Math.hypot(dx,dy)||1;o[2]=dx/l;o[3]=dy/l;return o}}}
// how short a driver's temper is, 0 a saint .. 1 a cab on a Saturday night
const TEMPER={decker:.12,single:.15,cab:.92,van:.7,hatch:.55,saloon:.5,suv:.6,mini:.35,estate:.4,bike:.3};
// ---- poses. Both axles follow the lane; lat = metres to the left (towards the kerb), latR = the same for the rear axle
const A_=[0,0,0,0],B_=[0,0,0,0];
export function pose(R,T,s,lat=0,out={},latR=lat){R.at(s-T.fo,A_);const ax=A_[0]-A_[3]*lat,an=A_[1]+A_[2]*lat;R.at(s-T.fo-T.wb,B_);const bx=B_[0]-B_[3]*latR,bn=B_[1]+B_[2]*latR,dx=ax-bx,dn=an-bn,l=Math.hypot(dx,dn)||1,ux=dx/l,un=dn/l,m=T.fo+T.wb-T.len/2; // m: centre is this far behind... from the rear axle
 const c=T.len/2-(T.len-T.fo-T.wb);out.x=bx+ux*c;out.n=bn+un*c;out.ux=ux;out.un=un;out.hl=T.len/2;out.hw=T.wid/2;out.fx=ax;out.fn=an;out.rx=bx;out.rn=bn;return out}
// oriented boxes overlap? e = extra margin
export function hit(a,b,e=0){const dx=b.x-a.x,dn=b.n-a.n;if(dx*dx+dn*dn>(a.hl+a.hw+b.hl+b.hw+e)**2)return false;const c=Math.abs(a.ux*b.ux+a.un*b.un),s=Math.abs(a.ux*b.un-a.un*b.ux);
 return Math.abs(dx*a.ux+dn*a.un)<a.hl+b.hl*c+b.hw*s+e&&Math.abs(-dx*a.un+dn*a.ux)<a.hw+b.hl*s+b.hw*c+e&&Math.abs(dx*b.ux+dn*b.un)<b.hl+a.hl*c+a.hw*s+e&&Math.abs(-dx*b.un+dn*b.ux)<b.hw+a.hl*s+a.hw*c+e}
// how deep two bodies are in each other, by the shallowest axis; < 0 = clear gap
export function depth(a,b){const dx=b.x-a.x,dn=b.n-a.n,c=Math.abs(a.ux*b.ux+a.un*b.un),s=Math.abs(a.ux*b.un-a.un*b.ux);
 return Math.min(a.hl+b.hl*c+b.hw*s-Math.abs(dx*a.ux+dn*a.un),a.hw+b.hl*s+b.hw*c-Math.abs(-dx*a.un+dn*a.ux),b.hl+a.hl*c+a.hw*s-Math.abs(dx*b.ux+dn*b.un),b.hw+a.hl*s+a.hw*c-Math.abs(-dx*b.un+dn*b.ux))}
// ---- which movements get in each other's way, from the areas that real bodies sweep
const CLS={bus:TYPES.decker,car:TYPES.van},cls=T=>T.bus?'bus':'car';
const solo=(()=>{const M={};for(const t of turns)for(const r of ROUTES){const m=r.marks.find(k=>k.id===t.id);if(m){M[t.id]={r,m};break}}return M})();
const sweep={},boxes=(id,c)=>sweep[id+c]??=(()=>{const{r,m}=solo[id],T=CLS[c],o=[];for(let s=m.s0-1;s<=m.s0+m.len+T.len+1;s+=.7)o.push({...pose(r,T,s),s:s-m.s0});return o})();
// clear[P,cp,Q,cq]: once the tail of a cp on P is this far along P, a cq may drive Q. -1 = never in the way
const memo=new Map(),clear=(P,cp,Q,cq)=>{const k=P+cp+Q+cq;let v=memo.get(k);if(v===undefined){v=-1;const T=CLS[cp],q=boxes(Q,cq);for(const b of boxes(P,cp))if(q.some(z=>hit(b,z,.3)))v=Math.max(v,b.s-T.len);v=v===-1?(boxes(P,cp).some(b=>q.some(z=>hit(b,z,.3)))?0:-99):v+.8;memo.set(k,v)}return v};
const fam={};for(const t of turns)(fam[JN(t.id)]??=[]).push(t.id);const from=id=>id.split('>')[0],to=id=>id.split('>')[1];
// where to wait: far enough back that a bus turning out of another arm gets round
const HOLD={};for(const l of lanes){const nx=l.next[0];if(!nx)continue;const xc=XING[l.id];let sb=xc?Math.max(.6,LEN[l.id]-near(l.id,xc.x,xc.n)+4):.6;const r=ROUTES.find(r=>r.ids.includes(l.id)),m=r.marks.find(k=>k.id===l.id),end=m.s0+m.len;for(;sb<14;sb+=.4){const w=pose(r,TYPES.decker,end-sb);if(!fam[JN(nx)].some(q=>from(q)!==l.id&&boxes(q,'bus').some(z=>hit(w,z,.25))))break}HOLD[l.id]=sb}
export const hold=HOLD;
const KEEP={hW1:7,hW2:4.5,hE2:4.5,vN2:5,vS1:6}; // never stop on the crossing of the arm you leave by
const YIELD={'hW2>nb':['hE1'],'vS2>hW2':['vN1'],'vS3>hs':['vN2'],'hs>no':['nb']};
const hash=(a,b)=>{let h=Math.imul(a+1,374761393)+Math.imul(b+7,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// ---- driving off the lane: round an obstacle, or back into the lane after a knock. The car steers like a car (bicycle model on the
// rear axle: x,n,ux,un and steering d), and every plan is first driven in the head, so nobody slides sideways or cuts a corner
const cl=(x,a,b)=>x<a?a:x>b?b:x,Q_=[0,0,0,0];
const LOCK=T=>T.bus?.95:T.wb<2?.7:.78;
const fbox=(f,T,o)=>{const c=T.len/2-(T.len-T.fo-T.wb);o.x=f.x+f.ux*c;o.n=f.n+f.un*c;o.ux=f.ux;o.un=f.un;o.hl=T.len/2;o.hw=T.wid/2;o.rx=f.x;o.rn=f.n;o.fx=f.x+f.ux*T.wb;o.fn=f.n+f.un*T.wb;return o};
// where the rear axle is along route R, starting the search at q: f.q, f.lat (left +), f.h (sine of the angle to the lane), f.c (cosine)
const onRoute=(R,f,q=f.q)=>{for(let i=0;i<3;i++){R.at(q,Q_);q+=cl((f.x-Q_[0])*Q_[2]+(f.n-Q_[1])*Q_[3],-3,3)}R.at(q,Q_);f.q=q;f.lat=(f.x-Q_[0])*-Q_[3]+(f.n-Q_[1])*Q_[2];f.h=Q_[2]*f.un-Q_[3]*f.ux;f.c=Q_[2]*f.ux+Q_[3]*f.un;return f};
// roll ds metres while steering for the line that lies `to(q)` left of the lane. ds < 0 = reversing, which straightens the car up
const steerTo=(R,T,f,ds,dt,to)=>{let w;if(ds>=0){const look=T.wb*.75+1.7,q=f.q+look;R.at(q,Q_);const o=to(q),dx=Q_[0]-Q_[3]*o-f.x,dn=Q_[1]+Q_[2]*o-f.n,l2=dx*dx+dn*dn;w=Math.atan(2*T.wb*(f.ux*dn-f.un*dx)/Math.max(l2,1))}else w=cl(f.h*2.2+(f.lat-to(f.q))*.12,-.6,.6);
 const L=LOCK(T);w=cl(w,-L,L);f.d+=cl(w-f.d,-2.6*dt,2.6*dt);const a=ds*Math.tan(f.d)/T.wb,c=Math.cos(a),k=Math.sin(a),ux=f.ux*c-f.un*k,un=f.un*c+f.ux*k;f.x+=(f.ux+ux)/2*ds;f.n+=(f.un+un)/2*ds;f.ux=ux;f.un=un;f.q+=ds*f.c;onRoute(R,f)};
const corner=(b,i,o)=>{const l=i<2?b.hl:-b.hl,w=i&1?b.hw:-b.hw;o[0]=b.x+b.ux*l-b.un*w;o[1]=b.n+b.un*l+b.ux*w;return o};
// distance to the kerb; the lanes run on a little beyond the end of the modelled roads
const edge=(x,n)=>n>219||n<64||x<-258?-1:kerb(x,n);
// how far the worst corner of a body hangs over the kerb (< 0: all on the road)
const K_=[0,0],overKerb=b=>{let m=-9;for(let i=0;i<4;i++){corner(b,i,K_);m=Math.max(m,edge(K_[0],K_[1]))}return m};
const d2=(a,b)=>(a.x-b.x)**2+(a.n-b.n)**2;
// ---- the simulation
export function makeSim({tier='high',types=fleet(tier),warm=150}={}){
 const V=types.map((type,i)=>({i,type,T:TYPES[type],c:cls(TYPES[type]),trip:-1,on:false,wait:i*2.4,s:0,ps:0,v:0,a:0,lat:0,plat:0,grant:-1,box:{},look:0,dwell:0,stopK:0,block:0,honk:0,roll:0,proll:0,ind:0,pk:null,pkK:0,R:ROUTES[0],stops:[],held:0,
  // only ever set once somebody interferes: f off-lane pose, sh sliding after a knock, rest seconds to sit there, pass plan, em seconds since an emergency stop
  f:null,sh:null,rest:0,pass:null,back:0,backed:0,try_:0,mount:0,em:99,skid:0,flash:0,haz:0,res:0,hoot:0,temper:cl(TEMPER[type]+.16*(hash(i,99)-.5),.02,1)}));
 let tick=-Math.round(warm/TICK),dirty=false,snaps=[];
 const occ={},S={V,dt:TICK,get tick(){return tick},get dirty(){return dirty},update,cars,shove,V_:V};
 const mark=(v,s)=>{const M=v.R.marks;let i=0;while(i<M.length-1&&s>M[i].s0+M[i].len)i++;return i};
 // a car standing at the kerb: traffic moves over and goes round it, if there is room to do so within its own half of the road
 let parked=null;const goRound=(v,s,o)=>{if(!v.pk)return o;for(const q of v.pk){const d=s-q.s,k=v.pkK*smooth(-27,-9,d)*(1-smooth(v.T.len+5,v.T.len+22,d));if(k>0)o+=(q.to-o)*k}return o};
 const setPark=v=>{v.pk=null;if(parked)for(const l of parked.lanes){const m=v.R.marks.find(m=>m.id===l.id);if(!m)continue;const w=v.T.wid/2+.95+.42,to=l.lat>0?Math.min(0,l.lat-w):Math.max(0,l.lat+w);(v.pk??=[]).push({s:m.s0+l.s,to})}};
 // back to the untouched opening state, so that any moment can be shown again exactly
 S.clean=()=>{restore(snaps[0][1]);tick=snaps[0][0];dirty=false;for(const v of V){setPark(v);v.pkK=1}};
 // returns true when traffic can pass it. Call again whenever it has moved
 S.park=b=>{const key=b?b.x.toFixed(1)+','+b.n.toFixed(1):'';if(parked?.key===key||!b&&!parked)return parked?parked.ok:true;const was=parked;parked=null;if(b){const L=[];let ok=true;for(const p of lanes){const s=near(p.id,b.x,b.n),A=along(p.pts),q=A.at(s),lat=(b.x-q.x)*-q.tn+(b.n-q.n)*q.tx,al=(b.x-q.x)*q.tx+(b.n-q.n)*q.tn;if(Math.abs(al)>3||Math.abs(lat)>1.28+.95+.42)continue;const over=1.28+.95+.42-Math.abs(lat);if(over>(lat>0?1.35:.75)||s<16||LEN[p.id]-s<14)ok=false;L.push({id:p.id,s,lat})}if(turns.some(p=>{const s=near(p.id,b.x,b.n),q=along(p.pts).at(s);return Math.hypot(q.x-b.x,q.n-b.n)<2.6}))ok=false;parked={key,ok,lanes:ok?L:[]}}
  // those already beside it, or too close to drift over gently, treat it as an obstacle and steer round it properly
  for(const v of V){setPark(v);if(v.pk){v.pkK=1;if(v.on&&v.pk.some(q=>v.s-q.s>-27&&v.s-q.s<v.T.len+22))v.pk=null}}if(was||tick>0){dirty=true}return parked?parked.ok:true};
 const latAt=(v,s)=>goRound(v,s,latBase(v,s)),latBase=(v,s)=>{let o=v.type==='bike'?1.5:0;if(v.T.bus)for(const p of v.stops)o=Math.max(o,1.18*smooth(-24,-7,s-p.s)*(1-smooth(5,22,s-p.s)));return o};
 // body of v with its nose at s, both axles on the line it follows; res = the last centimetres after coming back to the lane
 const bodyAt=(v,s,o)=>pose(v.R,v.T,s,latAt(v,s)+v.res,o,latAt(v,s-v.T.wb)+v.res);
 S.body=v=>v.f?v.sh?v.box:fbox(v.f,v.T,{}):bodyAt(v,v.s,{});
 const passTo=(v,q)=>{const p=v.pass,b=latAt(v,q+v.T.fo);return p&&q>p.from&&q<p.till?p.to:b};
 function start(v,t,pl){ // begin a new trip where there is room
  const h=hash(v.i,v.trip+1),h2=hash(v.i+50,v.trip+1);const opts=ROUTES.filter(r=>v.T.bus?!r.ids.includes('hs')&&!r.ids.includes('nb')&&r.ids.some(i=>i==='hW1'||i==='hE2'):true);
  // most traffic uses The Headrow end to end
  const e=v.T.bus?(h<.52?'hE1':h<.8?'vN1':'vS3'):h<.42?'hE1':h<.72?'vN1':'vS3',o=opts.filter(r=>r.ids[0]===e),R=o[Math.floor(h2*o.length)];
  for(const w of V)if(w.on&&w.R.ids[0]===e&&w.s-w.T.len<v.T.len+7)return;
  const b=pose(R,v.T,0,0,{});if(pl&&(pl.plain?hit(b,pl,5):(b.x-pl.x)**2+(b.n-pl.n)**2<34**2))return; // nobody appears out of thin air beside the visitor
  if(dirty)for(const w of V)if(w.on&&w.f&&hit(b,w.box,4))return;
  v.R=R;v.trip++;v.on=true;v.s=v.ps=0;v.v=Math.min(7,v.T.vmax||9);v.a=0;v.grant=-1;v.block=0;v.dwell=0;v.stopK=0;v.held=0;settle(v);v.haz=0;v.em=99;v.lat=v.plat=latAt(v,0);v.route=v.T.bus?Math.floor(hash(v.i+9,v.trip)*BUSROUTES.length):0;v.k=hash(v.i+31,v.trip);
  v.stops=v.T.bus?STOPS.filter(p=>R.ids.includes(p.path)&&(p.set===2||p.set===(v.i+v.trip)%2)).map(p=>({s:R.marks.find(m=>m.id===p.path).s0+p.s,p})).sort((a,b)=>a.s-b.s):[]}
 const yields=(v,m)=>{ // is anyone with priority about to come through?
  for(const l of YIELD[m.id]||[])for(const w of V){if(!w.on||w===v)continue;const k=w.R.marks[w.look=mark(w,w.s)];if(k.id!==l)continue;const j=JN(m.id),d=k.s0+k.len-w.s;if(PATHS[l].stop&&signal(j,l,tick*TICK)!=='green'&&w.grant<=w.look)continue;if(w.v<.6&&w.held>1.2)continue;if(d/Math.max(w.v,2.5)<(v.T.bus?7:5.2))return true}return false};
 function mayGo(v,k,t){const m=v.R.marks[k],l=from(m.id),j=PATHS[l].stop,sig=j?signal(j,l,t):'green';
  if(sig!=='green')return false;
  for(const q of fam[JN(m.id)])for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(q);if(wi<0||w.grant<wi)continue;const wm=w.R.marks[wi],tail=w.s-w.T.len-wm.s0;if(tail>wm.len+3)continue;
   if(q===m.id)continue; // same way: ordinary following
   if(tail<clear(q,w.c,m.id,v.c))return false}
  // room on the far side for all of us, and for those already on their way there
  const L=to(m.id);let room=LEN[L]+(PATHS[L].next.length?0:30);for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(L);if(wi<0)continue;const tail=w.s-w.T.len-w.R.marks[wi].s0;if(w.s>w.R.marks[wi].s0&&tail<LEN[L]&&tail<room)room=tail+Math.min(4,w.v*.6)}
  for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(L);if(wi>0&&w.grant>=wi-1&&w.s<=w.R.marks[wi].s0)room-=w.T.len+2.5}
  if(room<v.T.len+2+(KEEP[L]||0))return false;
  return!yields(v,m)}
 // ---- the visitor's car over the next two seconds, from its speed and how it is turning
 const NP=11,PS=.2,PR=Array.from({length:NP+1},()=>({x:0,n:0,ux:1,un:0,hl:2.28,hw:.93}));let moving=false;
 function predict(pl){pl.vx??=pl.ux*pl.v;pl.vn??=pl.un*pl.v;const sp=Math.hypot(pl.vx,pl.vn);moving=sp>.8&&!pl.plain;if(!moving)return;
  let x=pl.x,n=pl.n,vx=pl.vx,vn=pl.vn,ux=pl.ux,un=pl.un,w=cl(pl.rate||0,-1.4,1.4);const brk=pl.acc<-1.2?-pl.acc:0;
  for(let k=0;k<=NP;k++){const o=PR[k];o.x=x;o.n=n;o.ux=ux;o.un=un;o.hl=pl.hl;o.hw=pl.hw;const a=w*PS,c=Math.cos(a),s=Math.sin(a),q=brk?Math.max(0,1-brk*PS/Math.max(.1,Math.hypot(vx,vn))):1,X=(vx*c-vn*s)*q,Y=(vn*c+vx*s)*q;x+=(vx+X)/2*PS;n+=(vn+Y)/2*PS;vx=X;vn=Y;const U=ux*c-un*s;un=un*c+ux*s;ux=U;w*=.72}}
 // ---- a plan for getting past the visitor's car, driven in the head first. Returns the plan or null
 const G={x:0,n:0,ux:0,un:0,d:0,q:0},gb={},wb_={};
 const free=v=>{const b=v.box,f={x:b.rx,n:b.rn,ux:b.ux,un:b.un,d:0,q:v.s-v.T.fo-v.T.wb};onRoute(v.R,f);f.px=f.x;f.pn=f.n;f.pux=f.ux;f.pun=f.un;return f};
 function plan(v,pl){const T=v.T,R=v.R,b=v.box;let s=0,bd=1e9;for(let q=v.s-1;q<v.s+24;q+=1){R.at(q,Q_);const d=(Q_[0]-pl.x)**2+(Q_[1]-pl.n)**2;if(d<bd){bd=d;s=q}}R.at(s,Q_);const lp=(pl.x-Q_[0])*-Q_[3]+(pl.n-Q_[1])*Q_[2],c=Math.abs(pl.ux*Q_[2]+pl.un*Q_[3]),k=Math.sqrt(Math.max(0,1-c*c)),lx=pl.hl*k+pl.hw*c,la=pl.hl*c+pl.hw*k,w=T.wid/2+lx+.5;
  for(const to of Math.abs(lp-w)<=Math.abs(lp+w)||lp>-.4?[lp-w,lp+w]:[lp+w,lp-w]){if(Math.abs(to)>6.4)continue;const p={to,from:-99,till:s+la+T.len-T.fo+1.9-T.wb*.25,x:pl.x,n:pl.n},keep=v.pass;v.pass=p;
   Object.assign(G,v.f||free(v));let ok=true,run=s+la+T.len*2+7-v.s;const f=q=>passTo(v,q),sp=T.bus?2.6:3.6,ker=v.on?overKerb(b):0;
   for(let d=0,i=0;ok&&d<run;d+=.45,i++){steerTo(R,T,G,.45,.45/sp,f);fbox(G,T,gb);if(hit(gb,pl,.16)){ok=false;if(S.debug)S.debug.w='player at '+d.toFixed(1);break}if(i%2===0&&overKerb(gb)>Math.max(.09,ker+.02)){ok=false;if(S.debug)S.debug.w='kerb '+overKerb(gb).toFixed(2)+' at '+d.toFixed(1);break}
    const tau=d/sp;for(const o of V){if(!o.on||o===v||d2(o.box,b)>70*70)continue;if(o.f)Object.assign(wb_,o.box);else{const sameWay=o.R.ids.some(id=>id===v.R.marks[v.look].id)&&o.s>=0&&o.v<1;pose(o.R,o.T,o.s+Math.max(o.v,sameWay||o.held>1.5?0:3)*tau,o.lat,wb_)}if(hit(gb,wb_,.28)){ok=false;if(S.debug)S.debug.w=o.type+' at '+d.toFixed(1);break}}}
   v.pass=keep;if(S.debug)console.log('plan',v.type,to.toFixed(2),ok?'ok':S.debug.w);if(ok)return p}return null}
 // may v's body go from where it is to box b? Looks at the visitor's car and at everybody who is off the lane
 const clearOf=(v,b,pl,e=.05)=>{const no=o=>{if(!hit(b,o,e))return false;const was=depth(v.box,o);return depth(b,o)>(was>-e?Math.max(was,-.01):-e)+1e-6};if(pl&&no(pl))return false;for(const w of V)if(w.on&&w!==v&&(v.f||w.f)&&no(w.box))return false;return true};
 const settle=v=>{v.f=v.sh=v.pass=null;v.mount=v.rest=v.back=v.backed=v.res=v.skid=v.flash=v.hoot=0};
 // ---- knocked by the visitor's car: x,n where, jx,jn the push (kg m/s along east and north)
 function shove(id,{x,n,jx=0,jn=0}={}){const v=V.find(v=>v.i===id);if(!v?.on||!Number.isFinite(jx+jn))return false;dirty=true;const T=v.T,b=v.box,bike=v.type==='bike';
  // leaning on it does nothing until the push adds up to something
  if(!v.sh){if(v.leanT!==tick){v.lean=(v.lean||0)*Math.max(0,1-.12*(tick-(v.leanT??tick)));v.leanT=tick}v.lean+=Math.hypot(jx,jn)/T.m;if(v.lean<.14)return true;v.lean=0}x??=b.x;n??=b.n;
  if(!v.f){bodyAt(v,v.ps+(v.s-v.ps)*frac,b);v.f=free(v)}v.pass=null;v.back=0;
  if(!v.sh)v.sh={vx:b.ux*v.v,vn:b.un*v.v,w:0,t:0};const s=v.sh,vx0=s.vx,vn0=s.vn,I=T.m*(T.len**2+T.wid**2)/12*1.25;s.vx+=jx/T.m;s.vn+=jn/T.m;s.w+=((x-b.x)*jn-(n-b.n)*jx)/I;s.t=0;
  if(bike){s.w=0;const l=Math.hypot(jx,jn)||1;s.vx=jx/l*Math.min(2.4,l/T.m+.8);s.vn=jn/l*Math.min(2.4,l/T.m+.8)} // a cyclist hops aside and puts a foot down
  const k=Math.hypot(s.vx,s.vn),top=Math.max(7.5,Math.hypot(vx0,vn0));if(k>top){s.vx*=top/k;s.vn*=top/k}s.w=cl(s.w,-2.8,2.8);
  v.haz=1;v.hit=(v.hit||0)+1;v.rest=2.6+3.4*(1-v.temper)+(bike?-1.4:0);v.v=0;v.a=0;v.honk=0;v.held=0;v.block=0;return true}
 const nb={};
 // the slide itself, once per picture and not per tick, so that a knock is answered at once
 function slide(v,dt,pl){const s=v.sh,T=v.T,f=v.f,m=T.len/2-(T.len-T.fo-T.wb),b=v.box;for(let left=dt;left>1e-6;left-=1/90){const h=Math.min(left,1/90),sp=Math.hypot(s.vx,s.vn),dec=v.type==='bike'?5:7;s.t+=h;
   if(sp<=dec*h&&Math.abs(s.w)<.05||s.t>5){v.sh=null;f.px=f.x;f.pn=f.n;f.pux=f.ux;f.pun=f.un;onRoute(v.R,f);v.s=v.ps=f.q+T.fo+T.wb;v.lat=v.plat=f.lat;return}
   const q=sp?Math.max(0,1-dec*h/sp):0;s.vx*=q;s.vn*=q;s.w-=Math.sign(s.w)*Math.min(Math.abs(s.w),5.4*h);
   const go=(kx,kw)=>{const a=s.w*h*kw,c=Math.cos(a),k=Math.sin(a);nb.ux=b.ux*c-b.un*k;nb.un=b.un*c+b.ux*k;nb.x=b.x+s.vx*h*kx;nb.n=b.n+s.vn*h*kx;nb.hl=b.hl;nb.hw=b.hw;
     // never so far round that it could not drive back into its lane
     v.R.at(f.q,Q_);if(Q_[2]*nb.ux+Q_[3]*nb.un<.42&&Q_[2]*nb.ux+Q_[3]*nb.un<Q_[2]*b.ux+Q_[3]*b.un)return'turn';
     let worst=null;for(let i=0;i<4;i++){corner(nb,i,K_);const k1=edge(K_[0],K_[1]);if(k1>.10){const x=K_[0],n=K_[1];corner(b,i,K_);if(k1>edge(K_[0],K_[1])+1e-7&&(!worst||k1>worst[2]))worst=[x,n,k1]}}if(worst)return worst;
     for(const w of V)if(w.on&&w!==v&&hit(nb,w.box,.03)&&depth(nb,w.box)>Math.max(-.01,depth(b,w.box))+1e-6)return w;
     if(pl&&hit(nb,pl,.01)&&depth(nb,pl)>Math.max(-.01,depth(b,pl))+1e-6)return'player';return null};
   let why=go(1,1),ok=!why;if(why==='turn'){s.w=0;ok=!(why=go(1,0))}
   if(!ok){if(why.box&&s.t<3){const dx=why.box.x-b.x,dn=why.box.n-b.n,l=Math.hypot(dx,dn)||1,u=(s.vx*dx+s.vn*dn)/l; // it nudges the next one along a little
      if(u>.6){const M=T.m*why.T.m/(T.m+why.T.m)*u*1.1;s.vx-=dx/l*M/T.m;s.vn-=dn/l*M/T.m;if(!why.sh&&why.type!=='bike')shove(why.i,{x:b.x+dx*.5,n:b.n+dn*.5,jx:dx/l*M*.8,jn:dn/l*M*.8})}else{s.vx*=.5;s.vn*=.5}s.w*=-.2}
     else if(why.length===3){const e=.2,gx=(edge(why[0]+e,why[1])-edge(why[0]-e,why[1]))/2/e,gn=(edge(why[0],why[1]+e)-edge(why[0],why[1]-e))/2/e,u=s.vx*gx+s.vn*gn;if(u>0){s.vx-=1.15*u*gx;s.vn-=1.15*u*gn}s.w*=-.25} // the kerb stops it
     else if(why==='player'){s.vx*=.6;s.vn*=.6;s.w*=.5}
     if(!go(1,0))ok=1,nb.ux=b.ux,nb.un=b.un;else if(!go(0,1))ok=1}
   if(ok){b.x=nb.x;b.n=nb.n;b.ux=nb.ux;b.un=nb.un;f.ux=b.ux;f.un=b.un;f.x=b.x-b.ux*m;f.n=b.n-b.un*m;v.roll+=(s.vx*b.ux+s.vn*b.un)*h}}
  onRoute(v.R,f);fbox(f,T,b);v.s=v.ps=f.q+T.fo+T.wb;v.lat=v.plat=f.lat;f.px=f.x;f.pn=f.n;f.pux=f.ux;f.pun=f.un}
 const at={},ob=[],om=[],ow=[],ou=[];let odd=0;
 function step(pl,people){
  const t=tick*TICK;for(const k in occ)occ[k].length=0;odd=0;
  for(const v of V){v.ps=v.s;v.plat=v.lat;v.proll=v.roll;if(!v.on){if((v.wait-=TICK)<=0){start(v,t,pl);setPark(v);v.pkK=1}continue}if(v.f){odd++;const f=v.f;f.px=f.x;f.pn=f.n;f.pux=f.ux;f.pun=f.un}}
  for(const v of V){if(!v.on)continue;const a=mark(v,Math.max(0,v.s-v.T.len)),b=mark(v,v.s);v.look=b;for(let i=a;i<=b;i++){const m=v.R.marks[i];(occ[m.id]??=[]).push({v,r:v.s-v.T.len-m.s0,f:v.s-m.s0})}if(v.f){if(!v.sh)fbox(v.f,v.T,v.box)}else bodyAt(v,v.s,v.box)}
  if(pl)predict(pl);else moving=false;
  // permission to enter junctions, nearest first
  const ask=[];for(const v of V){if(!v.on||v.sh||v.rest>0)continue;const k=v.look,m=v.R.marks[k];if(m.turn||k+1>=v.R.marks.length)continue;const line=m.s0+m.len-(HOLD[m.id]||0),d=line-v.s;v.d=d;const l=m.id,j=PATHS[l].stop;
   if(v.grant===k+1){
    // A queue or the player can stop a driver after a green was granted.
    // Only a vehicle already over the paint can carry that grant into red.
    if(j&&before(v.box,stripes[l])&&(red(j,l,t)||signal(j,l,t)==='amber'&&d>v.v*v.v/5+.5))v.grant=-1;
    else if(d>0&&v.v<.3&&v.held>4)v.grant=-1;else continue
   }
   if(d<Math.max(7,v.v*v.v/3.2+7))ask.push([d,v,k+1])}
  // At the start of green give the longest-waiting front vehicle first refusal.
  // A queued right turn can take the gap before the oncoming queue starts.
  const priority=([d,v])=>d<1.5&&v.held>1.2?v.held:0;
  ask.sort((a,b)=>priority(b)-priority(a)||a[0]-b[0]||a[1].i-b[1].i);const first=new Set();for(const[,v,k]of ask){const l=from(v.R.marks[k].id);if(first.has(l))continue;first.add(l);if(mayGo(v,k,t))v.grant=k}
  for(const v of V){if(!v.on)continue;if(v.sh||v.rest>0){recover(v,pl);continue}const T=v.T,R=v.R,M=R.marks;let v0=Math.min(T.vmax||99,M[v.look].v)*(.93+.12*v.k),gap=1e9,dv=0,why='';const vv=v.v,stand=pl?.plain?0:(T.bus?5:2.6)*(pl&&Math.hypot(pl.vx,pl.vn)<2?1:.4); // room to pull out round it
   const see=(g,u,w)=>{ // worst case of all the things ahead
    const st=2+Math.max(0,vv*1.15+vv*(vv-u)/(2*Math.sqrt(T.a*T.b))),q=st/Math.max(.05,g+(w==='line'||w==='stop'?1.7:w==='player'?-stand*Math.min(1,g/(stand+2.5)):0));if(q>dv){dv=q;why=w}if(g<gap&&w!=='line'&&w!=='stop')gap=g};
   // slow for bends
   for(let i=v.look;i<M.length;i++){const d=M[i].s0-v.s;if(d>45)break;if(M[i].turn){const straight=/hE1>hE2|hW2>hW1|vN1>vN2|vS2>vS1|vN2>vN3|vS3>vS2/.test(M[i].id),vt=straight?7.6:T.bus?3.4:4.3;if(d<=0?v.s-T.len*.6<M[i].s0+M[i].len:true)v0=Math.min(v0,Math.sqrt(vt*vt+2*1.3*Math.max(0,d)))}}
   if(v.look>0&&M[v.look-1].turn&&!/hE1>hE2|hW2>hW1|vN1>vN2|vS2>vS1|vN2>vN3|vS3>vS2/.test(M[v.look-1].id)&&v.s-T.len*.6<M[v.look].s0)v0=Math.min(v0,T.bus?3.4:4.3);
   if(v.f)v0=Math.min(v0,T.bus?2.6:3.8);
   let lead=null,lg=1e9;for(let i=v.look;i<M.length&&M[i].s0-v.s<60;i++)for(const o of occ[M[i].id]||[])if(o.v!==v){if(i===v.look&&(o.f<v.s-M[i].s0||o.f===v.s-M[i].s0&&o.v.i>v.i))continue;const g=M[i].s0+o.r-v.s;if(o.v.f&&!o.v.pass&&Math.abs(o.v.f.lat)>4)continue;see(g,o.v.v,'car');if(g<lg){lg=g;lead=o.v}}
   // unmarked junction ahead, not ours yet
   {const m=M[v.look];if(!m.turn&&v.look+1<M.length&&v.grant!==v.look+1){const d=m.s0+m.len-(HOLD[m.id]||0)-v.s;if(d>-.5)see(Math.max(d,0),0,'line');else see(0,0,'line')}}
   const lane=M[v.look].id,g=GATES[lane];
   let barrier=null;
   if(stripes[lane]&&v.d<5&&red(PATHS[lane].stop,lane,t)&&before(v.box,stripes[lane]))barrier=stripes[lane];
   if(g){
    const d=M[v.look].s0+g.s-v.s;
    if(d<70&&d>-6&&before(v.box,g.line)){
     let stop=signal('lands',lane,t)!=='green'&&d>vv*vv/7;
     if(red('lands',lane,t)){stop=true;if(d<5)barrier=g.line}
     if(!stop)for(const o of occ[lane])if(o.v!==v&&o.v.v<1.5&&o.r>g.s-2&&o.r<g.s+7+T.len)stop=d>vv*vv/7;
     if(stop)see(Math.max(d,0),0,'line')
    }
   }
   let door=0;const nx=v.stops[v.stopK];if(nx&&!v.pass){const d=nx.s-v.s;if(d<60)see(Math.max(d,0),0,'stop');if(d<1.1&&vv<.12){v.dwell+=TICK;door=1;if(v.dwell>9+9*hash(v.i+3,v.trip*7+v.stopK)){v.dwell=0;v.stopK++}}}v.door=door;
   // ---- things in the way: the visitor's car, people in the road, anyone off his lane. One look along the line we are going to drive
   v.pl=0;v.jam=0;ob.length=om.length=ow.length=ou.length=0;const D=vv*vv/4.4+9;
   const add=(b,u,w,m)=>{const dx=b.x-v.box.x,dn=b.n-v.box.n;if(dx*dx+dn*dn>(D+T.len+b.hl)**2)return;if(dirty&&hit(v.box,b,m)){m=.03;if(hit(v.box,b,m))m=-1}ob.push(b);om.push(m);ow.push(w);ou.push(u)};
   if(pl)add(pl,0,'player',.22);if(people)for(const p of people)add(p,0,'person',.45);
   if(odd)for(const w of V)if(w!==v&&w.on&&(w.f||v.f)&&!(w===lead&&!w.f))add(w.box,w.v,'odd',.24);
   if(ob.length){let todo=ob.length;if(v.f)Object.assign(G,v.f);const f=v.f&&(q=>passTo(v,q)),sp=Math.max(vv,2.2);
    for(let d=0;d<=D&&todo;d+=.5){if(v.f){if(d)steerTo(R,T,G,.5,.5/sp,f);fbox(G,T,at)}else bodyAt(v,v.s+d,at);
     for(let i=0;i<ob.length;i++){const b=ob[i],m=om[i];if(!b||(m===-1?!(d===.5&&depth(at,b)>depth(v.box,b)+1e-6):!hit(at,b,m)))continue;const w=ow[i],u=w==='player'?(b.plain?b.v*(b.ux*at.ux+b.un*at.un):b.vx*at.ux+b.vn*at.un):ou[i]*(b.ux*at.ux+b.un*at.un);see(Math.max(0,d-.4),Math.max(0,Math.min(vv,u)),w);if(d<(w==='player'?7:4)){if(w==='player')v.pl=1;else v.jam=1}ob[i]=null;todo--}}}
   // and where will the visitor's car be in the next two seconds? Brake for that, not for where it is now
   v.cut=0;if(pl&&moving&&(v.box.x-pl.x)**2+(v.box.n-pl.n)**2<(vv*2.4+Math.hypot(pl.vx,pl.vn)*2.4+9)**2){let k=1;for(;k<=NP;k++){const p=PR[k],d=vv*PS*k;if((p.x-v.box.x)**2+(p.n-v.box.n)**2>(d+T.len+4)**2)continue;bodyAt(v,v.s+d,at);if(v.f){at.x+=v.box.x-gb0(v).x;at.n+=v.box.n-gb0(v).n}if(hit(at,p,.3)){if((p.x-at.x)*at.ux+(p.n-at.n)*at.un<0)k=99;break}}
    if(k<=NP){const p=PR[k];let d=0;for(;d<vv*PS*k;d+=.4){bodyAt(v,v.s+d,at);if(hit(at,p,.3))break}see(Math.max(0,d-.8),Math.max(0,Math.min(vv,pl.vx*at.ux+pl.vn*at.un)),'player');v.cut=1;if(d<6&&vv<.5)v.pl=1}}
   let a=T.a*(1-(vv/Math.max(.1,v0))**4-dv*dv);a=Math.max(-8.5,a);if(vv>v0+.3)a=Math.max(Math.min(a,-.6),-8.5);
   // smooth the throttle, never the emergency brake
   v.a=a<-3?a:v.a+(a-v.a)*.22;if(dv>1&&a<v.a)v.a=a;
   let nv=Math.max(0,vv+v.a*TICK),ds=(vv+nv)/2*TICK;const lim=Math.max(0,gap-.45);if(ds>lim){ds=lim;nv=Math.min(nv,lim/TICK)}
   if(nv<.03&&v.a<.12){nv=0;ds=0}
   if(v.f&&!v.back||v.pass){ds=offLane(v,pl,ds,barrier);if(!ds)nv=0}else if(v.f){ds=0;nv=0}
   else{if(ds>0&&(pl||odd||barrier)){bodyAt(v,v.s+ds,at);if(barrier&&!before(at,barrier)||!clearOf(v,at,pl,.08)){ds=0;nv=0}}v.s+=ds;v.res*=1-Math.min(1,ds*.35);if(v.res&&Math.abs(v.res)<.002)v.res=0;v.lat=latAt(v,v.s)+v.res;if(dirty)bodyAt(v,v.s,v.box)}
   if(ds===0&&vv>.6&&pl&&nv>0)nv=0;
   if(v.f&&v.back)nv=0;v.v=nv;v.roll+=ds;v.held=nv<.25?v.held+TICK:0;v.why=why;if(v.back)reverse(v,pl);
   if(dirty&&!pl?.plain)mood(v,pl,lead,lg,t);else{v.block=v.pl&&nv<.3?v.block+TICK:0;v.honk=0}
   // indicators
   let ind=0;for(let i=v.look;i<Math.min(M.length,v.look+2);i++){const m=M[i];if(m.turn&&m.s0-v.s<38){const c=TURN[m.id];if(c)ind=c}}if(nx){const d=nx.s-v.s;if(d<30&&d>.8&&!ind)ind=1}else if(0);if(v.T.bus&&!ind){const p=v.stops[v.stopK-1];if(p&&v.s-p.s<12||door&&v.dwell>7)ind=-1}
   if(v.pass)ind=v.pass.to<latAt(v,v.s)===v.f?.q<v.pass.till-1?-1:1;v.ind=ind;
   if(v.s-T.len>R.len+.5){v.on=false;v.wait=3+14*hash(v.i+70,v.trip);if(v.f||v.haz)settle(v)}}
  tick++}
 const g0={},gb0=v=>{pose(v.R,v.T,v.s,latAt(v,v.s),g0);return g0};
 // one tick of driving off the lane. Returns the metres really driven
 function offLane(v,pl,ds,barrier){const T=v.T,f=v.f??=free(v);if(ds<=0)return 0;Object.assign(G,f);steerTo(v.R,T,G,ds,TICK,q=>passTo(v,q));fbox(G,T,at);const k=overKerb(at),no=k>.12&&k>overKerb(v.box)+1e-6&&k>Math.max(.12+cl((v.mount-2)*.2,0,.7),overKerb(bodyAt(v,G.q+T.fo+T.wb,g0))+.15);if(no)v.mount+=TICK; // a long bus in a tight spot rides over the corner in the end
  if(barrier&&!before(at,barrier))return 0;
  if(no||!clearOf(v,at,pl)){v.jam=1;v.a=0;return 0}
  Object.assign(f,{x:G.x,n:G.n,ux:G.ux,un:G.un,d:G.d,q:G.q,lat:G.lat,h:G.h,c:G.c});fbox(f,T,v.box);v.s=f.q+T.fo+T.wb;v.lat=f.lat;v.backed=Math.max(0,v.backed-ds*.2);
  if(v.pass&&f.q>v.pass.till)v.pass=null;
  if(!v.pass){const o=latAt(v,v.s-T.wb),e=f.lat-o;if(Math.abs(e)<.15&&Math.abs(f.h-(latAt(v,v.s)-o)/T.wb)<.014){v.f=null;v.res=e;v.mount=0;v.lat=latAt(v,v.s)+e;v.haz=0;v.block=0}}
  return ds}
 // a slow metre or three backwards, to make room to pull out or to get off a kerb
 function reverse(v,pl){const T=v.T,f=v.f??=free(v);v.back-=TICK;Object.assign(G,f);steerTo(v.R,T,G,-.055,TICK,q=>passTo(v,q));fbox(G,T,at);const k=overKerb(at);let ok=v.back>0&&v.backed<4&&(k<.12||k<=overKerb(v.box))&&clearOf(v,at,pl,.25);
  if(ok)for(const w of V)if(w!==v&&w.on&&hit(at,w.box,.7)&&d2(at,w.box)<d2(v.box,w.box)){ok=false;if(!w.f&&w.v<.1&&w.back<=0&&w.backed<3&&!w.stops.some(s=>Math.abs(s.s-w.s)<1.2))w.back=2.6,w.ask=1;break} // would you mind backing up a little?
  if(!ok||v.s<2){v.back=0;v.try_=0;return}Object.assign(f,{x:G.x,n:G.n,ux:G.ux,un:G.un,d:G.d,q:G.q,lat:G.lat,h:G.h,c:G.c});fbox(f,T,v.box);v.s=f.q+T.fo+T.wb;v.lat=f.lat;v.backed+=.055;v.roll-=.055;v.held=0}
 // after a knock: sit there with the hazards on, then look for a way back
 function recover(v,pl){v.v=0;v.a=0;v.honk=0;v.skid=v.sh?cl(Math.hypot(v.sh.vx,v.sh.vn)/4,0,1):0;v.door=0;v.ind=0;v.pl=0;if(v.sh)return;const near=pl&&(pl.x-v.box.x)**2+(pl.n-v.box.n)**2<81;v.rest-=TICK*(near&&Math.hypot(pl.vx,pl.vn)>1?.35:1);
  if(v.type!=='bike'&&v.temper>.3&&v.rest<2.2&&v.rest>1.75)v.honk=1;if(v.rest<=0){v.rest=0;v.held=0;v.try_=0}}
 // ---- temper: patience, horn, flashing, and finally going round
 function mood(v,pl,lead,lg,t){const T=v.T,bike=v.type==='bike',hot=v.temper,m=v.R.marks[v.look],red=!m.turn&&PATHS[m.id].stop&&signal(PATHS[m.id].stop,m.id,t)!=='green'&&m.s0+m.len-v.s<30;
  // an emergency stop for the visitor's car
  if(v.a<-5.6&&v.v>2.2&&(v.why==='player')&&v.em>5)v.em=0;v.em+=TICK;v.skid=v.a<-5&&v.v>.7&&!bike?cl((-v.a-4)/3.4,0,1):Math.max(0,v.skid-TICK*6);
  // waiting behind it. Nobody minds a car that is itself waiting at a red light or in a queue
  let excuse=red;if(!excuse&&v.pl&&pl)for(const w of V)if(w.on&&w!==v&&!w.f&&w.v<1.5&&!w.pl&&(w.box.x-pl.x)*v.box.ux+(w.box.n-pl.n)*v.box.un>0&&(w.box.x-pl.x)**2+(w.box.n-pl.n)**2<(w.T.len/2+7)**2&&Math.abs((w.box.x-pl.x)*-v.box.un+(w.box.n-pl.n)*v.box.ux)<1.6){excuse=true;break}
  const slow=v.v<.3?1:v.v<3.2&&v.why==='player'?.5:0;v.block=v.pl&&slow&&!excuse?v.block+TICK*slow:v.block>0&&slow&&!excuse&&lead?.block>0&&lg<6?v.block+TICK*.3:slow&&lead?.block>0&&lg<6&&!excuse?.01:v.pl&&excuse?0:Math.max(0,v.block-TICK*2);
  const p=2.2+5.5*(1-hot);let horn=false,lamp=false;
  if(v.em<2.6){horn=v.em>.3&&v.em<.55+.7*hot;lamp=v.em>.35&&mod(v.em,.34)<.17&&v.em<.4+1.4*hot}
  if(v.block>p&&v.pl){const c=mod(v.block-p,4.6-1.6*hot),n=Math.floor((v.block-p)/(4.6-1.6*hot));horn||=c<(n%3===2?1.1:.35)||n%2===1&&c>.5&&c<.8;lamp||=n>0&&c>1.4&&c<2.3&&mod(c,.3)<.15}
  if(v.hoot>0){v.hoot-=TICK;horn||=v.hoot<.3}
  v.honk=horn&&!bike?1:0;v.flash=lamp&&!bike?1:0;
  // go round it
  if(v.pass&&pl){if((pl.x-v.pass.x)**2+(pl.n-v.pass.n)**2>.36){v.pass=Math.hypot(pl.vx,pl.vn)<1.6?plan(v,pl):null;v.try_=.5}}else if(v.pass&&!pl)v.pass=null;
  v.try_-=TICK;if(v.backed>0&&!v.back)v.backed=Math.max(0,v.backed-TICK*.12);if(!pl&&!v.f||v.back>0||v.try_>0||v.v>.3)return;
  if(!v.pass&&v.pl&&v.block>(T.bus?p*.8:p+.9)&&Math.hypot(pl.vx,pl.vn)<.8&&!v.door){v.try_=.7;const q=plan(v,pl);if(q){v.pass=q;v.f??=free(v);v.backed=0;return}if(v.backed<1.5&&!lead?.pass)v.back=2.6}
  else if(v.f&&v.held>2.5+v.i*.13&&(v.jam||v.pl)){v.try_=2.2;if(v.backed<4)v.back=3.2;else if(v.held>14)v.backed=0}
  // out of sight and hopelessly stuck: it drives off as if nothing had happened
  if(v.held>40&&(v.f||v.jam)&&(!pl||(pl.x-v.box.x)**2+(pl.n-v.box.n)**2>75*75)){v.on=false;v.wait=6;settle(v)}}
 const TURN={'hE1>nb':1,'hW2>nb':-1,'hE2>vN2':1,'hE2>vS1':-1,'vN1>hW2':1,'vS2>hW2':-1,'vN2>hs':1,'vS3>hs':-1,'nb>no':0,'hs>no':-1};
 const save=()=>V.map(v=>({...v,box:{},stops:v.stops,lean:0,leanT:undefined})),restore=q=>q.forEach((s,i)=>Object.assign(V[i],s,{box:{},hit:0}));
 for(;tick<0;)step(null,null);snaps.push([0,save()]);step(null,null);
 let frac=0,clock=0;
 // advance to time t. player: {x,n,ux,un,hl,hw,v[,vx,vn,rate,acc]} or null (plain: brake only for where it is now); people(t) -> boxes in the road
 function update(t,player,people){const k=Math.max(1,Math.floor(t/TICK)+1);if(k<tick||k-tick>4000&&!dirty){let q=snaps[0];for(const s of snaps)if(s[0]<=k-1)q=s;if(k<tick||q[0]>tick){restore(q[1]);tick=q[0];if(!player)dirty=false}}
  if(dirty&&k-tick>200){tick=k-1} // came back after a pause
  if(player){player.vx??=player.ux*player.v;player.vn??=player.un*player.v}
  if(dirty){const dt=cl(t-clock,0,.1);if(dt)for(const v of V)if(v.on&&v.sh)slide(v,dt,player)}
  while(tick<k){if(!dirty&&tick%1200===0&&!snaps.some(s=>s[0]===tick))snaps.push([tick,save()]);if(player)dirty=true;step(player,people?.(tick*TICK))}
  clock=t;frac=Math.min(1,Math.max(0,t/TICK-(tick-1)))}
 // the visitor's own horn: now and then somebody near answers
 S.horn=(x,n)=>{if(!dirty)return;let b=null,q=26*26;for(const v of V)if(v.on&&!v.sh&&v.temper>.45){const d=(v.box.x-x)**2+(v.box.n-n)**2;if(d<q){q=d;b=v}}if(b&&!(b.hoot>-9&&b.hootAt>tick-160)){b.hoot=1;b.hootAt=tick}};
 const P={},F_={ux:0,un:0};
 function cars(){const o=[];for(const v of V){if(!v.on)continue;const s=v.ps+(v.s-v.ps)*frac,f=v.f,T=v.T;let steer,vx,vn;
   if(f){const k=v.sh?1:frac;F_.x=f.px+(f.x-f.px)*k;F_.n=f.pn+(f.n-f.pn)*k;F_.ux=f.pux+(f.ux-f.pux)*k;F_.un=f.pun+(f.un-f.pun)*k;const l=Math.hypot(F_.ux,F_.un)||1;F_.ux/=l;F_.un/=l;fbox(F_,T,P);steer=f.d;vx=v.sh?v.sh.vx:P.ux*v.v;vn=v.sh?v.sh.vn:P.un*v.v}
   else{const e=v.res;pose(v.R,T,s,latAt(v,s)+e,P,latAt(v,s-T.wb)+e);const d=v.R.at(s-T.fo+.8,Q_),cr=P.ux*d[3]-P.un*d[2];steer=Math.asin(Math.max(-.7,Math.min(.7,cr)))*1.15;vx=P.ux*v.v;vn=P.un*v.v}
   const yf=heightAt(P.fx,P.fn)-KERB,yr=heightAt(P.rx,P.rn)-KERB,off=!!v.sh||v.rest>0;
   o.push({id:v.i,type:v.type,x:P.x,z:-P.n,y:(yf+yr)/2,yf,yr,yaw:Math.atan2(P.ux,-P.un),len:T.len,wid:T.wid,v:v.v,vx,vn,a:v.a,brake:off||(v.v<.05?!(v.dwell>2):v.a<-.35),steer,roll:v.proll+(v.roll-v.proll)*frac,ind:v.ind,door:v.door||0,honk:!!v.honk,impatient:v.block>3.5,flash:!!v.flash,skid:v.skid,hazard:!!v.haz&&v.type!=='bike',mass:T.m,route:v.route||0,k:v.k,trip:v.trip,rx:P.rx,rz:-P.rn,fx:P.fx,fz:-P.fn})}return o}
 return S}
