import * as T from 'three';
import assert from 'node:assert/strict';
import {load} from '../traffic/load.mjs';
const {makeDrive,readInput}=await load("export * from './src/city/drive.js'");
const terrain={wetAt:()=>.35,BOUNDS:{x0:-500,x1:500,n0:-1600,n1:600},groundAt:(x,n)=>({road:true,y:0})};
function rig(opts={}){
 const root=new T.Group(),wheels={};
 for(const k of ['fl','fr','rl','rr']){
  const h=wheels[k]=new T.Group();root.add(h);h.position.set(k[1]==='l'?.79:-.79,.35,k[0]==='f'?1.225:-1.225);
 }
 const d=makeDrive({T,terrain,car:{root,wheels},...opts});d.enter();return Object.assign(d,{root,wheels});
}
let t=0;
const tick=(d,input,n=1)=>{for(let i=0;i<n;i++)d.update(t+=1/120,1/120,input)};
const gas={throttle:1},stop={brake:1};
const d=rig(),s=d.state;
function until(v){let i=0;while(s.kmh<v&&i++<1500)tick(d,gas);return i/120}
const sprint=until(100);d.reset();until(50*1.609344);let z=s.p.z;
for(let i=0;i<500&&s.speed>.001;i++)tick(d,stop);
const distance=s.p.z-z;
tick(d,stop,110);assert(s.gear===-1&&s.v.z<0);
d.reset();let x0=Infinity,x1=-Infinity;
for(let i=0;i<2100;i++){
 tick(d,{steer:1,throttle:s.speed<2?.1:0});
 if(i>300){const x=s.p.x+1.225*Math.sin(s.yaw)-.91*Math.cos(s.yaw);x0=Math.min(x0,x);x1=Math.max(x1,x)}
}
console.log({sprint,distance,circle:x1-x0});
const kerb=rig({terrain:{...terrain,groundAt:(x,n)=>({y:n<-6?.11:0,road:n>=-6})}});
let travel=0;
for(let i=0;i<240;i++){tick(kerb,gas);travel=Math.max(travel,kerb.wheels.fl.position.y-.35)}
console.log({travel,lift:kerb.root.position.y});assert(travel>.05&&Math.abs(kerb.root.position.y-.11)<.015);
d.reset();d.people=[{p:new T.Vector3(0,0,40)}];tick(d,gas,800);assert(s.p.z<37&&s.speed===0);
tick(d,stop,160);assert(s.v.z<0);
const wall=(a,b,c,e)=>({poly:[[a,-b],[c,-b],[c,-e],[a,-e]]});
const fast=rig({solids:[wall(-50,425,50,425.02)]});let top=0;
for(let i=0;i<2200;i++){tick(fast,gas);top=Math.max(top,fast.state.kmh);assert(fast.state.p.z<422.72)}
console.log({top});assert(top>=200);
let seed=65;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const solids=[];
for(let i=0;i<80;i++){
 const x=rnd()*160-80,z=rnd()*160-80;if(Math.abs(x)<7)continue;
 solids.push(i%2?wall(x,z,x+3,z+3):{x,z,r:.2+rnd()});
}
// The central lane stays clear of buildings. A moving car shuttles
// through it. Independent SAT checks catch edge crossings as well as corners.
const van={id:1,x:0,z:20,yaw:0,v:0,len:5,wid:2,mass:1850};
const people=[{p:new T.Vector3(3,0,18)},{p:new T.Vector3(-3,0,-19)}];
const r=rig({solids,people,traffic:{cars:()=>[van]},terrain:{...terrain,
 groundAt:x=>({y:Math.abs(x)>5.5?.11:0,road:Math.abs(x)<=5.5}),
 BOUNDS:{x0:-85,x1:85,n0:-85,n1:85}}});
function clear(p,c,s,x,z,w,l){
 const dx=x-p.x,dz=z-p.z;
 return Math.abs(dx)>=w+.94*Math.abs(c)+2.29*Math.abs(s)-.0001||
  Math.abs(dz)>=l+.94*Math.abs(s)+2.29*Math.abs(c)-.0001||
  Math.abs(dx*c-dz*s)>=.94+w*Math.abs(c)+l*Math.abs(s)-.0001||
  Math.abs(dx*s+dz*c)>=2.29+w*Math.abs(s)+l*Math.abs(c)-.0001;
}
let escapeUntil=0,input,still=0,longest=0,hits=0,kerbs=0,vehicleHits=0;
for(let i=0;i<72000;i++){
 if(i%120===0&&i>=escapeUntil){
  const escape=still>120,reverse=escape?r.state.gear>0:rnd()<.27;
  if(escape)escapeUntil=i+240;
  input={throttle:reverse?0:escape?1:rnd(),brake:reverse?1:0,steer:rnd()*2-1,handbrake:!escape&&rnd()<.05};
 }
 van.z=20*Math.cos(i/360);van.v=-20/3*Math.sin(i/360);
 tick(r,input);const {p,yaw,speed}=r.state;
 assert(Number.isFinite(p.x+p.y+p.z+yaw+speed));
 const c=Math.cos(yaw),s=Math.sin(yaw);
 for(const e of r.state.events){
  if(e.type==='hit'){hits++;if(e.with==='car')vehicleHits++}
  if(e.type==='kerb')kerbs++;
 }
 still=speed<.2?still+1:0;longest=Math.max(longest,still);
 assert(clear(p,c,s,van.x,van.z,1,2.5));
 for(const {p:q} of people)assert(clear(p,c,s,q.x,q.z,0,0));
 for(const o of solids)if(o.poly){
  const [x,n]=o.poly[0];assert(clear(p,c,s,x+1.5,1.5-n,1.5,1.5));
 }
 for(const a of [-.939,.939])for(const b of [-2.289,2.289]){
  const x=p.x+a*c+b*s,z=p.z-a*s+b*c;assert(Math.max(Math.abs(x),Math.abs(z))<=85);

 }
 for(const o of solids)if(o.r){
  const x=o.x-p.x,z=o.z-p.z;
  assert(Math.hypot(Math.max(0,Math.abs(x*c-z*s)-.94),Math.max(0,Math.abs(x*s+z*c)-2.29))>=o.r-.001)
 }
}

assert(readInput({keys:{w:1,a:1,g:1}}).steer===1);
assert(sprint>=3.6&&sprint<=4.2&&distance>28&&distance<32&&x1-x0>10.5&&x1-x0<11.5);
console.log('600 simulated seconds OK',{hits,kerbs,vehicleHits,longest:longest/120});
assert(hits>0&&kerbs>0&&vehicleHits>0&&longest<120*6);
const parked=rig({solids:[wall(-3,-5,-1.1,15)],traffic:{cars:()=>[{x:0,z:13,yaw:0,len:4,wid:2}]}});
tick(parked,gas,420);
assert(parked.state.p.z<8.72);
const out=parked.exit();assert(out&&out.p.x>1&&parked.near(out.p)&&!parked.active);
const pad=readInput({gamepad:{axes:[1],buttons:Array.from({length:8},(_,i)=>({value:i===7?.65:0}))}});
assert(pad.steer===-1&&pad.throttle===.65);
assert(readInput({touch:{steer:-.5,brake:1}}).steer===-.5);

function trajectory(fps){
 const d=rig();
 for(let i=0;i<4*fps;i++)d.update(i/fps,1/fps,i<2*fps?gas:i<3*fps?{handbrake:true,steer:1}:gas);
 return d.state;
}
const ref=trajectory(120);
for(const fps of [30,60,144]){
 const q=trajectory(fps);
 assert(q.p.distanceTo(ref.p)<1e-6&&Math.abs(q.yaw-ref.yaw)<1e-6);
}
function patch(wet){
 const d=rig({terrain:{...terrain,wetAt:()=>wet}}),s=d.state;
 let i=0;while(s.kmh<100&&i++<900)tick(d,gas);
 d.reset();for(let j=0;j<900&&s.mph<50;j++)tick(d,gas);
 assert(s.mph>=50);const z=s.p.z;
 for(let j=0;j<600&&s.speed>.001;j++)tick(d,stop);
 assert(s.speed<.001);
 return {sprint:i/120,braking:s.p.z-z};
}
const dry=patch(0),pool=patch(1);
console.log({dry,pool});
assert(dry.sprint<3.4&&dry.sprint<sprint&&pool.braking>distance&&distance>dry.braking);

function steady(speed){
 const d=rig(),s=d.state;
 for(let i=0;i<900&&s.speed<speed;i++)tick(d,gas);
 for(let i=0;i<480;i++)tick(d,{steer:.52,throttle:Math.max(0,Math.min(.5,(speed-s.speed)*.5+.07))});
 assert(Math.abs(s.speed-speed)<.5);
 return s.rate/(s.u*Math.tan(s.steer)/2.45);
}
const slow=steady(7),fastGain=steady(20);
console.log({slow,fastGain});assert(slow>.98&&fastGain<.92&&fastGain>.7);
for(const mph of [25,30,40]){
 const d=rig(),s=d.state;
 for(let j=0;j<700&&s.mph<mph;j++)tick(d,gas);
 let peak=0,span=0;
 for(let i=0;i<240;i++){
  tick(d,{handbrake:i<130,steer:i<142?1:0});
  peak=Math.max(peak,Math.abs(s.drift));
  if(i<142)span=Math.max(span,s.p.x+2.29*Math.abs(Math.sin(s.yaw))+.94*Math.abs(Math.cos(s.yaw)));
 }
 console.log({mph,turn:s.yaw*180/Math.PI,span,peak,drift:s.drift});
 assert(span<5.5&&s.yaw>1.33&&s.yaw<1.8&&peak>.45&&Math.abs(s.drift)<.04&&Math.abs(s.rate)<.05);
}
const drift=rig();
tick(drift,gas,210);
let sustained=0,best=0;
for(let i=0;i<360;i++){
 tick(drift,{throttle:1,steer:1});
 const s=drift.state;
 sustained=s.drift<-.12&&s.rate>.1&&s.speed>10?sustained+1:0;
 best=Math.max(best,sustained);
}
console.log('power slide seconds',best/120);assert(best>120);
tick(drift,{},180);assert(Math.abs(drift.state.drift)<.04);

const car={x:0,z:22,v:0,id:7,mass:1500};
let impulse;
const rearEnd=rig({traffic:{cars:()=>[car],shove(id,q){assert.equal(id,7);impulse=q}}});
for(let i=0;i<500&&!impulse;i++)tick(rearEnd,gas);
assert(impulse&&impulse.jn< -8000&&rearEnd.state.speed>5);
const corner=rig({solids:[{x:.75,z:23,r:.4}]});
let yawKick=0;
for(let i=0;i<400;i++){tick(corner,gas);yawKick=Math.max(yawKick,Math.abs(corner.state.rate))}
assert(yawKick>1);
console.log('traffic, exit, input, collision and fixed-step checks passed');
// Step off an upstand and back onto the carriageway.
const drop=rig({terrain:{...terrain,groundAt:(x,n)=>({y:n>-35?.11:0,road:n<=-35})}});
const seen=new Set();
for(let i=0;i<480;i++){
 tick(drop,gas);for(const e of drop.state.events)seen.add(e.type);
}
assert(seen.has('kerb')&&seen.has('land')&&seen.has('shift'));
tick(drop,{horn:true});assert(drop.state.events.some(e=>e.type==='horn'));
tick(drop,{horn:true});assert(!drop.state.events.some(e=>e.type==='horn'));

const hill=rig({terrain:{...terrain,normalAt:()=>[0,.995,-.1]}});
tick(hill,{},600);assert.equal(hill.state.speed,0);
tick(hill,{throttle:.1},120);assert(hill.state.u>0);
tick(hill,stop,360);assert(hill.state.u<0);

// Somebody entering the stopping distance, in either direction.
for(const dir of [1,-1]){
 const d=rig(),s=d.state,pedal=dir>0?gas:stop;
 tick(d,pedal,260);
 const q=s.p.clone();q.z+=dir*5;
 d.people=[{p:q}];
 for(let i=0;i<180;i++){
  tick(d,pedal);assert((q.z-s.p.z)*dir>=2.73);
 }
 assert.equal(s.speed,0);
}
const actual=await load("export * from './src/city/terrain.js'");
const cars=Array.from({length:16},(_,i)=>({id:i,x:-210+i*20,z:-90,yaw:1.4}));
const bench=rig({terrain:actual,traffic:{cars:()=>cars},solids});
const start=new T.Vector3(-105,0,-141.3);
for(const fps of [60,30]){
 const begin=performance.now();
 for(let i=0;i<3000;i++){
  if(!(i%(fps*3)))bench.reset(start,1.4);
  bench.update(i/fps,1/fps,gas);
 }
 console.log(fps,'fps, real terrain, ms/update',((performance.now()-begin)/3000).toFixed(3));
}
