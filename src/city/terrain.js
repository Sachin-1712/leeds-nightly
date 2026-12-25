// The Headrow district: road network, kerb line and ground height. The single source of truth for everything that stands,
// drives or walks here. Metres; x = east, n = north (world z = -n), y up. OWNER: lead
//   heightAt(x,n)        pavement level (smooth, from Environment Agency lidar)
//   kerb(x,n)            signed distance to the kerb: < 0 on the carriageway, > 0 on the pavement
//   groundAt(x,n)        {y, road, d}: surface height including the 11 cm kerb upstand
//   normalAt(x,n,[out])  world-space surface normal [x,y,z] of the smooth ground
//   ROADS                centre lines: {id,name,w,pts:[[x,n],...],lanes}. NODES: junctions
//   PATHS                driving lines for traffic (left-hand traffic!): {id,pts,next:[ids],stop?,speed,kind}
import {groundY} from '../kit.js';import G from '../../assets/city/ground.json';
export const KERB=.11,BOUNDS={x0:-236,x1:131,n0:62,n1:222},SEAM=117.6; // SEAM: Briggate's own paving ends at this n
const B=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
const cl=(v,m)=>v<0?0:v>m?m:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),1);return x*x*(3-2*x)};
const grid=(x,n)=>{const u=cl((x-G.x0)/G.s,G.w-1.001),v=cl((n-G.n0)/G.s,G.h-1.001),i=u|0,j=v|0,a=B(u-i),b=B(v-j);let s=0;for(let q=0;q<4;q++){const r=cl(j-1+q,G.h-1)*G.w;for(let p=0;p<4;p++)s+=a[p]*b[q]*G.y[r+cl(i-1+p,G.w-1)]}return s/100};
export const heightAt=(x,n)=>{const y=grid(x,n),w=(1-ss(SEAM,SEAM+6,n))*ss(-54,-48,x)*(1-ss(-26,-20,x));return w?y+(groundY(n)-y)*w:y};
// w = kerb to kerb
export const ROADS=[
 {id:'headrow',name:'The Headrow',w:11,pts:[[-262,164.9],[-236,160.1],[-213,156.1],[-191,151.9],[-170,148.2],[-155,145.7],[-43,125.9],[-33.8,124.3],[-22.9,122.6],[4,117.9],[32.8,112.9],[57.8,108.6],[80,104.7],[96,101.9],[114,99.4]]},
 {id:'newbriggate',name:'New Briggate',w:5.6,pts:[[-33.8,124.3],[-31.4,131],[-29.4,140],[-25.1,156.6],[-20.6,173],[-17.6,182.5],[-12.6,190],[-6,194.8]]},
 {id:'harrison',name:'Harrison Street',w:6.4,pts:[[-6,194.8],[6,192],[18,188.1],[47,180.8],[60.7,177],[74.2,172.4],[94,170.4],[117.8,169.2]]},
 {id:'north',name:'New Briggate',w:7,pts:[[-6,194.8],[-3.6,206],[2.7,223.5],[12,243]]},
 {id:'vicar',name:'Vicar Lane',w:9.6,pts:[[106,62],[111.4,84],[114,99.4],[114.6,110],[117,140],[117.8,169.2],[121,196],[124.5,222]]}];
const seg=(px,pn,a,b)=>{const dx=b[0]-a[0],dn=b[1]-a[1],t=cl(((px-a[0])*dx+(pn-a[1])*dn)/(dx*dx+dn*dn),1);return Math.hypot(px-a[0]-dx*t,pn-a[1]-dn*t)};
export const toRoad=(r,x,n)=>{let d=1e9;for(let i=0;i<r.pts.length-1;i++)d=Math.min(d,seg(x,n,r.pts[i],r.pts[i+1]));return d};
const R0=4.5; // corner radius where roads meet, by smooth union
export const kerb=(x,n)=>{let d=99;for(const r of ROADS){const e=toRoad(r,x,n)-r.w/2,h=cl(.5+.5*(d-e)/R0,1);d=d+(e-d)*h-R0*h*(1-h)*(Math.abs(d)<20&&Math.abs(e)<20?1:0)}return d};
export const groundAt=(x,n)=>{const d=kerb(x,n);return{y:heightAt(x,n)-(d<0?KERB:0),road:d<0,d}};
export const normalAt=(x,n,o=[0,1,0])=>{const e=.6,dx=(heightAt(x+e,n)-heightAt(x-e,n))/2/e,dn=(heightAt(x,n+e)-heightAt(x,n-e))/2/e,l=Math.hypot(dx,1,dn);o[0]=-dx/l;o[1]=1/l;o[2]=dn/l;return o};
// ---- helpers on polylines
export const along=pts=>{const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const len=L[L.length-1];
 return{len,L,at(s){s=cl(s,len);let i=1;while(i<L.length-1&&L[i]<s)i++;const t=(s-L[i-1])/(L[i]-L[i-1]||1),a=pts[i-1],b=pts[i],l=L[i]-L[i-1]||1;return{x:a[0]+(b[0]-a[0])*t,n:a[1]+(b[1]-a[1])*t,tx:(b[0]-a[0])/l,tn:(b[1]-a[1])/l}}}};
// rounded copy of a polyline, shifted `o` metres to the LEFT of travel
export const offset=(pts,o,step=2)=>{const A=along(pts),P=[];const c=s=>{let x=0,n=0,k=0;for(let q=-3;q<=3;q++){const w=4-Math.abs(q),p=A.at(s+q*1.6);x+=p.x*w;n+=p.n*w;k+=w}return[x/k,n/k]};const m=Math.max(2,Math.round(A.len/step));for(let i=0;i<=m;i++){const s=A.len*i/m,p=i===0||i===m?[A.at(s).x,A.at(s).n]:c(s),a=c(Math.max(0,s-.8)),b=c(Math.min(A.len,s+.8)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;P.push([p[0]-(b[1]-a[1])/l*o,p[1]+(b[0]-a[0])/l*o])}return P};
const rd=id=>ROADS.find(r=>r.id===id).pts,rev=p=>p.slice().reverse(),cut=(p,a,b)=>{const A=along(p),Q=[];const e=b<0?A.len+b:b;for(let s=a;s<e;s+=2)Q.push([A.at(s).x,A.at(s).n]);Q.push([A.at(e).x,A.at(e).n]);return Q};
const Hw=rd('headrow'),iB=Hw.findIndex(p=>p[0]===-33.8),W_=Hw.slice(0,iB+1),E_=Hw.slice(iB),NBr=rd('newbriggate'),Hs=rd('harrison'),Vi=[[100.1,38],...rd('vicar'),[127.6,245]],No=rd('north'),V1=Vi.slice(0,4),V2=Vi.slice(3,7),V3=Vi.slice(6);
const L=2.75;
// turning curves between lane ends, quadratic through the corner
const turn=(a,b)=>{const p=a[a.length-1],q=a[a.length-2],r=b[0],s=b[1],d1=[p[0]-q[0],p[1]-q[1]],d2=[s[0]-r[0],s[1]-r[1]],k=d1[0]*d2[1]-d1[1]*d2[0];let c=[(p[0]+r[0])/2,(p[1]+r[1])/2];if(Math.abs(k)>.15*Math.hypot(...d1)*Math.hypot(...d2)){const t=((r[0]-p[0])*d2[1]-(r[1]-p[1])*d2[0])/k;c=[p[0]+d1[0]*t,p[1]+d1[1]*t]}const o=[];for(let i=0;i<=10;i++){const t=i/10,u=1-t;o.push([u*u*p[0]+2*u*t*c[0]+t*t*r[0],u*u*p[1]+2*u*t*c[1]+t*t*r[1]])}return o};
const base={
 hE1:offset(cut(W_,0,-13),L),hE2:offset(cut(E_,13,-15),L),hW2:offset(cut(rev(E_),15,-13),L),hW1:null,
 nb:offset(cut(NBr,12,-6),0),hs:offset(cut(rev(Hs),12,-6),0), // Harrison Street is one-way westbound, New Briggate northbound (it ends at Mark Lane)
 no:offset(cut(No,9,-.01),0),vN1:offset(cut(V1,0,-13),2.4),vN2:offset(cut(V2,13,-11),2.4),vN3:offset(cut(V3,11,-.01),2.4),vS3:offset(cut(rev(V3),0,-11),2.4),vS2:offset(cut(rev(V2),11,-13),2.4),vS1:offset(cut(rev(V1),13,-.01),2.4)};
base.hW1=offset(cut(rev(W_),13,-.01),L);
const J=[ // [from,to,junction]
 ['hE1','hE2','briggate'],['hW2','hW1','briggate'],['hE1','nb','briggate'],['hW2','nb','briggate'],
 ['hE2','vN2','vicar'],['hE2','vS1','vicar'],['vN1','hW2','vicar'],['vN1','vN2','vicar'],['vS2','hW2','vicar'],['vS2','vS1','vicar'],
 ['nb','no',null],['hs','no',null],['vN2','vN3',null],['vN2','hs',null],['vS3','vS2',null],['vS3','hs',null]];
export const PATHS=(()=>{const O={},add=(id,pts,o)=>O[id]={id,pts,next:[],...o};for(const[k,p]of Object.entries(base))add(k,p,{kind:'lane',speed:k==='nb'||k==='hs'?5.5:8.5});
 for(const[a,b,j]of J){const id=a+'>'+b;add(id,turn(base[a],base[b]),{kind:'turn',speed:4.5,junction:j});O[a].next.push(id);O[id].next.push(b);if(j)O[a].stop=j}return O})();
// signalled junctions: which lanes get green together
export const SIGNALS={briggate:{phases:[['hE1','hW2'],['ped']],at:[-33.8,124.3]},vicar:{phases:[['hE2'],['vN1','vS2'],['ped']],at:[114,99.4]}};
// Building footprints that the car and people cannot enter are added by the building modules: see city/index.js `solids`.
// Back-lane closures (hoardings / gates) and Briggate's corner footprints that keep walking and driving out of open backlands.
export const BARRIERS=[
 {a:[-80.4,110.9],b:[-80.4,106.6],kind:'hoard',h:2.8},
 {a:[-133.5,199.6],b:[-132.5,206.5],kind:'hoard',h:2.8},
 {a:[-41.5,182.6],b:[-35.0,186.0],kind:'gate',h:2.4},
 {a:[-18.7,198.4],b:[-15.0,198.1],kind:'gate',h:2.1},
 {a:[-185.0,196.9],b:[-184.1,214.5],kind:'hoard',h:2.8}];
const bPoly=(a,b,t=.28)=>{const dx=b[0]-a[0],dn=b[1]-a[1],l=Math.hypot(dx,dn)||1,nx=-dn/l*t,nn=dx/l*t;return[[a[0]-nx,a[1]-nn],[b[0]-nx,b[1]-nn],[b[0]+nx,b[1]+nn],[a[0]+nx,a[1]+nn]]};
export const LIMITS=[...BARRIERS.map(w=>({poly:bPoly(w.a,w.b)})),
 {poly:[[-43.7,114.1],[-44.6,103.5],[-66.8,103.1],[-64.1,117.9]]},
 {poly:[[-28.2,110.5],[-15.4,109.6],[-16.9,99.7],[-29.3,100.0]]}];
// Unreachable open backlands behind the closures, so a saved position there snaps back inside instead of trapping the visitor.
export const inBackland=(x,n)=>x<-185.2&&n>197.2||x>-132.8&&n>182.4-(x+39.2)*.1865&&(x<-35?n>182.7+(x+41.5)*.523:n>186.3+(x+35)*.233)&&n>198.3+(x+15.1)*1.13&&n>198.6+(x+18.5)*2.03||x<-44.2&&n<106.5||x<-80.7&&n<110.5&&!(x>-139.5&&x<-116.5&&n>107.8)||x<-141&&n<124.3-(x+33.8)*.173-20||x>-26&&x<94&&n<88;
