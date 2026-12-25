// The v5 trailer's shot list, filmed by tools/trailer/film.mjs from the real page. A "take" is the real game: real physics and
// real traffic with a scripted driver, stepped in fixed time so that it comes out the same every run. Cuts sit on the beat (18 pictures).
import * as T3 from 'three';
import {carAt,PARK} from '../../src/city/cine.js';
import {groundAt,heightAt,kerb} from '../../src/city/terrain.js';
import {wetAt} from '../../src/city/wetness.js';
const {sin,cos,atan2,hypot,min,max,abs,PI,round,sqrt}=Math,cl=(x,a=0,b=1)=>max(a,min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*k):a+(b-a)*k,turn=x=>atan2(sin(x),cos(x)),B=18/30;
const L=globalThis.LEEDS,LINE={};for(const line of['east','bars']){const P=LINE[line]=[];for(let s=0;s<=430;s++){const q=carAt({line,s,v:0},0);if(s>20&&hypot(q.x-P[s-1].x,q.n-P[s-1].n)<.2)break;P.push(q)}}
const G=(x,n,h)=>[x,groundAt(x,n).y+h,-n],GP=(x,n,h)=>L.GP(x,n,h).toArray();
// a point in the car's frame, flat on the road: metres right, up, forward. mount: bolted to the body, moving with its springs
const rel=(c,r,u,f,yaw=c.yaw)=>{const s=sin(yaw),k=cos(yaw);return[c.x-k*r+s*f,heightAt(c.x,c.n)-.11+u,-c.n+s*r+k*f]};
const mount=(r,u,f)=>L.cam.position.clone().set(-r,u,f).applyMatrix4(L.city.car.root.matrixWorld).toArray();
// a hand that is never quite still
const hand=(v,t,a,k=0)=>[v[0]+a*(sin(t*1.7+k)+.5*sin(t*3.9+k*2)+.2*sin(t*8.3+k)),v[1]+a*.8*(sin(t*2.1+k*3)+.4*sin(t*4.7+k)+.2*sin(t*9.1)),v[2]+a*(sin(t*1.4+k*1.3)+.5*sin(t*3.3+k))];
// a driver: keeps `lat` metres to the left of a line at a wanted speed
const driver=()=>{let s=null;return(st,{line='east',v=12,lat=0,look=5}={})=>{const P=LINE[line],x=st.p.x,n=-st.p.z,d=i=>hypot(P[i].x-x,P[i].n-n);if(s===null){s=0;P.forEach((q,i)=>{if(d(i)<d(s))s=i})}while(s<P.length-2&&d(s+1)<d(s))s++;
  const q=P[min(P.length-1,round(s+look+st.speed*.45))],ux=sin(q.yaw),un=-cos(q.yaw),e=turn(atan2(q.x-un*lat-x,-(q.n+ux*lat-n))-st.yaw),dv=v-st.speed;return{throttle:cl(dv*.45+.12),brake:dv<-1.2?cl(-dv*.16):0,steer:cl(e*2.6-(st.rate||0)*.12,-1,1),s}}};
const parked=(o={})=>({...carAt({line:'east',s:PARK.s,v:0,park:1,from:99,...o},0)});
const spin=(l,s,F)=>l<.25?F.drive(s,{v:18}):l<1.25?{handbrake:true,steer:-1}:l<2.55?{throttle:0,steer:-1}:{throttle:1,steer:.1};
// camera: {e eye, l what it looks at, fov, ap aperture in metres (0 = everything sharp), foc distance in focus (default: what it looks at)}
export const TAKES={
 // ---- the city
 aerial:{d:5*B,T0:93,still:1,cam:l=>{const k=l/(5*B);return{e:mix(G(-166,146.2,13.5),G(-143,143,9),k),l:mix(G(-60,129,2.2),G(-60,128.6,2.6),k),fov:27,ev:1.25}}},
 puddle:{d:4*B,T0:12,walk:1,cam:l=>{const k=l/(4*B);return{e:mix(GP(-45.6,26.6,.15),GP(-45.3,28,.19),k),l:mix(GP(-43.2,46,1.1),GP(-42.9,47,1.35),k),fov:30,ap:.03,foc:mix(5,17,ss(.1,.75,k))}}},
 crowd:{d:3*B,sound:'crowd',T0:18,walk:1,cam:l=>{const k=l/(3*B);return{e:hand(mix(GP(-47.2,14,1.55),GP(-46.9,15,1.57),k),l,.006),l:mix(GP(-43.6,44,1.6),GP(-43.2,45,1.65),k),fov:15,ap:.055,foc:mix(15,12.5,k)}}},
 dome:{d:4*B,T0:57,walk:1,cam:l=>{const k=l/(4*B),P=(d,u,y)=>L.C.S&&L.PP(d,u,y);return{e:mix(P(20.6,-1.2,1.5),P(23.6,-.9,1.6),k),l:mix(P(28,.6,7.2),P(28,.4,11),ss(0,1,k)),fov:52}}},
 bus:{d:4*B,sound:'bus',T0:46.8,still:1,cam:l=>{const k=l/(4*B);return{e:hand(mix(G(-114.5,133.4,.5),G(-111,132.9,.62),k),l,.004),l:mix(G(-111,143,2.5),G(-108.6,142.6,2),k),fov:38}}},
 // ---- the car, waiting
 lamp:{d:3*B,T0:60,still:1,car:{lights:1.0},start:.35,cam:(l,c)=>{const k=l/(3*B);return{e:rel(c,mix(1.75,1.55,k),.78,mix(3.55,3.35,k)),l:rel(c,.62,.7,1.8),fov:24,ap:.022}}},
 wheel:{d:2*B,T0:62,still:1,car:{},cam:(l,c)=>{const k=l/(2*B);return{e:rel(c,mix(-2.0,-1.95,k),mix(.3,.44,k),mix(.75,1.0,k)),l:rel(c,-.8,.35,1.24),fov:32,ap:.03,ev:1.25}}},
 tail:{d:2*B,T0:64,still:1,car:{lights:-1,brake:.25},cam:(l,c)=>{const k=l/(2*B);return{e:rel(c,mix(1.15,.7,k),.82,-3.5),l:rel(c,mix(.35,.1,k),.76,-2.1),fov:27,ap:.025}}},
 dials:{d:3*B,T0:49.6,still:1,car:{lights:-1,rev:1},eye:1,cam:l=>{const k=l/(3*B);return{e:mount(.37,mix(1.095,1.075,k),mix(-.2,-.12,k)),l:mount(.37,.842,.55),fov:21,ap:.007,ev:1.15}}},
 // ---- the drop
 launch:{d:4*B,T0:53,home:1,pre:.8,go:(l,s,F)=>l<.02?{throttle:0,brake:1}:{throttle:1,steer:F.drive(s,{lat:l<1.1?PARK.lat:PARK.lat*(1-ss(1.1,2.6,l))}).steer},cam:l=>{const p=LINE.east[round(PARK.s)],c={x:-105,n:141.3,yaw:p.yaw},q=here();return{e:hand(rel(c,.95,.36,-4.9),l,.004),l:rel(q,0,.62,0),fov:38,ap:.012,foc:max(3,hypot(q.x-c.x,q.n-c.n)+4.5)}}},
 chase:{d:4*B,T0:347,at:['east',152],pre:3,go:(l,s,F)=>F.drive(s,{v:20}),game:0},
 wheelcam:{d:2*B,T0:347,at:['east',160],pre:3,go:(l,s,F)=>F.drive(s,{v:19,lat:-.6}),cam:l=>({e:hand(mount(-1.42,.5,-2.7),l,.006,2),l:mount(-.95,.42,2.2),fov:52,ev:1.2})},
 side:{d:2*B,T0:293,at:['east',235],pre:3,go:(l,s,F)=>F.drive(s,{v:17,lat:-2.3}),cam:(l,c)=>({e:hand(rel(c,-4.5,.75,mix(1.9,.3,l/(2*B))),l,.012),l:rel(c,-.4,.62,mix(.5,-.1,l/(2*B))),fov:40,ap:.03,ev:1.2})},
 splash:{d:4*B,slow:.34,T0:104,at:['east',239],pre:3.2,go:(l,s,F)=>F.drive(s,{v:20,lat:-1}),cam:(l,c)=>({e:G(33.5,107.2,.35),l:rel(c,0,.5,.6),fov:30,ap:.03,ev:1.1})},
 seat:{d:2*B,T0:77,at:['east',215],pre:3,eye:1,go:(l,s,F)=>F.drive(s,{v:18}),game:2},
 weave:{d:2*B,T0:266,at:['east',240],pre:3,go:(l,s,F)=>F.drive(s,{v:21,lat:-1.1}),cam:l=>({e:hand(mount(0,.52,2.45),l,.004),l:mount(0,.62,12),fov:62})},
 turn:{d:4*B,T0:113,at:['bars',165],pre:3.4,go:(l,s,F)=>{if(F.t0===undefined&&s.p.x>-43)F.t0=l;const i=F.drive(s,{line:'bars',v:13.5,look:7,lat:F.t0===undefined?-1.6:0});if(F.t0===undefined)return i;const q=l-F.t0;return q<.8?{handbrake:true,steer:1}:q<2.6?{...i,throttle:1,brake:0}:i},cam:(l,c)=>({e:hand(G(-27.5,134.5,.55),l,.006),l:rel(c,0,.6,0),fov:34,ap:.02})},
 spinlow:{d:4*B,T0:383,at:['east',152],pre:2.6,go:spin,cam:(l,c)=>({e:hand(G(-52.5,128.2,.4),l,.006),l:rel(c,0,.6,0),fov:34,ap:.018})},
 spintop:{d:2*B,T0:383,at:['east',152],pre:2.6,skip:1.2,go:spin,cam:l=>({e:G(-62.5-l*.5,127.6,13.5),l:G(-62.4-l*.5,127.6,0),up:[.2,0,-1],fov:46})},
 flame:{d:2*B,T0:59,at:['east',60],pre:4.4,go:(l,s,F)=>{const i=F.drive(s,{v:60});return l<.12?{...i,throttle:1,brake:0,shiftDown:l>-1.6&&round(l*30)%4<2}:{steer:i.steer}},cam:(l,c)=>({e:hand(rel(c,mix(.9,.6,l/1.2),.42,-4.6),l,.01),l:rel(c,0,.5,-2),fov:24,ap:.02})},
 cut:{d:3*B,T0:194,put:[-88.5,137.4,-PI/2-.4],pre:.1,go:()=>({handbrake:true}),cam:(l,c)=>({e:hand(G(-93.6,128.7,.7),l,.008),l:mix(G(-98.5,138,1),G(-93.2,138,1),ss(0,1,l/(2.6*B))),fov:38,ap:.018,foc:9.3})},
 people:{d:3*B,T0:311,at:['east',146],pre:3,go:(l,s,F)=>F.drive(s,{v:17}),cam:(l,c)=>({e:hand(G(-86.6,122.6,1.62),l,.008),l:mix(G(-80,132,1.1),rel(c,0,.7,0),.5),fov:42,ap:.02,foc:10})},
 drone:{d:2*B,T0:347,at:['east',170],pre:3,go:(l,s,F)=>F.drive(s,{v:20}),cam:(l,c)=>({e:hand(rel(c,2.2,4.6,-8.5),l,.02),l:rel(c,-.4,.4,6),fov:50,ev:1.1})},
 hero:{d:4*B,T0:128,at:['east',170],pre:3,go:(l,s,F)=>F.drive(s,{v:16}),cam:(l,c)=>({e:hand(rel(c,mix(1.6,-.8,l/(4*B)),.62,11.5),l,.014),l:rel(c,.1,.72,0),fov:19,ap:.05})},
 bars:{d:4*B,T0:365,at:['bars',222],pre:2.6,go:(l,s,F)=>F.drive(s,{line:'bars',v:10.8}),cam:(l,c)=>({e:mix(G(-21.6,170.2,.5),G(-22,169.2,.55),l/(4*B)),l:rel(c,.3,.7,0),fov:30,ap:.03})},
 // ---- after the black
 title:{d:10*B,T0:392,at:['east',98],pre:2,go:(l,s,F)=>F.drive(s,{v:9.5}),cam:(l,c)=>{const k=ss(0,1,l/(10*B));return{e:mix(G(-147,144.3,2.6),G(-153,145.2,11.5),k),l:mix(G(-108,137.4,2),G(-60,128.8,8.5),ss(.05,.9,k)),fov:40,ev:1.15}}},
};
const ORDER='aerial puddle crowd dome bus | lamp wheel tail dials | launch chase wheelcam side splash seat weave turn spinlow spintop flame cut people drone hero bars | title'.split(' ').filter(x=>x!=='|');
export const EDIT=ORDER.map(id=>{const T=TAKES[id];return{id,kind:T.walk?'walk':'drive',dur:T.d,slow:T.slow,eye:!!T.eye,engineStart:T.start,sound:T.sound,drop:id==='launch'||undefined,title:id==='title'||undefined,sting:id==='sting'||undefined}});
const f4=v=>typeof v==='number'?+v.toFixed(4):v,here=()=>{const r=L.city.car.root;return{x:r.position.x,n:-r.position.z,yaw:r.rotation.y,v:L.drive.state.speed}};let S=null;
L.PP=(d,u,y)=>{const a=L.passages.find(p=>p.key==='county');return L.cam.position.clone().set(u,y,-d).applyMatrix4(a.F).toArray()};
const look=v=>{const c=L.cam;c.position.set(...v.e);c.up.set(...(v.up||[0,1,0]));c.lookAt(...v.l);c.up.set(0,1,0);const f=v.fov||46;if(c.fov!==f){c.fov=f;c.updateProjectionMatrix()}S.ap=v.ap||0;S.expo=v.ev||1;S.foc=v.foc||hypot(v.e[0]-v.l[0],v.e[1]-v.l[1],v.e[2]-v.l[2]);L.fx.blur=L.fx.shock=L.fx.drops=0};
// people and traffic move on without a picture
const world=(t,me)=>{L.life.update(t,1/60,me);L.hook.frame(t,1/60,me)};
const begin=(id,o={})=>{const T=TAKES[id],T0=o.T0??T.T0,D=L.drive,H=L.hook,sim=L.city.traffic.sim,cam=L.cam;let last;S={id,T,T0,ev:[],log:[],slow:T.slow||1,ap:0,foc:9,expo:1};D.puppet(null);L.me=null;
 if(T.walk){S.step=l=>look(T.cam(l));for(let l=-.5;l<0;l+=1/30){S.step(0);o.dry||L.draw(T0+l)}return S}
 if(T.still){const q=parked({lights:T.car?.lights??99}),b={x:q.x,n:q.n,ux:sin(q.yaw),un:-cos(q.yaw),hl:2.28,hw:.93,v:0};sim.park(b);sim.clean();sim.update(T0-.5,null);last=-.5;S.step=l=>{const dt=l-last;last=l;const lit=T.car&&l>(T.car.lights??99);let rpm=T.start!==undefined?(l<T.start?0:900+1500*Math.exp(-(((l-T.start-.3)/.2)**2))):900;if(T.car?.rev)rpm=900+6300*ss(.25,.75,l)*(1-.62*ss(.8,1.15,l))+4600*ss(1.2,1.75,l);D.puppet({...q,lights:lit,brake:T.car?.brake&&l>T.car.brake?1:0,rpm,a:rpm>2500?1:0,snap:dt<=0},T0+l,max(0,dt));if(T.eye)L.city.car.dash({...D.state,mode:'D',time:T0+l});look(T.cam(l,here()))};
  for(let l=-.5;l<-1e-6;l+=1/30){S.step(l);o.dry||L.draw(T0+l)}return S}
 const F={drive:driver(),wetAt};D.enter();while(D.view!==(T.game||0))D.nextView();const q=T.home?{x:-105,n:141.3,yaw:PI/2-Math.atan(.1741)}:T.put?{x:T.put[0],n:T.put[1],yaw:T.put[2]}:LINE[T.at[0]][T.at[1]],p=D.state.p.clone().set(q.x,0,-q.n);D.reset(p,q.yaw);sim.park(null);sim.clean();sim.update(T0-T.pre,null);last=-T.pre;
 S.step=l=>{const dt=l-last;last=l;D.update(T0+l,dt,T.go(l,D.state,F)||{});for(const v of D.state.events)S.ev.push({...v});L.me=D.state.p;if(T.game!==undefined){D.camera(dt,{dx:0,dy:0},cam);S.ap=0;S.expo=1.1;L.fx.drops=0}else look(T.cam(max(0,l-(T.skip||0))/S.slow,here()))};
 const end=T.skip||0;for(let l=-T.pre+1/60;l<=end+1e-6;l+=1/60){S.step(l);if(o.dry||l<end-.5)world(T0+l,D.state.p);else L.draw(T0+l)}
 S.before=S.ev.splice(0).filter(e=>/hit|scrape/.test(e.type)).length;return S}; // what happened before the camera ran is not heard
const note=l=>{const s=L.drive.state,c=L.city.car.root;S.log.push({t:f4(l),s:Object.fromEntries([...['rpm','gear','speed','mph','load','throttle','boost','shift','slip','drift','brake','limiter','horn','tick','impact','rate','ax','ay'].map(k=>[k,f4(s[k])]),['wheels',s.wheels.map(w=>({x:f4(w.x),z:f4(w.z),slip:f4(w.slip),spin:f4(w.spin),wet:f4(w.wet),lock:f4(w.lock),road:w.road}))],['events',S.ev.splice(0).map(v=>Object.fromEntries(Object.entries(v).map(([k,x])=>[k,f4(x)])))]]),
  car:[c.position.x,c.position.y,c.position.z,s.yaw].map(f4),cam:Array.from(L.cam.matrixWorld.elements,f4),eye:!!S.T.eye,cars:L.city.traffic.cars().filter(q=>hypot(q.x-L.cam.position.x,q.z-L.cam.position.z)<70).map(q=>({id:q.id,type:q.type,x:f4(q.x),z:f4(q.z),yaw:f4(q.yaw),len:q.len,wid:q.wid,v:f4(q.v),a:f4(q.a),honk:q.honk,skid:f4(q.skid),flash:q.flash,brake:q.brake,hazard:q.hazard}))})};
// ---- one finished picture: n exposures over half the picture's time, each from another point of the lens, averaged in light rather than in
// screen values, so that lamps out of focus open up into discs and moving lights leave streaks
let Q=null;
const frame=(i,n)=>{n??=S.T.cam&&/ap:/.test(S.T.cam)?72:24;const l=i/30,R=L.R,cam=L.cam,comp=L.post.composer,sz=R.getDrawingBufferSize(new T3.Vector2());
 if(!S.acc||S.acc.width!==sz.x){Q??=(()=>{const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(fs,o={})=>new T3.ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},depthTest:false,depthWrite:false,vertexShader:vs,fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 v;'+fs,...o}),sc=new T3.Scene(),q=new T3.Mesh(new T3.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);return{sc,q,rt:new T3.WebGLRenderTarget(sz.x,sz.y,{type:T3.FloatType,depthBuffer:false}),
   add:mk('void main(){vec3 c=pow(clamp(texture2D(t,v).rgb,0.,1.),vec3(2.2));gl_FragColor=vec4(c/(1.06-c)*k,1.);}',{transparent:true,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneFactor}),
   // back to screen values, with a light grade: cooler shadows, warmer lights, a little more colour, darker corners
   out:mk('void main(){vec3 c=texture2D(t,v).rgb*k;c=1.06*c/(1.+c);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.14);c*=mix(vec3(.93,.98,1.10),vec3(1.045,1.,.955),smoothstep(.0,.32,y));vec2 p=(v-.5)*vec2(1.,.62);c*=1.-.62*smoothstep(.16,.75,dot(p,p)*2.6);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);gl_FragColor=vec4(c,1.);}')}})();S.acc=Q.rt;S.acc.setSize(sz.x,sz.y)}
 const ac=R.autoClear,was=comp.renderToScreen;R.setRenderTarget(S.acc);R.setClearColor(0,1);R.clear();const e=cam.position.clone(),X=e.clone(),Y=e.clone();
 for(let j=0;j<n;j++){const u=(l+j/n*.5/30)*S.slow+(S.T.skip||0);S.step(u);const f=j*2.39996,r=S.ap*sqrt((j+.5)/n),dx=r*cos(f),dy=r*sin(f),pxm=sz.y/(2*S.foc*Math.tan(cam.fov*PI/360));cam.updateMatrixWorld();e.copy(cam.position);X.setFromMatrixColumn(cam.matrixWorld,0);Y.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(X,dx).addScaledVector(Y,dy);
  cam.setViewOffset(sz.x,sz.y,((j*.618)%1)-.5-dx*pxm,((j*.382+.21)%1)-.5+dy*pxm,sz.x,sz.y);comp.renderToScreen=false;L.draw(S.T0+u);cam.position.copy(e);R.autoClear=false;Q.q.material=Q.add;Q.add.uniforms.t.value=comp.readBuffer.texture;Q.add.uniforms.k.value=1/n;R.setRenderTarget(S.acc);R.render(Q.sc,cam);R.autoClear=ac}
 cam.clearViewOffset();cam.updateMatrixWorld();comp.renderToScreen=was;R.setRenderTarget(null);R.clear();Q.q.material=Q.out;Q.out.uniforms.t.value=S.acc.texture;Q.out.uniforms.k.value=S.expo;R.render(Q.sc,cam);if(!S.T.walk)note(l);return S};
// where the car goes and whom it meets: a take without pictures, at another moment of the traffic's day
const dry=(id,T0)=>{const T=TAKES[id];begin(id,{dry:1,T0});const s=L.drive.state,r={T0:S.T0,walk:99,near:99,lens:99,seen:0,mph:0,slow:99,drift:0,hits:0,honk:0,skid:0,flash:0,pts:[]},a=T.skip||0,d=T.d*S.slow;for(let l=1/60;l<=d;l+=1/60){S.step(a+l);world(S.T0+a+l,T.still?null:s.p);r.slow=min(r.slow,s.mph);if(!T.still&&s.speed>5)for(const q of L.life.people)if(q.p&&kerb(q.p.x,-q.p.z)<.3){const w=hypot(q.p.x-s.p.x,q.p.z-s.p.z);if(w<r.walk)r.walk=w}r.mph=max(r.mph,s.mph);r.drift=max(r.drift,abs(s.drift)*57.3);for(const e of S.ev.splice(0))if(e.type==='hit'||e.type==='scrape')r.hits++;let seen=0;const c=L.cam.position,f=L.cam.getWorldDirection(c.clone());for(const q of L.city.traffic.cars()){r.near=min(r.near,hypot(q.x-s.p.x,q.z-s.p.z)-q.len/2);if(q.type==='bike'&&s.speed>5)r.walk=min(r.walk,hypot(q.x-s.p.x,q.z-s.p.z)+2);if(q.honk)r.honk++;if(q.flash)r.flash++;if(q.skid>.1)r.skid++;const w=hypot(q.x-c.x,q.z-c.z);r.lens=min(r.lens,w-q.len/2);if(w<60&&(q.x-c.x)*f.x+(q.z-c.z)*f.z>w*.8)seen++}r.seen=max(r.seen,seen);if(round(l*60)%15===0)r.pts.push([l,s.p.x,-s.p.z,s.yaw*57.3,s.mph,s.drift*57.3,wetAt(s.p.x,-s.p.z)].map(v=>+v.toFixed(1)))}for(const k of['walk','near','lens','mph','slow','drift'])r[k]=+r[k].toFixed(1);return r};
const scan=(id,a,b,c,ok)=>{const o=[];for(let T=a;T<b;T+=c){const r=dry(id,T);if(!ok||ok(r))o.push(r)}return o};
globalThis.FILM={scan,EDIT,TAKES,begin,frame,dry,get log(){return S.log},LINE};
