import * as T from 'three';
import assert from 'node:assert/strict';
import {makeDrive,readInput} from '../../src/city/drive.js';
const terrain={BOUNDS:{x0:-500,x1:500,n0:-1600,n1:600},groundAt:(x,n)=>({road:true,y:0})};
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
const sprint=until(100);d.reset();until(50);let z=s.p.z;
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
 const x=rnd()*160-80,z=rnd()*160-80;if(Math.hypot(x,z)<8)continue;
 solids.push(i%2?wall(x,z,x+3,z+3):{x,z,r:.2+rnd()});
}
const r=rig({solids,terrain:{...terrain,BOUNDS:{x0:-85,x1:85,n0:-85,n1:85}}});
let input;
for(let i=0;i<72000;i++){
 if(i%120===0){const reverse=rnd()<.27;input={throttle:reverse?0:rnd(),brake:reverse?1:0,steer:rnd()*2-1,handbrake:rnd()<.05}}
 tick(r,input);const {p,yaw,speed}=r.state;
 assert(Number.isFinite(p.x+p.y+p.z+yaw+speed));
 const c=Math.cos(yaw),s=Math.sin(yaw);
 for(const a of [-.939,.939])for(const b of [-2.289,2.289]){
  const x=p.x+a*c+b*s,z=p.z-a*s+b*c;assert(Math.max(Math.abs(x),Math.abs(z))<=85);
  for(const o of solids)if(o.poly){
   const [l,n]=o.poly[0];assert(!(x>l&&x<l+3&&z>-n&&z<3-n));
  }
 }
 for(const o of solids)if(o.r){
  const x=o.x-p.x,z=o.z-p.z;
  assert(Math.hypot(Math.max(0,Math.abs(x*c-z*s)-.94),Math.max(0,Math.abs(x*s+z*c)-2.29))>=o.r-.001)
 }
}
assert(readInput({keys:{w:1,a:1,g:1}}).steer===1);
assert(sprint>=3.8&&sprint<=4.2&&distance>13&&distance<15&&x1-x0>10.5&&x1-x0<11.5);
console.log('600 simulated seconds OK');
const parked=rig({solids:[wall(-3,-5,-1.1,15)],traffic:{cars:()=>[{x:0,z:13,yaw:0,len:4,wid:2}]}});
tick(parked,gas,420);
assert(parked.state.p.z<8.72);
const out=parked.exit();assert(out&&out.p.x>1&&parked.near(out.p)&&!parked.active);
const pad=readInput({gamepad:{axes:[1],buttons:Array.from({length:8},(_,i)=>({value:i===7?.65:0}))}});
assert(pad.steer===-1&&pad.throttle===.65);
assert(readInput({touch:{steer:-.5,brake:1}}).steer===-.5);
const a=rig(),b=rig();
for(let i=0;i<360;i++)a.update(i/120,1/120,{throttle:.58,steer:.27});
for(let i=0;i<90;i++)b.update(i/30,1/30,{throttle:.58,steer:.27});
assert(a.state.p.distanceTo(b.state.p)<.001);
console.log('traffic, exit, input and fixed-step checks passed');
