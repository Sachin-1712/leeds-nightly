// Splits every receiving mesh into flat charts (lightmap) and small or curved triangles (vertex light), then packs the atlas.
const CELL=2048; // 1/2048 m weld grid
function weld(P,n){const H=1<<Math.ceil(Math.log2(n*2+16)),tab=new Int32Array(H).fill(-1),id=new Int32Array(n),q=new Int32Array(n*3);let c=0;const rep=[];
  for(let i=0;i<n;i++){const x=q[i*3]=Math.round(P[i*3]*CELL),y=q[i*3+1]=Math.round(P[i*3+1]*CELL),z=q[i*3+2]=Math.round(P[i*3+2]*CELL);let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))>>>0;h=(h^h>>>13)&(H-1);
    for(;;){const j=tab[h];if(j<0){tab[h]=i;id[i]=c++;rep.push(i);break}if(q[j*3]===x&&q[j*3+1]===y&&q[j*3+2]===z){id[i]=id[j];break}h=(h+1)&(H-1)}}return{id,c}}
export function charts(P,N,n,two){const nt=n/3,{id,c}=weld(P,n),gn=new Float32Array(n),ar=new Float32Array(nt),flat=new Uint8Array(nt);
  for(let t=0;t<nt;t++){const i=t*9,ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z);ar[t]=l/2;if(l<1e-9)continue;x/=l;y/=l;z/=l;gn[t*3]=x;gn[t*3+1]=y;gn[t*3+2]=z;let f=1;for(let k=0;k<3;k++)if(Math.abs(N[i+k*3]*x+N[i+k*3+1]*y+N[i+k*3+2]*z)<.9995)f=0;flat[t]=f}
  const par=new Int32Array(nt).map((_,i)=>i),find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};
  const ne=n,H=1<<Math.ceil(Math.log2(ne*2+16)),head=new Int32Array(H).fill(-1),next=new Int32Array(ne),ea=new Int32Array(ne),eb=new Int32Array(ne);
  for(let t=0;t<nt;t++){if(!flat[t]||ar[t]<1e-9)continue;for(let k=0;k<3;k++){const e=t*3+k;let a=id[e],b=id[t*3+(k+1)%3];if(a>b){const s=a;a=b;b=s}ea[e]=a;eb[e]=b;let h=(Math.imul(a,73856093)^Math.imul(b,19349663))>>>0;h=(h^h>>>15)&(H-1);
      for(let j=head[h];j>=0;j=next[j])if(ea[j]===a&&eb[j]===b){const o=j/3|0;if(gn[o*3]*gn[t*3]+gn[o*3+1]*gn[t*3+1]+gn[o*3+2]*gn[t*3+2]>.99995){const x=find(o),y=find(t);if(x!==y)par[x]=y}}next[e]=head[h];head[h]=e}}
  const g=new Map();for(let t=0;t<nt;t++)if(flat[t]&&ar[t]>=1e-9){const r=find(t);let a=g.get(r);if(!a)g.set(r,a=[]);a.push(t)}
  const out=[];for(const ts of g.values()){let big=ts[0];for(const t of ts)if(ar[t]>ar[big])big=t;const nx=gn[big*3],ny=gn[big*3+1],nz=gn[big*3+2];
    // try the longest edges as axis, keep the smallest box
    const cand=[];for(const t of ts.length>60?ts.slice(0,60):ts)for(let k=0;k<3;k++){const a=(t*3+k)*3,b=(t*3+(k+1)%3)*3,d=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],l=Math.hypot(...d);cand.push([l,d[0]/l,d[1]/l,d[2]/l])}cand.sort((a,b)=>b[0]-a[0]);
    let best=null;const tried=[];for(const[,x0,y0,z0]of cand){if(tried.length>=8)break;if(!(Math.abs(x0)<2)||tried.some(q=>Math.abs(q[0]*x0+q[1]*y0+q[2]*z0)>.9999))continue;tried.push([x0,y0,z0]);const d=x0*nx+y0*ny+z0*nz;let ux=x0-nx*d,uy=y0-ny*d,uz=z0-nz*d;const l=Math.hypot(ux,uy,uz);ux/=l;uy/=l;uz/=l;const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;let a=1e9,b=-1e9,c=1e9,e=-1e9;
      for(const t of ts)for(let k=0;k<3;k++){const i=(t*3+k)*3,x=P[i],y=P[i+1],z=P[i+2],s=x*ux+y*uy+z*uz,r=x*vx+y*vy+z*vz;if(s<a)a=s;if(s>b)b=s;if(r<c)c=r;if(r>e)e=r}
      const A=(b-a+.02)*(e-c+.02);if(!best||A<best.A)best={A,u:[ux,uy,uz],v:[vx,vy,vz],a,c,w:b-a,h:e-c}}
    if(!best)continue;let{u,v,a,c,w,h}=best;const d=P[big*9]*nx+P[big*9+1]*ny+P[big*9+2]*nz,o=[0,1,2].map(k=>u[k]*a+v[k]*c+[nx,ny,nz][k]*d);
    if(h>w){const nu=v,no=[0,1,2].map(k=>o[k]+u[k]*w),nv=u.map(x=>-x);u=nu;v=nv;o.splice(0,3,...no);[w,h]=[h,w]} // long side along u, keeps orientation
    let area=0;for(const t of ts)area+=ar[t];out.push({ts,o,u,v,n:[nx,ny,nz],w,h,area})}
  return{list:out,id,gn,ar}}
// texel scale for a chart: 1 near the camera path, coarser with distance, very coarse if it always faces away
export function detail(c,eyes){const m=[0,1,2].map(k=>c.o[k]+c.u[k]*c.w/2+c.v[k]*c.h/2);let d2=1e18,seen=false;for(const e of eyes){const x=e[0]-m[0],y=e[1]-m[1],z=e[2]-m[2],q=x*c.n[0]+y*c.n[1]+z*c.n[2];if(q>.02)seen=true;else continue;const a=Math.max(0,Math.abs(x*c.u[0]+y*c.u[1]+z*c.u[2])-c.w/2),b=Math.max(0,Math.abs(x*c.v[0]+y*c.v[1]+z*c.v[2])-c.h/2),r=a*a+b*b+q*q;if(r<d2)d2=r}
  return seen?Math.max(1,Math.sqrt(d2)/7):40}
export function pack(rects,size,pages){ // skyline-free shelf packing; rects [w,h] sorted by height by the caller
  let p=0,x=0,y=0,sh=0;for(const r of rects){if(r.w>size||r.h>size)return false;if(x+r.w>size){x=0;y+=sh;sh=0}if(y+r.h>size){p++;x=y=sh=0;if(p>=pages)return false}if(!sh)sh=r.h;r.x=x;r.y=y;r.p=p;x+=r.w}return{p:p+1,fill:(p+(y+sh)/size)/pages}}
export function atlas(all,fixed,size,pages,floor){ // binary search for the finest texel that fits
  const fit=s=>{const R=[...fixed.map(f=>({w:f.nx+2,h:f.ny+2,c:f}))];for(const c of all){const t=s*c.k,long=Math.max(c.w,c.h)/t;c.lm=long>=5&&c.area>.004;if(!c.lm)continue;const q=Math.max(1,long/2000);c.nx=Math.max(1,Math.ceil(c.w/t/q-.05));c.ny=Math.max(1,Math.ceil(c.h/t/q-.05));R.push({w:c.nx+2,h:c.ny+2,c})}R.sort((a,b)=>b.h-a.h||b.w-a.w);const r=pack(R,size,pages);if(r)for(const q of R){q.c.x=q.x+1;q.c.y=q.y+1;q.c.p=q.p}return r};
  let lo=floor,hi=4;let r=fit(lo);if(!r){for(let i=0;i<14;i++){const m=Math.sqrt(lo*hi);if(fit(m))hi=m;else lo=m}lo=hi;r=fit(hi)}if(!r)throw Error('atlas too small');return{texel:lo,...r}}
// shared light samples for the triangles that are not in the atlas
export function samples(P,N,n,id,gn,ar,inAtlas,two){const nt=n/3,H=1<<Math.ceil(Math.log2(n*2+16)),tab=new Int32Array(H).fill(-1),idx=new Int32Array(n).fill(-1),ka=new Int32Array(n),kb=new Int32Array(n);const S=[];let c=0;
  for(let t=0;t<nt;t++){if(inAtlas[t]>=0)continue;const cx=(P[t*9]+P[t*9+3]+P[t*9+6])/3,cy=(P[t*9+1]+P[t*9+4]+P[t*9+7])/3,cz=(P[t*9+2]+P[t*9+5]+P[t*9+8])/3,w=Math.max(ar[t],1e-9);
    for(let k=0;k<3;k++){const i=t*3+k;let a=N[i*3],b=N[i*3+1],e=N[i*3+2];if(a*gn[t*3]+b*gn[t*3+1]+e*gn[t*3+2]<0){a=-a;b=-b;e=-e}if(!(a*a+b*b+e*e>.2)){a=gn[t*3];b=gn[t*3+1];e=gn[t*3+2]}
      const q=(Math.round(a*12)+20)*2500+(Math.round(b*12)+20)*50+Math.round(e*12)+20;let h=(Math.imul(id[i],73856093)^Math.imul(q,19349663))>>>0;h=(h^h>>>14)&(H-1);let s;for(;;){s=tab[h];if(s<0){s=tab[h]=c++;ka[s]=id[i];kb[s]=q;S.push([P[i*3],P[i*3+1],P[i*3+2],0,0,0,0,0,0,0,0,0,0]);break}if(ka[s]===id[i]&&kb[s]===q)break;h=(h+1)&(H-1)}
      idx[i]=s;const o=S[s];o[3]+=cx*w;o[4]+=cy*w;o[5]+=cz*w;o[6]+=w;o[7]+=a*w;o[8]+=b*w;o[9]+=e*w;o[10]+=gn[t*3]*w;o[11]+=gn[t*3+1]*w;o[12]+=gn[t*3+2]*w}}
  // sample a little inside the faces, so corners that touch another surface are not measured in the crack
  const out=new Float32Array(c*7);S.forEach((o,s)=>{const f=.22,q=[0,1,2].map(k=>o[k]+(o[3+k]/o[6]-o[k])*f),l=Math.hypot(o[7],o[8],o[9])||1,g=Math.hypot(o[10],o[11],o[12])||1,r=Math.hypot(...[0,1,2].map(k=>q[k]-o[k])),e=.004;for(let k=0;k<3;k++)out[s*7+k]=q[k]+o[10+k]/g*e;out[s*7+3]=o[7]/l||0;out[s*7+4]=o[8]/l||0;out[s*7+5]=o[9]/l||0;if(!(l>1e-12))out[s*7+4]=1;out[s*7+6]=Math.min(.03,Math.max(.002,r*.6))});return{idx,out,c}}
