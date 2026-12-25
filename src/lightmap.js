// Loads light baked by Blender Cycles (see bake/README.md). OWNER: lighting agent
//
// ---- For other modules: lighting things that move, or that are added after the bake ----------------------------
//   import {applySH} from './lightmap.js';
//   applySH(material)            // MeshStandard/Physical material, any mesh: static, skinned, instanced, cloned.
//   applySH(material,{gain:1.1}) // optional brightness trim for that material
//     Every pixel looks up baked bounce + direct light at its own world position in a coarse 3D grid of light probes,
//     so a walking person brightens under a lamp and darkens in a doorway with no per-frame work and no uniforms to
//     set. It replaces the environment map's diffuse part and scales its specular part by the local light. Call it
//     once per material, before first render. Do not call it on materials that went through patch(): they already
//     get it. An existing material.onBeforeCompile is kept. Without a bake it leaves the material unchanged.
//   light.sh(p,target?)          // CPU version, p = world Vector3. Returns {c:Float32Array(12)} (reused if passed):
//     c[0..2] mean rgb, c[3..5] +x, c[6..8] +y, c[9..11] +z. Light arriving on normal n, per channel k:
//     L = max(0, c[k] + c[3+k]*n.x + c[6+k]*n.y + c[9+k]*n.z);  outgoing colour = albedo * L (no 1/PI needed).
//   shEval(s,nx,ny,nz,out)       // evaluates that formula into out[0..2].
//     Without a bake sh() returns a plausible constant dusk, so callers need no special case.
// light.baked is true when a bake is in use. Baked light has no moving shadows: add your own blob/contact shadow.
// -----------------------------------------------------------------------------------------------------------------
import * as T from 'three';import {beamGLSL,beamUniforms} from './city/beam.js';import {PHONE,LITE} from './quality.js';
// light-probe volumes: 0 the street, then one per arcade. Unused ones are parked far away.
const NVOL=4,FAR=1e6,times=f=>Array.from({length:NVOL},f);
const V3=()=>new T.Vector3(),uni=()=>({bkMap:{value:null},bkSH:{value:null},bkLog:{value:new T.Vector2(1,1)},bkPx:{value:1/4096},
  bkO:{value:times(()=>new T.Vector3(FAR,0,FAR))},bkX:{value:times(()=>new T.Vector3(1,0,0))},bkY:{value:times(()=>new T.Vector3(0,0,1))},bkZ:{value:times(V3)},bkN:{value:times(()=>new T.Vector4(1,1,1,0))},bkS:{value:V3()},
  bkRef:{value:new Float32Array(NVOL).fill(1)},bkGu:{value:[new T.Vector4(),new T.Vector4()]},bkGv:{value:[new T.Vector4(),new T.Vector4()]},bkGr:{value:[new T.Vector4(),new T.Vector4()]},bkGl:{value:new T.Vector2()}});
// one set of baked light per district: `street` is Briggate and its arcades, `city` The Headrow. A material belongs to `street` unless inSet() says otherwise.
const SETS={street:{on:false,ground:null,U:uni()},city:{on:false,ground:null,U:uni()}},OF=new WeakMap(),setOf=m=>OF.get(m)||SETS.street;
export const inSet=(m,k)=>(OF.set(m,SETS[k]),m);
// things that move cross from one to the other here (world z = -north), so their materials read both probe grids
const Z0=-116.5,Z1=-120.5,CU=SETS.city.U,U2={bk2SH:CU.bkSH,bk2O:{value:new T.Vector3(FAR,0,FAR)},bk2X:{value:new T.Vector3(1,0,0)},bk2Y:{value:new T.Vector3(0,0,1)},bk2Z:{value:V3()},bk2N:{value:new T.Vector4(1,1,1,0)},bk2S:CU.bkS,bk2Ref:{value:1},bk2On:{value:0}};
const PARS2=`uniform highp sampler3D bk2SH;uniform vec3 bk2O,bk2X,bk2Y,bk2Z,bk2S;uniform vec4 bk2N;uniform float bk2Ref,bk2On;
BkSH bk2Get(vec3 p){vec3 q=p-bk2O;vec4 n=bk2N;q=clamp(vec3(dot(q,bk2X),dot(q,bk2Y),dot(q,bk2Z)),vec3(0.),n.xyz-1.)+.5;
  vec4 a=textureLod(bk2SH,q*bk2S,0.),b=textureLod(bk2SH,(q+vec3(0.,0.,n.z))*bk2S,0.),d=textureLod(bk2SH,(q+vec3(0.,0.,2.*n.z))*bk2S,0.);
  return BkSH(a.rgb,vec3(a.a,b.a,d.a),b.rgb,d.rgb);}
BkSH bkAny(vec3 p,vec2 g,out float rf){float t=bk2On*(1.-smoothstep(${Z1.toFixed(1)},${Z0.toFixed(1)},p.z));rf=mix(bkRef[0],bkRef[int(g.y+.5)],g.x);if(t<=0.)return bkGet(p,g);BkSH b=bk2Get(p);if(t<1.){BkSH a=bkGet(p,g);b.c=mix(a.c,b.c,t);b.x=mix(a.x,b.x,t);b.y=mix(a.y,b.y,t);b.z=mix(a.z,b.z,t);}rf=mix(rf,bk2Ref,t);return b;}
`;
const PARS=`
varying vec3 bkP;uniform highp sampler2DArray bkMap;uniform highp sampler3D bkSH;uniform vec2 bkLog,bkGl;uniform float bkPx,bkRef[${NVOL}];
uniform vec3 bkO[${NVOL}],bkX[${NVOL}],bkY[${NVOL}],bkZ[${NVOL}],bkS;uniform vec4 bkN[${NVOL}],bkGu[2],bkGv[2],bkGr[2];
vec3 bkDec(vec3 c){return (exp2(c*bkLog.x)-1.)*bkLog.y;}
struct BkSH{vec3 c,x,y,z;};
BkSH bkVol(int v,vec3 p){vec3 q=p-bkO[v];vec4 n=bkN[v];q=clamp(vec3(dot(q,bkX[v]),dot(q,bkY[v]),dot(q,bkZ[v])),vec3(0.),n.xyz-1.)+.5;q.z+=n.w;
  vec4 a=textureLod(bkSH,q*bkS,0.),b=textureLod(bkSH,(q+vec3(0.,0.,n.z))*bkS,0.),d=textureLod(bkSH,(q+vec3(0.,0.,2.*n.z))*bkS,0.);
  return BkSH(a.rgb,vec3(a.a,b.a,d.a),b.rgb,d.rgb);}
// x: 1 inside an arcade, 0 in the street, blended through the entrance. y: which arcade
vec2 bkIn(vec3 p){vec2 r=vec2(0.,1.);for(int i=1;i<${NVOL};i++){vec3 q=p-bkO[i];vec4 n=bkN[i];vec2 a=vec2(dot(q,bkX[i]),dot(q,bkY[i]));float w=smoothstep(0.,1.5,a.y)*step(a.y,n.y+.5)*step(-.8,a.x)*step(a.x,n.x-.2);if(w>r.x)r=vec2(w,float(i));}return r;}
BkSH bkGet(vec3 p,vec2 g){float w=g.x;int k=int(g.y+.5),v=w>=.5?k:0;BkSH b=bkVol(v,p);if(w>0.&&w<1.){BkSH a=bkVol(k-v,p);float t=v>0?1.-w:w;b.c=mix(b.c,a.c,t);b.x=mix(b.x,a.x,t);b.y=mix(b.y,a.y,t);b.z=mix(b.z,a.z,t);}return b;}
vec3 bkEv(BkSH s,vec3 n){return max(s.c+s.x*n.x+s.y*n.y+s.z*n.z,s.c*.04);}
vec3 bkTex(vec2 uv,float l){return bkDec(textureLod(bkMap,vec3(uv,l),0.).rgb);}
vec3 bkGround(int i,vec3 p){vec2 q=clamp(vec2(dot(bkGu[i],vec4(p,1.)),dot(bkGv[i],vec4(p,1.))),vec2(.5),bkGr[i].zw-.5);return bkTex((bkGr[i].xy+q)*bkPx,i==0?bkGl.x:bkGl.y);}
`;
const vert=(s,attr)=>{s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 bkP;${attr?'attribute vec2 aLM;attribute vec4 aLV;varying vec2 bkUV;varying vec4 bkV;':''}`)
  .replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 bw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;\n#endif\nbkP=(modelMatrix*bw).xyz;${attr?'bkUV=aLM;bkV=aLV;':''}}`)};
// `code` must set vec3 bk = irradiance/PI for the shaded point; bn/bg = shading and geometric world normals
const frag=(s,extra,code,gain,ref='mix(bkRef[0],bkRef[int(bw.y+.5)],bw.x)')=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+PARS+beamGLSL+extra)
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
{vec3 bn=inverseTransformDirection(normal,viewMatrix),bg=inverseTransformDirection(nonPerturbedNormal,viewMatrix),bk;vec2 bw=bkIn(bkP);${code}
 bk*=${gain};float bl=dot(bk,vec3(.3,.59,.11));bk+=carBeam(bkP,bn);float br=bl/${ref};br=clamp(br,.02,1.5);br=mix(pow(br,.65),br,material.roughness);
 #if defined(USE_ENVMAP)&&defined(ENVMAP_TYPE_CUBE_UV)
 iblIrradiance=bk*PI;radiance*=br;
 #ifdef USE_CLEARCOAT
 clearcoatRadiance*=br;
 #endif
 #else
 irradiance+=bk*PI;
 #endif
}`)};
// ctx: {R,scene,meshes,ground,materials,U,url}. meshes = every static mesh. Must be a no-op when no bake exists.
// Called last inside every patched material's onBeforeCompile with the three.js shader object, so baked light can
// rewrite the final GLSL (the old fake lighting sits between /*FAKE*/ and /*ENDFAKE*/). Re-run by needsUpdate.
// Per-vertex mode in aLV.w: 0 lightmap (aLV.r = layer), .5 vertex light, 1 (attribute missing) light probes.
export function bakeHook(shader,material){const B=setOf(material);if(!B.on)return;Object.assign(shader.uniforms,B.U,beamUniforms);const g=B.ground?.has?B.ground.has(material):material===B.ground;
  shader.fragmentShader=shader.fragmentShader.replace(/\/\*FAKE\*\/[\s\S]*?\/\*ENDFAKE\*\//g,'');vert(shader,!g);
  // normal and bump maps modulate the flat baked light through the directional probes
  const relief=`\n#if defined(USE_NORMALMAP)||defined(USE_BUMPMAP)\n{BkSH s=bkGet(bkP,bw);bk*=clamp(bkEv(s,bn)/bkEv(s,bg),vec3(.45),vec3(1.7));}\n#endif\n`;
  if(g)frag(shader,'',`{vec2 q=vec2(dot(bkGu[0],vec4(bkP,1.)),dot(bkGv[0],vec4(bkP,1.)));vec2 e=min(q,bkGr[0].zw-q);float f=smoothstep(2.,40.,min(e.x,e.y));bk=f<=0.?bkGround(1,bkP):f>=1.?bkGround(0,bkP):mix(bkGround(1,bkP),bkGround(0,bkP),f);${B===SETS.street?'{float k=smoothstep(100.,107.,-bkP.z);float l=dot(bk,vec3(.3,.59,.11));bk=mix(bk,min(l,.55)*vec3(1.12,.99,.8),k);}':''}}${relief}`,'1.');
  else frag(shader,'varying vec2 bkUV;varying vec4 bkV;',`if(bkV.w>.75)bk=bkEv(bkGet(bkP,bw),bn);else{bk=bkV.w<.25?bkTex(bkUV,floor(bkV.r*255.+.5)):bkDec(bkV.rgb);${relief}
 if(bw.y>2.5&&bw.x>.01)bk=mix(bk,bkEv(bkGet(bkP,bw),bn),.68*bw.x*(1.-abs(bg.y)));}`,'1.')} // Queens Arcade: lanterns shining through the lattice gallery would dapple its shopfronts
export function applySH(material,{gain=1,skin=0}={}){if(!(SETS.street.on||SETS.city.on)||!material.isMeshStandardMaterial||material.userData.bkSH)return material;material.userData.bkSH=1;const o=material.onBeforeCompile,k=material.customProgramCacheKey;
  material.onBeforeCompile=function(s,r){o?.call(this,s,r);Object.assign(s.uniforms,SETS.street.U,U2,beamUniforms);vert(s,false);frag(s,PARS2,'float bkRf;BkSH sk=bkAny(bkP,bw,bkRf);'+(skin?'bk=mix(bkEv(sk,bn),bkEv(sk,bn*.3),vec3(.52,.30,.22));':'bk=bkEv(sk,bn);'),gain.toFixed(3),'bkRf')};
  const own=o?.toString()??'';material.customProgramCacheKey=function(){return'bkSH'+gain+skin+own+(k?k.call(this):'')};material.needsUpdate=true;return material}
export const shEval=(s,x,y,z,o=[0,0,0])=>{for(let k=0;k<3;k++)o[k]=Math.max(0,s.c[k]+s.c[3+k]*x+s.c[6+k]*y+s.c[9+k]*z);return o};
const DUSK=[.16,.15,.15,0,0,0,.05,.055,.07,0,0,0];
const flat=(p,t={c:new Float32Array(12)})=>{t.c.set(DUSK);return t};
const inflate=async b=>new Uint8Array(await new Response(b.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const unzig=v=>(v>>>1)^-(v&1);
// cheap fingerprint of a mesh; compared with a tolerance because browsers differ in the last digit of sin and cos
export function fingerprint(g){const p=g.attributes.position,n=p.count;let x=0,y=0,z=0,q=0;for(let i=0;i<n;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i);x+=a;y+=b;z+=c;q+=(i%97)*(a+b*2+c*3)}return[n,x/n,y/n,z/n,q/n/97]}
export const same=(a,b)=>a[0]===b[0]&&a.every((v,i)=>!i||Math.abs(v-b[i])<2e-3);
// texel coordinates and light codes for one mesh, from the compact order-matched stream written by bake/pack.mjs
function attach(m,e,D,H){const g=m.geometry,P=g.attributes.position,n=P.count,uv=new Uint16Array(n*2),lv=new Uint8Array(n*4),w=m.matrixWorld,v=new T.Vector3(),S=D.subarray(e.s[0],e.s[0]+e.s[1]),C=D.subarray(e.v[0],e.v[0]+e.v[1]*3),nV=e.v[1];
  let i=0;const rd=()=>{let r=0,s=0,b;do{b=S[i++];r|=(b&127)<<s;s+=7}while(b&128);return r>>>0};
  let ch=0,next=0;const K=H.charts,k=65535/H.size;
  for(let t=0;t<n;t+=3){const a=rd();if(a){ch+=unzig(a-1);const c=ch*13;for(let j=t;j<t+3;j++){v.fromBufferAttribute(P,j).applyMatrix4(w);const x=v.x-K[c],y=v.y-K[c+1],z=v.z-K[c+2];
        const a=Math.min(K[c+11],Math.max(0,x*K[c+3]+y*K[c+4]+z*K[c+5])),b=Math.min(K[c+12],Math.max(0,x*K[c+6]+y*K[c+7]+z*K[c+8]));
        uv[j*2]=Math.round((K[c+9]+a)*k);uv[j*2+1]=Math.round((K[c+10]+b)*k);lv[j*4]=H.layer[ch]}}
    else for(let j=t;j<t+3;j++){const r=rd(),q=r?next-r:next++;const c=q*3;lv[j*4]=C[c];lv[j*4+1]=C[c+1];lv[j*4+2]=C[c+2];lv[j*4+3]=128}}
  if(next!==nV)throw Error('light stream mismatch in '+m.name);
  g.setAttribute('aLM',new T.BufferAttribute(uv,2,true));g.setAttribute('aLV',new T.BufferAttribute(lv,4,true))}
export async function applyBake(ctx){const B=SETS[ctx.set||'street'],UB=B.U,dir=(ctx.dir||'bake')+(PHONE?'-m/':'/'),none={baked:false,sh:flat},{R,meshes,ground,url}=ctx,Q=new URLSearchParams(location.search);if(Q.has('nobake'))return none;
  let J;try{const r=await fetch(url(dir+'bake.json'));if(!r.ok)return none;J=await r.json()}catch{return none}
  const low=Q.has('low')||matchMedia('(pointer:coarse)').matches,get=async f=>{const r=await fetch(url(dir+f+'?'+J.id));if(!r.ok)throw Error('missing '+dir+f);return r};
  try{
    // which meshes still match the bake?
    const pool=[...J.meshes],ok=[],stale=[];let vs=0,vt=0;
    for(const m of meshes){if(!m.material?.isMeshStandardMaterial||m.isInstancedMesh||PHONE&&m.geometry.index)continue;m.updateMatrixWorld();if(m.geometry.index)m.geometry=m.geometry.toNonIndexed();const f=fingerprint(m.geometry),i=pool.findIndex(e=>e.name===m.name&&e.zone===(m.userData.zone||'')&&same(e.f,f));vt+=f[0];if(i<0){stale.push((m.userData.zone||'')+'/'+m.name);vs+=f[0]}else ok.push([m,pool.splice(i,1)[0]])}
    if(PHONE&&Q.has('match'))(window.MATCH??={})[ctx.dir||'bake']=ok.map(([,e])=>J.meshes.indexOf(e));if(!ok.length&&!PHONE){console.warn('Baked light is for different geometry: using unbaked light. Run node bake/bake.mjs');return none}
    if(stale.length&&!PHONE)console.warn('Baked light is out of date ('+Math.round(100*vs/vt)+'% of vertices use coarse probes; run node bake/bake.mjs):',stale.join(' '));
    const[D,sh,...im]=await Promise.all([get('mesh.bin').then(inflate),get('probes.bin').then(inflate),...(PHONE?[]:J.pages).map(p=>get(p).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none',...(low?{resizeWidth:J.size/2,resizeHeight:J.size/2}:{})})))]);
    // chart table: byte planes of int32 values -> origin xyz, u axis, v axis (texels per metre), atlas x y, size
    const n=J.charts,F=J.chartFields,q=new Int32Array(n*F),qb=new Uint8Array(q.buffer),at=J.chartOff;for(let i=0;i<n*F;i++)for(let b=0;b<4;b++)qb[i*4+b]=D[at+b*n*F+i];
    const K=new Float32Array(n*13),layer=new Uint8Array(n),col=(f,i)=>q[f*n+i];let ox=0,oy=0,oz=0;
    for(let i=0;i<n;i++){ox+=col(0,i);oy+=col(1,i);oz+=col(2,i);const nx=col(12,i),ny=col(13,i),su=nx/(col(9,i)/1e4)/32767,sv=ny/(col(10,i)/1e4)/32767,c=i*13;K[c]=ox/1e3;K[c+1]=oy/1e3;K[c+2]=oz/1e3;for(let j=0;j<3;j++){K[c+3+j]=col(3+j,i)*su;K[c+6+j]=col(6+j,i)*sv}K[c+9]=col(14,i);K[c+10]=col(15,i);K[c+11]=nx;K[c+12]=ny;layer[i]=col(11,i)}
    for(const[m,e]of ok)attach(m,e,D,{charts:K,layer,size:J.size});
    // phones: smaller files, one page in memory at a time
    const page=async p=>{const b=await(await get(p)).blob(),o={colorSpaceConversion:'none',premultiplyAlpha:'none'};return(LITE?createImageBitmap(b,{...o,resizeWidth:1024,resizeHeight:1024}):Promise.reject()).catch(()=>createImageBitmap(b,o))},first=PHONE&&await page(J.pages[0]);
    const S=first?first.width:low?J.size/2:J.size,arr=new T.DataArrayTexture(null,S,S,PHONE?J.pages.length:im.length);arr.format=T.RGBAFormat;arr.type=T.UnsignedByteType;arr.minFilter=arr.magFilter=T.LinearFilter;arr.generateMipmaps=false;arr.source.dataReady=false;arr.needsUpdate=true;
    const lay=(b,i)=>{const t=new T.Texture(b);R.copyTextureToTexture(t,arr,null,new T.Vector3(0,0,i));t.dispose();b.close()};if(first){lay(first,0);for(let i=1;i<J.pages.length;i++)lay(await page(J.pages[i]),i)}else im.forEach(lay);
    const[sx,sy,sz]=J.sh.size,hf=new Uint16Array(sx*sy*sz*4),L=hf.length;for(let i=0;i<L;i++)hf[i]=sh[i]|sh[L+i]<<8;
    const vol=new T.Data3DTexture(hf,sx,sy,sz);vol.format=T.RGBAFormat;vol.type=T.HalfFloatType;vol.minFilter=vol.magFilter=T.LinearFilter;vol.needsUpdate=true;if(PHONE){R.initTexture(vol);vol.image={width:sx,height:sy,depth:sz,data:null}}
    UB.bkMap.value=arr;UB.bkSH.value=vol;UB.bkLog.value.set(J.log[0],J.log[1]);UB.bkPx.value=1/J.size;UB.bkS.value.set(1/sx,1/sy,1/sz);
    J.sh.vol.slice(0,NVOL).forEach((v,i)=>{UB.bkO.value[i].fromArray(v.o);UB.bkX.value[i].fromArray(v.x);UB.bkY.value[i].fromArray(v.y);UB.bkZ.value[i].fromArray(v.z);UB.bkN.value[i].set(...v.n,v.base)});
    J.ground.forEach((g,i)=>{UB.bkGu.value[i].fromArray(g.u);UB.bkGv.value[i].fromArray(g.v);UB.bkGr.value[i].fromArray(g.rect);UB.bkGl.value.setComponent(i,g.layer)});UB.bkRef.value.fill(J.ref[1]??1).set(J.ref.slice(0,NVOL));
    if(B===SETS.city){const v=J.sh.vol[0];U2.bk2O.value.fromArray(v.o);U2.bk2X.value.fromArray(v.x);U2.bk2Y.value.fromArray(v.y);U2.bk2Z.value.fromArray(v.z);U2.bk2N.value.set(...v.n,v.base);U2.bk2Ref.value=J.ref[0];U2.bk2On.value=1}
    // plain number lists: three.js would otherwise repack every one of them for every material in every frame
    for(const k of['bkO','bkX','bkY','bkZ','bkN','bkGu','bkGv','bkGr'])if(UB[k]&&!(UB[k].value instanceof Float32Array))UB[k].value=new Float32Array(UB[k].value.flatMap(v=>v.toArray()));
    // CPU probes
    // (phones keep the half floats and unfold the few they need)
    const half=T.DataUtils.fromHalfFloat,f=PHONE?hf:Float32Array.from(hf,half),un=PHONE?half:x=>x,tri=(vi,p,o)=>{const v=J.sh.vol[vi],d=[p.x-v.o[0],p.y-v.o[1],p.z-v.o[2]],dot=a=>d[0]*a[0]+d[1]*a[1]+d[2]*a[2],q=[dot(v.x),dot(v.y),dot(v.z)].map((x,i)=>Math.min(v.n[i]-1,Math.max(0,x))),b=q.map((x,i)=>Math.min(Math.max(0,v.n[i]-2),Math.floor(x))),r=q.map((x,i)=>x-b[i]);o.fill(0);
      for(let c=0;c<8;c++){const X=c&1,Y=c>>1&1,Z=c>>2,w=(X?r[0]:1-r[0])*(Y?r[1]:1-r[1])*(Z?r[2]:1-r[2]);if(!w)continue;for(let j=0;j<3;j++){const a=(((v.base+j*v.n[2]+b[2]+Z)*sy+b[1]+Y)*sx+b[0]+X)*4,k=j===0?0:j===1?6:9;for(let i=0;i<3;i++)o[k+i]+=w*un(f[a+i]);o[3+j]+=w*un(f[a+3])}}return o};
    const tmp=new Float32Array(12),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
    const shp=(p,t={c:new Float32Array(12)})=>{let w=0,k=1;for(let i=1;i<J.sh.vol.length;i++){const v=J.sh.vol[i],d=[p.x-v.o[0],p.y-v.o[1],p.z-v.o[2]],a=d[0]*v.x[0]+d[1]*v.x[1]+d[2]*v.x[2],b=d[0]*v.y[0]+d[1]*v.y[1]+d[2]*v.y[2],q=a<-.8||a>v.n[0]-.2||b>v.n[1]+.5?0:ss(0,1.5,b);if(q>w){w=q;k=i}}tri(w>=1?k:0,p,t.c);if(w>0&&w<1){tri(k,p,tmp);for(let i=0;i<12;i++)t.c[i]+=(tmp[i]-t.c[i])*w}return t};
    B.on=true;B.ground=ctx.groundMaterials?new Set(ctx.groundMaterials):ground?.material;const isG=m=>ctx.groundMaterials?B.ground.has(m):m===B.ground,mats=new Set([...meshes.map(m=>m.material),...(ctx.groundMaterials||[ground?.material])]);for(const g of Object.values(ctx.materials||{}))for(const m of Object.values(g))mats.add(m);
    for(const m of mats)if(m?.isMeshStandardMaterial){const k=m.customProgramCacheKey,s=isG(m)?'|bkg':'|bk';m.customProgramCacheKey=function(){return k.call(this)+s};m.needsUpdate=true}
    return{baked:true,sh:shp,stale}
  }catch(e){B.on=false;console.warn('Baked light could not be loaded, using unbaked light:',e.message);return none}}
