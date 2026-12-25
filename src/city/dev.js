// dev.html: The Headrow alone, for building and for the light baker. ?only=north,car builds just those parts. OWNER: lead
import * as T from 'three';
import {makeMaterials,U,NL} from '../materials.js';import {Signs} from '../tex.js';import {makeGround} from '../wet.js';import {makeSky,makePost} from '../atmos.js';import {cfg,LOW,TONE} from '../quality.js';
import {buildCity} from './index.js';import {groundAt,heightAt} from './terrain.js';import {RECT} from './ground.js';
const Q=new URLSearchParams(location.search),st=s=>document.getElementById('st').textContent=s;
const R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});R.toneMapping=TONE.map;R.toneMappingExposure=TONE.exposure;R.info.autoReset=false;document.getElementById('v').appendChild(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,700);cam.layers.enable(1);
const load=(n,srgb,rep)=>new Promise((r,j)=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(1/rep,1/rep);t.anisotropy=cfg.aniso;t.needsUpdate=true;r(t)};i.onerror=()=>j(Error('missing texture '+n));i.src='assets/tex/'+n});
(async()=>{
  const G0=await makeGround({R,scene,cam,load,low:LOW});G0.mesh.visible=false;await makeSky({scene,load});const S=new Signs(),{district}=await makeMaterials({load,signTex:S.tex()}),lamps=[],post0=null;
  const city=await buildCity({R,scene,cam,load,url:n=>'assets/'+n,cfg,low:LOW,G0,district,U,light:{baked:false,sh:(p,t={c:new Float32Array(12)})=>{t.c.set([.16,.15,.15,0,0,0,.05,.055,.07,0,0,0]);return t}},lamps,progress:(p,s)=>st(s),only:Q.get('only')||''});
  if(city.lamps.length<14){const {ROADS,along}=await import('./terrain.js');for(const r of ROADS){const A=along(r.pts);for(let s=10,i=0;s<A.len;s+=26,i++){const q=A.at(s),o=(r.w/2+.8)*(i%2?1:-1),x=q.x-q.tn*o,n=q.n+q.tx*o,l={p:new T.Vector3(x,groundAt(x,n).y+8,-n),c:[1,.86,.66],I:40};city.lamps.push(l);lamps.push({p:l.p,color:l.c,I:22})}}} // until furniture.js brings real ones
  // stand-in light: every lamp, brightest nearest first (the baked light replaces this)
  while(U.uLP.value.length<NL){U.uLP.value.push(new T.Vector3(0,-999,0));U.uLC.value.push(new T.Vector3());U.uLD.value.push(new T.Vector4())}
  const all=[...city.lamps.map(l=>({p:l.p,c:l.c,I:l.I*3,d:null})),...city.spots.map(l=>({p:l.p,c:l.c,I:l.I,d:l.d}))];
  const relight=()=>{if(city.light.baked)return;all.sort((a,b)=>cam.position.distanceToSquared(a.p)-cam.position.distanceToSquared(b.p));const n=Math.min(NL,all.length);for(let i=0;i<NL;i++){const l=all[i];if(i<n){U.uLP.value[i].copy(l.p);U.uLC.value[i].set(...l.c).multiplyScalar(l.I);if(l.d)U.uLD.value[i].set(l.d.x,l.d.y,l.d.z,.15);else U.uLD.value[i].set(0,0,0,0)}else U.uLP.value[i].set(0,-999,0)}U.uNL.value=n};
  if(!U.uGL.value){const t=new T.DataTexture(new Float32Array([.04,.04,.045,1]),1,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;U.uGL.value=t}
  G0.render.hide=city.ground.meshes;
  const post=makePost({R,scene,cam,low:LOW,lamps});
  const size=(w,h,pr=1)=>{R.setPixelRatio(pr);R.setSize(w,h);post.setSize(w,h,pr);cam.aspect=w/h;cam.updateProjectionMatrix()};size(innerWidth,innerHeight,1);
  const pm=new T.PMREMGenerator(R);let env=null;const probe=()=>{relight();const c0=new T.CubeCamera(.1,500,new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}));c0.position.copy(cam.position);c0.position.y=Math.max(cam.position.y,heightAt(cam.position.x,-cam.position.z)+4);const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;c0.update(R,scene);R.toneMapping=tm;env=pm.fromCubemap(c0.renderTarget.texture).texture;scene.environment=env;scene.environmentIntensity=1.1;for(const m of Object.values(city.M))if(m.isMeshStandardMaterial){m.envMap=env;m.envMapIntensity=1.1}city.M.glass.uniforms.e.value=c0.renderTarget.texture;city.M.glass.uniforms.on.value=1;for(const m of city.ground.materials){m.envMap=env;m.envMapIntensity=.8}};
  {const e=pm.fromScene(new T.Scene(),0,.1,10).texture;for(const m of Object.values(city.M))if(m.isMeshStandardMaterial)m.envMap=e;for(const m of city.ground.materials)m.envMap=e;scene.environment=e}
  const P=(x,n,h=1.7)=>new T.Vector3(x,groundAt(x,n).y+h,-n);
  if(city.car){const g=groundAt(-74,136.6);city.car.root.position.set(-74,g.y,-136.6+1.6);city.car.root.rotation.y=-Math.PI/2+.17*0-.174;city.car.set?.({head:1,tail:1});city.car.root.updateMatrixWorld(true)}
  let lt=0;const draw=(t=20)=>{const dt=Math.min(.1,Math.max(0,t-lt));lt=t;U.uTime.value=t;R.info.reset();relight();city.traffic?.update(t,dt,null);city.car?.lod?.(cam.position.distanceTo(city.car.root.position));cam.updateMatrixWorld();G0.render(city.plane());post.render(t,dt)};
  // everything a baker needs to know that is particular to this district
  const eyes=()=>{const o=[];for(const r of [[-236,131,4]])for(let x=r[0];x<r[1];x+=6)for(let n=100;n<212;n+=6){const d=groundAt(x,n).d;if(d<9)o.push([x,groundAt(x,n).y+1.7,-n])}return o};
  window.LEEDS={ready:true,T,R,scene,cam,U,post,city,draw,size,probe,P,cfg,info:R.info,static:city.static,ground:city.ground.meshes,groundAt,heightAt,rect:RECT,eyes,tri:city.tri,look:(a,b)=>{cam.position.copy(a);cam.lookAt(b);cam.updateMatrixWorld()}};
  st('');if(Q.has('cap'))return;cam.position.copy(P(-110,128));cam.lookAt(P(-60,140,5));probe();const k={};let yaw=-1.2,pit=.05;addEventListener('keydown',e=>k[e.key.toLowerCase()]=1);addEventListener('keyup',e=>k[e.key.toLowerCase()]=0);addEventListener('pointermove',e=>{if(e.buttons){yaw-=e.movementX*.004;pit-=e.movementY*.004}});let l=performance.now(),t=0;
  const loop=n=>{requestAnimationFrame(loop);const d=(n-l)/1000;l=n;t+=d;const v=(k.shift?14:5)*d,f=(k.w||0)-(k.s||0),s=(k.d||0)-(k.a||0);cam.rotation.set(pit,yaw,0,'YXZ');cam.position.x+=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*v;cam.position.z+=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*v;cam.position.y=groundAt(cam.position.x,-cam.position.z).y+1.7;if(k.p){k.p=0;probe()}draw(t)};requestAnimationFrame(loop)
})().catch(e=>{console.error(e);window.LEEDS_ERR=String(e.stack||e);st(String(e))});
