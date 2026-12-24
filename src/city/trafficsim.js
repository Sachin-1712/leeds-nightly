// Traffic logic of The Headrow: signals, routes, car following, junctions, bus stops. No graphics, runs in node too
// (tools/traffic/sim.mjs proves an hour of it). OWNER: traffic
// The world advances in fixed ticks from t = 0, so with nobody in the way every position is a function of t alone.
import {PATHS,ROADS,along,heightAt,KERB} from './terrain.js';
export const TICK=.05,CYCLE=48;
// len, wid, hgt, wheelbase, front overhang (metres); a, b = comfortable acceleration and braking
export const TYPES={
 decker:{len:10.9,wid:2.55,hgt:4.3,wb:5.8,fo:2.6,bus:1,a:1.05,b:1.5},single:{len:10.8,wid:2.55,hgt:3.05,wb:5.6,fo:2.65,bus:1,a:1.1,b:1.5},
 cab:{len:4.58,wid:1.79,hgt:1.83,wb:2.89,fo:.8,a:1.7,b:2.1},van:{len:5.35,wid:2.02,hgt:2.42,wb:3.3,fo:.95,a:1.6,b:2},
 hatch:{len:4.26,wid:1.79,hgt:1.47,wb:2.62,fo:.86,a:1.9,b:2.2},saloon:{len:4.7,wid:1.84,hgt:1.44,wb:2.85,fo:.83,a:2,b:2.2},suv:{len:4.46,wid:1.86,hgt:1.67,wb:2.68,fo:.88,a:1.9,b:2.1},
 mini:{len:3.62,wid:1.66,hgt:1.5,wb:2.38,fo:.7,a:1.7,b:2.1},estate:{len:4.68,wid:1.83,hgt:1.49,wb:2.72,fo:.9,a:1.8,b:2.1},bike:{len:1.75,wid:.66,hgt:1.75,wb:1.06,fo:.34,a:1.2,b:1.8,vmax:6.9}};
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
const roadAt=(id,f)=>{const A=along(ROADS.find(r=>r.id===id).pts);if(f.s!==undefined)return A.at(f.s);let lo=0,hi=A.len;for(let i=0;i<40;i++){const m=(lo+hi)/2;A.at(m).x<f.x?lo=m:hi=m}return A.at(lo)};
export const XING={hE1:roadAt('headrow',{x:-51.5}),hW2:roadAt('headrow',{x:-19}),hE2:roadAt('headrow',{x:99}),vN1:roadAt('vicar',{s:22.5}),vS2:roadAt('vicar',{s:53})};
const GATES={hE1:{s:PELICAN.at.hE1-4,lane:'hE1'},hW1:{s:PELICAN.at.hW1-4,lane:'hW1'}};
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
// ---- poses. Both axles follow the lane; lat = metres to the left (towards the kerb)
const A_=[0,0,0,0],B_=[0,0,0,0];
export function pose(R,T,s,lat=0,out={}){R.at(s-T.fo,A_);const ax=A_[0]-A_[3]*lat,an=A_[1]+A_[2]*lat;R.at(s-T.fo-T.wb,B_);const bx=B_[0]-B_[3]*lat,bn=B_[1]+B_[2]*lat,dx=ax-bx,dn=an-bn,l=Math.hypot(dx,dn)||1,ux=dx/l,un=dn/l,m=T.fo+T.wb-T.len/2; // m: centre is this far behind... from the rear axle
 const c=T.len/2-(T.len-T.fo-T.wb);out.x=bx+ux*c;out.n=bn+un*c;out.ux=ux;out.un=un;out.hl=T.len/2;out.hw=T.wid/2;out.fx=ax;out.fn=an;out.rx=bx;out.rn=bn;return out}
// oriented boxes overlap? e = extra margin
export function hit(a,b,e=0){const dx=b.x-a.x,dn=b.n-a.n;if(dx*dx+dn*dn>(a.hl+a.hw+b.hl+b.hw+e)**2)return false;const c=Math.abs(a.ux*b.ux+a.un*b.un),s=Math.abs(a.ux*b.un-a.un*b.ux);
 return Math.abs(dx*a.ux+dn*a.un)<a.hl+b.hl*c+b.hw*s+e&&Math.abs(-dx*a.un+dn*a.ux)<a.hw+b.hl*s+b.hw*c+e&&Math.abs(dx*b.ux+dn*b.un)<b.hl+a.hl*c+a.hw*s+e&&Math.abs(-dx*b.un+dn*b.ux)<b.hw+a.hl*s+a.hw*c+e}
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
// ---- the simulation
export function makeSim({tier='high',types=fleet(tier),warm=150}={}){
 const V=types.map((type,i)=>({i,type,T:TYPES[type],c:cls(TYPES[type]),trip:-1,on:false,wait:i*2.4,s:0,ps:0,v:0,a:0,lat:0,plat:0,grant:-1,box:{},look:0,dwell:0,stopK:0,block:0,honk:0,roll:0,proll:0,ind:0,pk:null,pkK:0,R:ROUTES[0],stops:[],held:0}));
 let tick=-Math.round(warm/TICK),dirty=false,snaps=[];
 const occ={},S={V,dt:TICK,get tick(){return tick},get dirty(){return dirty},update,cars,V_:V};
 const mark=(v,s)=>{const M=v.R.marks;let i=0;while(i<M.length-1&&s>M[i].s0+M[i].len)i++;return i};
 // a car standing at the kerb: traffic moves over and goes round it, if there is room to do so within its own half of the road
 let parked=null;const goRound=(v,s,o)=>{if(!v.pk)return o;for(const q of v.pk){const d=s-q.s,k=v.pkK*smooth(-27,-9,d)*(1-smooth(v.T.len+5,v.T.len+22,d));if(k>0)o+=(q.to-o)*k}return o};
 const setPark=v=>{v.pk=null;if(parked)for(const l of parked.lanes){const m=v.R.marks.find(m=>m.id===l.id);if(!m)continue;const w=v.T.wid/2+.95+.42,to=l.lat>0?Math.min(0,l.lat-w):Math.max(0,l.lat+w);(v.pk??=[]).push({s:m.s0+l.s,to})}};
 // back to the untouched opening state, so that any moment can be shown again exactly
 S.clean=()=>{restore(snaps[0][1]);tick=snaps[0][0];dirty=false;for(const v of V){setPark(v);v.pkK=1}};
 // returns true when traffic can pass it. Call again whenever it has moved
 S.park=b=>{const key=b?b.x.toFixed(1)+','+b.n.toFixed(1):'';if(parked?.key===key||!b&&!parked)return parked?parked.ok:true;const was=parked;parked=null;if(b){const L=[];let ok=true;for(const p of lanes){const s=near(p.id,b.x,b.n),A=along(p.pts),q=A.at(s),lat=(b.x-q.x)*-q.tn+(b.n-q.n)*q.tx,al=(b.x-q.x)*q.tx+(b.n-q.n)*q.tn;if(Math.abs(al)>3||Math.abs(lat)>1.28+.95+.42)continue;const over=1.28+.95+.42-Math.abs(lat);if(over>(lat>0?1.35:.75)||s<16||LEN[p.id]-s<14)ok=false;L.push({id:p.id,s,lat})}if(turns.some(p=>{const s=near(p.id,b.x,b.n),q=along(p.pts).at(s);return Math.hypot(q.x-b.x,q.n-b.n)<2.6}))ok=false;parked={key,ok,lanes:ok?L:[]}}
  for(const v of V){setPark(v);if(!v.pk)v.pkK=0}if(was||tick>0){dirty=true}return parked?parked.ok:true};
 const latAt=(v,s)=>goRound(v,s,latBase(v,s)),latBase=(v,s)=>{let o=v.type==='bike'?1.5:0;if(v.T.bus)for(const p of v.stops)o=Math.max(o,1.18*smooth(-24,-7,s-p.s)*(1-smooth(5,22,s-p.s)));return o};
 function start(v,t,pl){ // begin a new trip where there is room
  const h=hash(v.i,v.trip+1),h2=hash(v.i+50,v.trip+1);const opts=ROUTES.filter(r=>v.T.bus?!r.ids.includes('hs')&&!r.ids.includes('nb')&&r.ids.some(i=>i==='hW1'||i==='hE2'):true);
  // most traffic uses The Headrow end to end
  const e=v.T.bus?(h<.52?'hE1':h<.8?'vN1':'vS3'):h<.42?'hE1':h<.72?'vN1':'vS3',o=opts.filter(r=>r.ids[0]===e),R=o[Math.floor(h2*o.length)];
  for(const w of V)if(w.on&&w.R.ids[0]===e&&w.s-w.T.len<v.T.len+7)return;
  const b=pose(R,v.T,0,0,{});if(pl&&hit(b,pl,5))return;
  v.R=R;v.trip++;v.on=true;v.s=v.ps=0;v.v=Math.min(7,v.T.vmax||9);v.a=0;v.grant=-1;v.block=0;v.dwell=0;v.stopK=0;v.held=0;v.lat=v.plat=latAt(v,0);v.route=v.T.bus?Math.floor(hash(v.i+9,v.trip)*BUSROUTES.length):0;v.k=hash(v.i+31,v.trip);
  v.stops=v.T.bus?STOPS.filter(p=>R.ids.includes(p.path)&&(p.set===2||p.set===(v.i+v.trip)%2)).map(p=>({s:R.marks.find(m=>m.id===p.path).s0+p.s,p})).sort((a,b)=>a.s-b.s):[]}
 const yields=(v,m)=>{ // is anyone with priority about to come through?
  for(const l of YIELD[m.id]||[])for(const w of V){if(!w.on||w===v)continue;const k=w.R.marks[w.look=mark(w,w.s)];if(k.id!==l)continue;const j=JN(m.id),d=k.s0+k.len-w.s;if(PATHS[l].stop&&signal(j,l,tick*TICK)!=='green'&&w.grant<=w.look)continue;if(w.v<.6&&w.held>1.2)continue;if(d/Math.max(w.v,2.5)<(v.T.bus?7:5.2))return true}return false};
 function mayGo(v,k,t){const m=v.R.marks[k],l=from(m.id),j=PATHS[l].stop,sig=j?signal(j,l,t):'green';
  if(j){const waited=v.held>1.5&&YIELD[m.id];if(sig!=='green'&&!(waited&&(sig==='amber'||mod(t-JUNCTIONS[j].off,CYCLE)-JUNCTIONS[j].veh.find(p=>p.lanes.includes(l)).g[1]<4.2&&sig==='red'&&mod(t-JUNCTIONS[j].off,CYCLE)>=JUNCTIONS[j].veh.find(p=>p.lanes.includes(l)).g[1])))return false}
  for(const q of fam[JN(m.id)])for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(q);if(wi<0||w.grant<wi)continue;const wm=w.R.marks[wi],tail=w.s-w.T.len-wm.s0;if(tail>wm.len+3)continue;
   if(q===m.id)continue; // same way: ordinary following
   if(tail<clear(q,w.c,m.id,v.c))return false}
  // room on the far side for all of us, and for those already on their way there
  const L=to(m.id);let room=LEN[L]+(PATHS[L].next.length?0:30);for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(L);if(wi<0)continue;const tail=w.s-w.T.len-w.R.marks[wi].s0;if(w.s>w.R.marks[wi].s0&&tail<LEN[L]&&tail<room)room=tail+Math.min(4,w.v*.6)}
  for(const w of V){if(w===v||!w.on)continue;const wi=w.R.ids.indexOf(L);if(wi>0&&w.grant>=wi-1&&w.s<=w.R.marks[wi].s0)room-=w.T.len+2.5}
  if(room<v.T.len+2+(KEEP[L]||0))return false;
  return!yields(v,m)}
 const at={};
 function step(pl,people){
  const t=tick*TICK;for(const k in occ)occ[k].length=0;
  for(const v of V){v.ps=v.s;v.plat=v.lat;v.proll=v.roll;if(!v.on){if((v.wait-=TICK)<=0){start(v,t,pl);setPark(v);v.pkK=1}continue}if(v.pk&&v.pkK<1)v.pkK=Math.min(1,v.pkK+TICK/1.6)}
  for(const v of V){if(!v.on)continue;const a=mark(v,Math.max(0,v.s-v.T.len)),b=mark(v,v.s);v.look=b;for(let i=a;i<=b;i++){const m=v.R.marks[i];(occ[m.id]??=[]).push({v,r:v.s-v.T.len-m.s0,f:v.s-m.s0})}pose(v.R,v.T,v.s,v.lat,v.box)}
  // permission to enter junctions, nearest first
  const ask=[];for(const v of V){if(!v.on)continue;const k=v.look,m=v.R.marks[k];if(m.turn||k+1>=v.R.marks.length)continue;const line=m.s0+m.len-(HOLD[m.id]||0),d=line-v.s;v.d=d;const l=m.id,j=PATHS[l].stop;
   if(v.grant===k+1){if(j&&d>0&&signal(j,l,t)!=='green'&&d>v.v*v.v/5+.5)v.grant=-1;else if(d>0&&v.v<.3&&v.held>4)v.grant=-1;else continue}
   if(d<Math.max(7,v.v*v.v/3.2+7))ask.push([d,v,k+1])}
  ask.sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i);const first=new Set();for(const[,v,k]of ask){const l=from(v.R.marks[k].id);if(first.has(l))continue;first.add(l);if(mayGo(v,k,t))v.grant=k}
  for(const v of V){if(!v.on)continue;const T=v.T,R=v.R,M=R.marks;let v0=Math.min(T.vmax||99,M[v.look].v)*(.93+.12*v.k),gap=1e9,dv=0,why='';const vv=v.v;
   const see=(g,u,w)=>{ // worst case of all the things ahead
    const st=2+Math.max(0,vv*1.15+vv*(vv-u)/(2*Math.sqrt(T.a*T.b))),q=st/Math.max(.05,g+(w==='line'||w==='stop'?1.7:0));if(q>dv){dv=q;why=w}if(g<gap&&w!=='line'&&w!=='stop')gap=g};
   // slow for bends
   for(let i=v.look;i<M.length;i++){const d=M[i].s0-v.s;if(d>45)break;if(M[i].turn){const straight=/hE1>hE2|hW2>hW1|vN1>vN2|vS2>vS1|vN2>vN3|vS3>vS2/.test(M[i].id),vt=straight?7.6:T.bus?3.4:4.3;if(d<=0?v.s-T.len*.6<M[i].s0+M[i].len:true)v0=Math.min(v0,Math.sqrt(vt*vt+2*1.3*Math.max(0,d)))}}
   if(v.look>0&&M[v.look-1].turn&&!/hE1>hE2|hW2>hW1|vN1>vN2|vS2>vS1|vN2>vN3|vS3>vS2/.test(M[v.look-1].id)&&v.s-T.len*.6<M[v.look].s0)v0=Math.min(v0,T.bus?3.4:4.3);
   for(let i=v.look;i<M.length&&M[i].s0-v.s<60;i++)for(const o of occ[M[i].id]||[])if(o.v!==v){if(i===v.look&&(o.f<v.s-M[i].s0||o.f===v.s-M[i].s0&&o.v.i>v.i))continue;see(M[i].s0+o.r-v.s,o.v.v,'car')}
   // unmarked junction ahead, not ours yet
   {const m=M[v.look];if(!m.turn&&v.look+1<M.length&&v.grant!==v.look+1){const d=m.s0+m.len-(HOLD[m.id]||0)-v.s;if(d>-.5)see(Math.max(d,0),0,'line');else see(0,0,'line')}}
   const g=GATES[M[v.look].id];if(g){const d=M[v.look].s0+g.s-v.s;if(d>-.3&&d<70){let stop=signal('lands',g.lane,t)!=='green'&&d>vv*vv/7;if(!stop)for(const o of occ[M[v.look].id])if(o.v!==v&&o.v.v<1.5&&o.r>g.s-2&&o.r<g.s+7+T.len)stop=d>vv*vv/7;if(stop)see(Math.max(d,0),0,'line')}}
   let door=0;const nx=v.stops[v.stopK];if(nx){const d=nx.s-v.s;if(d<60)see(Math.max(d,0),0,'stop');if(d<1.1&&vv<.12){v.dwell+=TICK;door=1;if(v.dwell>9+9*hash(v.i+3,v.trip*7+v.stopK)){v.dwell=0;v.stopK++}}}v.door=door;
   // the visitor's car, or anyone on foot in the road
   v.pl=0;const obst=(b,u,w)=>{const D=vv*vv/4.4+9,dx=b.x-v.box.x,dn=b.n-v.box.n;if(dx*dx+dn*dn>(D+T.len+b.hl)**2)return;for(let d=0;d<=D;d+=.5){pose(R,T,v.s+d,latAt(v,v.s+d),at);if(hit(at,b,w==='player'?.22:.45)){see(Math.max(0,d-.4),Math.max(0,Math.min(vv,u*(b.ux*at.ux+b.un*at.un))),w);if(d<4)v.pl=1;return}}};
   if(pl)obst(pl,pl.v,'player');if(people)for(const p of people)obst(p,0,'person');
   let a=T.a*(1-(vv/Math.max(.1,v0))**4-dv*dv);a=Math.max(-8.5,a);if(vv>v0+.3)a=Math.max(Math.min(a,-.6),-8.5);
   // smooth the throttle, never the emergency brake
   v.a=a<-3?a:v.a+(a-v.a)*.22;if(dv>1&&a<v.a)v.a=a;
   let nv=Math.max(0,vv+v.a*TICK),ds=(vv+nv)/2*TICK;const lim=Math.max(0,gap-.45);if(ds>lim){ds=lim;nv=Math.min(nv,lim/TICK)}
   if(nv<.03&&v.a<.12){nv=0;ds=0}
   if(ds>0&&pl){pose(R,T,v.s+ds,latAt(v,v.s+ds),at);if(hit(at,pl,.08)){const c=hit(v.box,pl,.08),q=(b)=>(b.x-pl.x)**2+(b.n-pl.n)**2;if(!c||q(at)<q(v.box)){ds=0;nv=0}}}
   v.v=nv;v.s+=ds;v.roll+=ds;v.lat=latAt(v,v.s);v.held=nv<.25?v.held+TICK:0;v.why=why;
   v.block=v.pl&&nv<.3?v.block+TICK:0;v.honk=v.block>3.5&&mod(v.block+v.i*1.3,5.2)<.55?1:0;
   // indicators
   let ind=0;for(let i=v.look;i<Math.min(M.length,v.look+2);i++){const m=M[i];if(m.turn&&m.s0-v.s<38){const c=TURN[m.id];if(c)ind=c}}if(nx){const d=nx.s-v.s;if(d<30&&d>.8&&!ind)ind=1}else if(0);if(v.T.bus&&!ind){const p=v.stops[v.stopK-1];if(p&&v.s-p.s<12||door&&v.dwell>7)ind=-1}v.ind=ind;
   if(v.s-T.len>R.len+.5){v.on=false;v.wait=3+14*hash(v.i+70,v.trip)}}
  tick++}
 const TURN={'hE1>nb':1,'hW2>nb':-1,'hE2>vN2':1,'hE2>vS1':-1,'vN1>hW2':1,'vS2>hW2':-1,'vN2>hs':1,'vS3>hs':-1,'nb>no':0,'hs>no':-1};
 const save=()=>V.map(v=>({...v,box:{},stops:v.stops})),restore=q=>q.forEach((s,i)=>Object.assign(V[i],s,{box:{}}));
 for(;tick<0;)step(null,null);snaps.push([0,save()]);step(null,null);const calm=()=>{snaps.length=1};
 let frac=0,clock=0;
 // advance to time t. player: {x,n,ux,un,hl,hw,v} or null; people(t) -> boxes in the road
 function update(t,player,people){const k=Math.max(1,Math.floor(t/TICK)+1);if(k<tick||k-tick>4000&&!dirty){let q=snaps[0];for(const s of snaps)if(s[0]<=k-1)q=s;if(k<tick||q[0]>tick){restore(q[1]);tick=q[0];if(!player)dirty=false}}
  if(dirty&&k-tick>200){tick=k-1} // came back after a pause
  while(tick<k){if(!dirty&&tick%1200===0&&!snaps.some(s=>s[0]===tick))snaps.push([tick,save()]);if(player)dirty=true;step(player,people?.(tick*TICK))}
  clock=t;frac=Math.min(1,Math.max(0,t/TICK-(tick-1)))}
 const P={};
 function cars(){const o=[];for(const v of V){if(!v.on)continue;const s=v.ps+(v.s-v.ps)*frac;pose(v.R,v.T,s,v.plat+(v.lat-v.plat)*frac,P);const d=v.R.at(s-v.T.fo+.8,[0,0,0,0]),cr=P.ux*d[3]-P.un*d[2],yf=heightAt(P.fx,P.fn)-KERB,yr=heightAt(P.rx,P.rn)-KERB;
   o.push({id:v.i,type:v.type,x:P.x,z:-P.n,y:(yf+yr)/2,yf,yr,yaw:Math.atan2(P.ux,-P.un),len:v.T.len,wid:v.T.wid,v:v.v,a:v.a,brake:v.v<.05?!(v.dwell>2):v.a<-.35,steer:Math.asin(Math.max(-.7,Math.min(.7,cr)))*1.15,roll:v.proll+(v.roll-v.proll)*frac,ind:v.ind,door:v.door||0,honk:!!v.honk,impatient:v.block>3.5,route:v.route||0,k:v.k,trip:v.trip,rx:P.rx,rz:-P.rn,fx:P.fx,fz:-P.fn})}return o}
 return S}
