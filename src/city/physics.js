import {wetAt} from './wetness.js';
const {abs,min,max,sin,cos,atan,sign,exp,tan,PI}=Math;
const H=1/120,M=1595,R=.36,base=2.45,track=1.58;
const ratios=[3.99,4.89,3.17,2.15,1.56,1.18,.94,.76,.61];
const clamp=(v,a=0,b=1)=>min(b,max(a,v));
const tyre=x=>sin(1.52*atan(13*x));

export function chassis(state,terrain,event){
 const wheels=state.wheels,normal=[0,1,0],sample=terrain.wetAt||wetAt;
 let boost,catchTime,wasAir;
 function reset(){
  boost=catchTime=wasAir=0;
  for(const h of wheels){
   h.road=undefined;h.travel=h.bounce=h.rim=h.angle=h.spin=h.lock=h.slip=0;
   h.air=false;h.load=1;
  }
  state.boost=0;state.limiter=false;
 }
 function surface(p,s,c,speed){
  let airborne=0;
  for(let i=0;i<4;i++){
   const h=wheels[i],dx=i%2?-.79:.79,dz=i<2?1.225:-1.225;
   h.x=p.x+dx*c+dz*s;h.z=p.z-dx*s+dz*c;
   const g=terrain.groundAt(h.x,-h.z);
   if(h.road!==undefined&&h.road!==g.road){
    const k=clamp(speed/12);
    h.bounce+=(g.road?-1:1)*k*1.9;
    if(k>.08){const e=event('kerb');e.wheel=i;e.k=k}
   }
   h.y=g.y;h.road=g.road;h.wet=sample(h.x,-h.z,g.d);
   h.bounce-=H*(340*h.travel+16*h.bounce);
   h.travel+=H*h.bounce;
   if(h.travel<-.05)airborne++;
  }
  if(wasAir>=2&&airborne<2)event('land').k=clamp(speed/18);
  wasAir=airborne;
 }
 function step(a,input,throttle,brake,gear,shift,s,c){
  const {u,w,rate,ax,ay}=a,speed=abs(u),dir=sign(gear),hand=input.handbrake;
  const key=clamp(input.steer||0,-1,1),beta=atan(w/max(3,speed));
  if(hand)catchTime=.48;
  else catchTime=max(0,catchTime-H);
  const slide=clamp((abs(beta)-.045)*3.8)*clamp((speed-4)/4);
  const lock=.532/(1+.015*speed*speed);
  const counter=dir>0&&!hand?clamp(beta,-.48,.48)*slide*.59:0;
  const target=clamp(key*(hand?max(lock,.31):lock)+counter,-.56,.56);
  a.steer+=(target-a.steer)*(1-exp(-H*(target*a.steer<=0?14:8)));
  a.rear=a.steer*clamp((speed-14)*.006,-.083,.08);
  const ratio=ratios[max(0,gear)]*3.39,shaft=abs(wheels[2].rim+wheels[3].rim)*.5;

  const rev=shaft*ratio*30/(PI*R);
  a.rpm+=(clamp(max(rev,850+2050*throttle),850,7500)-a.rpm)*.18;
  state.limiter=rev>7500&&throttle>0;
  boost+=(throttle-boost)*(throttle>boost?.069:.038);state.boost=boost;
  const torque=min(610,3800000/a.rpm,380+230*a.rpm/1950);
  const drive=hand||state.limiter?0:dir*throttle*torque*(.79+.21*boost)*ratio*.92/R*(shift>.046?.21:1);
  const diff=clamp((wheels[3].rim-wheels[2].rim)*480,-1500,1500);
  const front=clamp(.36-ax*.46/base/9.81,.16,.63);
  let fx=0,fy=0,moment=0,slip=0;
  for(let i=0;i<4;i++){
   const h=wheels[i],f=i<2,left=i%2?-1:1,x=left*track*.5,z=f?.64*base:-.36*base;
   const angle=f?a.steer:a.rear,cs=cos(angle),sn=sin(angle);
   const forward=(u-rate*x)*cs+(w+rate*z)*sn,side=(w+rate*z)*cs-(u-rate*x)*sn;
   const load=(f?front:1-front)*.5-left*ay*.46/(track*9.81)*(f?.42:.58);
   h.load=clamp(load/(f?.18:.32)+h.travel*19,0,2);h.air=h.load<.03;
   const normalForce=M*(9.81+speed*speed*.00043)*(f?.18:.32)*h.load;
   const grip=normalForce*(1.105-.32*h.wet+.16*max(0,1-h.wet*3))*(h.road?1:.77)*(1.08-.08*h.load);
   // Rim velocity in m/s. Solve wheel inertia against combined tyre force
   // implicitly so a freely rolling wheel remains stable at walking pace.
   const den=max(3,abs(forward)),lat=-side/den*(f?.89:1.06);
   const locked=hand&&!f,engine=f?0:(1-throttle)*min(650,a.rpm*.13);
   const force=f?0:drive*.5+left*diff;
   const inertia=f?11:19;
   const free=h.rim+H*force/inertia;
   const braking=brake*grip*.855+engine*(1-brake);
   const demand=sign(free)*max(0,abs(free)-H*braking/inertia);
   const delta=(demand-forward)/den;
   let lo=0,hi=abs(delta);
   // ABS and traction control bound excess slip but leave room to
   // break the rear tyres loose when powering out of a bend.
   const spinning=force*forward>=0&&abs(demand)>abs(forward);
   hi=min(hi,spinning?.114+throttle*clamp(abs(key)+slide)*.26:.104);
   for(let j=0;j<8;j++){
    const mid=(lo+hi)*.5,r=Math.sqrt(mid*mid+lat*lat);
    if(mid+H*grip*tyre(r)*mid/(max(.00001,r)*den*inertia)<abs(delta))lo=mid;
    else hi=mid;
   }
   const sx=locked?-forward/den:sign(delta)*(lo+hi)*.5;
   h.rim=locked?0:forward+sx*den;h.angle+=H*h.rim/R;
   const r=Math.sqrt(sx*sx+lat*lat),scale=grip*tyre(r)/max(.00001,r);
   const longitudinal=sx*scale,lateral=lat*scale;
   const X=longitudinal*cs-lateral*sn,Y=lateral*cs+longitudinal*sn;
   fx+=X;fy+=Y;moment+=z*Y-x*X;
   h.spin=spinning&&!locked?clamp((abs(sx)-.06)*4):0;
   h.lock=locked?clamp(speed/2):spinning?0:clamp((abs(sx)-.065)*7);
   h.slip=clamp((abs(lat)-.065)*3);
   slip=max(slip,h.spin,h.lock,h.slip);
  }
  const n=terrain.normalAt?.(state.p.x,-state.p.z,normal);
  const grade=n?9.81*(n[0]*s+n[2]*c)*clamp(speed*1.5):0;
  const long=fx/M+grade-sign(u)*speed*speed*.00025;
  const lateral=fy/M;
  a.ax+=(long-ax)*.095;a.ay+=(lateral-ay)*.095;
  const next=u+H*(long+w*rate);
  a.u=sign(next)*max(0,abs(next)-H*(.14+brake*.13));
  const kin=a.u*(tan(a.steer)-tan(a.rear))/base,dyn=clamp((speed-2.5)/(hand||catchTime?2.5:4.5));
  const limit=9.4/max(1,speed),desired=clamp(kin,-limit,limit);
  const stability=hand?.65:catchTime?4:5;
  const assist=stability*(desired-rate)+beta*(hand?0:dir>0?(catchTime?3:4):0);
  a.rate=kin*(1-dyn)+dyn*clamp(rate+H*(moment/(M*1.53)+assist),-2,2);
  a.w=(1-dyn)*(a.rate*.36*base+a.u*tan(a.rear))+dyn*(w+H*(lateral-u*rate-.24*w));
  if(!throttle&&abs(a.u)<.08&&abs(a.w)<.1){
   a.u=a.w=a.rate=0;
   for(const h of wheels)h.rim=0;
  }
  state.slip=slip;state.grip=1-slip;
 }
 return {step,reset,surface};
}
