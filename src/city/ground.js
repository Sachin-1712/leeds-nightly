// Tarmac, pavements, kerbs and road paint of The Headrow, all from the kerb line in terrain.js. OWNER: lead
import * as T from 'three';
import {paint as painted} from '../phone.js';import {heightAt,groundAt,kerb,toRoad,ROADS,SEAM,KERB,SIGNALS,PATHS,along,offset} from './terrain.js';
import {U,CAPS} from '../materials.js';import {PEOPLE} from '../wet.js';import {SSR_GLSL} from '../ssr.js';import {WET} from './wetness.js';import {bakeHook,inSet} from '../lightmap.js';import {cfg} from '../quality.js';
export const RECT={x0:-264,x1:152,n0:62,n1:242};
export const mine=(x,n)=>n>SEAM-.01||x<-46.49||x>-26.01&&(n>108||x>-14); // Briggate's paving covers the rest
const edgeOK=(x,n)=>n>124.3-(x+33.8)*.173-20||x>95; // south of the shop fronts there is only Vicar Lane
// ---- geometry -----------------------------------------------------------------------------------------------
class B{constructor(){this.p=[];this.k=[]}v(x,y,n,d,l,kd,u=0){this.p.push(x,y,-n);this.k.push(d,l,kd,u)}build(normal){const g=new T.BufferGeometry(),P=new Float32Array(this.p),N=new Float32Array(this.p.length);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('gk',new T.BufferAttribute(new Float32Array(this.k),4));
  if(normal)for(let i=0;i<P.length;i+=3){const x=P[i],n=-P[i+2],e=.7,a=(heightAt(x+e,n)-heightAt(x-e,n))/2/e,b=(heightAt(x,n+e)-heightAt(x,n-e))/2/e,l=Math.hypot(a,b,1);N[i]=-a/l;N[i+1]=1/l;N[i+2]=b/l}
  g.setAttribute('normal',new T.BufferAttribute(N,3));if(!normal)g.computeVertexNormals();return g}}
const lane=(x,n)=>{let b=null,bd=1e9;for(const r of ROADS){const d=toRoad(r,x,n);if(d-r.w/2<bd){bd=d-r.w/2;b=d}}return b};
export function surfaces(step=1){
  const road=new B(),pave=new B(),segs=[],nx=Math.round((RECT.x1-RECT.x0)/step),nn=Math.round((RECT.n1-RECT.n0)/step),W=nx+1,D=new Float32Array(W*(nn+1)),Y=new Float32Array(W*(nn+1)),La=new Float32Array(W*(nn+1));
  const X=i=>RECT.x0+i*step,N=j=>RECT.n0+j*step;for(let j=0;j<=nn;j++)for(let i=0;i<=nx;i++){const k=j*W+i,x=X(i),n=N(j);D[k]=kerb(x,n);if(Math.abs(D[k])<1e-4)D[k]=1e-4;if(D[k]<62){Y[k]=heightAt(x,n);La[k]=D[k]<1.5?lane(x,n):9}}
  const tri=(b,a,q,r,kd)=>{for(const v of[a,q,r])b.v(v[0],v[2]-(kd?0:KERB),v[1],v[3],v[4],kd)};
  const poly=(b,L,kd)=>{for(let i=1;i<L.length-1;i++)tri(b,L[0],L[i],L[i+1],kd)};
  for(let j=0;j<nn;j++)for(let i=0;i<nx;i++){const x=X(i)+step/2,n=N(j)+step/2;if(!mine(x,n)||!edgeOK(x,n))continue;const K=[j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i];if(K.every(k=>D[k]>(x<-138&&n>140?60:26)))continue;
    const C=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b],q)=>[X(a),N(b),Y[K[q]],D[K[q]],La[K[q]]]),neg=C.map(c=>c[3]<0),m=neg.filter(Boolean).length;
    if(m===0){poly(pave,C,1);continue}if(m===4){poly(road,C,0);continue}
    const cross=(a,b)=>{if(a[0]>b[0]||a[1]>b[1])[a,b]=[b,a];let t=a[3]/(a[3]-b[3]);const x=a[0]+(b[0]-a[0])*t,n=a[1]+(b[1]-a[1])*t;return[x,n,heightAt(x,n),0,La[K[0]]]},A=[],Q=[],cut=[];
    for(let q=0;q<4;q++){const a=C[q],b=C[(q+1)%4];(neg[q]?A:Q).push(a);if(neg[q]!==neg[(q+1)%4]){const c=cross(a,b);A.push(c);Q.push(c);cut.push(c)}}
    if(cut.length===2){poly(road,A,0);poly(pave,Q,1);segs.push(cut)}else{poly(road,C,0)}}
  // join the crossings into long kerb lines, carriageway on the right-hand side of travel
  const key=c=>Math.round(c[0]*200)+','+Math.round(c[1]*200),at=new Map();for(let i=segs.length-1;i>=0;i--)if(key(segs[i][0])===key(segs[i][1]))segs.splice(i,1); // specks where the kerb runs through a grid corner
  for(const s of segs){const g=[(s[1][1]-s[0][1]),-(s[1][0]-s[0][0])],mx=(s[0][0]+s[1][0])/2,mn=(s[0][1]+s[1][1])/2,l=Math.hypot(...g)||1;if(kerb(mx+g[0]/l*.3,mn+g[1]/l*.3)>0)s.reverse();at.set(key(s[0]),s)}
  const lines=[],used=new Set(),ends=new Set(segs.map(s=>key(s[1])));const run=s=>{const L=[[s[0][0],s[0][1]]];while(s&&!used.has(s)){used.add(s);L.push([s[1][0],s[1][1]]);s=at.get(key(s[1]))}if(L.length>1)lines.push(L)};for(const s of segs)if(!ends.has(key(s[0])))run(s);for(const s of segs)if(!used.has(s))run(s);
  const smooth=L=>{const A=along(L),m=Math.max(2,Math.round(A.len/.915)),o=[];for(let i=0;i<=m;i++){let x=0,n=0,k=0;for(let q=-2;q<=2;q++){const w=3-Math.abs(q),p=A.at(A.len*i/m+q*.5);x+=p.x*w;n+=p.n*w;k+=w}o.push(i===0||i===m?[A.at(A.len*i/m).x,A.at(A.len*i/m).n]:[x/k,n/k])}return o};
  const kerbs=new B(),K2=lines.map(smooth);
  for(const L of K2){let u=0;const nr=i=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]}; // towards the road
    for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],na=nr(i),nb=nr(i+1),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!mine(...a)&&!mine(...b)){u+=l;continue}
      const P=(p,q,o,y,U)=>[p[0]+q[0]*o,heightAt(p[0],p[1])+y,p[1]+q[1]*o,U],prof=[[-.145,.004],[.012,.004],[.026,-.012],[.034,-KERB-.03]];
      for(let q=0;q<3;q++){const A=P(a,na,...prof[q],u),B_=P(b,nb,...prof[q],u+l),C=P(b,nb,...prof[q+1],u+l),D_=P(a,na,...prof[q+1],u);for(const v of[A,D_,C,A,C,B_])kerbs.v(v[0],v[1],v[2],q===0?.1:0,0,2,v[3])}u+=l}}
  return{road,pave,kerbs,lines:K2}}
// ---- paint --------------------------------------------------------------------------------------------------
const STOPS=[[-85,121,1],[-57,116,1],[48,122,-1],[68,118,-1],[-14,108,1],[58,96,1]]; // bus stops from the owner's map; 1 = south kerb
export const CROSSINGS=[{road:'headrow',x:-128},{road:'headrow',x:-51.5},{road:'headrow',x:-19},{road:'headrow',x:99},{road:'newbriggate',s:9},{road:'vicar',s:22.5},{road:'vicar',s:53}];
export function paint(lines){
  const b=new B(),W=[.93,.02,.97,.06],hd=ROADS[0],Hd=along(hd.pts),sAt=(R,x)=>{let lo=0,hi=R.len;for(let i=0;i<40;i++){const m=(lo+hi)/2;R.at(m).x<x?lo=m:hi=m}return lo};
  // quad on the road: centre line position s, offset o to the left; white or yellow; atlas rectangle for lettering
  const V=(x,n,u,v,c)=>b.v(x,heightAt(x,n)-KERB+.0045,n,u,v,c);
  const quad=(P,c,r=W)=>{const m=P.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);if(!mine(...m)||!edgeOK(...m))return;const U=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];for(const i of[0,1,2,0,2,3])V(P[i][0],P[i][1],U[i][0],U[i][1],c)};
  const strip=(R,s0,s1,o,w,c)=>{for(let s=s0;s<s1-.01;s+=2){const e=Math.min(s1,s+2),a=R.at(s),q=R.at(e),f=(p,k)=>[p.x-p.tn*k,p.n+p.tx*k];quad([f(a,o-w/2),f(q,o-w/2),f(q,o+w/2),f(a,o+w/2)],c)}};
  const inJ=(x,n)=>Object.values(SIGNALS).some(j=>Math.hypot(x-j.at[0],n-j.at[1])<(j.at[0]>0?13:12)),nearX=(R,id,s,m)=>CROSSINGS.some(c=>c.road===id&&Math.abs((c.s??sAt(R,c.x))-s)<m);
  for(const r of ROADS){const R=along(r.pts);if(r.id!=='newbriggate'&&r.id!=='harrison'&&r.id!=='north')for(let s=3;s<R.len-3;s+=6){const p=R.at(s+1);if(inJ(p.x,p.n)||nearX(R,r.id,s+1,12)&&(s=s))continue;strip(R,s,s+(s%18<6?4:2),0,.1,0)}
    for(const c of CROSSINGS.filter(c=>c.road===r.id)){const s=c.s??sAt(R,c.x),h=r.w/2-.35;for(const e of[-1.6,1.6])for(let o=-h;o<h;o+=.5)strip(R,s+e-.05,s+e+.05,o,.1,0); // studs
      const one=r.id==='newbriggate';for(const e of one?[-1]:[-1,1]){const a=s+e*3.6;strip(R,a-.15,a+.15,one?0:e<0?r.w/4:-r.w/4,one?r.w-.6:r.w/2-.5,0);
        for(const o of one?[-r.w/2+.55,0,r.w/2-.55]:[e*-r.w/2+e*.55,0,0].slice(0,2))for(let k=0;k<8;k++)for(let q=0;q<4;q++){const x0=s+e*(3.9+k*2),z=q%2?.13:-.13;strip(R,Math.min(x0+e*q*.5,x0+e*(q+1)*.5),Math.max(x0+e*q*.5,x0+e*(q+1)*.5),o+z*(o===0?1:1),.09,0)}}}}
  // double yellow lines along every kerb, broken at junction mouths of crossings and at bus stops
  for(const L of lines){const A=along(L);for(let s=0;s<A.len-1;s+=1.2){const p=A.at(s+.6);if(STOPS.some(q=>Math.hypot(p.x-q[0],p.n-q[1])<15)||CROSSINGS.some(c=>{const r=ROADS.find(r=>r.id===c.road),R=along(r.pts),q=R.at(c.s??sAt(R,c.x));return Math.hypot(p.x-q.x,p.n-q.n)<r.w/2+17&&Math.abs((p.x-q.x)*q.tx+(p.n-q.n)*q.tn)<17}))continue;strip(A,s,s+1.2,-.27,.075,1);strip(A,s,s+1.2,-.43,.075,1)}}
  // bus cages
  for(const[x,n,side]of STOPS){const s=sAt(Hd,x),d=side;const o0=-d*(hd.w/2-.25),o1=-d*(hd.w/2-3.05),a=s-12.5,e=s+12.5;for(let q=a;q<e;q+=1.5)strip(Hd,q,q+.95,o1,.12,1);for(const c of[a,e])for(let o=Math.min(o0,o1);o<Math.max(o0,o1);o+=.6)strip(Hd,c-.06,c+.06,o+.2,.36,1);
    const p=Hd.at(s),f=(k,o)=>[p.x+p.tx*k-p.tn*o,p.n+p.tn*k+p.tx*o],m=(o0+o1)/2,w=1.05,h=3.4,g=d;quad([f(g*h,m-g*w),f(g*h,m+g*w),f(-g*h,m+g*w),f(-g*h,m-g*w)],1,[0,.5,.5,1])}
  // yellow box junction at Vicar Lane, keep clear at New Briggate, slow and arrows
  {const J=SIGNALS.vicar.at,s=sAt(Hd,J[0]-.1),p=Hd.at(s-1),f=(k,o)=>[p.x+p.tx*k-p.tn*o,p.n+p.tn*k+p.tx*o],h=4.9;const ln=(a,c,w)=>{const dx=c[0]-a[0],dn=c[1]-a[1],l=Math.hypot(dx,dn)||1,q=[-dn/l*w/2,dx/l*w/2],m=Math.ceil(l/2);for(let i=0;i<m;i++){const A=[a[0]+dx*i/m,a[1]+dn*i/m],C=[a[0]+dx*(i+1)/m,a[1]+dn*(i+1)/m];quad([[A[0]-q[0],A[1]-q[1]],[C[0]-q[0],C[1]-q[1]],[C[0]+q[0],C[1]+q[1]],[A[0]+q[0],A[1]+q[1]]],1)}};for(const e of[-h,h]){ln(f(e,-h),f(e,h),.15);ln(f(-h,e),f(h,e),.15)}for(let k=-h+1.96;k<h*3;k+=1.96){const c=k-h;ln(f(Math.max(-h,c),Math.min(h,k)),f(Math.min(h,k),Math.max(-h,c)),.1);ln(f(-Math.max(-h,c),Math.min(h,k)),f(-Math.min(h,k),Math.max(-h,c)),.1)}}
  const word=(x,o,r,dir,w=1,h=2.6,c=0)=>{const p=Hd.at(sAt(Hd,x)),f=(k,q)=>[p.x+p.tx*k*dir-p.tn*(o+q*dir),p.n+p.tn*k*dir+p.tx*(o+q*dir)];quad([f(-h,w),f(-h,-w),f(h,-w),f(h,w)],c,r)};
  word(-160,2.75,[.5,.5,1,.75],1);word(-20+40,-2.75,[.5,.5,1,.75],-1);for(const[x,d]of[[-64,1],[78,1],[-4,-1]])word(x,d*2.75,[.5,.75,.75,1],d,.42,2.2);
  return b}
const atlas=()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(900,0,124,124);const t=(s,x,y,w,h)=>{g.save();g.translate(x+w/2,y+h/2);g.font='700 100px Arial,Helvetica,sans-serif';g.textAlign='center';g.textBaseline='middle';g.scale(w*.94/g.measureText(s).width,h*.94/76);g.fillText(s,0,4);g.restore()};
  // v runs up: v .5-1 = top half of the canvas
  t('BUS',8,24,496,220);t('STOP',8,268,496,220);t('SLOW',520,268,496,230);g.save();g.translate(640,0);g.beginPath();g.moveTo(-14,250);g.lineTo(-14,110);g.lineTo(-52,110);g.lineTo(0,8);g.lineTo(52,110);g.lineTo(14,110);g.lineTo(14,250);g.fill();g.restore();
  g.clearRect(890,0,134,140);g.fillRect(920,960,104,64);const x=new T.CanvasTexture(c);x.colorSpace=T.NoColorSpace;x.anisotropy=8;return painted(x)};
// ---- material: one program for road (0), pavement (1), kerb (2) and paint (3) ----------------------------------------
export function groundMaterial(G0,kind){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,...(kind===3?{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}:{})}),q={KIND:kind};inSet(m,'city');m.defines=q;const mask=kind===3?atlas():null;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{relief:{value:G0.relief},wear:{value:G0.wear},clockWet:U.uTime,mirrorZ:{value:G0.mirror.rt.depthTexture},mirrorInv:{value:G0.mirror.vc.projectionMatrixInverse},ink:{value:mask}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 gk;varying vec4 vK;varying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=gk;vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vK;varying vec3 vWP;uniform sampler2D relief,wear,mirrorZ,uRef,uNz,ink;uniform mat4 mirrorInv,uRM;uniform float clockWet,uRefOn;
#if CAPS>0
${PEOPLE}
#endif
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return texture2D(uNz,p*.0625).g;}float fbm(vec2 p){return texture2D(uNz,p*.0625).r;}
float pool,polish,film;vec2 tilt;vec3 gN;${WET}${SSR_GLSL}`)
    .replace('#include <color_fragment>',`
 vec2 g=vec2(vWP.x*.985-vWP.z*-.171,-vWP.z*.985+vWP.x*.171); // along and across The Headrow
 float far=length(cameraPosition-vWP),near=1.-smoothstep(9.,30.,far),grit=texture2D(wear,g*.41).r,chip=texture2D(wear,g*2.3+7.).r-.45,big=fbm(g*.11+3.),mid=fbm(g*.6+11.),fine=fbm(g*2.7),d=vK.x,ht=0.,water=0.,px=fwidth(g.x)+fwidth(g.y),wf=wetField(g,vK.x)+.16*(fine-.5)+.07*chip*near;
 #if KIND==0||KIND==3
  // wheel paths: darker, smoother bands 0.8 m either side of each lane's middle
  float l=abs(vK.y),track=0.;
  #if KIND==3
   l=3.;d=-3.;
  #endif
  track=(abs(l-2.75)-.82)/.33;track=exp(-track*track);
  float ag=texture2D(wear,mat2(.8,.6,-.6,.8)*g*4.7).r;
  vec3 al=mix(vec3(.050,.049,.050),vec3(.092,.089,.085),clamp(grit*.8+big*.5-.25,0.,1.));al*=.72+.62*mix(.5,ag,near);al*=.86-.16*track;
  // rolled stone: chippings close up, clumps of them further off
  // two scans at unrelated sizes and angles, so no pattern shows; mipmaps fade them with distance
  float a2=texture2D(wear,mat2(.38,-.92,.92,.38)*g*3.1+.37).r,s1=clamp((ag+a2-2.*.452)*9.,-1.,1.);
  float stone=(1.+.62*s1)*mix(1.,.62+.76*h21(floor(mat2(.92,.39,-.39,.92)*g*64.)),1.-smoothstep(.003,.012,px))*(.88+.24*fbm(g*1.3+9.));al*=mix(stone,1.,.35*smoothstep(.3,.7,wf));ht+=.0035*(stone-1.)*(1.-smoothstep(.7,.78,wf));
  // trench repairs with sealed edges, and long cracks
  vec2 c=floor(g/vec2(13.,5.2)),f=fract(g/vec2(13.,5.2))*vec2(13.,5.2);float h=h21(c);vec2 o=vec2(3.+6.*h21(c+3.),2.6),hs=vec2(.5+3.4*h21(c+5.),.3+1.1*h21(c+8.));vec2 e=abs(f-o)-hs;float bx=max(e.x,e.y)+.05*chip;
  if(h>.56){al=mix(al,vec3(.040,.040,.042)*(1.+.4*s1),1.-smoothstep(-.02,.02,bx));al*=1.-.6*(1.-smoothstep(.012,.04,abs(bx)));}
  float ck=abs(fbm(g*vec2(.21,.33)+40.)-.5);al*=1.-.55*(1.-smoothstep(.0,.0024+.0003*far,ck))*smoothstep(.45,.62,big)*near;
  // manhole and gully covers near the kerb
  vec2 mc=vec2(mod(g.x+7.,23.)-11.5,abs(vK.y)-1.55);float lid=length(mc)-.31;
  #if KIND==0
  if(lid<.05&&d<-1.){float gr=mix(.31,step(.55,fract(mc.x*17.))*step(.3,fract(mc.y*17.)),1.-smoothstep(1.8,4.5,far));al=mix(vec3(.03),vec3(.055,.05,.045)*(1.+gr),step(lid,0.));ht+=gr*.03;}
  vec2 gu=vec2(mod(g.x,17.)-8.5,d+.24);if(max(abs(gu.x)-.26,abs(gu.y)-.2)<0.)al=vec3(.03)*mix(.65,step(.35,fract(gu.x*19.)),1.-smoothstep(1.8,4.5,far))+.004;
  #endif
  float gut=smoothstep(-1.5,-.12,d);
  water=wf+.07*track;ht+=ag*.004*(1.-.5*track);
  al*=1.-.35*gut*(.5+mid);
 #elif KIND==1
  // flags: courses 0.45 m deep, random lengths, some replaced; blister paving where people cross
  float row=floor(g.y/.45),ln=.6+.3*h21(vec2(row,4.));vec2 fl=vec2((g.x+h21(vec2(row,1.))*3.)/ln,g.y/.45),id=floor(fl),ed=(.5-abs(fract(fl)-.5))*vec2(ln,.45);float k=h21(id),aa=clamp(fwidth(g.x)*.7+fwidth(g.y)*.7,.001,.12),jt=1.-smoothstep(.003,.006+aa,min(ed.x,ed.y)+.002*chip);jt*=mix(1.,.25,smoothstep(.02,.1,aa));
  vec3 al=mix(vec3(.29,.265,.23),vec3(.36,.335,.295),k);al=mix(al,vec3(.24,.24,.235),step(.86,k));al*=.58+.42*grit+.34*mid*(.7+.6*fine);al*=1.-.42*jt;
  {vec2 ce=floor(g*2.6);float sd=h21(ce),sp=length(fract(g*2.6)-.25-.5*vec2(sd,h21(ce+9.)))+.2*(grit-.45);al=mix(al,vec3(.035),(1.-smoothstep(.02,.05,sp))*step(.62,sd)*near);} // gum
  al*=1.-.5*smoothstep(.56,.74,fbm(g*.31+60.))*.6;ht+=grit*.003-jt*.004;water=wf+.16*(k-.5)-.10*jt;al*=.86;
 #else
  float u=vK.w/.915,jt=1.-smoothstep(.0,.012+fwidth(u),.5-abs(fract(u)-.5));float k=h21(vec2(floor(u),3.));vec3 al=mix(vec3(.21,.205,.20),vec3(.29,.275,.255),k)*(.7+.6*grit);al*=1.-.6*jt;ht+=grit*.003;water=.30+.5*(mid-.4);d=.1;
 #endif
 #if KIND==3
  float a=texture2D(ink,vK.xy).a,wr=1.-smoothstep(.50,.70,fine*.42+grit*.36+big*.22+chip*.2);if(a*mix(1.,wr,.9)<.42)discard;
  al=mix(vec3(.60,.60,.57),vec3(.62,.41,.055),vK.z)*(.62+.5*grit)*(.75+.35*mid);
 #endif
 // three states: drying and matte, a thin film with a soft sheen, standing water that mirrors
 #if KIND==3
 water=wetField(g,-3.)+.16*(fine-.5)+.11*chip-.05;
 #endif
 pool=smoothstep(.70,.78,water);film=smoothstep(.10,.55,water);
 polish=clamp(.34+.52*smoothstep(.45,.72,water)+.3*(mid-.45),0.,1.)*film;
 al*=mix(1.16,.66,film);al*=1.-.42*pool;al*=1.-.18*smoothstep(.60,.69,water)*(1.-pool); // a dark damp rim round every puddle
 #if CAPS>0
 al*=people(vWP);
 #endif
 diffuseColor.rgb=al;
 {mat2 dv=mat2(dFdx(g),dFdy(g));float dt=determinant(dv);tilt=abs(dt)<1e-9?vec2(0.):clamp(vec2(dFdx(ht),dFdy(ht))*inverse(dv),-.4,.4);tilt*=(1.-smoothstep(5.,20.,far))*(1.-pool);}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.97,.36,polish),.07,pool);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 wn=inverseTransformDirection(normal,viewMatrix);gN=wn;wn=normalize(wn-vec3(tilt.x*.985+tilt.y*.171,0.,-(tilt.y*.985-tilt.x*.171)));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
    .replace('#include <opaque_fragment>',`{vec3 V=normalize(cameraPosition-vWP);vec2 rip=vec2(0.);float cs=clamp(dot(V,gN),0.,1.),F=.022+.978*pow(1.-cs,5.);vec4 pr=uRM*vec4(vWP,1.);vec2 uv=pr.xy/pr.w;float spread=.7;
 #ifndef MOBILE
 vec4 hit=mirrorInv*vec4(uv*2.-1.,texture2D(mirrorZ,uv).r*2.-1.,1.);spread=clamp(1.-pr.w*hit.w/max(.001,-hit.z),0.,1.);
 #endif
 vec3 wn=inverseTransformDirection(normal,viewMatrix);float ro=(1.-pool)*(.98-.42*polish);vec2 off=(wn.xz-gN.xz)*ro*.34;
 #ifdef RIPPLE
 {vec2 q=vWP.xz*1.85,ce=floor(q);float tk=clockWet*.84+h21(ce)*5.;vec2 rg=fract(q)-.28-.44*vec2(h21(ce+floor(tk)),h21(ce+floor(tk)+3.));float ag=fract(tk),dl=length(rg)-ag*.3;rip=pool*rg*sin(dl*135.)*exp(-1400.*dl*dl)*(1.-ag);off+=rip*.06;}
 #endif
 uv+=off*spread;float lod=log2(1.+spread*ro*10.);vec3 rf=vec3(0.);float jt0=mix(.5,h21(gl_FragCoord.xy*.731),.85);for(int i=0;i<TAPS;i++){float k=(float(i)+jt0)/float(TAPS)*2.-1.;rf+=min(textureLod(uRef,uv+vec2(.0015*k,.135*k)*ro*spread,lod).rgb,vec3(12.))/float(TAPS);}
 #if SSR>0
 if(pool>.04&&spread<.985){vec4 q=ssr(vWP,reflect(-V,normalize(gN+vec3(rip.x,0.,rip.y)*.22)),length(cameraPosition-vWP)*spread/(1.-spread));rf=mix(rf,q.rgb,q.a*smoothstep(.04,.6,pool));}
 #endif
 vec2 ev=smoothstep(vec2(0.),vec2(.03),uv)*smoothstep(vec2(0.),vec2(.03),1.-uv);
 float rl=mix(mix(.010+.085*F,(.050+.42*F)*(.45+polish*.8),film),.035+.965*pow(1.-cs,4.2),pool)*(1.-smoothstep(120.,210.,far));
 #if KIND==2
 rl*=smoothstep(.5,.9,gN.y);
 #endif
 outgoingLight=mix(outgoingLight,rf,rl*uRefOn*ev.x*ev.y);}
 if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);outgoingLight=min(outgoingLight,vec3(60.));
 #include <opaque_fragment>`)
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n/*FAKE*/reflectedLight.directDiffuse+=cityFake(vWP)*BRDF_Lambert(material.diffuseColor);/*ENDFAKE*/')
    .replace('float pool,polish,film;','float pool,polish,film;uniform vec4 uNear[12];vec3 cityFake(vec3 p){vec3 o=vec3(.05,.05,.06);for(int i=0;i<12;i++){vec3 l=uNear[i].xyz-p;float q=dot(l,l);o+=vec3(1.,.86,.66)*uNear[i].w*4.*max(l.y,0.)/sqrt(q)/(q+1.);}return o;}');
    bakeHook(s,m)};
  m.customProgramCacheKey=()=>'city'+kind;return m}
// ---- coarse back-lane underlay: fills yards, alleys and distant ground just under the real paving, one draw call, no mirror cost
function underlay(step=4){
  const nx=Math.round((RECT.x1-RECT.x0)/step),nn=Math.round((RECT.n1-RECT.n0)/step),W=nx+1,X=i=>RECT.x0+i*step,N=j=>RECT.n0+j*step;
  const cov=(x,n)=>mine(x,n)&&(n>124.3-(x+33.8)*.173-18.5||x>96)&&kerb(x,n)<(x<-138&&n>140?58:24);
  const brig=(x,n)=>n<SEAM-.5&&x>-46.2&&x<-26.2;
  // Thornton's Arcade runs level into the hillside: this sheet follows the hill and would bury its floor
  const thornton=(x,n)=>x>-121&&x<-43&&Math.abs(n-71.6-(-47.4-x)*.0909)<8;
  const Y=new Float32Array(W*(nn+1)),D=new Float32Array(W*(nn+1));
  for(let j=0;j<=nn;j++)for(let i=0;i<=nx;i++){const k=j*W+i,x=X(i),n=N(j),d=kerb(x,n);D[k]=d;Y[k]=heightAt(x,n)-(d<1?KERB+.04:.03)}
  const cells=[];
  for(let j=0;j<nn;j++)for(let i=0;i<nx;i++){const x0=X(i),n0=N(j),pts=[[x0,n0],[x0+step,n0],[x0+step,n0+step],[x0,n0+step]];
    if(pts.every(([x,n])=>brig(x,n))||pts.every(([x,n])=>cov(x,n))||pts.some(([x,n])=>thornton(x,n)))continue;
    const K=[j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i];cells.push([x0,n0,K]);
    // keep any coarse quad overlapping the real paving safely underneath even across slope changes
    let ex=0;for(let u=0;u<=step;u++)for(let v=0;v<=step;v++){const x=x0+u,n=n0+v;if(!mine(x,n)||!edgeOK(x,n))continue;const d=kerb(x,n);if(d>(x<-138&&n>140?60:26))continue;
      const fu=u/step,fv=v/step,uy=fu>=fv?Y[K[0]]+(Y[K[1]]-Y[K[0]])*fu+(Y[K[2]]-Y[K[1]])*fv:Y[K[0]]+(Y[K[2]]-Y[K[3]])*fu+(Y[K[3]]-Y[K[0]])*fv;ex=Math.max(ex,uy-(heightAt(x,n)-(d<0?KERB:0)-.018))}
    if(ex>0)for(const k of K)Y[k]-=ex}
  const p=[],no=[];const push=(x,y,n)=>{p.push(x,y,-n);const e=.7,a=(heightAt(x+e,n)-heightAt(x-e,n))/2/e,b=(heightAt(x,n+e)-heightAt(x,n-e))/2/e,l=Math.hypot(a,b,1);no.push(-a/l,1/l,b/l)};
  for(const[x0,n0,K]of cells){const c=[[x0,Y[K[0]],n0],[x0+step,Y[K[1]],n0],[x0+step,Y[K[2]],n0+step],[x0,Y[K[3]],n0+step]];for(const q of[0,1,2,0,2,3])push(...c[q])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(no),3));return g}
function underlayMaterial(G0){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.88,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});inSet(m,'city');
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{wear:{value:G0.wear}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform sampler2D wear,uNz;uniform vec4 uNear[12];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float fbm(vec2 p){return texture2D(uNz,p*.0625).r;}
vec3 cityFake(vec3 p){vec3 o=vec3(.05,.05,.06);for(int i=0;i<12;i++){vec3 l=uNear[i].xyz-p;float q=dot(l,l);o+=vec3(1.,.86,.66)*uNear[i].w*4.*max(l.y,0.)/sqrt(q)/(q+1.);}return o;}`)
    .replace('#include <color_fragment>',`
 vec2 g=vec2(vWP.x*.985-vWP.z*-.171,-vWP.z*.985+vWP.x*.171);
 float grit=texture2D(wear,g*.45).r,big=fbm(g*.11+3.),mid=fbm(g*.6+11.);
 // worn dark back-lane setts / coarse wet asphalt, subdued so it joins yards without glowing
 vec2 st=g/vec2(.22,.14);st.x+=mod(floor(st.y),2.)*.5;vec2 ed=(.5-abs(fract(st)-.5))*vec2(.22,.14);
 float aa=clamp(fwidth(g.x)+fwidth(g.y),.002,.12),jt=(1.-smoothstep(.004,.012+aa,min(ed.x,ed.y)))*(1.-smoothstep(.02,.09,aa));
 float k=h21(floor(st)),damp=smoothstep(.25,.75,big*.6+mid*.4);
 vec3 al=mix(vec3(.062,.059,.056),vec3(.105,.098,.091),k*.55+grit*.45)*(1.-.38*jt)*(.76+.44*mid)*mix(1.,.66,damp);
 diffuseColor.rgb=al;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.84,.42,smoothstep(.25,.75,fbm(vWP.xz*.11+3.)*.6+fbm(vWP.xz*.6+11.)*.4));')
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n/*FAKE*/reflectedLight.directDiffuse+=cityFake(vWP)*BRDF_Lambert(material.diffuseColor);/*ENDFAKE*/')
    .replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);outgoingLight=min(outgoingLight,vec3(60.));\n#include <opaque_fragment>');
    bakeHook(s,m)};
  m.customProgramCacheKey=()=>'cityunder';return m}
export function buildGround({G0,low}){
  const f=surfaces(low?2:1),L=paint(f.lines),mats=[0,1,2,3].map(k=>groundMaterial(G0,k)),names=['tarmac','flagway','kerb','paint'],M=[f.road,f.pave,f.kerbs,L].map((b,i)=>{const m=new T.Mesh(b.build(i!==2),mats[i]);m.name=names[i];m.userData.zone='cityground';return m});
  const uMat=underlayMaterial(G0),under=new T.Mesh(underlay(4),uMat);under.name='underlay';under.userData.zone='cityground';M.push(under);
  const tier=()=>{const d={TAPS:Math.max(3,cfg.taps-1),CAPS:cfg.caps?CAPS:0,SSR:cfg.ssr||0,...(cfg.ripple?{RIPPLE:1}:{}),...(low?{MOBILE:1}:{})},k=JSON.stringify(d);for(const m of mats)if(m.userData.k!==k){m.userData.k=k;const K=m.defines.KIND;m.defines={STANDARD:'',KIND:K,...d};m.needsUpdate=true}};tier();
  return{meshes:M,materials:mats,extraMats:[uMat],tier,lines:f.lines}}
