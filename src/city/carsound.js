// Built only on the gesture-unlocked street audio bus. Optional clock for offline tests.
export function makeCarSound(out){
 const A=out.context,master=A.createGain(),sources=[],voices=[];
 master.gain.value=.42;master.connect(out);
 let seed=97,oldGear=1,oldTick=false,bump=-1,stopped=false;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
 const white=A.createBuffer(1,A.sampleRate*2,A.sampleRate),data=white.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=random();
 function voice(f,type,cut,q=1){
  const src=f?A.createOscillator():A.createBufferSource(),g=A.createGain(),filter=A.createBiquadFilter();
  if(f){src.frequency.value=f;src.type='sine'}else{src.buffer=white;src.loop=true;src.playbackRate.value=1+random()*.12}
  filter.type=type;filter.frequency.value=cut;filter.Q.value=q;
  g.gain.value=0;src.connect(filter).connect(g).connect(master);src.start();sources.push(src);
  return (t,vol,hz,fc,lag=.032)=>{
   g.gain.setTargetAtTime(vol,t,lag);
   if(hz)src.frequency.setTargetAtTime(hz,t,.023);
   if(fc)filter.frequency.setTargetAtTime(fc,t,.05);
  };
 }
 // Six firing pulses per two crank turns. Unequal bank paths leave half-orders.
 for(const order of [1,1.5,3,4.5,6,9,12,15,18,24])voices.push(voice(14*order,'lowpass',950));
 const intake=voice(0,'bandpass',580,2),road=voice(0,'highpass',2400),wind=voice(0,'lowpass',390),
 skid=voice(0,'bandpass',1450,5),exhaust=voice(0,'lowpass',140),horn=[410,508].map(f=>voice(f,'lowpass',1600));
 function pulse(t,f,amp,d){
  const s=A.createBufferSource(),g=A.createGain(),b=A.createBiquadFilter();
  s.buffer=white;b.type='bandpass';b.frequency.value=f;b.Q.value=1.3;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(b).connect(g).connect(master);s.start(t,.3,d+.01);
 }
 return {
  door(enter,t=A.currentTime){pulse(t,1250,.34,.075);pulse(t+.075,250,.64,.18);pulse(t+.27,enter?95:140,1.55,.26);pulse(t+.28,730,.28,.09)},
  update(s,t=A.currentTime){
   if(stopped)return;
   const f=s.rpm/60,load=s.load*(s.shift>.04?.36:1),k=Math.min(1,s.speed/38),over=s.load<.05&&s.rpm>2200;
   const base=.048+.098*load+.035*k,cut=440+load*1950+f*5;
   const weights=[.22,.48,1,.21,.57,.36,.22,.13,.105,.07];
   [1,1.5,3,4.5,6,9,12,15,18,24].forEach((n,i)=>voices[i](t,base*weights[i],f*n*(1+.003*Math.sin(t*27+i*.22)),cut));
   intake(t,.32*load+.04,0,330+f*8);exhaust(t,over?.65:.21+.34*load,0,120+f*2);
   road(t,.105*k**.72);wind(t,.46*k*k);skid(t,s.slip*Math.min(1,k*4)*.48,0,900+530*k);
   for(const h of horn)h(t,s.horn?.13:0,0,0,.012);
   if(s.gear!==oldGear)pulse(t,155,.74,.105);
   if(s.tick!==oldTick)pulse(t,s.tick?1650:1050,.19,.038);
   if(s.impact&&t>bump+.055){pulse(t,104,1.7*s.impact,.16);bump=t}
   oldGear=s.gear;oldTick=s.tick;
  },
  stop(delay=0,t=A.currentTime){
   if(stopped)return;stopped=true;
   master.gain.setTargetAtTime(0,t+delay,.024);
   for(const s of sources)s.stop(t+delay+.22);
   sources[0].onended=()=>master.disconnect();
  }
 };
}
