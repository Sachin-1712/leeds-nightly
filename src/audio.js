// Street sound made on the spot: drizzle, traffic hum, crowd murmur, wet footsteps, and an arcade echo. OWNER: lead
export function makeAudio(){
 let A=null,on=false,N={},step=0,target=0;
 const noise=(s,brown)=>{const b=A.createBuffer(2,A.sampleRate*s,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}const f=Math.floor(A.sampleRate*.25);for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[d.length-f+i]*(1-k)}}return b};
 const loop=(b,to,cut=0)=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=b.duration-.25;s.connect(to);s.start();return s};
 const filt=(type,f,q=.7)=>{const x=A.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x},gain=v=>{const g=A.createGain();g.gain.value=v;return g};
 const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[0]};
 function build(ctx){A=ctx;N.out=gain(0);const lim=A.createDynamicsCompressor();chain(N.out,lim,A.destination);
  N.white=noise(5);N.brown=noise(7,1);
  N.rain=gain(.05);loop(N.white,chain(filt('highpass',1800),filt('lowpass',N.rainCut=7800),N.rain,N.out));
  N.patter=gain(.02);loop(N.white,chain(filt('bandpass',950,.9),N.patter,N.out)).playbackRate.value=.61;
  N.hum=gain(.16);loop(N.brown,chain(filt('lowpass',170),N.hum,N.out));
  // echo for the arcades
  const ir=A.createBuffer(2,A.sampleRate*1.7,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++){const t=i/A.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*3.6)*(t<.012?t/.012:1)}}const cv=A.createConvolver();cv.buffer=ir;N.wet=gain(0);chain(cv,N.wet,N.out);N.bus=gain(1);N.bus.connect(N.out);N.bus.connect(cv);
  // murmur: a dozen indistinct talkers, each a buzzing source through moving formants
  N.talk=gain(0);N.talk.connect(N.bus);N.voices=Array.from({length:12},(_,i)=>{const o=A.createOscillator(),f0=i%2?105+i*5:180+i*7;o.type='sawtooth';o.frequency.value=f0;const g=gain(0),p=A.createStereoPanner?.()||gain(1);if(p.pan)p.pan.value=(i/11*2-1)*.8;const a=filt('bandpass',500,5),b=filt('bandpass',1500,7),lp=filt('lowpass',2100);o.connect(a);o.connect(b);a.connect(lp);const bg=gain(.35);b.connect(bg);bg.connect(lp);chain(lp,g,p,N.talk);o.start();return{o,f0,g,a,b,next:0,on:0}});
 }
 const babble=t=>{for(const v of N.voices)while(v.next<t+.25){const s=Math.max(t,v.next),d=.09+Math.random()*.16;if(Math.random()<.07)v.on=Math.random()<.6?1:0;const l=v.on&&Math.random()<.86?.05+Math.random()*.07:0;v.g.gain.setTargetAtTime(l,s,.022);v.g.gain.setTargetAtTime(l*.35,s+d*.65,.03);v.a.frequency.setTargetAtTime(300+Math.random()*500,s,.03);v.b.frequency.setTargetAtTime(900+Math.random()*1300,s,.03);v.o.frequency.setTargetAtTime(v.f0*(.88+Math.random()*.3),s,.05);v.next=s+d}};
 const foot=(speed,dry)=>{const t=A.currentTime,s=A.createBufferSource(),g=gain(0),f=filt('bandpass',dry?420:300+Math.random()*120,1.1),h=filt('highpass',dry?2600:1500),hg=gain(dry?.05:.13);s.buffer=N.white;s.connect(f);f.connect(g);s.connect(h);h.connect(hg);hg.connect(g);g.connect(N.bus);const v=(.16+.05*speed)*(.8+Math.random()*.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+(dry?.10:.17));s.start(t,Math.random()*3,.3)};
 return{get on(){return on},build,nodes:N,babble,foot,
  rest(away){if(!A)return;if(away)A.suspend();else if(on&&A.state!=='running')A.resume().catch(()=>{})},
  async toggle(v=!on){on=v;if(v&&!A)build(new(window.AudioContext||window.webkitAudioContext)());if(!A)return on;if(v)await A.resume();N.out.gain.setTargetAtTime(v?1.6:0,A.currentTime,.25);if(!v)setTimeout(()=>{if(!on)A.suspend()},1200);return on},
  // inside 0..1 = under an arcade roof, near = people within earshot
  update({inside,near,stride,speed}){if(!on||!A)return;const t=A.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.35);s(N.rain.gain,.05*(1-.86*inside));s(N.patter.gain,.02*(1-.5*inside));s(N.hum.gain,.16*(1-.6*inside));s(N.wet.gain,.42*inside);s(N.talk.gain,Math.min(.95,.12+near*.055));babble(t);if(stride!==step){step=stride;if(speed>.4)foot(speed,inside>.5)}}};
}
