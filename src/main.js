// Integration: builds the scene, wires the modules together, camera tour and controls. OWNER: lead
import * as T from 'three';
import {Kit,groundY,SLOPE,N0,tri,stretch} from './kit.js';
import {Signs} from './tex.js';
import {buildStreet,thorntonFront,setMann,Wf,Ef,ix} from './street.js'; import {mannequin} from './parts.js';
import {buildArcade,arcFrame,ALEN,PITCH,NB,AW} from './arcade.js'; import {props,xmas,tree} from './props.js';
import {makeMaterials,U,NL} from './materials.js'; import {makeGround} from './wet.js'; import {makeSky,makePost} from './atmos.js';
import {buildSurround} from './surround.js'; import {applyBake} from './lightmap.js'; import {addLife} from './life.js'; import {makeCine} from './shots.js';import {startExplore} from './explore.js';import {buildPassages,PASSAGES,passageLamps,ArcadeSigns,GLOBE_DIM} from './passages.js';import {cfg,LOW,TONE,NEON,markFine,ratio,governor,gpu,probe as probeGPU} from './quality.js';import {watchContext} from './lost.js';import {makeCityHook} from './cityhook.js';
const Q=new URLSearchParams(location.search),CAP=Q.has('cap'),coarse=matchMedia('(pointer:coarse)').matches;const low=LOW;
let R,ctx={lost:false};// no renderer: init() says so in plain words
try{R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:CAP});R.toneMapping=TONE.map;R.toneMappingExposure=TONE.exposure;R.info.autoReset=false;document.getElementById('v').appendChild(R.domElement);if(!CAP)ctx=watchContext(R.domElement,()=>window.LEEDS?.explore?.keep())}catch(e){R=null;console.warn(e)}
const sorry=s=>Object.assign(Error(s),{plain:true});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,700);
const load=(n,srgb,rep)=>new Promise((r,j)=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(1/rep,1/rep);t.anisotropy=cfg.aniso;t.needsUpdate=true;r(t)};i.onerror=()=>j(Error('missing texture '+n));i.src='assets/tex/'+n});
const bar=(p,s)=>{if(ctx.lost)return new Promise(()=>{});const b=document.getElementById('bar');if(b)b.style.width=p*100+'%';document.getElementById('st').textContent=s;return new Promise(r=>setTimeout(r,16))};
async function init(){
  if(!R)throw sorry('This browser could not start 3D graphics (WebGL 2). Try a current Chrome, Edge, Firefox or Safari, and check that graphics acceleration is switched on in its settings.');
  if(!probeGPU(R.getContext())&&!ctx.lost)throw sorry('The graphics chip or driver in this device cannot draw the bright lights of this scene. A newer phone or a computer should manage.');
  await bar(.05,'Loading materials');const mass=await(await fetch('assets/mass.json')).json(),sky=await makeSky({scene,load});
  await bar(.2,'Building Briggate');setMann((K,u,v)=>mannequin(K,u,v,-1.6,.8));
  const S=new Signs(3456),K=new Kit(),KA=new Kit(),E=[],EA=[],LP=[];for(const k of[K,KA]){k.lit.add('basic');k.lit.add('goods')}K.lights=[];
  buildStreet(K,S,E);await bar(.35,"Building Thornton\u2019s Arcade");thorntonFront(K,S,E);props(K,S,LP);const tr=xmas(scene);tree(K,tr);buildArcade(KA,S,EA);const KP={county:new Kit(),queens:new Kit()};for(const k of Object.values(KP)){k.lit.add('basic');k.lit.add('goods')}const SA=new ArcadeSigns();buildPassages(KP,SA,EA);
  const{street:M,arcade:MA,passages:MP,std,district}=await makeMaterials({load,signTex:S.tex(),arcadeSignTex:SA.tex()});const st=stretch(K.build(M,scene)),ar=KA.build(MA,scene);for(const m of st)m.userData.zone='street';for(const m of ar)m.userData.zone='arcade';const pas=Object.entries(KP).flatMap(([arc,k])=>k.build(MP,scene).map(m=>(Object.assign(m.userData,{zone:'passages',arc,dim:GLOBE_DIM[arc]}),m)));
  const far=buildSurround({scene,mass,std}),G0=await makeGround({R,scene,cam,load,low}),ground=G0.mesh,gm=G0.material;for(const m of far)m.userData.zone='far';
  await bar(.55,'Lighting the street');
  const push=(p,c,d,w=0)=>{U.uLP.value.push(p);U.uLC.value.push(c);U.uLD.value.push(d?new T.Vector4(d.x,d.y,d.z,w):new T.Vector4(0,0,0,0))};
  const lp=LP.filter(p=>-p.z>-35).slice(0,14);for(const p of lp)push(p,new T.Vector3(1,.74,.44).multiplyScalar(44));for(const l of K.lights){if(U.uLP.value.length>=NL)break;push(l.p,new T.Vector3(...l.c).multiplyScalar(l.I),l.d,.15)}
  U.uNL.value=U.uLP.value.length;while(U.uLP.value.length<NL)push(new T.Vector3(0,-999,0),new T.Vector3());
  const F=arcFrame();U.uAO.value.setFromMatrixPosition(F);U.uAD.value.set(0,0,-1).transformDirection(F);
  // light spilling from every shop window, baked once on to the paving
  {const w=192,h=640,d=new Float32Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=-75+60*(i+.5)/w,n=-65+200*(j+.5)/h,k=(j*w+i)*4;let r=.05,g=.045,b=.05;for(const e of E){const dx=x-e.x,dz=-n-e.z;if(Math.abs(dx)>13||Math.abs(dz)>13)continue;const fr=dx*e.nx+dz*e.nz;if(fr<-.1)continue;const q=dx*dx+dz*dz+3.2,c=Math.max(fr,0)+.12,I=e.I*13*c*1.8/(q*q);r+=e.r*I;g+=e.g*I;b+=e.b*I}d[k]=r;d[k+1]=g;d[k+2]=b;const side=(n<-37||n>-26)&&n<113&&x<ix(Wf,n)-.45,sideE=(n<-37||n>-20.4)&&(n<18.5||n>28.5)&&n<110&&x>ix(Ef,n)+.45;d[k+3]=side||sideE?0:1}
   // half floats: every WebGL 2 chip can smooth them, many phones cannot smooth full ones
   const t=new T.DataTexture(Uint16Array.from(d,T.DataUtils.toHalfFloat),w,h,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;U.uGL.value=t}
  const lamps=[...LP.bulbs.map(p=>({p,color:[1,.74,.44],I:22})),...Array.from({length:NB},(_,i)=>({p:U.uAO.value.clone().addScaledVector(U.uAD.value,2.2+PITCH*(i+.5)).add(new T.Vector3(0,7.4,0)),color:[1,.9,.76],I:15})),...passageLamps()];
  const url=n=>'assets/'+n,light=await applyBake({R,scene,meshes:[...st,...ar,...pas,...far],ground,materials:{street:M,arcade:MA,passages:MP},U,url});U.uBaked.value=light.baked?1:0;for(const m of[M,MA,MP])m.sign?.color.setScalar(NEON);
  // probes: the scene lights itself (two bounces)
  const pm=new T.PMREMGenerator(R),probe=(p,ms,k,sz=256)=>{const rt=new T.WebGLCubeRenderTarget(sz,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),c=new T.CubeCamera(.1,600,rt);c.position.copy(p);c.update(R,scene);const e=pm.fromCubemap(rt.texture).texture;for(const m of Object.values(ms))if(m.isMeshStandardMaterial){m.envMap=e;m.envMapIntensity=k}ms.glass.uniforms.e.value=rt.texture;ms.glass.uniforms.on.value=1;return e};
  // give every material an environment first, so shaders compile once and not again when the probes arrive
  {const e=pm.fromScene(new T.Scene(),0,.1,10).texture;for(const s of[M,MA,MP])for(const m of Object.values(s))if(m.isMeshStandardMaterial)m.envMap=e;gm.envMap=e;scene.environment=e}
  const sp=new T.Vector3(-44,groundY(40)+4.5,-40),ap=U.uAO.value.clone().addScaledVector(U.uAD.value,ALEN*.45);ap.y+=5.6;const pp=new T.Vector3(0,4.6,-20).applyMatrix4(PASSAGES()[0].F);R.toneMapping=T.NoToneMapping;
  for(let i=0;i<2;i++){const e=probe(sp,M,1.15);gm.envMap=e;gm.envMapIntensity=.8;scene.environment=e;scene.environmentIntensity=1.1;probe(ap,MA,1.25);probe(pp,MP,1.2)}R.toneMapping=TONE.map;
  // ---- tour. Points are east, north, height above ground / same for the target
  const AP=(d,u,y)=>{const p=new T.Vector3(u,y,-d).applyMatrix4(F);return p},GP=(e,n,y)=>new T.Vector3(e,groundY(n)+y,-n);
  const KEY=[[0,GP(-52.6,-43,1.9),GP(-46.5,20,5)],[4.5,GP(-50.2,-24,1.8),GP(-43.5,30,5.2)],[9,GP(-48.6,-6,1.9),GP(-37,9,6.6)],[13,GP(-46.8,10,2.0),GP(-32,26,7.2)],[17,GP(-43.6,28,2.2),GP(-34,66,7.0)],[21,GP(-39.4,48,2.6),GP(-46.6,72,8.6)],[25,GP(-37.6,65,2.9),GP(-47.4,71.8,9.2)],[29,GP(-41.4,70.8,2.0),AP(1,0,5.4)],[32,AP(.6,.05,1.9),AP(16,0,5.2)],[36,AP(11,-.35,1.8),AP(28,0,6.4)],[40,AP(23,.3,2.6),AP(40,0,7.8)],[46,AP(39,0,6.3),AP(60,0,9.6)]];
  const cp=new T.CatmullRomCurve3(KEY.map(k=>k[1]),false,'centripetal'),cl=new T.CatmullRomCurve3(KEY.map(k=>k[2]),false,'centripetal');const herm=(arr,i,t)=>arr[i]; // times are remapped smoothly below
  const TT=KEY.map(k=>k[0]),D=TT[TT.length-1];const par=t=>{let i=0;while(i<TT.length-2&&t>TT[i+1])i++;const m=j=>j<=0||j>=TT.length-1?0:2/((TT[j+1]-TT[j])+(TT[j]-TT[j-1])),h=TT[i+1]-TT[i],s=Math.min(1,Math.max(0,(t-TT[i])/h)),s2=s*s,s3=s2*s;return(i*(2*s3-3*s2+1)+(i+1)*(-2*s3+3*s2)+m(i)*h*(s3-2*s2+s)+m(i+1)*h*(s3-s2))/(TT.length-1)};
  const tour=t=>{const u=Math.min(1,Math.max(0,par(Math.min(D,Math.max(0,t)))));cam.position.copy(cp.getPoint(u));const l=cl.getPoint(u);cam.position.y+=Math.sin(t*1.3)*.012;cam.lookAt(l)};
  await bar(.75,'Placing people and props');const PS=PASSAGES(),ARC=[{key:'thornton',F,len:ALEN,w:AW},...PS].map((a,i)=>{const o=new T.Vector3().setFromMatrixPosition(a.F),d=new T.Vector3(0,0,-1).transformDirection(a.F);U.uArcO.value[i].set(o.x,o.y,o.z,a.w/2+.6);U.uArcD.value[i].set(d.x,d.y,d.z,a.len);return{...a,inv:a.F.clone().invert(),door:new T.Sphere(o.clone().add(new T.Vector3(0,3.5,0)),a.w/2+3.6),meshes:a.key==='thornton'?ar:pas.filter(m=>m.userData.arc===a.key)}}),life=await addLife({R,scene,load,url,low,groundY,ix,Wf,Ef,AP,GP,light,cap:CAP,arcF:F,arcLen:ALEN,more:o=>{for(const p of PS){const c=p.key==='county',at=(d,u)=>new T.Vector3(u,.014,-d).applyMatrix4(p.F),ang=Math.atan2(p.F.elements[8],p.F.elements[10]);o.arcadeCrowd(p,c?o.east:o.west,c?10:6,c?.3:.7);
    // browsers and people waiting, facing windows (d in, u across, yaw relative to the arcade)
    for(const[d,u,y,k]of c?[[9,2,1.4,'look'],[14,-2,-1.5,'cell'],[15.1,-1.8,-1.2,'idle'],[21,1.9,1.5,'idle'],[24,-.9,.6,'gestic'],[24.9,-.1,-2.3,'idle'],[31,-2,-1.5,'look'],[37,1.9,1.4,'cell'],[43,-1.9,-1.6,'idle']]:[[7,1.15,1.5,'look'],[13,-1.1,-1.5,'cell'],[20,1.05,.4,'gestic'],[20.9,1.1,-2.8,'idle'],[27,-1.1,-1.4,'look']])if(d<p.len-2)o.person(0,at(d,u),y+ang,k,0,true)}}});
  const fx={blur:0,shock:0,drops:0},post=makePost({R,scene,cam,low,lamps,fx}),comp=post.composer;
  const size=(w,h,pr)=>{R.setPixelRatio(pr);R.setSize(w,h);post.setSize(w,h,pr);cam.aspect=w/h;cam.fov=w<h?72:58;cam.updateProjectionMatrix()};
  const gov=governor(),fit=()=>size(innerWidth,innerHeight,ratio(innerWidth,innerHeight,gov.scale)),applyTier=()=>{G0.tier();G.city?.tier();post.tier();fit()};fit();
  // draw only what can be seen: inside an arcade the others go, and the street too when its opening is out of view
  const fr=new T.Frustum(),pv=new T.Matrix4(),lc=new T.Vector3();let deep=null,doorSeen=true;
  const cull=()=>{fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert()));deep=null;
    for(const a of ARC){lc.copy(cam.position).applyMatrix4(a.inv);a.d=-lc.z;a.x=Math.abs(lc.x);if(a.d>1.2&&a.d<a.len+3&&a.x<a.w/2+4&&lc.y<15)deep=a}
    doorSeen=!deep||deep.d<4||fr.intersectsSphere(deep.door);for(const a of ARC){const v=deep?a===deep||deep.d<3&&fr.intersectsSphere(a.door):fr.intersectsSphere(a.door)&&!(a.x>25&&a.x>-a.d*7);const bare=v&&a!==deep&&a.d<-cfg.detail*.32;for(const m of a.meshes)m.visible=v&&!(bare&&m.userData.fine)}
    for(const m of st){m.visible=doorSeen;if(doorSeen&&m.userData.fine){const s=m.geometry.boundingSphere;if(s.center.distanceTo(cam.position)-s.radius>cfg.detail)m.visible=false}}ground.visible=doorSeen;const plane=hook?.frame(cullT,cullDt,G.me);if(hook?.far())for(const a of ARC)for(const m of a.meshes)m.visible=false;return plane};let hook=null,cullT=0,cullDt=0;
  // t = seconds since start; must be deterministic for offline capture
  let lt=0,fc=0;const draw=t=>{if(ctx.lost)return;fc++;const dt=Math.min(.1,Math.max(0,t-lt));lt=t;U.uTime.value=t;R.info.reset();life.update(t,dt,G.me);cam.updateMatrixWorld();cullT=t;cullDt=dt;const plane=cull();if(doorSeen){if(fc%cfg.every===0||cfg.every<2)G0.render(plane)}else U.uRefOn.value=0;post.render(t,dt)};
  const C=makeCine({GP,AP,cam,PP:(i,d,u,y)=>new T.Vector3(u,y,-d).applyMatrix4(PS[i].F)});
  const G=window.LEEDS={ctx,D,C,tri:tri(st)+tri(ar)+tri(pas),passages:PASSAGES(),cam,draw,size,tour,GP,AP,look:(p,l)=>{cam.position.copy(p);cam.lookAt(l)},info:R.info,life,scene,R,U,post,fx,light,cfg,gpu,gov,applyTier,ARC,seen:()=>({deep:deep?.key,doorSeen}),static:[...st,...ar,...pas,...far],ground,
    // offline frame: average jittered sub-frames for anti-aliasing and motion blur
    frame(t,n=6,dt=1/60,path=tour,at=20){if(!G.acc){const full=['EXT_color_buffer_float','EXT_float_blend'].every(n=>R.extensions.has(n)),o={type:full?T.FloatType:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false};G.acc=[new T.WebGLRenderTarget(4,4,o)];G.q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*k,1.);}'}));G.q.frustumCulled=false;G.qs=new T.Scene();G.qs.add(G.q)}
      const s=R.getDrawingBufferSize(new T.Vector2()),ac=R.autoClear,rt=R.getRenderTarget(),cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha(),ts=comp.renderToScreen,vo=cam.view?.enabled?{...cam.view}:null;
      try{G.acc[0].setSize(s.x,s.y);R.setRenderTarget(G.acc[0]);R.setClearColor(0,1);R.clear();for(let i=0;i<n;i++){if(t!=null)path(t+dt*(i/n));cam.setViewOffset(s.x,s.y,((i*.618)%1)-.5,((i*.382+.21)%1)-.5,s.x,s.y);comp.renderToScreen=false;draw((t!=null?path.world?path.world(t):t:at)+dt*(i/n));R.autoClear=false;G.q.material.uniforms.t.value=comp.readBuffer.texture;G.q.material.uniforms.k.value=1/n;R.setRenderTarget(G.acc[0]);R.render(G.qs,cam);R.autoClear=ac}
      cam.clearViewOffset();R.setRenderTarget(null);R.clear();G.q.material.uniforms.t.value=G.acc[0].texture;G.q.material.uniforms.k.value=1;R.render(G.qs,cam)}
      finally{comp.renderToScreen=ts;R.autoClear=ac;R.setClearColor(cc,ca);if(vo)cam.setViewOffset(vo.fullWidth,vo.fullHeight,vo.offsetX,vo.offsetY,vo.width,vo.height);else if(cam.view)cam.clearViewOffset();R.setRenderTarget(rt)}}};
  hook=G.hook=makeCityHook({G,R,scene,cam,load,url,cfg,low,G0,district,U,light,lamps,far,street:st,life,plane0:[groundY(0),SLOPE]});
  // nothing but the crowd moves, and it keeps its own transforms up to date
  // fine things that nobody would miss in a puddle are left out of the mirror (layer 1 is for the main view only)
  cam.layers.enable(1);for(const m of [...st,...ar,...pas])if(/^(decal|gilt|chrome|photo|leaf|fab|floor|floorfix|gloss)$/.test(m.name))m.layers.set(1);
  for(const m of [...st,...ar,...pas]){m.geometry.boundingSphere||m.geometry.computeBoundingSphere();markFine(m)}
  G0.render.statics.push(...st,...far);scene.updateMatrixWorld(true);scene.matrixWorldAutoUpdate=false;
  await bar(1,'Ready');if(ctx.lost)return;document.getElementById('load').classList.add('gone');if(Q.has('city'))await hook.load();G.ready=true;if(CAP)return;
  startExplore({G,cam,R,scene,F,ALEN,AW,ix,Wf,Ef,groundY,GP,AP,C,size,fit,draw,gov,applyTier,coarse,passages:PS,solids:LP.solid||[]});
  setTimeout(()=>life.details?.(),1500)}
init().catch(e=>{(e.plain?console.warn:console.error)(e);if(ctx.lost)return;document.getElementById('tr').hidden=true;document.getElementById('st').textContent=e.plain?e.message:'This browser could not start the 3D view: '+e.message;window.LEEDS_ERR=String(e.stack||e)});
