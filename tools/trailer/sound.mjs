// The trailer's soundtrack: the car and the traffic from the drive logs, as the camera hears them, mixed with the score.
//   node tools/trailer/sound.mjs shots/v5t/edit.json out.wav [--logs shots/v5t/log] [--keep] [--spectrum]
//   node tools/trailer/sound.mjs test [out.wav]     makes a synthetic edit and logs with the real physics in shots/v5t/audio/test, then the sound for them
// It takes its own turn (tools/turn.sh) for the one Chrome run, so do not wrap it in turn.sh. PYTHON overrides the python used.
import fs from 'fs';import path from 'path';import {spawnSync} from 'child_process';import {fileURLToPath,pathToFileURL} from 'url';import {build} from 'esbuild';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const argv=process.argv.slice(2),flag=k=>argv.includes('--'+k),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]};
const fail=m=>{console.error('sound: '+m);process.exit(1)};
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const FF=path.join(ROOT,'node_modules/ffmpeg-static/ffmpeg.exe'),PRE=.5,TAIL=1.3;

// ============ the part that runs inside Chrome: one drive shot -> two stereo stems, already placed at the camera
async function shotInPage({shot,log,PRE,TAIL}){
 // slow motion: the shot is rendered faster by P and then played back at P, which lowers and stretches it. The root keeps a quarter-speed shot from sinking out of hearing
 const slow=shot.slow>0&&shot.slow<1?shot.slow:1,P=slow<1?Math.max(.5,Math.sqrt(slow)):1;
 const {makeCarSound}=M,SR=48000,{abs,min,max,hypot,sin,cos,exp,PI,round,floor}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
 const F=log.frames,dur=shot.dur*P,A=new OfflineAudioContext({numberOfChannels:4,length:round((PRE+dur+TAIL)*SR),sampleRate:SR});
 const out=A.createChannelMerger(4);A.destination.channelInterpretation='discrete';out.connect(A.destination);
 const fdt=log.dt||(F.length>1?(F.at(-1).t-F[0].t)/(F.length-1):1/60),num=(a,b,k)=>typeof a==='number'&&typeof b==='number'?a+(b-a)*k:a;
 const at=q=>{const x=clamp((q/P-(F[0].t||0))/fdt,0,F.length-1),i=min(F.length-2,floor(x)),k=x-i,a=F[max(0,i)],b=F[i+1]||a,near=k<.5?a:b,s={...near.s};for(const v of['rpm','speed','load','throttle','boost','slip','drift'])s[v]=num(a.s[v],b.s[v],k);
  if(s.wheels&&a.s.wheels&&b.s.wheels)s.wheels=s.wheels.map((w,j)=>({...w,slip:num(a.s.wheels[j].slip,b.s.wheels[j].slip,k),spin:num(a.s.wheels[j].spin,b.s.wheels[j].spin,k),wet:num(a.s.wheels[j].wet,b.s.wheels[j].wet,k)}));
  let dy=b.car[3]-a.car[3];dy=Math.atan2(sin(dy),cos(dy));const car=a.car.map((v,j)=>j<3?num(v,b.car[j],k):v+dy*k),cam=a.cam.map((v,j)=>num(v,b.cam[j],k));
  const cars=(near.cars||[]).map(c=>{const u=(a.cars||[]).find(d=>d.id===c.id),w=(b.cars||[]).find(d=>d.id===c.id);return u&&w?{...c,x:num(u.x,w.x,k),z:num(u.z,w.z,k)}:c});return{...near,s,car,cam,cars,index:F.indexOf(near)}};
 // each stem: gate that opens and shuts at the cuts -> straight out, and a little into the street's late echo, which may ring over the cut
 let seed=11;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const ir=A.createBuffer(2,SR*.9,SR);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const t=i/SR;lp+=((rnd()*2-1)-lp)*.3;d[i]=t<.03?0:lp*exp(-t*6.5)}}
 const stem=(ch,wet)=>{const g=A.createGain(),s=A.createChannelSplitter(2),room=A.createConvolver(),w=A.createGain(),sum=A.createGain();sum.channelCount=2;sum.channelCountMode='explicit';
  room.buffer=ir;w.gain.value=wet;g.connect(sum);g.connect(room).connect(w).connect(sum);sum.connect(s);s.connect(out,0,ch);s.connect(out,1,ch+1);
  g.gain.setValueAtTime(0,0);g.gain.setValueAtTime(0,PRE);g.gain.linearRampToValueAtTime(1,PRE+.014);g.gain.setValueAtTime(1,PRE+dur);g.gain.linearRampToValueAtTime(0,PRE+dur+.016);return g};
 const eye0=!!(shot.eye||F[0].eye),own=stem(0,eye0?.05:.16),road=stem(2,eye0?.05:.12);
 // ---- where the car is, as heard: the flat six hangs behind the rear axle
 const n=round((PRE+dur)*60)+2,geo=[];
 for(let i=0;i<n;i++){const f=at(i/60-PRE),e=f.cam,[x,y,z,yaw]=f.car,S=sin(yaw),C=cos(yaw),dx=x-S*1.5-e[12],dy=y+.5-e[13],dz=z-C*1.5-e[14],D=max(.8,hypot(dx,dy,dz));
  geo.push({D,pan:(dx*e[0]+dy*e[1]+dz*e[2])/D*clamp(D/5),front:clamp(-(dx*S+dz*C)/D,0,1),x:e[12],z:e[14],eye:!!(shot.eye||f.eye)})}
 const soft=(k,w)=>{const v=geo.map(g=>g[k]);geo.forEach((g,i)=>{let s=0,m=0;for(let j=max(0,i-w);j<=min(n-1,i+w);j++){s+=v[j];m++}g[k]=s/m})};soft('D',3);soft('pan',3);soft('front',4);
 const near=min(...geo.map(g=>g.D));
 const delay=A.createDelay(.6),air=A.createBiquadFilter(),level=A.createGain(),pan=A.createStereoPanner(),engine=A.createGain();air.type='lowpass';air.Q.value=.3;
 engine.connect(air).connect(level).connect(delay).connect(pan).connect(own);
 geo.forEach((g,i)=>{const t=i/60,set=(p,v)=>i?p.linearRampToValueAtTime(v,t):p.setValueAtTime(v,0);
  const inside=g.eye;set(level.gain,inside?1.15:max(.09,1.55/(1+(g.D/7)**1.3))*(1-.18*g.front));
  set(air.frequency,inside?18000:clamp(20000*exp(-g.D/34),1500,18000)*(1-.45*g.front));
  set(pan.pan,inside?0:clamp(g.pan*.85,-.82,.82));set(delay.delayTime,inside?0:min(.5,(g.D-near)/343))}); // the changing delay is the Doppler shift
 // ---- own car
 const ctx={},view=()=>{},car=makeCarSound(engine,ctx),st=shot.engineStart*P,on=shot.engineStart!==undefined&&shot.engineStart!==null,CATCH=.46;
 // ---- traffic: a second copy of the synthesiser with our own engine stopped, placed by its own rules; the listener moves with the camera
 const hp=A.createBiquadFilter();hp.type='highpass';hp.frequency.value=55;hp.connect(road);
 const cam={matrixWorld:{elements:F[0].cam}};let cars=[];const tctx={cam,traffic:{cars:()=>cars}},hasTraffic=F.some(f=>f.cars?.length),street=hasTraffic?makeCarSound(hp,tctx):null;
 const stats={honks:0,hits:0,horn:0,near:round(near*10)/10,far:round(max(...geo.map(g=>g.D))*10)/10};
 if(shot.off)engine.gain.value=0; // parked, not started yet
 if(on){engine.gain.setValueAtTime(0,0);engine.gain.setValueAtTime(0,PRE+st+CATCH-.05);engine.gain.linearRampToValueAtTime(1.5,PRE+st+CATCH+.03);engine.gain.setTargetAtTime(1,PRE+st+CATCH+.7,.4);
  // the starter: a geared motor labouring over each compression
  const L=floor((CATCH+.10)*SR),b=A.createBuffer(1,L,SR),d=b.getChannelData(0);let ph=0,lp=0;for(let i=0;i<L;i++){const t=i/SR,beat=.5+.5*cos(2*PI*11.5*t),f=(265+150*min(1,t*7))*(1-.16*beat);ph+=f/SR;const w=rnd()*2-1;lp+=(w-lp)*.25;
   d[i]=(.30*Math.tanh(2.2*sin(2*PI*ph))+.16*sin(2*PI*ph*3.02)+.09*sin(2*PI*ph*6.9)+.55*lp*(.4+.6*beat)+.35*sin(2*PI*58*t)*beat)*(.55+.45*beat)*clamp(t/.006)*clamp((L/SR-t)/.09)*.55}
  const s=A.createBufferSource();s.buffer=b;const wall=A.createBiquadFilter(),sg=A.createGain();wall.type='lowpass';wall.frequency.value=eye0?1300:5200;sg.gain.value=eye0?.30:.21;s.connect(wall).connect(sg).connect(air);s.start(PRE+st)}
 // frames are written at the log's own rate; the first one is held during the pre-roll without its one-off events
 let used=-1;const step=1/60;for(let i=0;i*step<PRE+dur;i++){
  const T=i*step,t=T-PRE,f=at(t),g=geo[min(n-1,i)],s={...f.s,events:[]};if(t>=-.001)while(used<f.index)s.events.push(...(F[++used].s.events||[])); // each event sounds once, whatever the log's rate
  if(on){const q=t-st-CATCH;if(q<0){s.rpm=max(1,240);s.load=s.throttle=.2;s.boost=0}else{s.rpm=max(s.rpm||900,950)+1750*exp(-(((q-.27)/.2)**2));const k=q<.34?.62:0;s.load=max(s.load||0,k);s.throttle=max(s.throttle||0,k)}}
  ctx.juice.view=g.eye?2:0;car.update(s,T);
  if(t>=0){for(const e of s.events)if(e.type==='hit')stats.hits++;if(s.horn)stats.horn++;if(f.cars?.some(c=>c.honk))stats.honks++}
  if(street){cars=f.cars||[];const up=f.cam[13]-f.car[1]-1; // the game's traffic knows no height; from a crane or a drone the cars are moved out to their true distance
   if(up>2.5)cars=cars.map(c=>{const dx=c.x-f.cam[12],dz=c.z-f.cam[14],d=max(.5,hypot(dx,dz)),k=hypot(d,up)/d;return{...c,x:f.cam[12]+dx*k,z:f.cam[14]+dz*k}});cam.matrixWorld.elements=f.cam;const a=geo[max(0,i-2)],b=geo[min(n-1,i+2)],w=(min(n-1,i+2)-max(0,i-2))/60/P*slow,cl=v=>clamp(v,-60,60);tctx.juice.view=g.eye?2:0;
   street.update({rpm:1,gear:1,speed:0,load:0,throttle:0,boost:0,shift:0,events:[],v:{x:cl((b.x-a.x)/w),z:cl((b.z-a.z)/w)}},T)}
 }
 const B=await A.startRendering(),pack=(a,b)=>{const L=B.getChannelData(a),R=B.getChannelData(b),o0=round(PRE*SR),N=floor((L.length-o0-1)/P),o=new Float32Array(N*2);for(let i=0;i<N;i++){const x=i*P+o0,j=floor(x),k=x-j;o[i*2]=L[j]+(L[j+1]-L[j])*k||0;o[i*2+1]=R[j]+(R[j+1]-R[j])*k||0}const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
 return{own:pack(0,1),road:pack(2,3),stats};
}
async function render(jobFile){
 const job=read(jobFile),{CHROME}=await import('../chrome.mjs'),p=(await import('puppeteer-core')).default;
 const r=await build({stdin:{contents:"export {makeCarSound} from './src/city/carsound.js'",resolveDir:ROOT},bundle:true,format:'iife',globalName:'M',write:false,logLevel:'error'});
 const b=await p.launch({executablePath:CHROME,headless:true,args:['--disable-gpu'],protocolTimeout:120000});
 try{const work=job.shots.filter(s=>s.log);
  const one=async()=>{const g=await b.newPage();g.on('pageerror',e=>console.log('PAGEERR',e.message));await g.goto('about:blank');await g.addScriptTag({content:r.outputFiles[0].text});
   for(let s;s=work.shift();){const log=s.log==='made up'?still(s):read(s.log);for(const f of log.frames)if(f.cars)f.cars=f.cars.filter(c=>Math.hypot(c.x-f.cam[12],c.z-f.cam[14])<95); // less to hand over
    const q=await g.evaluate(shotInPage,{shot:s,log,PRE,TAIL});for(const k of['own','road'])fs.writeFileSync(path.join(job.dir,`${s.id}.${k}.f32`),Buffer.from(q[k],'base64'));
    s.stats=q.stats;console.log(`  ${s.id.padEnd(10)} ${s.dur.toFixed(2)}s  camera ${q.stats.near}-${q.stats.far} m from the engine  horn ${q.stats.horn}f  honks ${q.stats.honks}f  hits ${q.stats.hits}`)}};
  await Promise.all([one(),one(),one()]);fs.writeFileSync(jobFile,JSON.stringify(job,null,1));
 }finally{await b.close()}
}
// a parked car five metres away, for a shot that starts the engine but has no log
const still=s=>({dt:1/60,frames:Array.from({length:Math.ceil(s.dur*60)+1},(_,i)=>({t:i/60,s:{rpm:900,gear:1,speed:0,mph:0,load:0,throttle:0,boost:0,shift:0,events:[]},car:[0,0,0,0],cam:[1,0,0,0,0,1,0,0,0,0,1,0,1,1.5,-5,1],eye:!!s.eye,cars:[]}))});

// ============ a stand-in for the film: the real physics, invented cameras and traffic
async function synthetic(dir){
 fs.mkdirSync(path.join(dir,'log'),{recursive:true});
 const lib=path.join(dir,'physics.mjs');await build({stdin:{contents:"export {makeDrive} from './src/city/drive.js';export * as T from 'three'",resolveDir:ROOT},bundle:true,format:'esm',platform:'node',outfile:lib,logLevel:'error'});
 const {T,makeDrive}=await import(pathToFileURL(lib));
 const rig=(wet=.15)=>{const root=new T.Group(),wheels={};for(const k of['fl','fr','rl','rr']){const h=wheels[k]=new T.Group();root.add(h);h.position.set(k[1]==='l'?.79:-.79,.35,k[0]==='f'?1.225:-1.225)}
  const d=makeDrive({T,terrain:{BOUNDS:{x0:-900,x1:900,n0:-1600,n1:900},groundAt:()=>({road:true,y:0}),wetAt:()=>wet},car:{root,wheels},solids:[]});d.enter();return d};
 const gas={throttle:1},no={},eyeAt=s=>[s.p.x,s.p.y+1.15,s.p.z,s.p.x+Math.sin(s.yaw)*9,1.1,s.p.z+Math.cos(s.yaw)*9],chase=(s,back=6.2,up=1.9)=>[s.p.x-Math.sin(s.yaw)*back,s.p.y+up,s.p.z-Math.cos(s.yaw)*back,s.p.x,.8,s.p.z];
 let side=null;const pass=(ahead,off)=>s=>{side??=[s.p.x+Math.sin(s.yaw)*ahead+Math.cos(s.yaw)*off,1.1,s.p.z+Math.cos(s.yaw)*ahead-Math.sin(s.yaw)*off];return[...side,s.p.x,.7,s.p.z]};
 const still2=(x,y,z)=>s=>[s.p.x+x,y,s.p.z+z,s.p.x,.7,s.p.z],list=[
  {id:'headlight',dur:1.8,in:()=>no,cam:still2(.9,.8,3)},{id:'dials',dur:2.4,engineStart:.5,eye:true,in:()=>no,cam:eyeAt},{id:'tail',dur:1.8,in:()=>no,cam:still2(-1,.7,-3.4)},
  {id:'launch',dur:2.4,in:t=>t<.15?no:gas,cam:s=>chase(s)},{id:'pass',dur:1.8,run:3.4,in:()=>gas,cam:pass(30,4)},{id:'seat',dur:2.4,eye:true,run:2.2,in:t=>t<1.8?gas:{brake:.6},cam:eyeAt},
  {id:'slide',dur:2.4,run:2.6,in:t=>t<.2?gas:t<1.4?{handbrake:true,steer:1}:{throttle:.8,steer:-.4},cam:s=>chase(s,8,2.4)},{id:'horn',dur:2.4,run:2,traffic:1,in:()=>({throttle:.35}),tweak:(s,t)=>{s.horn=t>.8&&t<1.3},cam:s=>chase(s)},
  {id:'wheel',dur:1.2,run:3,wet:.8,in:()=>gas,cam:s=>[s.p.x+Math.cos(s.yaw)*1.7,.5,s.p.z-Math.sin(s.yaw)*1.7,s.p.x+Math.sin(s.yaw)*6,.5,s.p.z+Math.cos(s.yaw)*6]},{id:'splash',dur:2.4,slow:.3,run:3.4,wet:.8,in:()=>gas,cam:pass(8,3)},
  {id:'flat',dur:2.4,run:4,traffic:1,in:t=>t<1.8?gas:no,cam:s=>chase(s,7)},{id:'joke',dur:2.6,sting:true,traffic:1,in:()=>no,cam:still2(4,1.6,-5)}];
 const W=(id,dur)=>({id,kind:'walk',dur}),order=[W('open',3.4),W('crowd',2.4),W('bus',3),W('arcade',2.4),W('rain',2.6),'headlight','dials','tail','launch','pass','seat',W('street',1.2),'slide','wheel','horn','splash','flat','pass','seat','lost','wheel','slide','launch','horn','flat','joke'];
 let start=0;const shots=order.map(q=>{const l=typeof q==='string'?list.find(z=>z.id===q)||{id:q,dur:1.8}:q;if(l.sting)start+=.6+4.8;const o={id:l.id,kind:l.kind||'drive',dur:l.dur,start:+start.toFixed(4),...(l.eye?{eye:true}:{}),...(l.slow?{slow:l.slow}:{}),...(l.sting?{sting:true}:{}),...(l.engineStart?{engineStart:l.engineStart}:{})};start+=l.dur;return o}),black=shots.at(-1).start-5.4;
 fs.writeFileSync(path.join(dir,'edit.json'),JSON.stringify({fps:30,shots,blackAt:+black.toFixed(3),titleAt:+(black+.6).toFixed(3),total:+start.toFixed(3)},null,1));fs.rmSync(path.join(dir,'log/lost.json'),{force:true});
 for(const l of list){if(l.kind)continue;side=null;const d=rig(l.wet);for(let i=0;i<(l.run||0)*60;i++)d.update(i/60,1/60,l.in(-1));const p=d.state.p,yaw=d.state.yaw,m=new T.Object3D(),frames=[];
  const cars=l.traffic?[{id:1,type:'decker',x:p.x-3.4,z:p.z+70,yaw:Math.PI,len:10.9,wid:2.5,v:9,a:0},{id:2,type:'saloon',x:p.x+3.2,z:p.z+38,yaw:Math.PI,len:4.7,wid:1.84,v:13,a:.4},{id:3,type:'van',x:p.x+3.5,z:p.z+100,yaw:0,len:5.3,wid:2,v:4,a:0}]:[];
  for(let i=0,ev=[];i<=l.dur*60;i++){const t=i/60,real=t*(l.slow||1);d.update(20+real,1/60*(l.slow||1),l.in(real));ev.push(...d.state.events.map(e=>({...e})));if(i&1)continue;const s=JSON.parse(JSON.stringify({...d.state,wheels:d.state.wheels.map(w=>({...w}))}));s.events=ev;ev=[];l.tweak?.(s,t);const c=l.cam({...d.state,p:d.state.p});
   m.position.set(c[0],c[1],c[2]);const mm=new T.Matrix4().lookAt(new T.Vector3(c[0],c[1],c[2]),new T.Vector3(c[3],c[4],c[5]),new T.Vector3(0,1,0)).setPosition(c[0],c[1],c[2]);
   for(const q of cars){q.z+=Math.cos(q.yaw)*q.v/30;q.honk=q.id===2&&t>.7&&t<1.2;q.skid=0}
   frames.push({t,s,car:[d.state.p.x,d.state.p.y,d.state.p.z,d.state.yaw],cam:[...mm.elements],eye:!!l.eye,cars:cars.map(q=>({...q}))})}
  fs.writeFileSync(path.join(dir,'log',l.id+'.json'),JSON.stringify({id:l.id,dt:1/30,frames}))}
 return path.join(dir,'edit.json');
}

// ============ the job
if(argv[0]==='--render'){await render(argv[1]);process.exit()}
const T0=Date.now(),TEST=path.join(ROOT,'shots/v5t/audio/test');let [editFile,outFile]=argv,logs;
if(editFile==='test'){editFile=await synthetic(TEST);outFile=outFile&&!outFile.startsWith('--')?outFile:path.join(TEST,'out.wav')}
if(!editFile||!outFile||outFile.startsWith('--'))fail('usage: node tools/trailer/sound.mjs shots/v5t/edit.json out.wav');
if(!fs.existsSync(editFile))fail('no '+editFile);
const edit=read(editFile),name=path.basename(outFile).replace(/\.\w+$/,'');logs=opt('logs',path.join(path.dirname(editFile),'log'));
const dir=path.join(ROOT,'shots/v5t/audio/work-'+name);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
let clock=0;const notes=[];
const shots=edit.shots.map((s,i)=>{if(!(s.dur>0))fail(`shot ${s.id} has no length`);const o={...s,id:String(s.id),key:i+'-'+s.id,start:s.start??clock};clock=o.start+o.dur;const f=path.join(logs,o.id+'.json'),drive=o.kind!=='walk';o.moving=drive;
 if(drive||fs.existsSync(f)){try{const l=read(f),end=l.frames.at(-1).t;if(l.frames.length>1){o.log=path.resolve(f);o.moving=drive&&l.frames.some(q=>q.s.speed>1.5);o.close=drive&&l.frames.some(q=>q.eye||Math.hypot(q.cam[12]-q.car[0],q.cam[14]-q.car[2])<7);const jam=drive&&l.frames.filter(q=>q.s.speed<.3&&q.s.load>.8).length,hits=l.frames.reduce((a,q)=>a+(q.s.events||[]).filter(e=>e.type==='hit').length,0);if(jam>5||hits)notes.push(`${o.id}: ${hits} hits in the log${jam>5?', and the car stands still on full throttle for '+(jam*(l.dt||1/60)).toFixed(1)+'s':''}; it will sound like that`);if(!drive)o.off=true;if(end<o.dur-.1)notes.push(`${o.id}: the log stops at ${end.toFixed(2)}s but the shot lasts ${o.dur}s; its last frame is held`)}else throw Error('empty')}catch(e){notes.push(`${o.id}: ${fs.existsSync(f)?'log cannot be read ('+e.message+')':'NO LOG at '+f}; `+(o.engineStart!=null?'a parked car is used for the engine start':'no car sound, this shot is left to the score'))}}
 if(!o.log&&o.engineStart!=null)o.log='made up';return o});
const ig=shots.findIndex(s=>s.engineStart!=null),ends=Math.max(...shots.map(s=>s.start+s.dur));for(let i=0;i<ig;i++)if(!shots[i].moving)shots[i].off=true; // nobody has turned the key yet
const total=Math.max(ends,edit.total||0);let titleAt=edit.titleAt;if(titleAt==null){titleAt=shots.at(-1).start;notes.push('no titleAt: the last shot is taken as the title')}if(titleAt>total-1)notes.push(`titleAt ${titleAt} leaves only ${(total-titleAt).toFixed(2)}s for the last chord; the sound still ends with the picture`);
const blackAt=edit.blackAt!=null&&edit.blackAt<titleAt?edit.blackAt:null;
shots.forEach((s,i)=>{const w=i?shots[i-1].start+shots[i-1].dur:0;if(Math.abs(s.start-w)>.5/(edit.fps||30)&&s.start<(blackAt??titleAt))notes.push(`${s.id} starts at ${s.start} but the shot before ends at ${w.toFixed(3)}`)});
const first=shots.slice(ig+1).find(s=>s.moving&&!s.sting&&s.start<titleAt),dropAt=edit.dropAt??first?.start??null;console.log(dropAt==null?'no drop found: the groove is left out':`the drop is at ${dropAt}s (${edit.dropAt!=null?'dropAt':`${first.id}, the first moving shot${ig<0?'':' after the engine start'}`})`);
const sting=shots.find(s=>s.sting)?.start??null;
for(const s of shots)s.id=s.key; // the same take may be used twice
const job={dir,out:path.resolve(outFile),total,titleAt,blackAt,dropAt,sting,shots},jobFile=path.join(dir,'job.json');fs.writeFileSync(jobFile,JSON.stringify(job,null,1));
for(const n of notes)console.log('! '+n);
const run=(cmd,args,o={})=>{const r=spawnSync(cmd,args,{cwd:ROOT,stdio:'inherit',...o});if(r.error)return r.error;if(r.status)fail(`${path.basename(cmd)} ${args[0]} failed (${r.status})`)};
if(shots.some(s=>s.log)){const a=['tools/turn.sh',process.execPath.replace(/\\/g,'/'),'tools/trailer/sound.mjs','--render',jobFile.replace(/\\/g,'/')];console.log('car and traffic');
 if(run('sh',a)&&run('C:/Program Files/Git/bin/sh.exe',a))fail('no sh found for tools/turn.sh')}
const T1=Date.now();if(run(process.env.PYTHON||'python',['tools/trailer/score.py',jobFile]))fail('python not found; set PYTHON');
const m=spawnSync(FF,['-hide_banner','-i',job.out,'-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'}).stderr,sum=m.slice(m.lastIndexOf('Summary:'));
console.log(`ffmpeg: ${sum.match(/I:\s+(\S+ LUFS)/)?.[1]}, range ${sum.match(/LRA:\s+(\S+ LU)/)?.[1]}, true peak ${sum.match(/Peak:\s+(\S+ dBFS)/)?.[1]}, length ${m.match(/Duration: (\S+),/)?.[1]} (picture ${total.toFixed(3)}s)`);
if(flag('spectrum')||argv[0]==='test'){const png=job.out.replace(/\.wav$/,'.png');spawnSync(FF,['-y','-hide_banner','-i',job.out,'-lavfi','showspectrumpic=s=1800x700:legend=1:scale=log:fscale=log:drange=90','-frames:v','1',png]);console.log(png)}
if(!flag('keep'))for(const f of fs.readdirSync(dir))if(f.endsWith('.f32'))fs.rmSync(path.join(dir,f));
console.log(`${job.out}  (${((T1-T0)/1000).toFixed(0)}s car + ${((Date.now()-T1)/1000).toFixed(0)}s score and mix)`);
for(const n of notes)console.log('! '+n);
