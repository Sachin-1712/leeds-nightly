// The Headrow district: builds it, lights it, and hands moving things to the page. Loaded on demand. OWNER: lead
import * as T from 'three';
import {resetFigures} from '../parts.js';import {Kit,makeGrime,reseed,stretch,tri,frame} from '../kit.js';import {Signs} from '../tex.js';import {applyBake,applySH} from '../lightmap.js';
import {NEON,markFine,PHONE} from '../quality.js';import {sweep,tighten,empty} from '../phone.js';import * as terrain from './terrain.js';import {buildGround,mine} from './ground.js';import {cityRain} from './rain.js';
import {buildNorth} from './north.js';import {buildSouth} from './south.js';import {buildFurniture} from './furniture.js';
import {makeTraffic} from './traffic.js';import {loadPorsche} from './porsche.js';import {makeDrive} from './drive.js';
export {terrain,mine};export * as drive from './drive.js';export * as walkers from './walkers.js';export * as cine from './cine.js';
const tick=()=>new Promise(r=>setTimeout(r,0));
// blocks of the district for frustum culling: about 50 m along The Headrow, split north and south of its middle
const cell=(x,n)=>Math.floor((x+270)/52)*2+(n>124.3-(x+33.8)*.174?1:0);
// plain back-lane timber hoardings and steel gates built from terrain.BARRIERS (added after applyBake so building fingerprints stay exact)
function buildBarriers(M,scene){
  const K=new Kit();K.bare(()=>{for(const w of terrain.BARRIERS){const{a,b,kind,h}=w,y0=terrain.heightAt((a[0]+b[0])/2,(a[1]+b[1])/2),F=frame(a,b,y0,'W'),L=F.L;
    const gy=u=>{const t=u/L;return terrain.heightAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)-y0};
    K.at(F.m,()=>{
      if(kind==='hoard'){const n=Math.max(2,Math.round(L/2.2)),p=L/n,mid=L>6?Math.floor(n/2):-1;
        for(let i=0;i<n;i++){const u0=i*p,u1=(i+1)*p,y=gy((u0+u1)/2);
          K.box('wood',u0,u1,y-.35,y+h,-.04,.04,i%2?'#1f2326':'#252a2e','d',0);
          K.box('wood',u0,u1,y-.1,y+.22,-.075,.075,'#181b1e','d',0);
          K.box('wood',u0,u1,y+h-.06,y+h+.05,-.08,.08,'#1b1f22','',0);
          K.box('wood',u0,u1,y+h*.52,y+h*.52+.09,-.07,.07,'#1b1f22','',0);
          if(i===mid){K.box('iron',u0+.15,u1-.15,y+.05,y+2.15,-.06,.06,'#1c2125','d',0);K.box('iron',(u0+u1)/2-.02,(u0+u1)/2+.02,y+.05,y+2.15,-.075,.075,'#111417','d',0);K.box('iron',(u0+u1)/2-.28,(u0+u1)/2+.28,y+1.04,y+1.10,-.085,.085,'#2a3035','',0)}}
        for(let i=0;i<=n;i++){const u=i*p,y=gy(u);K.box('wood',u-.06,u+.06,y-.35,y+h+.07,-.085,.085,'#171a1d','d',0)}}
      else{const ps=L>5?[0,L/2,L]:[0,L],leaves=L>5?[[.08,L/2-.06],[L/2+.06,L-.08]]:[[.08,L/2-.03],[L/2+.03,L-.08]];
        for(const u of ps){const y=gy(u);K.box('iron',u-.07,u+.07,y-.35,y+h+.12,-.075,.075,'#1b2024','d',0)}
        for(const[u0,u1]of leaves){const y=Math.min(gy(u0),gy(u1)),yt=Math.max(gy(u0),gy(u1))+h;
          K.box('iron',u0,u1,y+.12,y+.98,-.025,.025,'#20262b','d',0);
          for(const r of[y+.12,y+.96,yt-.08])K.box('iron',u0,u1,r,r+.07,-.045,.045,'#171c20','',0);
          for(const u of[u0,u1-.06])K.box('iron',u,u+.06,y+.12,yt,-.045,.045,'#171c20','',0);
          for(let u=u0+.18;u<u1-.12;u+=.18)K.box('iron',u-.014,u+.014,y+.98,yt-.06,-.018,.018,'#1b2024','',0)}
        const ym=gy(L/2);K.box('iron',L/2-.24,L/2+.24,ym+1.04,ym+1.10,-.065,.065,'#2a3035','',0)}})}});
  const out=K.build(M,scene);for(const m of out)m.userData.zone='city';return out}
export async function buildCity({R,scene,cam,load,url,cfg,low,G0,district,U,light,lamps=[],progress=()=>{},cap=false,only=''}){
  const on=k=>!only||only.split(',').includes(k);reseed(4242);resetFigures();
  const gr=makeGrime(4096,low?3072:4096),K=new Kit(gr),S=new Signs(4608);if(PHONE)K.cut=cell;const E=[],LP=[];LP.solid=[];K.lights=[];K.lit.add('basic');K.lit.add('goods');
  progress(.1,'Building The Headrow');if(on('north'))buildNorth(K,S,E,LP);await tick();reseed(777);if(on('south'))buildSouth(K,S,E,LP);await tick();reseed(99);if(on('furniture'))buildFurniture(K,S,E,LP);K.seal();await tick();
  progress(.45,'Laying tarmac');const M=district('city',gr,S.tex());sweep();const st=stretch(K.build(M,scene),cell);for(const m of st)m.userData.zone='city';
  const gd=buildGround({G0,low});for(const m of gd.meshes)scene.add(m);G0.render.hide=gd.meshes;gd.extraMats?.forEach((m,i)=>M['under'+i]=m);
  // the page keeps drawing while this loads, so nothing half-made is shown
  const early=[...st,...gd.meshes];for(const m of early)m.visible=false;await tick();
  for(const p of LP)lamps.push({p:p.p,color:p.c,I:p.I});
  progress(.6,'Lighting The Headrow');const lit=await applyBake({R,scene,meshes:st,groundMaterials:gd.materials,materials:{city:M},U,url,set:'city',dir:'bake-city'});if(PHONE){tighten(st);await tick()}
  const bars=buildBarriers(M,scene);if(PHONE)tighten(bars);if(PHONE)empty();for(const m of bars){m.visible=false;st.push(m);early.push(m)}
  M.sign.color.setScalar(NEON);const rain=cityRain(U,low);rain.visible=false;scene.add(rain);
  const solids=LP.solid,ctx={T,scene,R,cam,load,url,cfg,low,light:lit.baked?lit:light,applySH,terrain,U,solids};
  progress(.75,'Bringing in the traffic');const traffic=makeTraffic&&on('traffic')?await makeTraffic(ctx):null;ctx.traffic=traffic;
  progress(.85,'Finishing the street');const car=loadPorsche&&on('car')?await loadPorsche(ctx):null;ctx.car=car;
  const statics=[...st,...gd.meshes];for(const m of statics){m.updateMatrixWorld();if(!(PHONE&&m.geometry.boundingSphere))m.geometry.computeBoundingSphere()}
  for(const m of st)markFine(m);for(const m of st)if(/^(decal|gilt|chrome|photo|leaf|fab|floor|floorfix|gloss)$/.test(m.name))m.layers.set(1);
  sweep();for(const m of early)m.visible=true;rain.visible=true;
  progress(1,'Ready');
  // the local ground as a plane, for the mirror and the haze
  const plane={n:new T.Vector3(),o:new T.Vector3()},v=new T.Vector3();const planeAt=(x,n)=>{const h=terrain.heightAt,e=5,y=h(x,n),a=(h(x+e,n)-h(x-e,n))/2/e,b=(h(x,n+e)-h(x,n-e))/2/e;plane.n.set(-a,1,b).normalize();plane.o.set(x,y-.07,-n);U.uGP.value.set(y-a*x-b*n,a,b,0);return plane};
  return{M,K,static:st,ground:gd,lamps:LP,spots:K.lights,solids,traffic,car,light:lit,rain,ctx,makeDrive,tri:tri(st)+gd.meshes.reduce((s,m)=>s+m.geometry.attributes.position.count/3,0),planeAt,tier:gd.tier,
    // the mirror looks ahead of the viewer, where reflections are seen
    plane(){cam.getWorldDirection(v);const k=8/Math.max(.35,Math.hypot(v.x,v.z));return planeAt(cam.position.x+v.x*k,-cam.position.z-v.z*k)}}}
