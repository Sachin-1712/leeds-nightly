// The Headrow district: builds it, lights it, and hands moving things to the page. Loaded on demand. OWNER: lead
import * as T from 'three';
import {resetFigures} from '../parts.js';import {Kit,makeGrime,reseed,stretch,tri} from '../kit.js';import {Signs} from '../tex.js';import {applyBake,applySH} from '../lightmap.js';
import * as terrain from './terrain.js';import {buildGround,mine} from './ground.js';import {cityRain} from './rain.js';
import {buildNorth} from './north.js';import {buildSouth} from './south.js';import {buildFurniture} from './furniture.js';
import {makeTraffic} from './traffic.js';import {loadPorsche} from './porsche.js';import {makeDrive} from './drive.js';
export {terrain,mine};export * as drive from './drive.js';export * as walkers from './walkers.js';export * as cine from './cine.js';
const tick=()=>new Promise(r=>setTimeout(r,0));
// blocks of the district for frustum culling: about 50 m along The Headrow, split north and south of its middle
const cell=(x,n)=>Math.floor((x+270)/52)*2+(n>124.3-(x+33.8)*.174?1:0);
export async function buildCity({R,scene,cam,load,url,cfg,low,G0,district,U,light,lamps=[],progress=()=>{},cap=false,only=''}){
  const on=k=>!only||only.split(',').includes(k);reseed(4242);resetFigures();
  const gr=makeGrime(4096,low?3072:4096),K=new Kit(gr),S=new Signs(4608),E=[],LP=[];LP.solid=[];K.lights=[];K.lit.add('basic');K.lit.add('goods');
  progress(.1,'Building The Headrow');if(on('north'))buildNorth(K,S,E,LP);await tick();reseed(777);if(on('south'))buildSouth(K,S,E,LP);await tick();reseed(99);if(on('furniture'))buildFurniture(K,S,E,LP);await tick();
  progress(.45,'Laying tarmac');const M=district('city',gr,S.tex()),st=stretch(K.build(M,scene),cell);for(const m of st)m.userData.zone='city';
  const gd=buildGround({G0,low});for(const m of gd.meshes)scene.add(m);G0.render.hide=gd.meshes;
  // the page keeps drawing while this loads, so nothing half-made is shown
  const early=[...st,...gd.meshes];for(const m of early)m.visible=false;await tick();
  for(const p of LP)lamps.push({p:p.p,color:p.c,I:p.I});
  progress(.6,'Lighting The Headrow');const lit=await applyBake({R,scene,meshes:st,groundMaterials:gd.materials,materials:{city:M},U,url,set:'city',dir:'bake-city'});
  const rain=cityRain(U,low);rain.visible=false;scene.add(rain);
  const solids=LP.solid,ctx={T,scene,R,cam,load,url,cfg,low,light:lit.baked?lit:light,applySH,terrain,U,solids};
  progress(.75,'Bringing in the traffic');const traffic=makeTraffic&&on('traffic')?await makeTraffic(ctx):null;ctx.traffic=traffic;
  progress(.85,'Fetching the car');const car=loadPorsche&&on('car')?await loadPorsche(ctx):null;ctx.car=car;
  const statics=[...st,...gd.meshes];for(const m of statics){m.updateMatrixWorld();m.geometry.computeBoundingSphere()}
  for(const m of st)if(/^(decal|gilt|chrome|photo|leaf|fab|floor|floorfix|gloss)$/.test(m.name))m.layers.set(1);
  for(const m of early)m.visible=true;rain.visible=true;
  progress(1,'Ready');
  // the local ground as a plane, for the mirror and the haze
  const plane={n:new T.Vector3(),o:new T.Vector3()},v=new T.Vector3();const planeAt=(x,n)=>{const h=terrain.heightAt,e=5,y=h(x,n),a=(h(x+e,n)-h(x-e,n))/2/e,b=(h(x,n+e)-h(x,n-e))/2/e;plane.n.set(-a,1,b).normalize();plane.o.set(x,y-.07,-n);U.uGP.value.set(y-a*x-b*n,a,b,0);return plane};
  return{M,K,static:st,ground:gd,lamps:LP,spots:K.lights,solids,traffic,car,light:lit,rain,ctx,makeDrive,tri:tri(st)+gd.meshes.reduce((s,m)=>s+m.geometry.attributes.position.count/3,0),planeAt,tier:gd.tier,
    // the mirror looks ahead of the viewer, where reflections are seen
    plane(){cam.getWorldDirection(v);const k=8/Math.max(.35,Math.hypot(v.x,v.z));return planeAt(cam.position.x+v.x*k,-cam.position.z-v.z*k)}}}
