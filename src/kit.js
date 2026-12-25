// Geometry kit: everything is merged into one mesh per material. Units are metres.
// Each vertex also carries `aux`: x,y = texel in the weathering atlas (see Grime), z = edge wear 0..1, w = 1 - stand-in shop light/4.
import * as T from 'three';
export const SLOPE=0.0415, N0=62;
export {LOW} from './quality.js';import {LOW,PHONE,LITE} from './quality.js';import {Tight,Raw,BAKED,paint} from './phone.js';
export const groundY=n=>SLOPE*(n-N0);
let seed=7; export const reseed=n=>{seed=n}; export const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
export const rr=(a,b)=>a+(b-a)*rnd(); export const pick=a=>a[Math.floor(rnd()*a.length)];
const C=new Map(); const col=c=>{if(Array.isArray(c))return c;let k=C.get(c);if(!k){const x=new T.Color(c);k=[x.r,x.g,x.b];C.set(c,k)}return k};
// Weathering atlas: every facade gets a rectangle; mouldings, sills and boxes that stick out register themselves as ledges
// and the atlas is painted once with soot, rain streaks and damp under them. R soot, G running water, B damp/algae.
export const makeGrime=(W=4096,H=2304)=>({W,H,x:4,y:4,rh:0,R:[],
  region(L,V,s=25){const k=s,w=Math.ceil(L*k)+4,h=Math.ceil(V*k)+4;if(this.x+w>this.W){this.x=4;this.y+=this.rh+4;this.rh=0}if(this.y+h>this.H){console.warn('grime atlas full: '+[...this.R.map(r=>r.w+'x'+r.h),w+'x'+h+'!'].join(' '));return null}const r={x:this.x,y:this.y,w,h,s:k,L,V,led:[],base:-99};this.x+=w+4;this.rh=Math.max(this.rh,h);this.R.push(r);return r},
  paint(leak){const c=document.createElement('canvas'),q=LITE?.25:PHONE?.375:LOW?.5:1;c.width=this.W*q;c.height=this.H*q;const g=c.getContext('2d');g.scale(q,q);g.fillStyle='#000';g.fillRect(0,0,this.W,this.H);
    const lw=leak.width,lh=leak.height,ch=[0,1,2].map(i=>{const k=document.createElement('canvas');k.width=lw;k.height=lh;const t=k.getContext('2d');t.drawImage(leak,0,0);const d=t.getImageData(0,0,lw,lh);for(let p=0;p<d.data.length;p+=4){const v=d.data[p+i];d.data[p]=i===0?255:0;d.data[p+1]=i===1?255:0;d.data[p+2]=i===2?255:0;d.data[p+3]=v}t.putImageData(d,0,0);return k});
    let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
    for(const R of this.R){g.save();g.beginPath();g.rect(R.x,R.y,R.w,R.h);g.clip();g.globalCompositeOperation='lighter';const Y=v=>R.y+R.h-(v-R.v0)*R.s,X=u=>R.x+(u-R.u0)*R.s;
      for(const[u0,u1,v,out,k]of R.led){const len=Math.min(2.6,.22+out*5.5)*(.7+r()*.6)*k,w=u1-u0,y=Y(v);
        const l=g.createLinearGradient(0,y,0,y+len*.6*R.s);l.addColorStop(0,`rgba(255,0,0,${Math.min(.85,.35+out*2)})`);l.addColorStop(.35,`rgba(255,0,0,${Math.min(.4,.12+out)})`);l.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=l;g.fillRect(X(u0-.02),y-1,(w+.04)*R.s,len*.6*R.s);
        const t=g.createLinearGradient(0,Y(v+.3+out),0,Y(v));t.addColorStop(0,'rgba(200,0,60,0)');t.addColorStop(1,'rgba(200,0,60,.5)');g.fillStyle=t;g.fillRect(X(u0),Y(v+.3+out),w*R.s,(.3+out)*R.s);
        for(let i=0;i<2;i++){g.globalAlpha=(i?.5:.75)*Math.min(1,.4+out*3);const sw=w/3.4*lw,sx=r()*Math.max(0,lw-sw);let x=0;while(x<w){const ww=Math.min(3.4,w-x);g.drawImage(ch[i],sx%(lw*.4),0,Math.min(lw*.6,ww/3.4*lw),lh,X(u0+x),y,ww*R.s,len*(i?1.5:1.1)*R.s);x+=ww}}
        for(const e of[u0,u1])if(w>.5&&w<4){g.globalAlpha=.75;const ew=.10+r()*.14,el=len*(1.2+r()*1.3);for(let i=0;i<2;i++)g.drawImage(ch[i],r()*lw*.8,0,lw*.1,lh,X(e-ew/2),y,ew*R.s,el*R.s)}g.globalAlpha=1}
      // damp rising from the pavement, soot gathering high up
      {const y=Y(R.gnd+1.9);g.globalAlpha=.8;for(let x=0;x<R.L;x+=6)g.drawImage(ch[2],0,0,lw,lh,X(R.u0+x),y,6*R.s,1.9*R.s);g.globalAlpha=1;const l=g.createLinearGradient(0,Y(R.gnd+.9),0,Y(R.gnd));l.addColorStop(0,'rgba(0,0,170,0)');l.addColorStop(1,'rgba(40,60,190,1)');g.fillStyle=l;g.fillRect(R.x,Y(R.gnd+.9),R.w,.9*R.s)}
      g.restore()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=LOW?2:8;t.flipY=false;for(const k of ch)k.width=k.height=0;return paint(t)}});
export const Grime=makeGrime();
class Buf{constructor(){this.n=0;this.c=0;this.f={}}need(k){if(this.n+k<=this.c)return;const c=Math.max(3072,this.c*1.6|0,this.n+k);for(const[a,s,A]of[['p',3,Float32Array],['n_',3,Float32Array],['u',2,Float32Array],['k',3,Float32Array],['a',4,Uint16Array]]){const o=this[a],q=new A(c*s);if(o)q.set(o.subarray(0,this.n*s));this[a]=q}this.c=c}}
// window.PROF={} before load collects thousands of triangles per calling function (tools/arch/prof.mjs)
const PROF=typeof window!=='undefined'&&window.PROF;let pc=0;const prof=()=>{Error.stackTraceLimit=30;const k=[...new Set(Error().stack.split('\n').map(l=>/at (?:Kit\.)?([\w.]+) /.exec(l)?.[1]).filter(n=>n&&!/^(prof|_v|init|at|facade|bare|lamp|Error|quad|Kit.*|gnd|build\w*)$/.test(n)))];for(const n of k)PROF[n]=(PROF[n]||0)+1};
const v3=()=>new T.Vector3(),TA=[v3(),v3(),v3(),v3()],E0=v3(),E1=v3(),NN=v3(),AQ=v3();
const BEV=new Set(['stone','ash','terra','wood','paint','granite','metal','iron','plaster','brick','brickv','brickp','orn','render','shopf']);
export class Kit{
  constructor(G=Grime){this.G=G;this.b=new Map();this.M=new T.Matrix4();this.st=[];this.lit=new Set();this.gr=null;this.edge=0;this.inl=null}
  push(m){this.st.push(this.M.clone());this.M.multiply(m);return this}
  pop(){this.M=this.st.pop();return this}
  at(m,f){this.push(m);f();this.pop()}
  bat(m){let x=this.b.get(m);if(!x){x=PHONE?new(BAKED.has(m)?Raw:Tight)(m,this.cut):new Buf();this.b.set(m,x)}return x}
  shade(m,n){return this.lit.has(m)?Math.max(.22,.62+.38*n.y+.12*n.z):1}
  // facade(L,H): the current frame is a wall L long; geometry added inside f() is weathered by what sticks out of it
  facade(L,H,f,o={}){const pg=this.gr,v0=o.v0??-1.2,s=o.s||25,R=this.G.region(L+.4,H-v0+.2,s);if(R){R.v0=v0-.1;R.u0=-.2;R.gnd=o.gnd??v0;R.inv=this.M.clone().invert()}this.gr=R;f();this.gr=pg}
  bare(f){const g=this.gr;this.gr=null;f();this.gr=g}
  lamp(fn,f){const p=this.inl;this.inl=fn;f();this.inl=p}
  ledge(u0,u1,v,out,k=1){const R=this.gr;if(!R||out<.025||u1-u0<.12)return;const a=AQ.set(u0,v,0).applyMatrix4(this.M).applyMatrix4(R.inv),x0=a.x,y0=a.y;a.set(u1,v,0).applyMatrix4(this.M).applyMatrix4(R.inv);if(Math.abs(a.y-y0)>.02||Math.abs(a.x-x0)<.1||a.z<-.6)return;R.led.push([Math.min(x0,a.x),Math.max(x0,a.x),y0,Math.min(.6,out),k])}
  // p world position (Vector3), n world normal
  _v(x,px,py,pz,nx,ny,nz,u,v,r,g,b,ed){if(PROF&&++pc%3000===0)prof();if(PHONE&&x.vert){this._t(x,px,py,pz,nx,ny,nz,u,v,r,g,b,ed);return}const i=x.n++,a=i*3,q=i*4;x.p[a]=px;x.p[a+1]=py;x.p[a+2]=pz;x.n_[a]=nx;x.n_[a+1]=ny;x.n_[a+2]=nz;x.u[i*2]=u;x.u[i*2+1]=v;x.k[a]=r;x.k[a+1]=g;x.k[a+2]=b;
    const R=this.gr;if(R){const e=R.inv.elements,U=e[0]*px+e[4]*py+e[8]*pz+e[12],V=e[1]*px+e[5]*py+e[9]*pz+e[13];x.a[q]=Math.min(R.x+R.w-1,Math.max(R.x+1,R.x+(U-R.u0)*R.s))/this.G.W*65535;x.a[q+1]=Math.min(R.y+R.h-1,Math.max(R.y+1,R.y+R.h-(V-R.v0)*R.s))/this.G.H*65535}else x.a[q]=x.a[q+1]=0;
    x.a[q+2]=ed*65535;x.a[q+3]=65535-(this.inl?Math.min(1,Math.max(0,this.inl(px,py,pz,nx,ny,nz)/4))*65535:0)}
  _t(x,px,py,pz,nx,ny,nz,u,v,r,g,b,ed){let a=0;const R=this.gr;if(R&&(!x.L||x.L.a)){const e=R.inv.elements,U=e[0]*px+e[4]*py+e[8]*pz+e[12],V=e[1]*px+e[5]*py+e[9]*pz+e[13];a=(Math.min(R.x+R.w-1,Math.max(R.x+1,R.x+(U-R.u0)*R.s))/this.G.W*65535&65535)|(Math.min(R.y+R.h-1,Math.max(R.y+1,R.y+R.h-(V-R.v0)*R.s))/this.G.H*65535&65535)<<16}
    x.vert(px,py,pz,nx,ny,nz,u,v,r,g,b,a,(ed*65535&65535)|0xffff0000)}
  quad(m,a,b,c,d,uv,cl='#fff',ed=this.edge){ // counter-clockwise corners
    const V=[TA[0].set(...a),TA[1].set(...b),TA[2].set(...c),TA[3].set(...d)];E0.subVectors(V[2],V[0]);E1.subVectors(V[3],V[1]);NN.crossVectors(E0,E1);if(NN.lengthSq()<1e-12)return;NN.normalize();
    const x=this.bat(m),s=this.shade(m,NN),k=col(cl);NN.transformDirection(this.M);for(const p of V)p.applyMatrix4(this.M);x.need(6);
    for(const i of[0,1,2,0,2,3])this._v(x,V[i].x,V[i].y,V[i].z,NN.x,NN.y,NN.z,uv[i][0],uv[i][1],k[0]*s,k[1]*s,k[2]*s,ed)}
  tri(m,a,b,c,uv,cl,ed=0){TA[0].set(...a);TA[1].set(...b);TA[2].set(...c);NN.crossVectors(E0.subVectors(TA[1],TA[0]),E1.subVectors(TA[2],TA[0]));if(NN.lengthSq()<1e-14)return;NN.normalize().transformDirection(this.M);const x=this.bat(m),k=col(cl);x.need(3);for(let i=0;i<3;i++){const p=TA[i].applyMatrix4(this.M);this._v(x,p.x,p.y,p.z,NN.x,NN.y,NN.z,uv[i][0],uv[i][1],k[0],k[1],k[2],ed)}}
  // box with a small chamfer round its front edges (and front of the top), so the arrises catch light
  box(m,u0,u1,v0,v1,w0,w1,c='#fff',skip='',bev){
    const q=(a,b,c1,d,uv,e)=>this.quad(m,a,b,c1,d,uv,c,e),S=s=>!skip.includes(s);let b=bev??(BEV.has(m)?.012:0);b=Math.min(b,(u1-u0)*.22,(v1-v0)*.22,(w1-w0)*.4);if(!S('f')||b<.0025)b=0;
    const a0=u0+b,a1=u1-b,b0=v0+b,b1=v1-b,z=w1-b;
    if(S('f'))q([a0,b0,w1],[a1,b0,w1],[a1,b1,w1],[a0,b1,w1],[[a0,b0],[a1,b0],[a1,b1],[a0,b1]]);
    if(b){q([a0,b1,w1],[a1,b1,w1],[a1,v1,z],[a0,v1,z],[[a0,b1],[a1,b1],[a1,v1],[a0,v1]],1);q([a0,v0,z],[a1,v0,z],[a1,b0,w1],[a0,b0,w1],[[a0,v0],[a1,v0],[a1,b0],[a0,b0]],1);
      q([u0,b0,z],[a0,b0,w1],[a0,b1,w1],[u0,b1,z],[[u0,b0],[a0,b0],[a0,b1],[u0,b1]],1);q([a1,b0,w1],[u1,b0,z],[u1,b1,z],[a1,b1,w1],[[a1,b0],[u1,b0],[u1,b1],[a1,b1]],1);
      if(b>.0085){const t=(A,B,D)=>this.tri(m,A,B,D,[[A[0],A[1]],[B[0],B[1]],[D[0],D[1]]],c,1);t([u0,b1,z],[a0,b1,w1],[a0,v1,z]);t([a1,b1,w1],[u1,b1,z],[a1,v1,z]);t([a0,v0,z],[a0,b0,w1],[u0,b0,z]);t([a1,v0,z],[u1,b0,z],[a1,b0,w1])}}
    if(S('b'))q([u1,v0,w0],[u0,v0,w0],[u0,v1,w0],[u1,v1,w0],[[u1,v0],[u0,v0],[u0,v1],[u1,v1]]);
    if(S('l'))q([u0,b0,w0],[u0,b0,z],[u0,b1,z],[u0,b1,w0],[[w0,v0],[w1,v0],[w1,v1],[w0,v1]]);
    if(S('r'))q([u1,b0,z],[u1,b0,w0],[u1,b1,w0],[u1,b1,z],[[w1,v0],[w0,v0],[w0,v1],[w1,v1]]);
    if(S('t'))q([a0,v1,z],[a1,v1,z],[a1,v1,w0],[a0,v1,w0],[[u0,w1],[u1,w1],[u1,w0],[u0,w0]]);
    if(S('d'))q([a0,v0,w0],[a1,v0,w0],[a1,v0,z],[a0,v0,z],[[u0,w0],[u1,w0],[u1,w1],[u0,w1]]);
    if(this.gr&&BEV.has(m)&&(u1-u0)>(v1-v0)*1.4)this.ledge(u0,u1,v0,Math.min(w1-Math.max(0,w0),w1),1)}
  add(g,m,c='#fff',mx=null,ed=this.edge){
    if(g.index)g=g.toNonIndexed();if(!g.attributes.normal)g.computeVertexNormals();
    const x=this.bat(m),P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,CC=g.attributes.color,k=col(c),M=mx?this.M.clone().multiply(mx):this.M,p=E0,n=E1,L=this.lit.has(m),fl=M.determinant()<0,ct=P.count;x.need(ct);
    for(let j=0;j<ct;j++){const i=fl?j-j%3+2-j%3:j;p.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);let s=1;if(L){if(mx)n.transformDirection(mx);s=this.shade(m,n);n.transformDirection(this.M)}else n.transformDirection(M);p.applyMatrix4(M);
      const e=CC?CC.getX(i):1;this._v(x,p.x,p.y,p.z,n.x,n.y,n.z,U?U.getX(i):0,U?U.getY(i):0,k[0]*s*e,k[1]*s*e,k[2]*s*e,ed)}
  }
  // flat wall with openings, plus the reveal inside each opening
  wall(m,pts,holes,w=0,depth=.25,c='#fff',rm=m,rc=c){
    const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],p[1]))));
    this.add(new T.ShapeGeometry(s),m,c,new T.Matrix4().makeTranslation(0,0,w));
    for(const h of holes)this.reveal(rm,h,w,depth,rc);
  }
  // sides of an opening; curved heads get smooth normals so that light rolls round them
  reveal(m,h,w,d,c){const n=h.length,L=[],N=[];for(let i=0;i<n;i++){const a=h[i],e=h[(i+1)%n],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1;L.push(l);N.push([-(e[1]-a[1])/l,(e[0]-a[0])/l])}
    const vn=(i,j)=>{const a=N[i],b=N[j];if(a[0]*b[0]+a[1]*b[1]<.86)return a;const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);return[x/l,y/l]},x=this.bat(m),k=col(c),P=new T.Vector3(),Q=new T.Vector3();let U=0;x.need(n*12);
    for(let i=0;i<n;i++){const a=h[i],e=h[(i+1)%n],l=L[i],na=vn(i,(i+n-1)%n),nb=vn(i,(i+1)%n),st=n>8?2:1;for(let q=0;q<st;q++){const z0=w-d*q/st,z1=w-d*(q+1)/st,V=[[a,z0,na,U,0],[e,z0,nb,U+l,0],[e,z1,nb,U+l,1],[a,z1,na,U,1]];for(const o of[0,1,2,0,2,3]){const[p,z,nn,u,g]=V[o];P.set(p[0],p[1],z).applyMatrix4(this.M);Q.set(nn[0],nn[1],0).transformDirection(this.M);this._v(x,P.x,P.y,P.z,Q.x,Q.y,Q.z,d*(q+g)/st,u,k[0],k[1],k[2],this.edge)}}U+=l}}
  extr(m,pts,holes,w0,w1,c='#fff',bev){
    let b=bev??(BEV.has(m)?Math.min(.01,(w1-w0)*.3):0);
    const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));for(const h of holes||[])s.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],p[1]))));
    this.add(new T.ExtrudeGeometry(s,{depth:w1-w0-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:1,steps:1}),m,c,new T.Matrix4().makeTranslation(0,0,w0+b));
  }
  // moulding profile [[out,up],...] swept along u, with closed ends. Hard corners get a small arris.
  mould(m,u0,u1,v,w,prof,c='#fff',ends=true){
    let L=0,mx=0;const P=[];for(let i=0;i<prof.length;i++){const p=prof[i],a=prof[i-1],b=prof[i+1];mx=Math.max(mx,p[0]);if(!a||!b){P.push([p[0],p[1],0]);continue}
        const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),r=Math.min(.008,la*.3,lb*.3),cr=Math.abs(((a[0]-p[0])*(b[1]-p[1])-(a[1]-p[1])*(b[0]-p[0]))/(la*lb||1));if(cr<.3||r<.002){P.push([p[0],p[1],0]);continue}P.push([p[0]+(a[0]-p[0])/la*r,p[1]+(a[1]-p[1])/la*r,1],[p[0]+(b[0]-p[0])/lb*r,p[1]+(b[1]-p[1])/lb*r,0])}
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      this.quad(m,[u0,v+a[1],w+a[0]],[u1,v+a[1],w+a[0]],[u1,v+b[1],w+b[0]],[u0,v+b[1],w+b[0]],[[u0,L],[u1,L],[u1,L+l],[u0,L+l]],c,a[2]?1:this.edge);L+=l}
    if(ends)for(const s of[0,1]){const u=s?u1:u0;const f=[[0,prof[0][1]],...P,[0,prof[prof.length-1][1]]];
      const g=new T.ShapeGeometry(new T.Shape(f.map(p=>new T.Vector2(p[0],p[1]))));const mm=new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(0,1,0),new T.Vector3(s?-1:1,0,0)).setPosition(u,v,w);this.add(g,m,c,mm)}
    this.ledge(u0,u1,v,w+mx,1.1)}
  dentils(m,u0,u1,v,w,s,h,d,c='#fff'){const n=Math.round((u1-u0)/(s*2)),p=(u1-u0)/n,g=this.gr;this.gr=null;const G=g;this.gr=G;for(let i=0;i<n;i++)this.box(m,u0+p*(i+.25),u0+p*(i+.75),v,v+h,w,w+d,c,'bt',0)}
  lathe(m,prof,u,v,w,c='#fff',seg=12,sc=1){this.add(metric(new T.LatheGeometry(prof.map(p=>new T.Vector2(p[0]*sc,p[1]*sc)),seg)),m,c,new T.Matrix4().makeTranslation(u,v,w))}
  sphere(m,r,u,v,w,c='#fff',s=14){this.add(new T.SphereGeometry(r,s,Math.ceil(s*.7)),m,c,new T.Matrix4().makeTranslation(u,v,w))}
  tube(m,pts,r,c='#fff',seg=24,rs=8){this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,r,rs),m,c)}
  rod(m,a,b,r,c='#fff',s=8){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),l=d.length();const g=new T.CylinderGeometry(r,r,l,s,1,r<.012);
    this.add(g,m,c,new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1)))}
  // skin through rings of equal length ([[x,y,z],...]); smooth normals, optional caps
  loft(m,rings,c='#fff',{close=true,caps=false,shade=null}={}){const n=rings[0].length,R=rings.length,P=[],U=[],I=[],K=[],w=close?n+1:n;for(let j=0;j<R;j++){let L=0;for(let i=0;i<w;i++){const p=rings[j][i%n],q=rings[j][(i+n-1)%n];if(i)L+=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);P.push(...p);U.push(L,p[1]);const s=shade?shade(j/(R-1),i/n):1;K.push(s,s,s)}}
    for(let j=0;j<R-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;I.push(a,a+1,a+w+1,a,a+w+1,a+w)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
    if(close){const N=g.attributes.normal;for(let j=0;j<R;j++){const a=j*w,b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}}this.add(g,m,c);
    if(caps)for(const e of[0,R-1]){const r=rings[e],o=[0,1,2].map(k=>r.reduce((s,p)=>s+p[k],0)/n);for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];e?this.tri(m,o,a,b,[[0,0],[1,0],[1,1]],c):this.tri(m,o,b,a,[[0,0],[1,0],[1,1]],c)}}}
  seal(){if(PHONE)for(const x of this.b.values())x.seal?.()}
  build(mats,scene){const o=[];for(const[k,x]of this.b){if(!x.n)continue;if(x.meshes){const m=mats[k];if(!m)throw Error('no material '+k);for(const me of x.meshes(m)){if(m.userData.order)me.renderOrder=m.userData.order;scene.add(me);o.push(me)}this.b.set(k,{n:0});continue}const g=new T.BufferGeometry(),A=(a,s)=>x[a].slice(0,x.n*s);g.setAttribute('position',new T.BufferAttribute(A('p',3),3));g.setAttribute('normal',new T.BufferAttribute(A('n_',3),3));g.setAttribute('uv',new T.BufferAttribute(A('u',2),2));g.setAttribute('color',new T.BufferAttribute(A('k',3),3));g.setAttribute('aux',new T.BufferAttribute(A('a',4),4,true));
    let bad=0,zn=0;const N=g.attributes.normal.array;for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2]);if(!(l>.5)){zn++;N[i]=N[i+2]=0;N[i+1]=1}}for(const q of[x.p,x.k])for(let i=0;i<x.n*3;i++)if(!Number.isFinite(q[i])){bad++;q[i]=0}if(bad||zn>300)console.warn('geom',k,'bad',bad,'zero normals',zn);const m=mats[k];if(!m)throw Error('no material '+k);const me=new T.Mesh(g,m);me.name=k;if(m.userData.order)me.renderOrder=m.userData.order;scene.add(me);o.push(me)}this.b.clear();return o}
}
export const metric=g=>{const P=g.attributes.position,U=g.attributes.uv;let r=0;for(let i=0;i<P.count;i++)r=Math.max(r,Math.hypot(P.getX(i),P.getZ(i)));for(let i=0;i<P.count;i++)U.setXY(i,U.getX(i)*6.2832*r,P.getY(i));return g};
export const tri=o=>o.reduce((a,m)=>a+m.geometry.attributes.position.count/3,0);
// opening outlines, centred on u, sill at v. type: rect | seg | round | point
export function arch(u,v,w,h,type='rect',n=10,rise){
  const a=u-w/2,b=u+w/2,P=[[a,v],[b,v]];
  if(type==='rect'){P.push([b,v+h],[a,v+h]);return P}
  if(type==='round'){const r=w/2,y=v+h-r;for(let i=0;i<=n;i++){const t=Math.PI*i/n;P.push([u+r*Math.cos(t),y+r*Math.sin(t)])}return P}
  if(type==='seg'){const s=rise||w*.16,R=(w*w/4+s*s)/(2*s),y=v+h-R,t0=Math.asin(w/2/R);for(let i=0;i<=n;i++){const t=t0-2*t0*i/n;P.push([u+R*Math.sin(t),y+R*Math.cos(t)])}return P}
  const s=rise||w*.72,R=(w*w/4+s*s)/w,y=v+h-s,t1=Math.asin(Math.min(1,s/R)); // two-centred pointed arch
  for(let i=0;i<=n/2;i++){const t=t1*i/(n/2);P.push([b-R+R*Math.cos(t),y+R*Math.sin(t)])}
  for(let i=n/2-1;i>=0;i--){const t=t1*i/(n/2);P.push([a+R-R*Math.cos(t),y+R*Math.sin(t)])}
  return P}
// just the curved band around an arch head
export function band(u,v,w,h,type,t,n=16,rise){
  const o=arch(u,v,w+2*t,h+t,type,n,rise?rise+(type==='point'?t*.9:t*.25):undefined).slice(2),i=arch(u,v,w,h,type,n,rise).slice(2);return[...o,...i.reverse()]}
export function frame(A,B,y,side){ // facade frame from two street-front points (east,north)
  const [a,b]=side==='W'?[A,B]:[B,A],d=new T.Vector3(b[0]-a[0],0,-(b[1]-a[1])),L=d.length();d.normalize();const up=new T.Vector3(0,1,0);
  return{L,m:new T.Matrix4().makeBasis(d,up,new T.Vector3().crossVectors(d,up)).setPosition(a[0],y,-a[1])}}

// Cuts large merged meshes into stretches of street, so that what is behind you costs nothing. Glowing meshes stay whole:
// the light baker recognises lamps by their closed shape.
export function stretch(meshes,cuts=[-12,22,58]){const out=[];for(const m of meshes){const g=m.geometry,P=g.attributes.position,n=P.count;if(g.index||PHONE||n<9000||m.material.isMeshBasicMaterial){out.push(m);continue}
  const by=typeof cuts==='function'?cuts:null,B=by?[]:Array.from({length:cuts.length+1},()=>[]);for(let i=0;i<n;i+=3){if(by){const k=by((P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,-(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3);(B[k]||=[]).push(i);continue}const c=-(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3;let k=0;while(k<cuts.length&&c>cuts[k])k++;B[k].push(i)}
  B.forEach((L,k)=>{if(!L.length)return;const h=new T.BufferGeometry();for(const[a,v]of Object.entries(g.attributes)){const s=v.itemSize,A=new v.array.constructor(L.length*3*s);let o=0;for(const i of L){A.set(v.array.subarray(i*s,(i+3)*s),o);o+=3*s}h.setAttribute(a,new T.BufferAttribute(A,s,v.normalized))}
    const q=new T.Mesh(h,m.material);q.name=m.name;q.renderOrder=m.renderOrder;q.matrixAutoUpdate=m.matrixAutoUpdate;q.matrix.copy(m.matrix);Object.assign(q.userData,m.userData);m.parent.add(q);out.push(q)});m.parent.remove(m);g.dispose()}return out}
