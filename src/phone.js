// What phones do differently, so that iOS does not close the page for its memory. Computers never run any of this (PHONE in quality.js). OWNER: lead
// 1. Geometry is stored small from the start: shared corners, normals and colours in bytes. It goes to the graphics chip at once and leaves the page's own memory.
// 2. Pictures come ready-made in a small size (tools/phoneassets.mjs), one at a time; what was decoded or painted is let go as soon as the chip has it.
import * as T from 'three';import {PHONE,LITE} from './quality.js';
// these meshes still match the bake and carry light-map coordinates, so they pass through applyBake() in full size first
export const BAKED=new Set(['stone','paint','render','win','ash','floor','granite','brick','brickv','brickp','c','r','wall']);
const BASIC=/^(basic|goods|sign|pane|roofglass|light)$/,NOUV=/^(gloss|leaf|basic|pane|roofglass|metal|iron|chrome|fab|light|r)$/,AUX=/^(brick[vpw]?|stone|terra|ash|render|plaster|granite|wood|paint|slate|ornb?|flags|win)$/;
// colours are kept as square roots, which spends the few bits where the eye needs them. SQ = largest value; lamps go far beyond white and get 16 bits
const SQ=n=>BASIC.test(n)?64:4;
if(PHONE)T.ShaderChunk.color_vertex+='\n#if defined(SQCOL)&&defined(USE_COLOR)\nvColor.rgb*=vColor.rgb*SQCOL;\n#endif\n';
const CH=2048,IC=8192,HB=12,fa=new Float32Array(32),ua=new Uint32Array(fa.buffer);
// blocks are used again and again: what is thrown away counts until the browser gets round to collecting it. empty() lets go of them after loading
const spare=new Map(),take=n=>spare.get(n)?.pop()||new Uint32Array(n),give=a=>{let l=spare.get(a.length);if(!l)spare.set(a.length,l=[]);l.push(a)};export const empty=()=>{spare.clear();desk=new ArrayBuffer(8)};
// one desk for laying out a finished mesh; it is on the graphics chip before the next one needs the desk (ship)
let desk=new ArrayBuffer(8);
class Store{constructor(W){this.W=W;this.n=this.m=0;this.v=[];this.i=[];this.h=new Int32Array(1<<HB).fill(-1);this.b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]}
 // one corner, already in `ua`
 add(){const W=this.W;let h=0;for(let k=0;k<W;k++)h=Math.imul(h^ua[k],0x9E3779B1)^h>>>15;h=(h^h>>>13)>>>(32-HB);let j=this.h[h];if(j>=0){const c=this.v[j/CH|0],o=(j%CH)*W;for(let k=0;k<W;k++)if(c[o+k]!==ua[k]){j=-1;break}}
  if(j<0){j=this.n++;const q=j/CH|0;(this.v[q]||=take(CH*W)).set(W===32?ua:ua.subarray(0,W),(j%CH)*W);this.h[h]=j;for(let k=0;k<3;k++){const x=fa[k];if(x<this.b[k])this.b[k]=x;if(x>this.b[k+3])this.b[k+3]=x}}
  const q=this.m/IC|0;(this.i[q]||=take(IC))[this.m++%IC]=j}}
const layout=(n,lm)=>{const uv=!NOUV.test(n)||lm&&n!=='r',aux=AUX.test(n),hdr=BASIC.test(n);let w=4;const L={hdr,sq:SQ(n),lm};L.c=w;w+=hdr?2:1;if(uv){L.uv=w;w+=2}if(aux){L.a=w;w+=2}if(lm){L.l=w;w+=2}L.W=w;return L};
const b8=x=>Math.max(-127,Math.min(127,Math.round(x*127)))&255,put=(L,px,py,pz,nx,ny,nz,u,v,r,g,b)=>{fa[0]=px;fa[1]=py;fa[2]=pz;ua[3]=b8(nx)|b8(ny)<<8|b8(nz)<<16||0x7f00;const s=1/L.sq;r=Math.sqrt(Math.min(1,Math.max(0,r*s)));g=Math.sqrt(Math.min(1,Math.max(0,g*s)));b=Math.sqrt(Math.min(1,Math.max(0,b*s)));
 if(L.hdr){ua[L.c]=Math.round(r*65535)|Math.round(g*65535)<<16;ua[L.c+1]=Math.round(b*65535)}else ua[L.c]=Math.round(r*255)|Math.round(g*255)<<8|Math.round(b*255)<<16;if(L.uv){fa[L.uv]=u;fa[L.uv+1]=v}};
function gone(){this.array=null}
// several stores become one mesh; `share` > 0 pieces were kept apart only until their size was known
function geometry(L,S){let n=0,m=0;for(const s of S){n+=s.n;m+=s.m}const W=L.W,g=new T.BufferGeometry(),fw=L.uv?5:3,cw=L.hdr?2:1,need=(n*(fw+1+cw+(L.a?2:0)+(L.l?2:0))+m)*4;if(desk.byteLength<need)desk=new ArrayBuffer(need*1.2>>3<<3);let top=0;const on=(A,k)=>{const a=new A(desk,top,k);top+=Math.ceil(a.byteLength/4)*4;return a},as=(A,a)=>new A(a.buffer,a.byteOffset,a.byteLength/A.BYTES_PER_ELEMENT),
  F=on(Float32Array,n*fw),FU=as(Uint32Array,F),N=on(Uint32Array,n),C=on(Uint32Array,n*cw),A=L.a?on(Uint32Array,n*2):null,M=L.l?on(Uint32Array,n):null,V=L.l?on(Uint32Array,n):null,I=on(n<65536?Uint16Array:Uint32Array,m),b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let at=0,o=0;
 for(const s of S){for(let k=0;k<3;k++){b[k]=Math.min(b[k],s.b[k]);b[k+3]=Math.max(b[k+3],s.b[k+3])}
  for(let q=0;q<s.v.length;q++){const c=s.v[q],e=Math.min(CH,s.n-q*CH);for(let j=0;j<e;j++){const p=j*W,d=at+q*CH+j;FU[d*fw]=c[p];FU[d*fw+1]=c[p+1];FU[d*fw+2]=c[p+2];if(L.uv){FU[d*fw+3]=c[p+L.uv];FU[d*fw+4]=c[p+L.uv+1]}N[d]=c[p+3];if(L.hdr){C[d*2]=c[p+L.c];C[d*2+1]=c[p+L.c+1]}else C[d]=c[p+L.c];if(A){A[d*2]=c[p+L.a];A[d*2+1]=c[p+L.a+1]}if(M){M[d]=c[p+L.l];V[d]=c[p+L.l+1]}}give(c);s.v[q]=null}
  for(let q=0;q<s.i.length;q++){const c=s.i[q],e=Math.min(IC,s.m-q*IC);for(let j=0;j<e;j++)I[o++]=at+c[j];give(c);s.i[q]=null}at+=s.n;s.h=null}
 const ib=(a,s)=>new T.InterleavedBuffer(a,s).onUpload(gone),at_=(a,s,o,nz)=>new T.InterleavedBufferAttribute(a,s,o,nz),f=ib(F,fw);g.setAttribute('position',at_(f,3,0));if(L.uv)g.setAttribute('uv',at_(f,2,3));g.setAttribute('normal',at_(ib(as(Int8Array,N),4),3,0,true));g.setAttribute('color',at_(L.hdr?ib(as(Uint16Array,C),4):ib(as(Uint8Array,C),4),3,0,true));
 const ba=(a,s)=>new T.BufferAttribute(a,s,true).onUpload(gone);if(A)g.setAttribute('aux',ba(as(Uint16Array,A),4));if(M){g.setAttribute('aLM',ba(as(Uint16Array,M),2));g.setAttribute('aLV',ba(as(Uint8Array,V),4))}g.setIndex(new T.BufferAttribute(I,1).onUpload(gone));
 const c=new T.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);let r=0;for(let i=0;i<n;i++){const x=F[i*fw]-c.x,y=F[i*fw+1]-c.y,z=F[i*fw+2]-c.z;r=Math.max(r,x*x+y*y+z*z)}g.boundingSphere=new T.Sphere(c,Math.sqrt(r)+.01);g.userData.nb=[b[0]-.6,b[3]+.6,-b[5]-.6,-b[2]+.6];return g}
// ---- to the graphics chip, now
let R=null,sc,mat,rt;export const useRenderer=r=>{R=r;sc=new T.Scene();sc.matrixWorldAutoUpdate=false;mat=new T.MeshBasicMaterial();rt=new T.WebGLRenderTarget(1,1)};const cam=new T.Camera();
const ship=g=>{const m=new T.Mesh(g,mat),d={...g.drawRange};m.frustumCulled=false;g.setDrawRange(0,0);sc.add(m);const was=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cam);R.setRenderTarget(was);sc.remove(m);g.setDrawRange(d.start,d.count)};
const dress=(m,name)=>{if(!m.defines?.SQCOL){m.defines={...m.defines,SQCOL:SQ(name).toFixed(1)};m.needsUpdate=true}return m};
// ---- what Kit fills instead of its big arrays. cut(x,north) = which stretch a triangle belongs to
export class Tight{constructor(name,cut){this.name=name;this.L=layout(name,false);this.far=name==='light';/* lamps of the distant blocks */this.cut=this.far?(x,n)=>cleared(x,n)?1:0:BASIC.test(name)?null:cut;this.S=[];this.t=new Float64Array(33);this.w=new Uint32Array(6);this.k=0;this.n=0}
 need(){}
 vert(px,py,pz,nx,ny,nz,u,v,r,g,b,a0,a1){const t=this.t,k=this.k*11;t[k]=px;t[k+1]=py;t[k+2]=pz;t[k+3]=nx;t[k+4]=ny;t[k+5]=nz;t[k+6]=u;t[k+7]=v;t[k+8]=r;t[k+9]=g;t[k+10]=b;this.w[this.k*2]=a0;this.w[this.k*2+1]=a1;this.n++;if(++this.k<3)return;this.k=0;
  for(let i=0;i<33;i++)if(!Number.isFinite(t[i]))return;const c=this.cut?this.cut((t[0]+t[11]+t[22])/3,-(t[2]+t[13]+t[24])/3):0,s=this.S[c]||=new Store(this.L.W),L=this.L;
  for(let j=0;j<33;j+=11){put(L,t[j],t[j+1],t[j+2],t[j+3],t[j+4],t[j+5],t[j+6],t[j+7],t[j+8],t[j+9],t[j+10]);if(L.a){ua[L.a]=this.w[j/11*2];ua[L.a+1]=this.w[j/11*2+1]}s.add()}}
 // finished: over to the graphics chip, before anything else is built
 seal(){if(this.G)return;const S=this.S.filter(Boolean);if(this.far)this.stay=this.S[0]?.m||0;this.G=(this.far||this.n<9000?[S]:S.map(s=>[s])).map(s=>{const g=geometry(this.L,s);ship(g);return g});this.S=null}
 meshes(m){dress(m,this.name);this.seal();return this.G.map(g=>{const o=new T.Mesh(g,m);o.name=this.name;o.userData.nb=g.userData.nb;if(this.far)o.userData.stay=this.stay;return o})}}
// The meshes that applyBake() still has to recognise: every corner in the order it was made, but packed. Until then a mesh shows the bake its positions only
const RW=9,RL={c:4,uv:5,a:7,sq:4,W:RW};
export class Raw{constructor(name,cut){this.name=name;this.cut=cut;this.n=0;this.v=[];this.t=[];this.left=0}
 need(){}
 vert(px,py,pz,nx,ny,nz,u,v,r,g,b,a0,a1){put(RL,px||0,py||0,pz||0,nx,ny,nz,u,v,r||0,g||0,b||0);ua[7]=a0;ua[8]=a1;const j=this.n++,q=j/CH|0;(this.v[q]||=take(CH*RW)).set(ua.subarray(0,RW),j%CH*RW);if(this.cut){const k=j%3;if(!k)this.sx=this.sn=0;this.sx+=px;this.sn-=pz;if(k===2)this.t.push(this.cut(this.sx/3,this.sn/3))}}
 meshes(m){const P=new Map(),split=this.cut&&this.n>=9000;for(let i=0;i<this.n;i+=3){const k=split?this.t[i/3]:0;let l=P.get(k);if(!l)P.set(k,l=[]);l.push(i)}
  const O=[...P].sort((a,b)=>a[0]-b[0]).map(([,l])=>{const g=new T.BufferGeometry(),A=new Float32Array(l.length*9);let o=0;for(const i of l)for(let j=i;j<i+3;j++){const c=this.v[j/CH|0],p=j%CH*RW;fa[0]=0;ua[0]=c[p];ua[1]=c[p+1];ua[2]=c[p+2];A[o++]=fa[0];A[o++]=fa[1];A[o++]=fa[2]}g.setAttribute('position',new T.BufferAttribute(A,3));const x=new T.Mesh(g,m);x.name=this.name;x.userData.raw={k:this,l};return x});this.t=null;this.left=O.length;return O}
 done(){if(--this.left)return;for(const c of this.v)give(c);this.v=null}}
export const street=(x,n)=>n>58?3:n>22?2:n>-12?1:0;
// blocks that make room for The Headrow once that is there (cityhook.js)
export const cleared=(x,n)=>n>112&&n<262&&x>-262&&x<152||n>97&&x>-24&&x<140&&n<136;
// the meshes that went through applyBake(): the same treatment, light map included. The first `stay` indices of a far mesh are what remains beside The Headrow
export function tighten(list){for(const m of list){const w=m.userData.raw;if(!w)continue;const g=m.geometry,A=g.attributes,lm=!!A.aLM,L=layout(m.name,lm),S=[new Store(L.W),new Store(L.W)],P=A.position.array,LM=lm&&new Uint32Array(A.aLM.array.buffer),LV=lm&&new Uint32Array(A.aLV.array.buffer),far=m.userData.zone==='far';let i=0;
  for(const at of w.l){const p=i*3,s=S[far&&cleared((P[p]+P[p+3]+P[p+6])/3,-(P[p+2]+P[p+5]+P[p+8])/3)?1:0];for(let j=at;j<at+3;j++,i++){const c=w.k.v[j/CH|0],o=j%CH*RW;ua[0]=c[o];ua[1]=c[o+1];ua[2]=c[o+2];ua[3]=c[o+3];ua[L.c]=c[o+4];if(L.uv){ua[L.uv]=c[o+5];ua[L.uv+1]=c[o+6]}if(L.a){ua[L.a]=c[o+7];ua[L.a+1]=c[o+8]}if(lm){ua[L.l]=LM[i];ua[L.l+1]=LV[i]}s.add()}}
  if(far)m.userData.stay=S[0].m;g.dispose();m.geometry=geometry(L,S);m.userData.nb=m.geometry.userData.nb;delete m.userData.raw;w.k.done();dress(m.material,m.name);ship(m.geometry)}}
// ---- pictures
const drop=i=>{if(i?.close)i.close();else if(i?.tagName==='CANVAS')i.width=i.height=0;else if(i&&'src'in i)i.src=''};
const stub=t=>{const s=t.source,i=s.data;if(!i||i.gone)return;s.data={width:i.width,height:i.height,gone:1};drop(i)};
const free=t=>{R.initTexture(t);stub(t)};
const bitmap=async u=>{const r=await fetch(u);if(!r.ok)throw Error('missing texture '+u);const b=await r.blob(),i=await createImageBitmap(b);if(!LITE||i.width<=512)return i;try{const s=await createImageBitmap(i,{resizeWidth:512,resizeHeight:Math.round(512*i.height/i.width),resizeQuality:'medium'});i.close();return s}catch{return i}};
// one after the other: ten decoded pictures at once are what a phone cannot take
let line=Promise.resolve();const turn=f=>{const p=line.then(f);line=p.catch(()=>{});return p};
export const picture=(u,{srgb,aniso=2,setup}={})=>turn(async()=>{const t=new T.Texture(await bitmap(u));t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;setup?.(t);t.needsUpdate=true;t.name=u.split('/').pop();free(t);return t});
export const upright=u=>turn(()=>bitmap(u));
// the wall and floor pictures. arch-leak stays readable: the weathering atlases are painted with it
export const load=async(n,srgb,rep)=>{const b=n.replace(/\.\w+$/,''),u='assets/tex-m/'+b+'.webp';if(b==='arch-leak'){const i=await upright(u),t=new T.Texture(i);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.needsUpdate=true;return t}return picture(u,{srgb,setup:t=>{if(rep)t.repeat.set(1/rep,1/rep)}})};
// canvases painted by the page: kept on this list until sweep() has sent them off
const painted=[];export const paint=t=>{if(PHONE)painted.push(t);return t};
export const sweep=()=>{if(!PHONE)return;const L=painted.splice(0);for(const t of L)R.initTexture(t);for(const t of L)stub(t)};

// white lettering on nothing needs no more than four bits a channel, soot and rain streaks five
export const thin=(t,five)=>{if(PHONE){t.type=five?T.UnsignedShort5551Type:T.UnsignedShort4444Type;t.colorSpace=T.NoColorSpace;t.anisotropy=2}return t};
// textures that came inside a model
export const settle=root=>{if(!PHONE)return;const S=new Set();root.traverse(o=>{for(const m of[].concat(o.material||[]))for(const v of Object.values(m))if(v?.isTexture&&v.image&&!v.image.gone)S.add(v)});for(const t of S)R.initTexture(t);for(const t of S)stub(t)};
