// Small modelling kit for the vehicles. A body is a smooth signed distance function: it is meshed finely, window and panel
// outlines are cut into it exactly, and the result is simplified. Normals come from the function, so highlights run clean.
import {MeshoptSimplifier as S} from './simplifier.mjs';await S.ready;S.useExperimentalFeatures=true;
export const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI;
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
// circular-round maximum: two faces meet with a true radius r
export const rmax=(a,b,r)=>{const x=Math.max(a+r,0),y=Math.max(b+r,0);return Math.min(Math.max(a,b),-r)+Math.hypot(x,y)};
// monotone-ish cubic through [[x,y],...]
export const curve=P=>{const n=P.length,m=P.map((p,i)=>{if(!i)return(P[1][1]-p[1])/(P[1][0]-p[0]);if(i===n-1)return(p[1]-P[i-1][1])/(p[0]-P[i-1][0]);const a=(p[1]-P[i-1][1])/(p[0]-P[i-1][0]),b=(P[i+1][1]-p[1])/(P[i+1][0]-p[0]);return a*b<=0?0:2*a*b/(a+b)});
 return x=>{if(x<=P[0][0])return P[0][1]+m[0]*(x-P[0][0]);if(x>=P[n-1][0])return P[n-1][1]+m[n-1]*(x-P[n-1][0]);let i=0;while(x>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(x-P[i][0])/h,t2=t*t,t3=t2*t;return P[i][1]*(2*t3-3*t2+1)+m[i]*h*(t3-2*t2+t)+P[i+1][1]*(3*t2-2*t3)+m[i+1]*h*(t3-t2)}};
export const grad=(f,x,y,z,e=.002)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);return[a/2/e,b/2/e,c/2/e]};
// ---- meshing: naive surface nets, then pulled on to the surface
export function mesh(f,[x0,y0,z0],[x1,y1,z1],h){const nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,V=new Float32Array(nx*ny*nz),id=(i,j,k)=>(k*ny+j)*nx+i;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f(x0+i*h,y0+j*h,z0+k*h);
 const C=new Int32Array(nx*ny*nz).fill(-1),P=[],T=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,s=[0,0,0],c=0;const v=[];for(let q=0;q<8;q++){const d=V[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(d);if(d<0)m|=1<<q}if(!m||m===255)continue;
  for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const o=a|b;if((v[a]<0)!==(v[o]<0)){const t=v[a]/(v[a]-v[o]);for(let q=0;q<3;q++)s[q]+=(a>>q&1)+(b===1<<q?t:0);c++}}
  let p=[x0+(i+s[0]/c)*h,y0+(j+s[1]/c)*h,z0+(k+s[2]/c)*h];for(let r=0;r<4;r++){const d=f(...p),g=grad(f,...p),l=g[0]**2+g[1]**2+g[2]**2||1;p=p.map((x,q)=>x-cl(d*g[q]/l,-h*.5,h*.5))}C[id(i,j,k)]=P.length;P.push(p)}
 const quad=(a,b,c,d,fl)=>{if(Math.min(a,b,c,d)<0)return;const D=(u,v)=>(P[u][0]-P[v][0])**2+(P[u][1]-P[v][1])**2+(P[u][2]-P[v][2])**2;const t=D(a,c)<D(b,d)?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]];for(const q of t)T.push(fl?[q[0],q[2],q[1]]:q)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const v=V[id(i,j,k)]<0;
  if(v!==V[id(i+1,j,k)]<0)quad(C[id(i,j-1,k-1)],C[id(i,j,k-1)],C[id(i,j,k)],C[id(i,j-1,k)],!v);
  if(v!==V[id(i,j+1,k)]<0)quad(C[id(i-1,j,k-1)],C[id(i-1,j,k)],C[id(i,j,k)],C[id(i,j,k-1)],!v);
  if(v!==V[id(i,j,k+1)]<0)quad(C[id(i-1,j-1,k)],C[id(i,j-1,k)],C[id(i,j,k)],C[id(i-1,j,k)],!v)}
 return{P,T:T.map(t=>[t[0],t[1],t[2],'paint'])}}
// ---- outlines
export const chaikin=(P,n=2,open=false)=>{for(let r=0;r<n;r++){const O=open?[P[0]]:[];for(let i=0;i<P.length-(open?1:0);i++){const a=P[i],b=P[(i+1)%P.length];O.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}if(open)O.push(P.at(-1));P=O}return P};
export const round=(P,r=.05,n=3)=>{const O=[];const N=P.length;for(let i=0;i<N;i++){const p=P[i],a=P[(i+N-1)%N],b=P[(i+1)%N],q=p[2]??r,la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(q,la*.45,lb*.45);if(k<.002){O.push([p[0],p[1]]);continue}const A=[p[0]+(a[0]-p[0])/la*k,p[1]+(a[1]-p[1])/la*k],B=[p[0]+(b[0]-p[0])/lb*k,p[1]+(b[1]-p[1])/lb*k];for(let j=0;j<=n;j++){const t=j/n,u=1-t;O.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]])}}return O};
export const rect=(x0,y0,x1,y1,r=0,n=3)=>r?round([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],r,n):[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
export const circle=(x,y,r,n=24,ry=r)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*PI*i/n),y+ry*Math.sin(2*PI*i/n)]);
export const area=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2;
// move an outline inwards (d>0) or outwards
export const inset=(P,d)=>{const s=area(P)>0?1:-1,N=P.length;return P.map((p,i)=>{const a=P[(i+N-1)%N],b=P[(i+1)%N],e=[p[0]-a[0],p[1]-a[1]],f=[b[0]-p[0],b[1]-p[1]],le=Math.hypot(...e)||1,lf=Math.hypot(...f)||1,n1=[-e[1]/le*s,e[0]/le*s],n2=[-f[1]/lf*s,f[0]/lf*s],m=[n1[0]+n2[0],n1[1]+n2[1]],q=Math.max(.35,(m[0]*n1[0]+m[1]*n1[1]));return[p[0]+m[0]/q*d,p[1]+m[1]/q*d]})};
export const inside=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segd=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=cl(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
const PROJ={side:p=>[p[2],p[1]],front:p=>[p[0],p[1]],top:p=>[p[0],p[2]]};
// cut(M,{view,poly|line,w,mat,ok}) : cut the outline into the mesh; triangles inside (poly) or within w/2 of the line get material `mat`
export function cut(M,{view='side',poly,line,w=.007,closed,mat,ok=()=>true,on=null,keep}){if(keep)(M.keep??=[]).push({pr:PROJ[view],P:poly,mat});const pr=PROJ[view],{P,T}=M,rings=poly?[poly]:(()=>{const L=line,off=s=>L.map((p,i)=>{const a=closed?L[(i+L.length-1)%L.length]:L[Math.max(0,i-1)],b=closed?L[(i+1)%L.length]:L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/l*s,p[1]+(b[0]-a[0])/l*s]});return closed?[off(w/2),off(-w/2)]:[[...off(w/2),...off(-w/2).reverse()]]})();
 let bb=[1e9,1e9,-1e9,-1e9];for(const r of rings)for(const p of r)bb=[Math.min(bb[0],p[0]),Math.min(bb[1],p[1]),Math.max(bb[2],p[0]),Math.max(bb[3],p[1])];
 const Q=M.Q=P.map(pr),mid=t=>[0,1,2].map(k=>(P[t[0]][k]+P[t[1]][k]+P[t[2]][k])/3),nor=t=>{const a=P[t[0]],b=P[t[1]],c=P[t[2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)};
 // triangles that can matter
 let A=[],rest=[];for(const t of T){const a=Q[t[0]],b=Q[t[1]],c=Q[t[2]];const o=Math.min(a[0],b[0],c[0])>bb[2]||Math.max(a[0],b[0],c[0])<bb[0]||Math.min(a[1],b[1],c[1])>bb[3]||Math.max(a[1],b[1],c[1])<bb[1];if(o||!ok(mid(t),nor(t))||on&&!on.includes(t[3]))rest.push(t);else A.push(t)}
 const EM=new Map(),ek=(a,b)=>a<b?a*4194304+b:b*4194304+a;
 for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<1e-6)continue;const nx=-dy/l,ny=dx/l,sd=q=>(q[0]-a[0])*nx+(q[1]-a[1])*ny,al=q=>((q[0]-a[0])*dx+(q[1]-a[1])*dy)/l,lx=Math.min(a[0],b[0]),hx=Math.max(a[0],b[0]),ly=Math.min(a[1],b[1]),hy=Math.max(a[1],b[1]),E=new Map(),EP=2e-5;
  for(const t of A){const p=Q[t[0]],q=Q[t[1]],s=Q[t[2]];if(Math.min(p[0],q[0],s[0])>hx||Math.max(p[0],q[0],s[0])<lx||Math.min(p[1],q[1],s[1])>hy||Math.max(p[1],q[1],s[1])<ly)continue;const d=[sd(p),sd(q),sd(s)];if(Math.max(...d)<=EP||Math.min(...d)>=-EP)continue;const X=[];let lo=1e9,hi=-1e9;for(let k=0;k<3;k++){const m=(k+1)%3;if(Math.abs(d[k])<=EP){const u=al(Q[t[k]]);lo=Math.min(lo,u);hi=Math.max(hi,u)}else if(Math.abs(d[m])>EP&&(d[k]<0)!==(d[m]<0)){const u=d[k]/(d[k]-d[m]),g=al(Q[t[k]])*(1-u)+al(Q[t[m]])*u;lo=Math.min(lo,g);hi=Math.max(hi,g);X.push([t[k],t[m],u])}}
   if(hi<-1e-6||lo>l+1e-6)continue;for(const[u,v,k]of X){const e=ek(u,v);if(!E.has(e)){const n=P.length;P.push([0,1,2].map(q=>P[u][q]*(1-k)+P[v][q]*k));Q.push(pr(P[n]));E.set(e,n)}}}
  if(!E.size)continue;const split=L=>{const O=[];for(const t of L){const e=[0,1,2].map(k=>E.get(ek(t[k],t[(k+1)%3])));const c=e.filter(x=>x!==undefined).length;if(!c){O.push(t);continue}const m=t[3];
    if(c===1){const k=e.findIndex(x=>x!==undefined),A=t[k],B=t[(k+1)%3],C=t[(k+2)%3];O.push([A,e[k],C,m],[e[k],B,C,m])}
    else if(c===2){const k=e.findIndex(x=>x===undefined),A=t[k],B=t[(k+1)%3],C=t[(k+2)%3],u=e[(k+1)%3],v=e[(k+2)%3];O.push([u,C,v,m],[A,B,u,m],[A,u,v,m])}
    else{const[a,b,c2]=e;O.push([t[0],a,c2,m],[a,t[1],b,m],[c2,b,t[2],m],[a,b,c2,m])}}return O};A=split(A);
  rest=split(rest)}
 for(const t of A){const c=mid(t),q=pr(c);if(poly?inside(poly,...q):rings.length>1?inside(rings[0],...q)!==inside(rings[1],...q):inside(rings[0],...q))t[3]=mat}
 M.T=rest.concat(A);return M}
export const drop=(M,test)=>{M.T=M.T.filter(t=>!test(t[3],[0,1,2].map(k=>(M.P[t[0]][k]+M.P[t[1]][k]+M.P[t[2]][k])/3)));return M};
// ---- output
export class Out{constructor(){this.t=[];this.st=[];this.m=null}
 // tri: three corners {p,n,uv?} and a material
 tri(a,b,c,mat){const X=v=>this.m?{p:this.m.p(v.p),n:this.m.n(v.n),uv:v.uv}:v;const q=[X(a),X(b),X(c)];if(this.m?.flip)q.reverse();this.t.push([q,mat])}
 at(m,f){const o=this.m;this.m=o?{p:p=>o.p(m.p(p)),n:n=>o.n(m.n(n)),flip:!!o.flip!==!!m.flip}:m;f();this.m=o}
 quad(a,b,c,d,mat,uv){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);if(l<1e-9)return;n=n.map(x=>x/l);const V=[a,b,c,d].map((p,i)=>({p,n,uv:uv?.[i]}));this.tri(V[0],V[1],V[2],mat);this.tri(V[0],V[2],V[3],mat)}
 box(x0,x1,y0,y1,z0,z1,mat,skip=''){const s=c=>!skip.includes(c),q=(...a)=>this.quad(...a,mat);if(s('f'))q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);if(s('b'))q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);if(s('r'))q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);if(s('l'))q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);if(s('t'))q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);if(s('d'))q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1])}
 // profile [[radius,x],...] turned round the x axis
 lathe(prof,mat,seg=24,smooth=true){const L=prof.length,N=[];for(let i=0;i<L;i++){const a=prof[Math.max(0,i-1)],b=prof[Math.min(L-1,i+1)],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;N.push([-d[1]/l,d[0]/l])}
  for(let i=0;i<L-1;i++){const m=Array.isArray(mat)?mat[i]:mat;for(let k=0;k<seg;k++){const V=[[i,k],[i,k+1],[i+1,k+1],[i+1,k]].map(([j,q])=>{const t=2*PI*q/seg,c=Math.cos(t),s=Math.sin(t);let n=N[j];if(!smooth){const a=prof[i],b=prof[i+1],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;n=[-d[1]/l,d[0]/l]}return{p:[prof[j][1],prof[j][0]*c,prof[j][0]*s],n:[n[1],n[0]*c,n[0]*s].map(x=>-x)}});if(prof[i][0]>1e-5)this.tri(V[0],V[1],V[2],m);if(prof[i+1][0]>1e-5)this.tri(V[0],V[2],V[3],m)}}}
 // skin through rings of equal length, smooth
 loft(R,mat,{close=true,caps=true}={}){const n=R[0].length,G=(j,i)=>R[Math.max(0,Math.min(R.length-1,j))][close?(i+n)%n:Math.max(0,Math.min(n-1,i))],nn=(j,i)=>{const a=G(j,i-1),b=G(j,i+1),c=G(j-1,i),d=G(j+1,i),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...q)||1;return q.map(x=>x/l)};
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n-(close?0:1);i++){const V=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]].map(([a,b])=>({p:G(a,b),n:nn(a,b)}));this.tri(V[0],V[1],V[2],mat);this.tri(V[0],V[2],V[3],mat)}
  if(caps)for(const e of[0,R.length-1]){const r=R[e],o=[0,1,2].map(k=>r.reduce((s,p)=>s+p[k],0)/n);for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],[p,q]=e?[a,b]:[b,a];const u=[p[0]-o[0],p[1]-o[1],p[2]-o[2]],v=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...m)||1,k=m.map(x=>x/l);this.tri({p:o,n:k},{p,n:k},{p:q,n:k},mat)}}}
 tube(P,r,mat,s=6){const R=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=Math.hypot(...d)||1;d=d.map(x=>x/l);const u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],e=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],le=Math.hypot(...e),x=e.map(q=>q/le),y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]];return Array.from({length:s},(_,k)=>{const t=2*PI*k/s,c=Math.cos(t)*r,q=Math.sin(t)*r;return[0,1,2].map(m=>p[m]+x[m]*c+y[m]*q)})});this.loft(R,mat)}
 // finished body mesh: simplify and append. err in metres
 body(M,f,{err=.003,target=.02,nw=.5,xf}={}){const key=new Map(),P=[],N=[],mats=[],I=[];const vid=(v,m)=>{const k=v+'|'+m;let i=key.get(k);if(i===undefined){i=mats.length;key.set(k,i);mats.push(m);const p=M.P[v];P.push(...p);const g=grad(f,...p),l=Math.hypot(...g)||1;N.push(g[0]/l,g[1]/l,g[2]/l)}return i};
  for(const t of M.T){const a=vid(t[0],t[3]),b=vid(t[1],t[3]),c=vid(t[2],t[3]);I.push(a,b,c)}
  const lock=new Uint8Array(mats.length);if(M.keep)for(const[k,i]of key){const v=+k.split('|')[0];for(const q of M.keep){const c=q.pr(M.P[v]);if(q.P.some(p=>Math.hypot(p[0]-c[0],p[1]-c[1])<3e-4)){lock[i]=1;break}}}
  const tgt=Math.max(3,Math.floor(target<1?I.length/3*target:target)*3),[ix,e]=S.simplifyWithAttributes(new Uint32Array(I),new Float32Array(P),3,new Float32Array(N),3,[nw,nw,nw],lock,Math.min(tgt,I.length),err,['ErrorAbsolute']);
  const X=i=>({p:P.slice(i*3,i*3+3),n:N.slice(i*3,i*3+3)});for(let i=0;i<ix.length;i+=3)this.tri(X(ix[i]),X(ix[i+1]),X(ix[i+2]),mats[ix[i]]);return[ix.length/3,I.length/3,e]}}
export const T3=(x,y,z,ry=0,rx=0,s=1)=>{const c=Math.cos(ry),q=Math.sin(ry),a=Math.cos(rx),b=Math.sin(rx),R=p=>{const y1=p[1]*a-p[2]*b,z1=p[1]*b+p[2]*a;return[p[0]*c+z1*q,y1,-p[0]*q+z1*c]};return{p:p=>{const r=R([p[0]*s,p[1]*s,p[2]*s]);return[r[0]+x,r[1]+y,r[2]+z]},n:R}};
export const MX={p:p=>[-p[0],p[1],p[2]],n:p=>[-p[0],p[1],p[2]],flip:true}; // mirrored left-right
export const both=(o,f)=>{f(1);o.at(MX,()=>f(-1))};
// ---- ambient occlusion by casting rays (simple BVH)
export function occlude(o,{rays=48,reach=1.2,floor=0,skip=()=>false}={}){const T=[];for(const[q,m]of o.t)if(!skip(m))T.push(q.map(v=>v.p));const c=T.map(t=>[0,1,2].map(k=>(t[0][k]+t[1][k]+t[2][k])/3)),ord=T.map((_,i)=>i);
 const build=(a,b)=>{const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(let i=a;i<b;i++)for(const v of T[ord[i]])for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}const n={lo,hi,a,b};if(b-a>6){const d=hi.map((h,k)=>h-lo[k]),k=d.indexOf(Math.max(...d)),s=ord.slice(a,b).sort((x,y)=>c[x][k]-c[y][k]);for(let i=a;i<b;i++)ord[i]=s[i-a];const m=(a+b)>>1;n.l=build(a,m);n.r=build(m,b)}return n},root=build(0,T.length);
 const any=(O,D)=>{const st=[root],iv=D.map(d=>1/(d||1e-9));while(st.length){const n=st.pop();let t0=.004,t1=reach;for(let k=0;k<3;k++){let a=(n.lo[k]-O[k])*iv[k],b=(n.hi[k]-O[k])*iv[k];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b)}if(t0>t1)continue;if(n.l){st.push(n.l,n.r);continue}
   for(let i=n.a;i<n.b;i++){const[A,B,C]=T[ord[i]],e=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],f=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],p=[D[1]*f[2]-D[2]*f[1],D[2]*f[0]-D[0]*f[2],D[0]*f[1]-D[1]*f[0]],d=e[0]*p[0]+e[1]*p[1]+e[2]*p[2];if(Math.abs(d)<1e-12)continue;const s=[O[0]-A[0],O[1]-A[1],O[2]-A[2]],u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])/d;if(u<0||u>1)continue;const q=[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],v=(D[0]*q[0]+D[1]*q[1]+D[2]*q[2])/d;if(v<0||u+v>1)continue;const t=(f[0]*q[0]+f[1]*q[1]+f[2]*q[2])/d;if(t>.004&&t<reach)return true}}return false};
 const memo=new Map();for(const[q]of o.t)for(const v of q){const k=[...v.p,...v.n].map(x=>Math.round(x*400)).join();let a=memo.get(k);if(a===undefined){let h=0,w=0;const n=v.n,u=Math.abs(n[1])>.8?[1,0,0]:[0,1,0];let x=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];const l=Math.hypot(...x)||1;x=x.map(q=>q/l);const y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]];
   for(let i=0;i<rays;i++){const r=Math.sqrt((i+.5)/rays),t=i*2.39996,cx=r*Math.cos(t),cy=r*Math.sin(t),cz=Math.sqrt(1-r*r),D=[0,1,2].map(k=>x[k]*cx+y[k]*cy+n[k]*cz),O=v.p.map((p,k)=>p+n[k]*.006);w++;const g=floor!==null&&D[1]<0?(O[1]-floor)/-D[1]:9;if(any(O,D))h++;else if(g<reach)h+=.55*(1-g/reach)}a=1-h/w;memo.set(k,a)}v.ao=a}}
