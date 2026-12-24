import {makeCarSound} from './carsound.js';
import {Vector3} from 'three';
import {beamUniforms} from './beam.js';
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
function vehicle({x,z,yaw=0,len=4.5,wid=1.9}){
 const s=sin(yaw),c=cos(yaw);
 return wall({poly:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*i*wid/2+s*j*len/2,-z+s*i*wid/2-c*j*len/2])});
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
function contact(o,x,z,s,c){
 if(!o.edges){
  const a=(x-o.x)*c-(z-o.z)*s,b=(x-o.x)*s+(z-o.z)*c;
  if(abs(a)>W+o.r||abs(b)>L+o.r)return;
  const u=a-clamp(a,-W,W),v=b-clamp(b,-L,L),d=hypot(u,v);
  if(d>0)return d<o.r?[o.r-d,(u*c+v*s)/d,(v*c-u*s)/d]:null;
  return W-abs(a)<L-abs(b)?[W+o.r-abs(a),c*sign(a||1),-s*sign(a||1)]:[L+o.r-abs(b),s*sign(b||1),c*sign(b||1)];
 }
 if(x<o.x0-2.5||x>o.x1+2.5||z<o.z0-2.5||z>o.z1+2.5)return;
 let best;
 for(const [a,b,d,e,n,m] of o.edges){
  let depth=Infinity,nx,nz;
  function axis(u,v,r){
   const l=(a-x)*u+(b-z)*v,h=(d-x)*u+(e-z)*v,lo=r-min(l,h),hi=r+max(l,h);
   if(min(lo,hi)<depth){depth=min(lo,hi);const k=lo<hi?-1:1;nx=k*u;nz=k*v}
   return depth>0;
  }
  if(axis(n,m,W*abs(c*n-s*m)+L*abs(s*n+c*m))&&axis(c,-s,W)&&axis(s,c,L)&&(!best||depth>best[0]))best=[depth,nx,nz];
 }
 return best;
}
export function makeDrive(ctx){
 const {car,terrain,traffic,scene,T,ui,audio}=ctx,{root}=car,B=terrain.BOUNDS;
 const V=Vector3,home=root.position.clone(),heading=root.rotation.y,staticWalls=(ctx.solids||[]).map(wall);
 const state={p:new V(),v:new V(),threat},p=state.p,v=state.v,prev=new V(),touch={};
 const dashboard=ui&&instruments(ui,touch),mist=scene&&spray(T,scene,ctx.low);
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let active=false,lights=true,view=0,acc,oldYaw,yaw,rate,u,w,ax,ay,steer,rear,gear,rpm,shift,hold,manual,spin;
 let pitch,roll,lift,dp,dr,dh,impact=0,last={},cars=[],moving=[],sound,indicator=0,blink=0;
 let lookTime=0,dashTime=-1,doorTime=0,az=0,elev=0,idle=0,arm=0,back=false,follow=0;
 const hubs=Object.entries(car.wheels||{}).map(([k,node])=>({node,x:node.position.x|| (k[1]==='l'?.79:-.79),z:node.position.z||(k[0]==='f'?1.225:-1.225),y:node.position.y,front:k[0]==='f'}));
 const api={state,touch,people:ctx.people||[],target:null,get active(){return active},get lights(){return lights},set lights(x){lights=!!x},get view(){return view},
  near(q){return !active&&hypot(q.x-p.x,q.z-p.z)<3.5&&abs((q.y??p.y)-p.y)<3&&!staticWalls.some(o=>[.25,.5,.75].some(k=>contains(o,mix(q.x,p.x,k),mix(q.z,p.z,k),.03)))},
  enter(){active=true;doorTime=.44;idle=az=elev=arm=0;follow=yaw;dashboard?.show(true);syncSound();sound?.door(true)},
  exit,reset,update,camera,nextView(){view=(view+1)%4;arm=idle=az=elev=0;follow=yaw},
  minimap(canvas,target=api.target){drawMap(canvas,terrain,ctx.solids||[],cars,state,target)},
  // trailer: hold the car at a given place and speed. q = {x,n,yaw,v,a,steer,brake,lights,dist,snap}; null lets go
  puppet(q,t=0,dt=0){if(!q){if(api.held){api.held=false;active=false;reset()}return}api.held=true;active=true;p.set(q.x,0,-q.n);prev.copy(p);oldYaw=yaw=q.yaw;acc=0;u=q.v;w=0;ax=q.a||0;ay=q.v*q.v*tan(q.steer||0)/wb;steer=q.steer||0;rear=0;spin=q.dist||0;lights=q.lights!==false;gear=1;impact=0;
   v.set(sin(yaw)*u,0,cos(yaw)*u);Object.assign(state,{speed:u,kmh:u*3.6,mph:u*2.236936,yaw,gear:q.gear||1,rpm:q.rpm||900,brake:q.brake||0,load:q.a>.3?.6:.1,grip:1,slip:0});indicator=q.ind||0;blink=t%.76;pose(t,q.snap?0:dt,!!q.snap)},
  dispose(){sound?.stop();dashboard?.remove();mist?.dispose();beamUniforms.cbOn.value.setScalar(0)}};
 function syncSound(){
  if(audio?.on&&audio.nodes?.out&&!sound)sound=makeCarSound(audio.nodes.out);
  if(!audio?.on&&sound){sound.stop();sound=null}
 }
 function reset(at=home,angle=heading){
  p.copy(at);p.y=terrain.groundAt(p.x,-p.z).y;prev.copy(p);v.set(0,0,0);
  follow=oldYaw=yaw=angle;acc=rate=u=w=ax=ay=steer=rear=shift=hold=manual=spin=0;
  dp=dr=dh=pitch=roll=arm=idle=az=elev=impact=indicator=blink=0;lift=p.y;gear=1;rpm=850;
  Object.assign(state,{yaw,gear,rpm,speed:0,kmh:0,mph:0,brake:0,grip:1,load:0,slip:0});
  pose(0,0,true);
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
  active=false;doorTime=0;gear=1;shift=hold=0;u=w=rate=0;v.setScalar(0);prev.copy(p);oldYaw=yaw;
  Object.assign(state,{speed:0,kmh:0,mph:0,brake:0,load:0,gear});dashboard?.show(false);
  sound?.door(false);sound?.stop(.55);sound=null;pose(0,0);return best;
 }
 function threat(q){
  const dx=q.x-p.x,dz=q.z-p.z,a=abs(dx*cos(yaw)-dz*sin(yaw)),b=(dx*sin(yaw)+dz*cos(yaw))*(u<0?-1:1);
  return active?clamp((3.7-a)/2)*clamp((5+abs(u)*1.6-b)/max(2,abs(u)*1.2))*clamp((b+2)/2):0;
 }
 function change(g){if(g!==gear&&g>=-1&&g!==0&&g<=8){gear=g;shift=.115}}
 function step(input){
  prev.copy(p);oldYaw=yaw;
  let {throttle=0,brake=0,handbrake=false}=input;
  const speed=abs(u),s=sin(yaw),c=cos(yaw);
  if(gear<0&&throttle&&u>-.15)change(1);
  if(gear>0&&brake&&!throttle&&speed<.08){hold+=H;if(hold>.38)change(-1)}else hold=0;
  if(gear<0)[throttle,brake]=[brake,throttle];
  const dir=sign(gear);
  let limit=Infinity;
  for(const {p:q} of api.people){
   const a=(q.x-p.x)*c-(q.z-p.z)*s,b=((q.x-p.x)*s+(q.z-p.z)*c)*dir;
   if(abs(a)<1.65&&b>0)limit=min(limit,max(0,b-L-1.05));
  }
  const end=min((s*dir>0?B.x1-p.x:p.x-B.x0)/max(.001,abs(s)),(c*dir>0?-B.n0-p.z:p.z+B.n1)/max(.001,abs(c)))-2.7;
  const safe=Math.sqrt(max(0,min(12*limit,10*end)));
  if(speed>=safe){throttle=0;brake=1}
  const lock=.55/(1+.024*speed*speed),target=lock*clamp(input.steer||0,-1,1);
  steer=mix(steer,target,1-exp(-H*(target*steer<=0?13:8)));
  rear=steer*clamp((speed-14)*.006,-.083,.08);
  const ratio=()=>ratios[max(0,gear)]*3.39, rev=()=>speed*ratio()*60/(2*PI*.36);
  shift=max(0,shift-H);manual=max(0,manual-H);
  if(!shift&&gear>0){
   if(rev()>7250||(!manual&&rev()>2950+4000*throttle))change(gear+1);
   else if(gear>1&&rev()<(manual?1050:1450+2100*throttle))change(gear-1);
  }
  rpm=mix(rpm,clamp(max(rev(),850+throttle*2050),850,7500),1-exp(-H*23));
  const torque=rpm<1950?380+230*rpm/1950:min(610,3800000/rpm);
  const drive=dir*torque*ratio()*.92/(.36*1595)*throttle*(shift>.043?.32:1)*(rev()>7460?0:1);
  // Axle forces per unit mass. Wet slip peak, falling shoulder, ABS limits
  // longitudinal demand to available grip after cornering. Rear CG bias.
  const front=clamp(.39-ax*.048/2.45,.19,.65),nf=front*9.81,nr=9.81-nf;
  const slipF=steer*sign(u)-atan((w+1.495*rate)/max(speed,3)),slipR=rear*sign(u)-atan((w-.955*rate)/max(speed,3));
  const tyre=a=>sin(1.45*atan(16*a));
  const fy=nf*.92*tyre(slipF),ry=nr*.94*tyre(slipR)*(handbrake?.25:1);
  const bf=Math.sqrt(max(0,(nf*.70)**2-(fy*.75)**2)),br=Math.sqrt(max(0,(nr*.70)**2-(ry*.75)**2));
  const grip=Math.sqrt(max(0,(nr*.978)**2-ry**2*.88));
  const force=handbrake?0:clamp(drive,-grip,grip);
  const normal=terrain.normalAt?.(p.x,-p.z);
  const grade=normal?9.81*(normal[0]*s+normal[2]*c)*clamp(speed*2):0;
  const stop=brake*(bf+br)+(handbrake?nr*.68:0)+.13+speed*speed*.000245+(1-brake)*(1-throttle)*min(.8,rpm*.0002);
  let next=u+H*(force+grade+w*rate);
  next=sign(next)*max(0,abs(next)-H*stop);
  if(next*dir>safe)next=dir*safe;
  ax=mix(ax,(next-u)/H,.12);u=next;
  const kinematic=u*(tan(steer)-tan(rear))/wb,dyn=clamp((speed-3)/4);
  const desired=clamp(kinematic,-9/max(1,speed),9/max(1,speed));
  const esc=handbrake?1.7:4.8;
  rate=mix(kinematic,rate+H*((fy*1.495-ry*.955)/1.56+esc*(desired-rate)),dyn);
  rate=clamp(rate,-1.65,1.65);
  w=mix(rate*.955+u*tan(rear),w+H*(fy+ry-u*rate-w*(handbrake?.28:1.15)),dyn);
  ay=mix(ay,fy+ry,.1);
  yaw+=rate*H;
  const S=sin(yaw),C=cos(yaw);
  v.set(S*u+C*w,0,C*u-S*w);p.addScaledVector(v,H);
  // Resolve contacts at < 0.8 m per tick even at terminal speed.
  const ex=abs(S)*L+abs(C)*W,ez=abs(C)*L+abs(S)*W;
  function push(depth,nx,nz){
   p.x+=nx*(depth+.0001);p.z+=nz*(depth+.0001);
   const vn=min(0,v.x*nx+v.z*nz);v.x-=1.035*vn*nx;v.z-=1.035*vn*nz;rate*=.6;
  }
  for(let i=0;i<5;i++){
   let hit=false;
   for(const list of [staticWalls,moving])for(const o of list){
    const h=contact(o,p.x,p.z,S,C);if(h){push(...h);hit=true}
   }
   if(p.x<B.x0+ex)push(B.x0+ex-p.x,1,0);
   if(p.x>B.x1-ex)push(p.x-B.x1+ex,-1,0);
   if(p.z<ez-B.n1)push(ez-B.n1-p.z,0,1);
   if(p.z>-B.n0-ez)push(p.z+B.n0+ez,0,-1);
   if(!hit)break;
  }
  for(const {p:q} of api.people){
   const dx=q.x-p.x,dz=q.z-p.z;
   if(abs(dx*C-dz*S)<W+.44&&abs(dx*S+dz*C)<L+.44&&
      hypot(dx,dz)<=hypot(q.x-prev.x,q.z-prev.z)){
    p.copy(prev);yaw=oldYaw;v.setScalar(0);rate=0;break;
   }
  }
  u=v.x*S+v.z*C;w=v.x*C-v.z*S;spin+=u*H;
  const slip=clamp((abs(slipR)-.07)*4+(handbrake?.8:0)+max(0,abs(drive)-grip)*.024);
  Object.assign(state,{speed:hypot(u,w),kmh:hypot(u,w)*3.6,mph:hypot(u,w)*2.236936,rpm,gear,yaw,brake:handbrake?1:brake,grip:1-slip,slip,load:throttle,shift});
 }

 function pose(t,dt,snap=false){
  const f=acc/H,a=mix(oldYaw,yaw,f),s=sin(a),c=cos(a),q=root.position.lerpVectors(prev,p,f);
  let y=0,front=0,side=0;
  for(const h of hubs){
   const g=terrain.groundAt(q.x+h.x*c+h.z*s,-q.z+h.x*s-h.z*c);
   if(!snap&&h.road!==undefined&&h.road!==g.road)impact=max(impact,clamp(abs(u)/9));
   h.road=g.road;h.ground=g.y;y+=g.y*.25;front+=g.y*sign(h.z)/(2*wb);side+=g.y*sign(h.x)/3.14;
  }
  if(!hubs.length)y=terrain.groundAt(q.x,-q.z).y;
  p.y=y;
  const px=-atan(front)-clamp(ax,-10,10)*.003,rz=atan(side)-ay*.004;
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
   wheel.rotation.set(spin/h.y,h.front?steer:rear,0,'YXZ');
  }
  if(car.steer)car.steer.rotation.z=steer*13;
  doorTime=max(0,doorTime-dt);
  if(car.doors?.r)car.doors.r.rotation.y=-.88*sin(PI*doorTime/.44)*clamp(1-state.speed/2);
  if(active&&(t-dashTime>=1/15||t<dashTime)){car.dash?.({...state,mode:'D',time:t});dashTime=t}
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
 function update(t,dt,input={}){
  cars=traffic?.cars?.(t)||[];moving=cars.map(vehicle);
  if(!active)return;
  syncSound();
  const hit=k=>input[k]&&!last[k];
  if(hit('reset'))reset();
  if(hit('lights'))lights=!lights;
  if(hit('view'))api.nextView();
  if(gear>0&&(hit('shiftUp')||hit('shiftDown'))){manual=5;change(gear+(hit('shiftUp')?1:-1))}
  last={...input};back=!!input.lookBack;
  dt=clamp(dt,0,.25);acc+=dt;
  while(acc>=H){step(input);acc-=H}
  const turn=abs(steer)>.112&&state.speed<11?sign(steer):abs(steer)<.055?0:indicator;
  if(turn!==indicator)blink=0;indicator=turn;blink+=dt;
  pose(t,dt);dashboard?.update(state);
  sound?.update({...state,horn:input.horn,impact,tick:!!indicator&&blink%.76<.37});impact=0;
 }
 // Look deltas are radians with the same signs as explore.turn().
 function camera(dt,{dx=0,dy=0}={},cam=ctx.cam){
  dt=clamp(dt,0,.1);
  idle=dx||dy||back||state.speed>.15?0:idle+dt;
  lookTime=max(0,lookTime-dt);
  if(dx||dy){lookTime=.82;az=Math.atan2(sin(az+dx),cos(az+dx));elev=clamp(elev+dy,-.48,.5)}
  if(!lookTime){az*=exp(-dt*3.4);elev*=exp(-dt*3.4)}
  const a=root.rotation.y,q=root.position,orbit=idle>9&&!calm&&view<2;
  follow+=Math.atan2(sin(a-follow),cos(a-follow))*(1-exp(-dt*8));
  const focus=q.clone(),eye=cam.position;
  if(view>=2&&!back){
   eye.copy(view===2?car.eye.driver:new V(0,1.03,1.36));
   if(!calm&&view===2){eye.x-=ay*.003;eye.z-=clamp(ax,-10,10)*.003}
   eye.applyMatrix4(root.matrixWorld);
   focus.set(sin(clamp(az,-1.75,1.75)),tan(elev-.035),cos(clamp(az,-1.75,1.75))).applyQuaternion(root.quaternion).add(eye);
  }else{
   const b=(back?a+PI:follow)+az+(orbit?(idle-9)*.18:0),len=view===1?4.45:6.45;
   let clear=len;
   for(let d=.2;d<=len+.2;d+=.16){
    if(blocked(q.x-sin(b)*d,q.z-cos(b)*d,.28)){clear=max(.1,d-.25);break}
   }
   arm=arm?min(clear,mix(arm,clear,1-exp(-dt*5))):clear;
   eye.set(q.x-sin(b)*arm,q.y+max(1.72,(view===1?1.86:2.56)-elev*arm)+max(0,3.5-arm)*.55,q.z-cos(b)*arm);
   const road=terrain.heightAt?.(eye.x,-eye.z)??q.y;
   eye.y+=road-(terrain.heightAt?.(q.x,-q.z)??q.y);
   eye.y=max(eye.y,terrain.groundAt(eye.x,-eye.z).y+.45);
   const aim=b+(back||orbit?0:rate*.38);
   focus.x+=sin(aim)*2.6;focus.z+=cos(aim)*2.6;focus.y+=.82+elev*1.6;
  }
  cam.lookAt(focus);cam.fov=(view===2?71:59)+clamp(state.speed/42)*10+(cam.aspect<1?12:0);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 reset();return api;
}
export {beamUniforms,beamGLSL} from './beam.js';
function spray(T,scene,low){
 const N=low?24:80,g=new T.BufferGeometry(),xyz=new Float32Array(N*3),life=new Float32Array(N);
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('fade',new T.BufferAttribute(life,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`attribute float fade; varying float a;void main(){a=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(245./gl_Position.w,2.,86.);}`,
 fragmentShader:`varying float a;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(.36,.4,.45,a*exp(-15.*dot(d,d)));}`});
 const points=new T.Points(g,m);points.frustumCulled=false;scene.add(points);
 const v=new Vector3();
 return {update(t,enabled,state,hubs,root){
  points.visible=enabled;if(!enabled)return;
  const wet=hubs.some(h=>h.road),k=clamp((state.speed-5)/18);
  for(let i=0;i<N;i++){
   const side=i%2?1:-1,r=sin(i*38.71),age=(t*(k?2.9:1.2)+i*.618)%1;
   v.set(side*(.76+age*r*.46),.08+age*(.36+r*.18),k?-1.45-age*(1+state.speed*.23):-2.32-age*.86).applyMatrix4(root.matrixWorld).toArray(xyz,3*i);
   life[i]=(1-age)*sin(age*PI)*(k?(wet?.13*k:0):.032*clamp(1-state.speed/3));
  }
  g.attributes.position.needsUpdate=g.attributes.fade.needsUpdate=true;
 },dispose(){points.removeFromParent();g.dispose();m.dispose()}};
}
function instruments(ui,touch){
 const el=document.createElement('div'),coarse=matchMedia('(pointer:coarse)').matches;
 el.hidden=true;ui.append(el);
 el.innerHTML=`<div style="position:fixed;right:20px;bottom:${coarse?120:28}px;width:128px;height:116px;color:var(--ink,#f3ece0);pointer-events:none;text-align:center;font-variant-numeric:tabular-nums">
 <svg viewBox="0 0 128 116" style="position:absolute;inset:0"><path fill="#10141cd9" d="M19 106A60 60 0 1 1 109 106Z"/>
 <g fill="none" stroke-width="3" transform="rotate(140 64 64)"><circle cx="64" cy="64" r="54" stroke="#f3ece040" stroke-dasharray="245 340"/>
 <circle cx="64" cy="64" r="54" stroke="#ea7565" stroke-dasharray="0 220 25 340"/>
 <circle cx="64" cy="64" r="54" stroke="var(--warm,#ffc877)"/></g></svg>
 <div style="position:relative;padding-top:23px;line-height:1"><b style="color:var(--warm,#ffc877)"></b><div style="font-size:38px"></div><small style="letter-spacing:.13em">MPH</small></div></div>`;
 const arc=el.querySelector('circle:last-child'),speed=el.querySelector('b + div'),gear=el.querySelector('b');
 if(coarse)for(const [k,title,pos] of [['steer','‹　　 ›','left:4%;width:40%'],['brake','Brake','right:26%;width:21%'],['throttle','Drive','right:3%;width:21%']]){
  const b=document.createElement('button');el.append(b);b.textContent=title;
  b.style.cssText='position:fixed;bottom:30px;height:72px;touch-action:none;pointer-events:auto;user-select:none;border-radius:14px;'+pos;
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch[k]=1;b.onpointermove(e)};
  b.onpointermove=e=>{if(k==='steer'&&b.hasPointerCapture(e.pointerId)){const r=b.getBoundingClientRect();touch.steer=clamp(1-2*(e.clientX-r.left)/r.width,-1,1)}};
  b.onlostpointercapture=()=>touch[k]=0;
 }
 return {show(v){el.hidden=!v;if(!v)for(const k in touch)touch[k]=0},remove(){el.remove()},
 update(s){speed.textContent=Math.round(s.mph);gear.textContent=s.gear<0?'R':'D'+s.gear;arc.setAttribute('stroke-dasharray',245*s.rpm/8000+' 340')}};
}
function drawMap(canvas,terrain,solids,cars,{p,yaw},target){
 const c=canvas.getContext('2d'),r=min(canvas.width,canvas.height)*.49,k=r/65;
 c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate(canvas.width/2,canvas.height/2);
 c.beginPath();c.arc(0,0,r,0,2*PI);c.clip();c.fillStyle='#10141ceb';c.fill();c.save();
 c.scale(k,k);c.rotate(yaw+PI);c.translate(-p.x,-p.z);
 const path=pts=>{c.beginPath();for(const [x,n] of pts)c.lineTo(x,-n)};
 c.fillStyle='#353b44';for(const o of solids)if(o.poly){path(o.poly);c.fill()}
 c.strokeStyle='#777c80';c.lineCap=c.lineJoin='round';
 for(const road of terrain.ROADS){path(road.pts);c.lineWidth=road.w;c.stroke()}
 c.fillStyle='#efe6d9';for(const a of cars){c.save();c.translate(a.x,a.z);c.rotate(-a.yaw);c.fillRect(-1,-2,2,4);c.restore()}
 if(target){const x=target.x-p.x,z=target.z-p.z,s=min(1,59/hypot(x,z));c.beginPath();c.arc(p.x+s*x,p.z+s*z,3.7,0,2*PI);c.fillStyle='#89cfc3';c.fill()}
 c.restore();c.scale(r/80,r/80);pathArrow(c);c.restore();
}
function pathArrow(c){c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(0,4);c.lineTo(-6,7);c.closePath();c.fillStyle='#ffc877';c.fill();c.lineWidth=1.5;c.strokeStyle='#10141c';c.stroke()}
