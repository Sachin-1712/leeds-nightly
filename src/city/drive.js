import {chassis} from './physics.js';
import {makeCarSound} from './carsound.js';
import {Vector3} from 'three';
import {beamUniforms} from './beam.js';
import {instruments,drawMap} from './carhud.js';import {spray} from './carfx.js';import {makeCamera} from './chasecam.js';
const {sin,cos,abs,min,max,sign,atan,tan,hypot,PI,exp}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
const H=1/120,L=2.29,W=.94,wb=2.45,ratios=[3.99,4.89,3.17,2.15,1.56,1.18,.94,.76,.61];
export function readInput({keys={},gamepad:g,touch:u={}}={}){
 const key=(k,a)=>!!(keys[k]||keys[a]||keys['Key'+k.toUpperCase()]||keys.has?.(k));
 const b=i=>g?.buttons?.[i]?.value||+!!g?.buttons?.[i]?.pressed;
 const x=g?.axes?.[0]||0,stick=sign(x)*clamp((abs(x)-.12)/.88)**1.45;
 return {throttle:max(+key('w','arrowup'),b(7),u.throttle||0),brake:max(+key('s','arrowdown'),b(6),u.brake||0),
 steer:clamp(+key('a','arrowleft')-key('d','arrowright')-stick+(u.steer||0),-1,1),
 handbrake:!!(key(' ','Space')||b(0)||u.handbrake),horn:!!(key('g')||b(5)||u.horn),
 lookBack:!!(key('b')||b(1)||u.lookBack),lights:key('l')||!!u.lights,view:!!(key('c')||b(3)||u.view),
 shiftUp:key(']')||!!b(12),shiftDown:key('[')||!!b(13),reset:key('r')||!!u.reset};
}
// Obstacles compiled once into world XZ. Edge SAT also handles concave footprints.
function wall({poly,x,z,r}){
 if(!poly)return {x,z,r};
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 const edges=[];
 for(let i=0;i<poly.length;i++){
  const [a,n]=poly[i],[b,m]=poly[(i+1)%poly.length],dx=b-a,dz=n-m,d=hypot(dx,dz);
  x0=min(x0,a);x1=max(x1,a);z0=min(z0,-n);z1=max(z1,-n);
  if(d)edges.push([a,-n,b,-m,-dz/d,dx/d]);
 }
 return {edges,x0,x1,z0,z1};
}
// Refit the same four edges for each traffic slot. Keep the traffic
// snapshot immutable; accumulate its velocity response for this frame.
function vehicle(o,car){
 const {x,z,yaw=0,len=4.5,wid=1.9,v=0}=car,s=sin(yaw),c=cos(yaw);
 const w=wid*.5,l=len*.5,ex=abs(c)*w+abs(s)*l,ez=abs(c)*l+abs(s)*w;
 o.x0=x-ex;o.x1=x+ex;o.z0=z-ez;o.z1=z+ez;
 o.car=car;o.vx=s*v;o.vz=c*v;
 for(let i=0;i<4;i++){
  const e=o.edges[i],u=i===0||i===3?-w:w,b=i<2?-l:l;
  e[0]=x+u*c+b*s;e[1]=z-u*s+b*c;
  e[4]=i%2?c:s;e[5]=i%2?-s:c;
 }
 for(let i=0;i<4;i++){
  const e=o.edges[i],next=o.edges[(i+1)%4];e[2]=next[0];e[3]=next[1];
 }
}
function contains(o,x,z,r){
 if(!o.edges)return hypot(x-o.x,z-o.z)<o.r+r;
 if(x<o.x0-r||x>o.x1+r||z<o.z0-r||z>o.z1+r)return false;
 let inside=false;
 for(const [a,b,d,e] of o.edges){
  const u=d-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
  if(hypot(x-a-u*t,z-b-v*t)<r)return true;
  if((b>z)!=(e>z)&&x<a+(z-b)*u/v)inside=!inside;
 }
 return inside;
}
function axis(h,a,b,d,e,u,v,r){
 const l=a*u+b*v,t=d*u+e*v,lo=r-min(l,t),hi=r+max(l,t);
 if(lo<=0||hi<=0)return false;
 if(min(lo,hi)<h.depth){
  h.depth=min(lo,hi);const k=lo<hi?-1:1;h.nx=k*u;h.nz=k*v;
 }
 return true;
}
function contact(o,x,z,s,c,h){
 if(!o.edges){
  const a=(x-o.x)*c-(z-o.z)*s,b=(x-o.x)*s+(z-o.z)*c;
  if(abs(a)>W+o.r||abs(b)>L+o.r)return false;
  const u=a-clamp(a,-W,W),v=b-clamp(b,-L,L),d=hypot(u,v);
  if(d>=o.r)return false;
  if(d>0){h.depth=o.r-d;h.nx=(u*c+v*s)/d;h.nz=(v*c-u*s)/d}
  else if(W-abs(a)<L-abs(b)){h.depth=W+o.r-abs(a);h.nx=c*sign(a||1);h.nz=-s*sign(a||1)}
  else {h.depth=L+o.r-abs(b);h.nx=s*sign(b||1);h.nz=c*sign(b||1)}
  h.rx=o.x-x+h.nx*o.r;h.rz=o.z-z+h.nz*o.r;
  return true;
 }
 if(x<o.x0-2.5||x>o.x1+2.5||z<o.z0-2.5||z>o.z1+2.5)return false;
 let best=0,nx,nz,edge;
 for(const e of o.edges){
  const a=e[0]-x,b=e[1]-z,d=e[2]-x,f=e[3]-z,n=e[4],m=e[5];
  h.depth=Infinity;
  if(axis(h,a,b,d,f,n,m,W*abs(c*n-s*m)+L*abs(s*n+c*m))&&
     axis(h,a,b,d,f,c,-s,W)&&axis(h,a,b,d,f,s,c,L)&&h.depth>best){
   best=h.depth;nx=h.nx;nz=h.nz;edge=e;
  }
 }
 if(!best)return false;
 h.depth=best;h.nx=nx;h.nz=nz;
 // A flush face acts through the middle of the overlapping interval.
 // At an angle the leading corner takes the impulse.
 const side=c*nx-s*nz,front=s*nx+c*nz;
 const a=(edge[0]-x)*nz-(edge[1]-z)*nx,b=(edge[2]-x)*nz-(edge[3]-z)*nx;
 const span=W*abs(front)+L*abs(side),radius=W*abs(side)+L*abs(front);
 const lo=max(-span,min(a,b)),hi=min(span,max(a,b));
 const t=min(abs(side),abs(front))<.05?(lo+hi)*.5:clamp(L*sign(front)*side-W*sign(side)*front,lo,hi);
 h.rx=-radius*nx+t*nz;h.rz=-radius*nz-t*nx;
 return true;
}
export function makeDrive(ctx){
 const {car,terrain,traffic,scene,T,ui,audio}=ctx,{root}=car,B=terrain.BOUNDS;
 const V=Vector3,home=root.position.clone(),heading=root.rotation.y,staticWalls=(ctx.solids||[]).map(wall);
 const state={p:new V(),v:new V(),threat,events:[],wheels:Array.from({length:4},()=>({}))},p=state.p,v=state.v,prev=new V(),touch={};
 // Event records last until the next update, just like the list itself.
 const records=Object.create(null);
 function event(type){
  const list=records[type]??=[],i=state.events.length,e=list[i]??={type};
  state.events.push(e);return e;
 }
 const model=chassis(state,terrain,event),a={};
 const dashboard=ui&&instruments(ui,touch,ctx),mist=scene&&spray(T,scene,ctx.low,ctx);
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let active=false,lights=true,view=0,acc,oldYaw,yaw,rate,u,w,ax,ay,steer,rear,gear,rpm,shift,hold,manual,spin;
 let pitch,roll,lift,dp,dr,dh,impact=0,last={},cars=[],moving=[],sound,indicator=0,blink=0;
 let dashTime=-1,doorTime=0,back=false;
 const lens=makeCamera({car,terrain,calm,ctx,blocked:(x,z,r)=>blocked(x,z,r)});
 const hubs=Object.entries(car.wheels||{}).map(([k,node])=>({tyre:state.wheels[['fl','fr','rl','rr'].indexOf(k)],node,x:node.position.x|| (k[1]==='l'?.79:-.79),z:node.position.z||(k[0]==='f'?1.225:-1.225),y:node.position.y,front:k[0]==='f'}));
 const api={state,touch,people:ctx.people||[],target:null,get active(){return active},get lights(){return lights},set lights(x){lights=!!x},get view(){return view},
  near(q){return !active&&hypot(q.x-p.x,q.z-p.z)<3.5&&abs((q.y??p.y)-p.y)<3&&!staticWalls.some(o=>[.25,.5,.75].some(k=>contains(o,mix(q.x,p.x,k),mix(q.z,p.z,k),.03)))},
  enter(){active=true;doorTime=.44;lens.reset(yaw);dashboard?.show(true);syncSound();sound?.door(true)},
  exit,reset,update,camera,nextView(){view=(view+1)%4;lens.reset(yaw)},
  minimap(canvas,target=api.target){drawMap(canvas,terrain,ctx.solids||[],cars,state,target)},
  // trailer: hold the car at a given place and speed. q = {x,n,yaw,v,a,steer,brake,lights,dist,snap}; null lets go
  puppet(q,t=0,dt=0){state.events.length=0;if(!q){if(api.held){api.held=false;active=false;reset()}return}api.held=true;active=true;p.set(q.x,0,-q.n);prev.copy(p);oldYaw=yaw=q.yaw;acc=rate=0;u=q.v;w=0;ax=q.a||0;ay=q.v*q.v*tan(q.steer||0)/wb;steer=q.steer||0;rear=0;spin=q.dist||0;lights=q.lights!==false;gear=1;impact=0;
   v.set(sin(yaw)*u,0,cos(yaw)*u);Object.assign(state,{speed:u,kmh:u*3.6,mph:u*2.236936,yaw,gear:q.gear||1,rpm:q.rpm||900,brake:q.brake||0,load:q.a>.3?.6:.1,grip:1,slip:0});indicator=q.ind||0;blink=t%.76;pose(t,q.snap?0:dt,!!q.snap)},
  dispose(){sound?.stop();dashboard?.remove();mist?.dispose();beamUniforms.cbOn.value.setScalar(0)}};
 function syncSound(){
  if(audio?.on&&audio.nodes?.out&&!sound)sound=makeCarSound(audio.nodes.out,ctx);
  if(!audio?.on&&sound){sound.stop();sound=null}
 }
 function reset(at=home,angle=heading){
  model.reset();state.events.length=0;
  p.copy(at);p.y=terrain.groundAt(p.x,-p.z).y;prev.copy(p);v.set(0,0,0);
  oldYaw=yaw=angle;state.shift=0;lens.reset(yaw);acc=rate=u=w=ax=ay=steer=rear=shift=hold=manual=spin=0;
  dp=dr=dh=pitch=roll=impact=indicator=blink=0;lift=p.y;gear=1;rpm=850;
  Object.assign(state,{yaw,gear,rpm,speed:0,kmh:0,mph:0,brake:0,grip:1,load:0,slip:0});
  model.surface(p,sin(yaw),cos(yaw),0);pose(0,0,true);
 }
 function blocked(x,z,r){
  return x<B.x0+r||x>B.x1-r||-z<B.n0+r||-z>B.n1-r||staticWalls.some(o=>contains(o,x,z,r))||moving.some(o=>contains(o,x,z,r));
 }
 function exit(){
  let best,cost=Infinity;
  for(let i=0;i<12;i++)for(const side of [-1,1])for(const j of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){
   const a=side*(1.42+i*.45),b=.16+j*.63,x=p.x+cos(yaw)*a+sin(yaw)*b,z=p.z-sin(yaw)*a+cos(yaw)*b;
   if(blocked(x,z,.39)||[.32,.56,.78].some(f=>staticWalls.some(o=>contains(o,mix(p.x,x,f),mix(p.z,z,f),.16)))||api.people.some(({p:q})=>hypot(q.x-x,q.z-z)<.65))continue;
   const g=terrain.groundAt(x,-z),score=i*.45+abs(j)*.42+(side>0?1.6:0)+(g.road?3:0);
   if(score<cost){best={p:new V(x,g.y,z),yaw:yaw+PI};cost=score}
  }
  if(!best)return null;
  active=false;doorTime=0;gear=1;shift=hold=0;u=w=rate=ax=ay=0;model.reset();model.surface(p,sin(yaw),cos(yaw),0);v.setScalar(0);prev.copy(p);oldYaw=yaw;
  Object.assign(state,{speed:0,kmh:0,mph:0,brake:0,load:0,gear});dashboard?.show(false);
  sound?.door(false);sound?.stop(.55);sound=null;pose(0,0);return best;
 }
 function threat(q){
  const dx=q.x-p.x,dz=q.z-p.z,a=abs(dx*cos(yaw)-dz*sin(yaw)),b=(dx*sin(yaw)+dz*cos(yaw))*(u<0?-1:1);
  return active?clamp((3.7-a)/2)*clamp((5+abs(u)*1.6-b)/max(2,abs(u)*1.2))*clamp((b+2)/2):0;
 }
 function change(g){if(g!==gear&&g>=-1&&g!==0&&g<=8){event('shift').up=g>gear;gear=g;shift=.115}}
 const shove={},contactPoint={},pool=[],obstacles=[staticWalls,moving];
 function push(depth,nx,nz,o,rx=0,rz=0){
  const car=o?.car,mass=car?.mass||1500,other=car&&traffic.shove?1595/mass:0;
  const dx=v.x+rate*rz-(o?.vx||0),dz=v.z-rate*rx-(o?.vz||0);
  const vn=dx*nx+dz*nz,vt=dx*nz-dz*nx;
  const arm=rz*nx-rx*nz,tangent=rz*nz+rx*nx;
  const j=max(0,-vn)*(vn< -2?1.08:1)/(1+other+arm*arm/1.53);
  const friction=clamp(-vt/(1+other+tangent*tangent/1.53),-.31*j,.31*j);
  const jx=j*nx+friction*nz,jz=j*nz-friction*nx;
  v.x+=jx;v.z+=jz;rate=clamp(rate+(arm*j+tangent*friction)/1.53,-3.2,3.2);
  const x=p.x+rx,z=p.z+rz;
  if(other&&j>.001){
   o.vx-=jx*other;o.vz-=jz*other;
   shove.x=x;shove.n=-z;shove.jx=-jx*1595;shove.jn=jz*1595;
   traffic.shove(car.id,shove);
  }
  const hit=vn< -1.1;
  if(hit||abs(vt)>1&&o&&o.scraped!==frame){
   if(o)o.scraped=frame;
   const e=event(hit?'hit':'scrape');
   e.x=x;e.y=p.y+.43;e.z=z;e.nx=nx;e.nz=nz;e.speed=hit?-vn:abs(vt);
   e.with=car?'car':o&&!o.edges?'post':'wall';e.id=car?.id;
   if(hit)impact=max(impact,clamp(-vn/12));
  }
  p.x+=nx*(depth+.0001);p.z+=nz*(depth+.0001);
 }
 let frame=0;
 function step(input){
  prev.copy(p);oldYaw=yaw;
  let {throttle=0,brake=0,handbrake=false}=input;
  const speed=abs(u),s=sin(yaw),c=cos(yaw);
  if(gear<0&&throttle&&u>-.15)change(1);
  if(gear>0&&brake&&!throttle&&speed<.08){hold+=H;if(hold>.38)change(-1)}else hold=0;
  if(gear<0){const pedal=throttle;throttle=brake;brake=pedal}
  const dir=sign(gear);
  let limit=Infinity;
  for(const {p:q} of api.people){
   const a=(q.x-p.x)*c-(q.z-p.z)*s,b=((q.x-p.x)*s+(q.z-p.z)*c)*dir;
   if(abs(a)<1.39&&b>0)limit=min(limit,max(0,b-L-.74));
  }
  const end=min((s*dir>0?B.x1-p.x:p.x-B.x0)/max(.001,abs(s)),(c*dir>0?-B.n0-p.z:p.z+B.n1)/max(.001,abs(c)))-2.7;
  const safe=Math.sqrt(max(0,min(22*limit,10*end)));
  if(speed>=safe){throttle=0;brake=1}
  const rev=speed*ratios[max(0,gear)]*3.39*30/(PI*.36);
  shift=max(0,shift-H);manual=max(0,manual-H);
  if(!shift&&gear>0&&!handbrake){
   if(rev>7250||(!manual&&rev>2950+4000*throttle&&rev*ratios[gear+1]/ratios[gear]>1800+2100*throttle))change(gear+1);
   else if(gear>1&&rev<(manual?1050:1450+2100*throttle))change(gear-1);
  }
  a.u=u;a.w=w;a.rate=rate;a.ax=ax;a.ay=ay;a.rpm=rpm;a.steer=steer;
  // auto hold: with no pedal pressed the car comes to rest instead of rolling down The Headrow
  const rest=!throttle&&!brake&&!handbrake&&speed<2.5?clamp((2.5-speed)*.3,.05,.4):0;
  model.step(a,input,throttle,brake||rest,gear,shift,s,c);
  u=a.u;w=a.w;rate=a.rate;ax=a.ax;ay=a.ay;rpm=a.rpm;steer=a.steer;rear=a.rear;
  if(u*dir>safe)u=dir*safe;
  yaw+=rate*H;
  const S=sin(yaw),C=cos(yaw);
  v.set(S*u+C*w,0,C*u-S*w);p.addScaledVector(v,H);
  // Resolve contacts at < 0.8 m per tick even at terminal speed.
  const ex=abs(S)*L+abs(C)*W,ez=abs(C)*L+abs(S)*W;
  let hit=false,touched=false;
  for(let i=0;i<10;i++){
   hit=false;
   for(const list of obstacles)for(const o of list){
    if(!contact(o,p.x,p.z,S,C,contactPoint))continue;
    const h=contactPoint;
    push(h.depth,h.nx,h.nz,o,h.rx,h.rz);hit=true;
   }
   if(p.x<B.x0+ex){push(B.x0+ex-p.x,1,0);hit=true}
   if(p.x>B.x1-ex){push(p.x-B.x1+ex,-1,0);hit=true}
   if(p.z<ez-B.n1){push(ez-B.n1-p.z,0,1);hit=true}
   if(p.z>-B.n0-ez){push(p.z+B.n0+ez,0,-1);hit=true}
   if(!hit)break;
   touched=true;
  }
  if(touched&&!hit&&v.lengthSq()<.0025&&p.distanceToSquared(prev)<1e-8){
   v.setScalar(0);rate=0;yaw=oldYaw;p.copy(prev);
  }
  if(hit){p.copy(prev);yaw=oldYaw;v.setScalar(0);rate=0}
  for(const {p:q} of api.people){
   const dx=q.x-p.x,dz=q.z-p.z;
   if(abs(dx*C-dz*S)<W+.44&&abs(dx*S+dz*C)<L+.44&&
      (abs((q.x-prev.x)*c-(q.z-prev.z)*s)>=W+.44||
       abs((q.x-prev.x)*s+(q.z-prev.z)*c)>=L+.44||
       hypot(dx,dz)<=hypot(q.x-prev.x,q.z-prev.z))){
    p.copy(prev);yaw=oldYaw;v.setScalar(0);rate=0;break;
   }
  }
  u=v.x*S+v.z*C;w=v.x*C-v.z*S;spin+=u*H;
  model.surface(p,sin(yaw),cos(yaw),hypot(u,w));
  state.speed=hypot(u,w);state.kmh=state.speed*3.6;state.mph=state.speed*2.236936;
  state.rpm=rpm;state.gear=gear;state.yaw=yaw;state.brake=handbrake?1:brake;state.load=throttle;state.shift=shift;
 }

 function pose(t,dt,snap=false){
  const f=max(0,acc/H),a=mix(oldYaw,yaw,f),s=sin(a),c=cos(a),q=root.position.lerpVectors(prev,p,f);
  state.u=u;state.w=w;state.ax=ax;state.ay=ay;state.rate=rate;state.steer=steer;
  state.throttle=state.load;state.drift=atan(w/max(1,abs(u)));
  if(api.held)model.surface(q,s,c,0);
  let y=0,front=0,side=0;
  for(const h of hubs){
   const g=api.held?terrain.groundAt(q.x+h.x*c+h.z*s,-q.z+h.x*s-h.z*c):h.tyre;
   if(!snap&&h.road!==undefined&&h.road!==g.road)impact=max(impact,clamp(abs(u)/9));
   h.road=g.road;h.ground=g.y;y+=g.y*.25;front+=g.y*sign(h.z)/(2*wb);side+=g.y*sign(h.x)/3.14;
  }
  if(!hubs.length)y=terrain.groundAt(q.x,-q.z).y;
  p.y=y;
  const px=-atan(front)-clamp(ax,-10,10)*.003,rz=atan(side)+(api.held?-ay:ay)*.004;
  if(snap){lift=y;pitch=px;roll=rz}
  for(let left=dt;left>0;left-=H){
   const h=min(H,left);
   dh+=((y-lift)*490-34*dh)*h;lift+=dh*h;
   dp+=((px-pitch)*230-23*dp)*h;pitch+=dp*h;
   dr+=((rz-roll)*260-24*dr)*h;roll+=dr*h;
  }
  q.y=lift;root.rotation.set(pitch,a,roll,'YXZ');
  for(const h of hubs){
   const wheel=h.node;
   wheel.position.y=(h.y+h.ground-lift-h.x*sin(roll)*cos(pitch)+h.z*sin(pitch))/(cos(roll)*cos(pitch));
   wheel.rotation.set(api.held?spin/h.y:h.tyre.angle,h.front?steer:rear,0,'YXZ');
  }
  if(car.steer)car.steer.rotation.z=steer*13;
  doorTime=max(0,doorTime-dt);
  if(car.doors?.r)car.doors.r.rotation.y=-.88*sin(PI*doorTime/.44)*clamp(1-state.speed/2);
  if(active&&(t-dashTime>=(view===2?(ctx.low?1/8:1/15):2)||t<dashTime)){car.dash?.({...state,mode:'D',time:t});dashTime=t}
  const flash=active&&indicator&&blink%.76<.37?clamp(blink%.76/.16):0;
  car.set?.({brake:state.brake>.05,reverse:active&&gear<0,head:active&&lights,tail:active&&lights,interior:active,indicatorL:indicator>0?flash:0,indicatorR:indicator<0?flash:0});
  root.updateMatrixWorld(true);
  const {cbPos:pos,cbDir:dir,cbOn:on}=beamUniforms;
  for(let i=0;i<2;i++){
   pos.value[i].set(i?.68:-.68,.64,2.06).applyMatrix4(root.matrixWorld);
   dir.value[i].set(i?.045:-.03,-.026,1).transformDirection(root.matrixWorld);
  }
  on.value.set(+(active&&lights),active?state.brake:0,0);
  mist?.update(t,active,state,hubs,root);
 }
 const buttons=['horn','reset','lights','view','shiftUp','shiftDown'],idle={};
 let current;
 const hit=k=>current[k]&&!last[k];
 function update(t,dt,input=idle){
  state.events.length=0;
  frame++;
  if(traffic?.cars)cars=traffic.cars(t);
  moving.length=cars.length;
  for(let i=0;i<cars.length;i++){
   const o=pool[i]??={edges:[[],[],[],[]]};
   vehicle(o,cars[i]);moving[i]=o;
  }
  if(!active)return;
  syncSound();
  current=input;
  if(hit('reset'))reset();
  if(hit('horn'))event('horn');
  if(hit('lights'))lights=!lights;
  if(hit('view'))api.nextView();
  if(gear>0&&(hit('shiftUp')||hit('shiftDown'))){manual=5;change(gear+(hit('shiftUp')?1:-1))}
  for(const k of buttons)last[k]=input[k];back=!!input.lookBack;
  dt=clamp(dt,0,.25);acc+=dt;
  while(acc+1e-12>=H){step(input);acc-=H}
  const turn=abs(steer)>.112&&state.speed<11?sign(steer):abs(steer)<.055?0:indicator;
  if(turn!==indicator)blink=0;indicator=turn;blink+=dt;
  pose(t,dt);dashboard?.update(state,dt);
  state.horn=!!input.horn;state.impact=impact;state.tick=!!indicator&&blink%.76<.37;
  sound?.update(state);impact=0;
 }
 function camera(dt,look,c=ctx.cam){lens.frame(dt,look,c,{state,view,back,ax,ay,rate})}
 reset();return api;
}
export {beamUniforms,beamGLSL} from './beam.js';
