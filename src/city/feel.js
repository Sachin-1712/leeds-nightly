// The logic behind the feedback: what the camera, effects, sound and dial tell each other, when the exhaust pops,
// and which moments of driving earn a word on the screen. No graphics, so node can test it (tools/feeltest.mjs). OWNER: juice
const {abs,min,max,hypot,sin,cos,round,PI}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b));
// one small notice board per car: J.fx goes on to the page's post chain, J.pop is this frame's exhaust pop, J.view the camera in use
export function shared(ctx={}){
 ctx.fx??={blur:0,shock:0,drops:0};
 if(ctx.juice)return ctx.juice;
 const J=ctx.juice={fx:ctx.fx,pop:0,view:0,owner:null,pops:overrun()};if(globalThis.LEEDS)LEEDS.juice=J;return J; // on LEEDS for tools/juice.mjs
}
// Unburnt fuel after lifting off at high revs, and one crack on a full-throttle upshift
export function overrun(){
 let load=0,heat=0,next=0,left=0,seed=5,gear=0;
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 return {step(s,dt){
  const now=s.load||0,rpm=s.rpm||0;let pop=0;
  heat+=((now>.6&&rpm>3800?1:0)-heat)*(1-Math.exp(-dt*(now>.6?1.5:.7)));
  if(load>.5&&now<.15&&rpm>3900&&heat>.22){left=.35+heat*.9*clamp((rpm-3000)/3500);next=.05+.05*rnd()}
  if(now>.3||rpm<2300)left=0;
  if(left>0){left-=dt;next-=dt;if(next<=0){pop=(.35+.65*rnd())*clamp(left*2.2+.25);next=.035+.17*rnd()*rnd()+.03/max(.2,left)}}
  if((s.gear||1)>gear&&gear>0&&now>.85&&rpm>5600)pop=max(pop,.75);
  load+=(now-load)*(1-Math.exp(-dt*18));gear=s.gear||1;
  return pop;
 },reset(){load=heat=left=gear=0}};
}
// ---- moments. A run collects them; it is banked after a few calm seconds and lost in a crash. Nothing is ever
// earned with somebody on foot in the way, on the pavement, or by touching anything.
export const NAMES={drift:'Slide',near:'Close pass',over:'Overtake',air:'Airtime'};
const HL=2.28,HW=.93;
export function makeFeel({best=0,save=()=>{}}={}){
 const F={pot:0,links:0,hold:0,span:4,best,record:false,kind:'',angle:0,points:0,time:0,event:'',serial:0,total:0},track=new Map();
 let slide=0,score=0,peak=0,ease=0,air=0,bad=0,frame=0,rub=0,clock=0;
 const drop=()=>{slide=score=peak=ease=0};
 const earn=(kind,points,label)=>{F.pot+=round(points/10)*10;F.links=min(6,F.links+1);F.hold=F.span;F.kind=kind;F.points=round(points/10)*10;F.angle=label||0;F.event='earn';F.serial++};
 const worth=()=>F.pot*F.links;
 // someone on foot where the car is going
 function people(list,s){
  const v=hypot(s.v.x,s.v.z);if(!list||v<1.5)return false;
  const dx=s.v.x/v,dz=s.v.z/v,reach=4+v*.8;
  for(let i=0;i<list.length;i++){const q=list[i].p;if(!q)continue;const x=q.x-s.p.x,z=q.z-s.p.z,a=x*dx+z*dz;if(a>-3.2&&a<reach&&abs(x*dz-z*dx)<1.95)return true}
  return false;
 }
 function crash(){
  if(F.pot){F.event='lost';F.serial++}
  F.pot=F.links=F.hold=0;drop();bad=1.2;for(const m of track.values())m.dirty=true;
 }
 return {F,worth,crash,
 reset(){F.pot=F.links=F.hold=0;F.kind='';drop();track.clear();air=0},
 // cars = traffic.cars(), folk = everyone on foot
 update(s,dt,cars,folk){
  frame++;clock+=dt;F.event='';bad=max(0,bad-dt);rub=max(0,rub-dt*.5);
  const speed=s.speed||0,W=s.wheels;let road=true,fly=0;
  if(W)for(let i=0;i<4;i++){if(W[i].road===false)road=false;if(W[i].air)fly++}
  for(const e of s.events||[]){if(e.type==='hit'&&e.speed>2.2)crash();else if(e.type==='hit')bad=max(bad,.7);else if(e.type==='scrape'){rub+=dt*1.5;bad=max(bad,.7);if(rub>.45&&e.speed>2){crash();rub=0}}}
  const risk=F.risk=people(folk,s);F.bad=bad;if(risk){bad=max(bad,.8);if(slide)drop()}
  const ok=!bad&&road&&(s.u??speed)>0;
  // ---- slide
  const angle=abs(s.drift||0)*180/PI;
  if(ok&&speed>5.5&&angle>9&&angle<100){slide+=dt;ease=.45;peak=max(peak,angle);score+=dt*speed*min(angle,55)*.55}
  else if(slide){ease-=dt;if(!ok||speed<2)ease=min(ease,.0);if(ease<=0){if(ok&&slide>.35&&score>40)earn('drift',score,round(peak));drop()}}
  F.live=slide>.22;F.liveAngle=round(angle>9?angle:peak);F.livePoints=round(score/10)*10;
  // ---- airtime (it takes some doing here)
  if(fly===4&&speed>5)air+=dt;else{if(air>.22&&ok)earn('air',air*600,air);air=0}
  // ---- other vehicles, in the car's own frame: b ahead, a to the left
  const S=sin(s.yaw||0),C=cos(s.yaw||0);
  for(let i=0;cars&&i<cars.length;i++){
   const c=cars[i],x=c.x-s.p.x,z=c.z-s.p.z;if(x*x+z*z>1600){if(track.has(c.id))track.delete(c.id);continue}
   const a=x*C-z*S,b=x*S+z*C,cc=cos((c.yaw||0)-(s.yaw||0)),ss=abs(sin((c.yaw||0)-(s.yaw||0))),hl=(c.len/2)*abs(cc)+(c.wid/2)*ss,hw=(c.wid/2)*abs(cc)+(c.len/2)*ss;
   let m=track.get(c.id);if(!m)track.set(c.id,m={ahead:false,gap:9,dirty:true,cool:0,fast:0});
   if(b>hl+HL+1){if(!m.ahead){m.ahead=true;m.dirty=false;m.gap=9;m.fast=0}}
   m.cool=max(0,m.cool-dt);if(bad)m.dirty=true;
   if(abs(b)<hl+HL){m.gap=min(m.gap,abs(a)-hw-HW);m.fast=max(m.fast,speed)}
   if(m.ahead&&b<-hl-HL*.4){
    m.ahead=false;
    if(!m.dirty&&ok&&!m.cool&&c.v>1.5){
     const rel=speed-c.v*cc;
     if(m.gap<.95&&m.gap>.02&&m.fast>9&&rel>4){earn('near',90+160*(1-m.gap/.95)+m.fast*4,m.gap);m.cool=6}
     else if(cc>.85&&m.gap<4.2&&speed>5){earn('over',c.len>8?160:100);m.cool=8}
    }
   }
  }
  if((frame&255)===0)for(const k of track.keys()){let on=false;for(let i=0;cars&&i<cars.length;i++)if(cars[i].id===k){on=true;break}if(!on)track.delete(k)}
  // ---- bank
  if(F.pot&&!F.live){F.hold-=dt;if(F.hold<=0){const n=worth();F.total=n;F.record=n>F.best;F.first=!F.best;if(F.record){F.best=n;save(n)}F.event='bank';F.serial++;F.pot=F.links=F.hold=0}}
  return F;
 }};
}
