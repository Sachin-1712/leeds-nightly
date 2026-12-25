// The cameras of the driving mode: chase, close, driver's seat, bonnet. OWNER: juice
// Everything that moves is an exact solution of a spring, so the picture is the same at 30, 60 and 144 frames a second.
import {Vector3 as V} from 'three';
import {shared} from './feel.js';
const {sin,cos,tan,abs,atan2,hypot,max,min,exp,sqrt,PI}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
const turn=x=>atan2(sin(x),cos(x));
// critically damped spring, w = stiffness in 1/s
class Spring{constructor(w,x=0){this.w=w;this.x=x;this.v=0}
 to(g,dt){const d=this.x-g,j=this.v+this.w*d,e=exp(-this.w*dt);this.x=g+(d+j*dt)*e;this.v=(this.v-this.w*j*dt)*e;return this.x}
 set(x){this.x=x;this.v=0}}
// a head on a neck: overshoots a little
class Neck{constructor(w,z){this.w=w*sqrt(1-z*z);this.k=w*z;this.x=this.v=0}
 to(g,dt){const d=this.x-g,e=exp(-this.k*dt),c=cos(this.w*dt),s=sin(this.w*dt),b=(this.v+this.k*d)/this.w;this.x=g+e*(d*c+b*s);this.v=e*((b*this.w-this.k*d)*c-(d*this.w+this.k*b)*s);return this.x}
 set(){this.x=this.v=0}}
// smooth noise without sharp corners, -1..1, nothing in it faster than about 9 Hz so that 30 fps can still draw it
const wob=(t,k)=>.5*sin(t*31+k*1.7)+.3*sin(t*47.3+k*4.1)+.2*sin(t*19.7+k*2.9);
export function makeCamera({car,terrain,blocked,calm,ctx}){
 const {root}=car,J=shared(ctx),fx=J.fx,focus=new V(),dir=new V(),eye=new V();
 let look=0,az=0,elev=0,idle=0,orbit=0,arm=0,lag=0,was=NaN,lookTime=0,trauma=0,clock=0,shock=0,blur=0,launch=0,held=0;
 const swing=new Spring(5.2),dist=new Spring(4.6),bend=new Spring(4.2),lean=new Spring(4.5),wide=new Spring(3.4),low=new Spring(3),kick=new Spring(9),level=new Spring(13);
 const hx=new Neck(10,.62),hy=new Neck(13,.55),hz=new Neck(9,.62),springs=[swing,dist,bend,lean,wide,low,kick,hx,hy,hz];
 // how far the camera may stand back. Lamp posts and bollards do not count: the car is seen past them
 function room(x,z,sx,sz,len){
  let from=-1;
  for(let d=.3;;d+=.34){
   const end=d>=len+.25;if(end)d=len+.25;
   if(blocked(x+sx*d,z+sz*d,.28)){if(from<0)from=d;if(d-from>1.05||end)break}else from=-1;
   if(end)break;
  }
  if(from<0)return len;
  let a=max(0,from-.34),b=from;
  for(let i=0;i<5;i++){const m=(a+b)/2;blocked(x+sx*m,z+sz*m,.28)?b=m:a=m}
  return max(.1,min(len,a-.05));
 }
 return {
 // straight behind the car again
 reset(){lag=0;was=NaN;az=elev=idle=orbit=arm=trauma=shock=blur=launch=0;for(const s of springs)s.set(0);level.set(NaN)},
 // Look deltas are radians with the same signs as explore.turn().
 frame(dt,{dx=0,dy=0}={},cam,{state:s,view,back,ax,ay,rate}){
  dt=clamp(dt,0,.1);clock+=dt;J.view=back?0:view;
  const speed=s.speed||0,g=clamp(ax||0,-11,11),side=clamp(ay||0,-11,11),inside=view>=2&&!back;
  // ---- what happened in this frame
  let push=0;
  for(const e of s.events||[]){
   if(e.type==='hit'){const k=clamp((e.speed||0)/11);trauma=min(1,trauma+.18+.75*k);shock=max(shock,k<.12?0:.25+.75*k);push+=k*2.6}
   else if(e.type==='scrape')trauma=max(trauma,.2+.16*clamp((e.speed||0)/18));
   else if(e.type==='kerb')trauma=min(1,max(trauma,.2+.24*clamp(e.k??.5)));
   else if(e.type==='land'){trauma=min(1,trauma+.15+.5*clamp(e.k??.5));hy.v-=.5}
   else if(e.type==='shift')push+=e.up?-.95*clamp(.25+(s.throttle||0)):.5;
  }
  let rough=0;if(s.wheels)for(const w of s.wheels)if(w.road===false)rough+=.25;
  trauma=max(trauma,rough*.27*clamp(speed/13));
  trauma=max(0,trauma-dt*(1.1+trauma));shock=max(0,shock-dt*3.4);
  // pulling away hard is one push, not a state
  const pull=(s.throttle||0)>.8&&speed<9&&g>2.5;if(pull&&!held&&!launch){launch=1;push-=1.6}held=pull;if(speed<1.5&&!pull)launch=0;
  if(!calm)kick.v+=push*(inside?.35:1)*10;kick.to(0,dt);
  // ---- looking about
  idle=dx||dy||back||speed>.15?0:idle+dt;
  lookTime=max(0,lookTime-dt);
  if(dx||dy){lookTime=.82;az=turn(az+dx);elev=clamp(elev+dy,-.48,.5)}
  if(!lookTime){az*=exp(-dt*3.4);elev*=exp(-dt*3.4)}
  if(idle>9&&!calm&&view<2)orbit=turn(orbit+dt*.18*clamp((idle-9)/2));else orbit*=exp(-dt*3);
  const a=root.rotation.y,q=root.position;
  // ---- springs, in the car's own frame, so they never tremble when a frame is late
  const go=clamp((speed-4)/7),slide=(s.u??speed)>2?clamp(s.drift||0,-1.1,1.1):0;
  const k=mix(8,6.2,go),e=exp(-dt*k);if(was!==was)was=a;if(dt)lag=turn(lag*e+turn(a-was)*(1-e)/(k*dt));was=a;const follow=a-lag;
  const drift=swing.to(slide*.62*go,dt),reach=dist.to(g*(g>0?.115:.085)*clamp(speed/3),dt),into=bend.to(clamp(rate||0,-1.3,1.3)*.34*clamp(speed/6),dt);
  const roll=lean.to(calm?0:clamp(side*.0024,-.024,.024),dt),fast=clamp((speed-6)/34),open=wide.to(calm?0:fast*18*(2-fast)*.72+max(0,g)*.42,dt);
  low.to(fast,dt);
  const t2=trauma*trauma*(calm?0:1),buzz=calm?0:.0011*clamp((speed-17)/20);
  if(inside){
   const X=hx.to(calm?0:-side*.0052,dt),Y=hy.to(calm?0:-abs(side)*.0009+(rough?.006*wob(clock,9)*rough:0),dt),Z=hz.to(calm?0:-g*.0062,dt);
   if(view===2)eye.copy(car.eye.driver);else eye.set(0,1.03,1.36);
   const k=view===2?1:.25;eye.x+=clamp(X,-.07,.07)*k+t2*.018*wob(clock,3);eye.y+=clamp(Y,-.03,.03)*k+t2*.02*wob(clock,5);eye.z+=clamp(Z+kick.x*.02,-.08,.075)*k;
   eye.applyMatrix4(root.matrixWorld);
   const y=look=clamp(az+into*.55+drift*.55,-1.75,1.75);
   focus.set(sin(y),tan(elev-.035-clamp(Z,-.07,.07)*.16*k),cos(y)).applyQuaternion(root.quaternion).add(eye);
  }else{
   const b=(back?a+PI:follow+drift*(cam.aspect<1?.5:1)*(1-abs(az)/PI))+az+orbit,near=view===1,len=max(3.3,(near?4.35:6.2)+(back?0:reach*(near?.6:1)+low.x*(near?.3:.7)-kick.x*.4)),sb=sin(b),cb=cos(b);
   const clear=room(q.x,q.z,-sb,-cb,len);
   // in at once, out gently; ordinary movement of the spring is not slowed down
   arm=arm&&arm<len-.02&&clear>arm?min(clear,arm+(clear-arm)*(1-exp(-dt*4))):clear;
   // ride over bumps, not with them
   const here=terrain.heightAt?.(q.x,-q.z)??q.y,bump=q.y-here;if(level.x!==level.x)level.set(bump);level.to(bump,dt);
   const ex=q.x-sb*arm,ez=q.z-cb*arm,road=terrain.heightAt?.(ex,-ez)??q.y;
   eye.set(ex,road+level.x+max(1.6,(near?1.78:2.42)-low.x*.3-clamp(g,-9,9)*.012-elev*arm)+max(0,3.4-arm)*.55,ez);
   eye.y=max(eye.y,terrain.groundAt(ex,-ez).y+.45);
   eye.x+=cb*t2*.05*wob(clock,3);eye.z-=sb*t2*.05*wob(clock,3);eye.y+=t2*.055*wob(clock,5);
   const aim=b+(back?0:into*(1-min(1,abs(orbit)))),ahead=2.6+low.x*1.6;
   focus.set(q.x+sin(aim)*ahead,here+level.x+.86+elev*1.6,q.z+cos(aim)*ahead);
  }
  if(t2||buzz){ // shake is a turn of the head more than a shift of the feet
   const m=(inside?.5:1);dir.subVectors(focus,eye);const l=dir.length(),y=m*(t2*.032*wob(clock,11)+buzz*wob(clock*1.13,17)),p=m*(t2*.036*wob(clock,23)+buzz*wob(clock*1.21,29));
   focus.x+=dir.z*y;focus.z-=dir.x*y;focus.y+=l*p;
  }
  cam.position.copy(eye);cam.lookAt(focus);
  const tilt=(back?-1:1)*roll*(inside?.8:1)+t2*.03*wob(clock,37);if(tilt)cam.rotateZ(tilt);
  cam.fov=(view===2&&!back?71:58)+open*(view===2?.55:1)-(calm?0:clamp(kick.x,-1,1)*3.2)+(cam.aspect<1?12:0);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  // ---- for the picture afterwards (drawn by the page's own post chain)
  const want=clamp((speed-15)/24)**1.4*(.72+.28*(s.throttle||0))*(inside?.55:1);blur+=(want-blur)*(1-exp(-dt*4));
  fx.blur=calm?0:min(1,blur+.25*shock);fx.shock=calm?0:shock*shock;fx.drops=J.lens||0; // only here, so the trailer's own cameras stay dry
  // from the seat the drops sit on the windscreen: they stay behind when the head turns
  const f=.5*cam.projectionMatrix.elements[5];fx.seat=+(inside&&view===2);fx.yaw=fx.seat?-look*f/cam.aspect:0;fx.pitch=fx.seat?tan(elev)*f:0;
 }};
}
