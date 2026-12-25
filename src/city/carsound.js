// The car and the traffic round it, made on the spot from noise and arithmetic: no recordings. OWNER: juice
// Built only on the gesture-unlocked street audio bus. Optional clock for offline tests (tools/carwav.mjs).
//   engine: a few turns of a flat six are worked out once as pressure pulses, on load and off load, and played at the speed of
//   the crankshaft through a fixed exhaust. The pulses move with the revs, the pipe's own ring does not, as in the real thing.
import {shared} from './feel.js';
const {sin,cos,exp,min,max,abs,PI,tanh,round,hypot}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
const REV=3000,TURNS=12; // buffers are made at 3000 rpm and hold 12 cycles of two turns each
export function makeCarSound(out,ctx={}){
 const A=out.context,R=A.sampleRate,J=shared(ctx),sources=[],low=!!ctx.low;
 let seed=97,stopped=false,gear=0,tick=false,last=-1,bump=-1,thud=-1,horned=0,boost=0,was=0,view=-1,limit=0,skid=0;
 const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296,random=()=>rnd()*2-1;
 const gain=(v,to)=>{const g=A.createGain();g.gain.value=v;if(to)g.connect(to);return g};
 const filt=(type,f,q,to,db=0)=>{const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.gain.value=db;b.connect(to);return b};
 // ---- the way out: a soft ceiling, so that nothing piled up can hurt or clip
 const master=gain(.62,out),roof=A.createWaveShaper(),curve=new Float32Array(2049);
 for(let i=0;i<2049;i++){const x=(i/1024-1)*2,a=abs(x);curve[i]=Math.sign(x)*(a<.5?a:.5+.45*tanh((a-.5)/.45))}
 roof.curve=curve;roof.connect(master);
 const pre=gain(.5,roof),bus=gain(1,pre),cabin=filt('lowpass',16000,.3,bus); // cabin: everything outside, dulled from the driver's seat
 // the street answers: two late, dull copies to left and right
 const send=gain(.17);if(!low)for(const [d,p] of [[.093,-.7],[.147,.75]]){const w=A.createDelay(.3),pan=A.createStereoPanner(),f=filt('lowpass',1700,.4,pan);w.delayTime.value=d;pan.pan.value=p;send.connect(w);w.connect(f);pan.connect(cabin);const back=gain(.24,w);f.connect(back)}
 // ---- raw material
 const white=A.createBuffer(1,R*2,R),wd=white.getChannelData(0);for(let i=0;i<wd.length;i++)wd[i]=random();
 function cycles(per,dur,make){ // a seamless ring of engine cycles
  const n=round(dur*R),b=A.createBuffer(1,n*TURNS,R),d=b.getChannelData(0);make(d,n);
  let m=0,e=0;for(const v of d)m+=v;m/=d.length;for(let i=0;i<d.length;i++){d[i]-=m;e+=d[i]*d[i]}e=.25/Math.sqrt(e/d.length);for(let i=0;i<d.length;i++)d[i]*=e;return b;
 }
 const add=(d,i,v)=>{const n=d.length;d[((i%n)+n)%n]+=v};
 // sharp: how suddenly the exhaust valve opens; air: rush behind it; uneven: difference between cylinders and turns
 const motor=(cyl,rpm,sharp,air,uneven,ring)=>cycles(cyl,120/rpm,(d,n)=>{
  const strength=Array.from({length:cyl},(_,c)=>1+uneven*random()*.8+(c&1?-uneven*.55:uneven*.55)),shift=Array.from({length:cyl},()=>random()*uneven*.010);let lp=0;
  for(let k=0;k<TURNS;k++)for(let c=0;c<cyl;c++){
   const at=round((k+(c+shift[c]*cyl)/cyl+random()*.0012*uneven*10)*n),amp=strength[c]*(1+random()*uneven*.35),len=n/cyl*2.4;
   for(let i=0;i<len;i++){const x=i/(n/cyl),rise=1-exp(-x*sharp),p=rise*exp(-x*3.1)-.42*exp(-x*1.5)*sin(min(PI,x*2.2)),w=random();lp+=(w-lp)*.45;
    add(d,at+i,amp*(p+air*lp*exp(-x*2.6)*rise+ring*exp(-x*4.2)*sin(x*PI*2*4.5)*rise))}}
 });
 const play=(buffer,to,rate=1)=>{const s=A.createBufferSource();s.buffer=buffer;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0,rnd()*buffer.duration);sources.push(s);return s};
 // parameters are only written when they really move
 const set=(p,v,t,lag)=>{const o=p.was;if(o!==undefined&&abs(v-o)<=abs(o)*.004+1e-5)return;p.was=v;p.setTargetAtTime(v,t,lag)};
 // ---- our own engine
 const pipe=filt('lowpass',900,.5,cabin),body=filt('peaking',92,1.1,pipe,7);let q=body;for(const [f,w,db] of [[178,1.5,5],[410,1.6,5.5],[860,2,4],[1750,1.6,4]])q=filt('peaking',f,w,q,db);
 const engine=gain(.46,q);engine.connect(filt('lowpass',1500,.4,send));
 const hard=gain(0,engine),soft=gain(0,engine),HARD=play(motor(6,REV,26,1.15,.17,.42),hard),SOFT=play(motor(6,REV,8,.55,.24,.10),soft);
 const noise=(type,f,w,to=cabin,rate=1)=>{const g=gain(0,to),b=filt(type,f,w,g);play(white,b,rate);return{g:g.gain,f:b.frequency}};
 // the intake sits behind the rear window: its roar follows the firing order an octave up
 const intake=noise('bandpass',420,1.6),sub=noise('lowpass',120,.8);
 const spool=noise('bandpass',5200,14,cabin,1.31),whine=A.createOscillator(),wg=gain(0,cabin);whine.frequency.value=5200;whine.connect(wg);whine.start();sources.push(whine);
 // ---- tyres, water, air
 const road=noise('bandpass',620,.45,cabin,.83),hiss=noise('highpass',2600,.5,cabin,1.07),splash=noise('bandpass',1150,.5,cabin,.71),scrub=noise('bandpass',760,.9,cabin,.9),lock=noise('bandpass',330,3.2,cabin,.62),wind=noise('lowpass',420,.6,bus,.57);
 // squeal: two rubber notes that never quite agree
 const cry=filt('bandpass',1250,1.7,gain(1,cabin)),sg=gain(0,cry),notes=[1,1.187].map(k=>{const o=A.createOscillator();o.type='sawtooth';o.frequency.value=880*k;o.connect(sg);o.start();sources.push(o);return o});
 {const wob=gain(38),w=filt('lowpass',26,.5,wob);play(white,gain(5,w),.5);for(const o of notes)wob.connect(o.detune);wob.gain.value=90}
 // scraping metal: noise through a panel that rings
 const grind=gain(0,cabin);{const s=gain(0);s.gain.value=1;play(white,s,.77);for(const [f,w,v] of [[720,7,1.5],[1630,11,1.8],[2740,14,1.4],[4300,9,.7]]){const g=gain(v,grind);s.connect(filt('bandpass',f,w,g))}}
 grind.connect(send);
 // horns: two reeds each
 const reeds=(a,b,to)=>{const g=gain(0,to),f=filt('lowpass',2300,.8,g);const o=[a,b].map(h=>{const o=A.createOscillator(),v=gain(.5,f);o.type='sawtooth';o.frequency.value=h;o.connect(v);o.start();sources.push(o);return o});return{g:g.gain,o}};
 const horn=reeds(410,508,cabin);
 // ---- one-off sounds
 function burst(t,{f=800,f2=f,q=1,v=.3,d=.1,a=.003,type='bandpass',to=cabin,echo=0}){
  const s=A.createBufferSource(),g=A.createGain(),b=A.createBiquadFilter();s.buffer=white;b.type=type;b.frequency.setValueAtTime(f,t);if(f2!==f)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(v*.001+1e-5,t+a+d);g.gain.linearRampToValueAtTime(0,t+a+d+.012);
  s.connect(b).connect(g).connect(to);if(echo)g.connect(send);s.start(t,rnd()*1.2,a+d+.02);
 }
 function thump(t,f,v,d,to=cabin,echo=0){ // a body that is struck
  const o=A.createOscillator(),g=A.createGain();o.frequency.setValueAtTime(f*1.7,t);o.frequency.exponentialRampToValueAtTime(f,t+.035);o.frequency.exponentialRampToValueAtTime(f*.7,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(v*.001+1e-5,t+d);g.gain.linearRampToValueAtTime(0,t+d+.012);o.connect(g).connect(to);if(echo)g.connect(send);o.start(t);o.stop(t+d+.02);
 }
 function crash(t,k){
  thump(t,mix(120,62,k),.35+.75*k,.12+.22*k,cabin,1);burst(t,{f:mix(900,420,k),f2:180,q:.7,v:.35+.75*k,d:.09+.2*k,echo:1});burst(t+.004,{f:2600,f2:1200,q:1.4,v:.12+.3*k,d:.05+.12*k,echo:1});
  if(k>.3)for(let i=0;i<3+7*k;i++)burst(t+.03+rnd()*rnd()*.5,{f:1800+rnd()*4200,q:5,v:(.05+.13*rnd())*k,d:.02+.05*rnd()}); // bits of trim settle
 }
 // ---- the traffic: a few voices for whoever is nearest
 const cars=[],diesel=ctx.traffic?motor(4,REV,34,.85,.30,.55):null,petrol=ctx.traffic?motor(4,REV,9,.4,.16,.12):null;
 if(ctx.traffic)for(let i=0;i<(low?2:4);i++){
  const pan=A.createStereoPanner(),air=filt('lowpass',5000,.4,pan),g=gain(0,air),k=gain(0,g),p=gain(0,g),tone=filt('lowpass',900,.6,k),light=filt('lowpass',1500,.6,p);pan.connect(cabin);
  const tyre=gain(0,g),skidding=gain(0,g);play(white,filt('bandpass',950,.45,tyre),.7+i*.07);const sk=play(white,filt('bandpass',1150,6,skidding),.8);
  cars.push({id:null,g:g.gain,air:air.frequency,pan:pan.pan,D:play(diesel,tone),P:play(petrol,light),d:k.gain,p:p.gain,tyre:tyre.gain,skid:skidding.gain,sk,still:0,open:0,horn:null,v:0});
 }
 const hooter=ctx.traffic?{...(()=>{const pan=A.createStereoPanner(),g=gain(1,pan);pan.connect(cabin);g.connect(send);const h=reeds(370,466,g);return{...h,pan:pan.pan}})(),id:null}:null;
 const near=[];
 function street(t,dt,s){
  const cam=ctx.cam,list=ctx.traffic.cars?.();if(!cam||!list)return;const e=cam.matrixWorld.elements,lx=e[12],lz=e[14],rx=e[0],rz=e[2],vx=s.v?.x||0,vz=s.v?.z||0;
  near.length=0;for(let i=0;i<list.length;i++){const c=list[i];if(c.type==='bike')continue;const D=hypot(c.x-lx,c.z-lz);c.ear=D-(c.len>8?8:0);if(D<75)near.push(c)}
  near.sort((a,b)=>a.ear-b.ear);const n=min(cars.length,near.length);
  for(const V of cars){let keep=false;for(let i=0;i<n+1&&i<near.length;i++)if(near[i].id===V.id){keep=true;break}if(V.id!==null&&!keep){V.id=null;V.open=t+.14;set(V.g,0,t,.035)}}
  for(let i=0;i<n;i++){const c=near[i];let V=null,free=null;for(const o of cars){if(o.id===c.id)V=o;else if(o.id===null&&t>=o.open)free=free||o}
   const fresh=!V;if(!V){if(!free)continue;V=free;V.id=c.id;V.still=1}
   const dx=c.x-lx,dz=c.z-lz,D=max(1.5,hypot(dx,dz)),ux=dx/D,uz=dz/D,cv=c.v||0,away=(Math.sin(c.yaw)*cv-vx)*ux+(Math.cos(c.yaw)*cv-vz)*uz,dop=343/(343+clamp(away,-60,60)),big=c.len>8,heavy=big||c.type==='van'||c.type==='cab',near2=1/(1+(D/(big?7.5:5.5))**1.55)*clamp((75-D)/18);
   // revs from road speed, dropping back at each change of gear
   const G=big?[0,3.4,6.6,10.5,99]:[0,4.2,8,13,99];let k=1;while(cv>G[k])k++;const f=clamp((cv-G[k-1])/(G[k]-G[k-1])),rpm=(big?560:780)+(cv<.3?0:mix(k>1?.42:.08,1,f)*(big?1250:1650)),load=clamp(.25+(c.a||0)*.45),lag=fresh?.001:.09;
   const rate=rpm/REV*dop*(1+((c.id*37)%11-5)*.012);set(V.D.playbackRate,rate,t,lag);set(V.P.playbackRate,rate,t,lag);
   set(V.d,heavy?(big?1.15:.66)*(.55+.45*load):0,t,lag);set(V.p,heavy?.06:.52*(.5+.5*load),t,lag);
   set(V.tyre,clamp(cv/9)*(big?.62:.42),t,lag);set(V.skid,(c.skid||0)*clamp(cv/3)*1.5,t,.025);set(V.sk.playbackRate,(.72+cv*.018)*dop,t,.05);
   set(V.g,near2*.62,t,fresh?.09:.045);set(V.air,mix(950,7500,clamp(1-D/55)),t,.08);set(V.pan,clamp((ux*rx+uz*rz)*min(1,D/4),-.9,.9),t,.05);
   if(big){if(cv<.05&&!V.still&&D<45)burst(t,{f:3300,f2:1900,q:.6,v:.30*near2,d:.42,a:.02,to:cabin});V.still=cv<.05?1:0} // air brakes
  }
  // the nearest one with a hand on the horn
  let h=null;for(const c of near)if(c.honk){h=c;break}
  if(h){const dx=h.x-lx,dz=h.z-lz,D=max(2,hypot(dx,dz)),big=h.len>8,k=(big?.72:1)*(1+((h.id*53)%7-3)*.03);if(hooter.id!==h.id){hooter.id=h.id;const at=max(t,0);hooter.o[0].frequency.setValueAtTime(370*k,at);hooter.o[1].frequency.setValueAtTime(466*k,at)}
   set(hooter.pan,clamp((dx*rx+dz*rz)/D,-.85,.85),t,.03);set(hooter.g,.34/(1+(D/12)**1.4),t,.014)}else if(hooter.id!==null){hooter.id=null;set(hooter.g,0,t,.02)}
 }
 const mean=(W,k)=>{let v=0;for(let i=0;i<4;i++)v+=W[i][k]||0;return v/4},most=(W,k)=>{let v=0;for(let i=0;i<4;i++)v=max(v,W[i][k]||0);return v};
 return {
  door(enter,t=A.currentTime){burst(t,{f:1250,v:.13,d:.06});burst(t+.075,{f:250,v:.22,d:.16});thump(t+.27,enter?72:96,.5,.17);burst(t+.27,{f:enter?300:420,q:.8,v:.4,d:.12});burst(t+.285,{f:900,v:.12,d:.07})},
  update(s,t=A.currentTime){
   if(stopped)return;const dt=last<0?1/60:clamp(t-last,0,.1);last=t;
   const W=s.wheels&&s.wheels[0]?.x!==undefined?s.wheels:null,throttle=s.throttle??s.load??0,speed=s.speed||0,rpm=s.rpm||850,x=clamp((rpm-850)/6650),go=clamp(speed/30),cut=(s.shift>.04?.3:1)*(s.limiter&&(limit+=dt)*15%1<.5?.22:1);if(!s.limiter)limit=0;
   const load=clamp(throttle*cut*(.82+.18*(s.boost??throttle))),press=s.boost??throttle;
   // ---- engine
   const rate=rpm/REV;set(HARD.playbackRate,rate,t,.014);set(SOFT.playbackRate,rate,t,.014);
   const quick=s.limiter||s.shift>0?.008:.03;
   set(hard.gain,load**.8*(.30+.85*x)+.02*x,t,quick);set(soft.gain,(.17+.42*x)*(1-.6*load),t,quick);
   set(pipe.frequency,620+load*(1500+4300*x)+1500*x*x,t,.03);
   set(intake.g,load*(.06+.25*x),t,.04);set(intake.f,300+rpm*.135,t,.03);set(sub.g,.035+.16*load*(1-x*.6),t,.05);set(sub.f,70+rpm*.016,t,.05);
   const blow=clamp(press)*clamp((rpm-1300)/2600);boost+=(blow-boost)*(1-exp(-dt*(blow>boost?7:3)));
   set(spool.g,.42*boost*boost*load,t,.05);const hz=3300+5200*boost+rpm*.22;set(spool.f,hz,t,.05);set(whine.frequency,hz,t,.05);set(wg.gain,.0075*boost*boost,t,.05);
   if(was>.55&&throttle<.2&&boost>.38)burst(t,{f:2900,f2:1050,q:1.1,v:.22*boost,d:.24+.16*boost,a:.012,echo:1});was+=(throttle-was)*(1-exp(-dt*22));
   const pop=J.owner?J.pop:J.pops.step(s,dt);
   if(pop){burst(t,{f:240+rnd()*320,q:.9,v:.75*pop,d:.05+.05*rnd(),a:.0025,echo:1});burst(t,{f:1500+rnd()*1500,q:.8,v:.28*pop,d:.025,a:.002,echo:1});thump(t,84,.32*pop,.07)}
   if(gear&&s.gear!==gear){const up=s.gear>gear;thump(t,up?78:66,.26+.24*throttle,.10);burst(t,{f:up?210:170,q:1.1,v:.22+.26*throttle,d:.07});if(!up&&speed>4)burst(t+.02,{f:520+rpm*.05,q:.8,v:.10,d:.12,a:.02})}gear=s.gear;
   // ---- tyres and water
   const wet=W?mean(W,'wet'):.3,slip=W?most(W,'slip'):s.slip||0,spin=W?most(W,'spin'):0,locked=W?most(W,'lock'):0,rough=W?1-(W[0].road!==false)*.25-(W[1].road!==false)*.25-(W[2].road!==false)*.25-(W[3].road!==false)*.25:0,roll=clamp(speed/4);
   set(road.g,(.12+.26*rough)*go**.8*roll,t,.05);set(road.f,430+speed*13-160*rough,t,.08);
   set(hiss.g,(.034+.07*wet)*go**.75*roll,t,.05);set(splash.g,.62*wet*wet*clamp(speed/13)*roll,t,.022);set(splash.f,850+speed*22,t,.05);
   const slide=clamp((slip-.28)*1.45)*clamp((speed-2)/5),burn=max(slide,spin*.85),dry=1-clamp(wet*1.7);
   set(scrub.g,.42*burn,t,.03);set(scrub.f,560+speed*12+spin*420,t,.04);
   skid+=(max(slide,spin*.7,locked*.8)*dry-skid)*(1-exp(-dt*9));set(sg.gain,.20*skid*skid*roll,t,.03);const n=690+190*skid+speed*7+(spin>slide?170:0);set(notes[0].frequency,n,t,.05);set(notes[1].frequency,n*1.187,t,.06);
   set(lock.g,.7*locked*clamp(speed/6),t,.03);set(lock.f,250+speed*8,t,.05);
   set(wind.g,.5*go*go,t,.12);set(wind.f,260+speed*13,t,.12);
   // ---- things that happen
   let metal=0;for(const e of s.events||[]){
    if(e.type==='hit'){if(t>bump+.11){bump=t;crash(t,clamp((e.speed||0)/11))}}
    else if(e.type==='scrape')metal=max(metal,clamp((e.speed||0)/12));
    else if(e.type==='kerb'){if(t>thud+.045){thud=t;const k=e.k??.5;thump(t,e.wheel<2?72:60,.30+.55*k,.13);burst(t,{f:330,q:.8,v:.15+.3*k,d:.06})}}
    else if(e.type==='land'){thump(t,52,.4+.5*(e.k??.5),.2);burst(t,{f:260,q:.7,v:.35,d:.12})}
   }
   if(!s.events&&s.impact&&t>bump+.055){bump=t;thump(t,70,.8*s.impact,.14)}
   set(grind.gain,metal?.25+.65*metal*(.7+.3*rnd()):0,t,metal?.018:.045);
   const H=s.horn?.24:0;if(H!==horned){horned=H;set(horn.g,H,t,.014)}
   if(!!s.tick!==tick){tick=!!s.tick;burst(t,{f:tick?1650:1050,q:3,v:.05,d:.03,to:bus})}
   // ---- from the driver's seat the street is duller and the car is closer
   if(J.view!==view){view=J.view;set(cabin.frequency,view===2?1500:16000,t,.05);set(send.gain,view===2?.07:.17,t,.05)}
   if(ctx.traffic)street(t,dt,s);
  },
  stop(delay=0,t=A.currentTime){
   if(stopped)return;stopped=true;master.gain.setTargetAtTime(0,t+delay,.024);
   for(const s of sources)s.stop(t+delay+.22);sources[0].onended=()=>master.disconnect();
  }
 };
}
