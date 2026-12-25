// Spray, smoke, skid marks, sparks: everything the car throws up. OWNER: juice
// Two draw calls (three with the mirror). Particles are launched here and then fly on the graphics chip: a slot in a ring holds
// where, when and how fast, the shader works out the rest, so a cloud costs nothing after the frame it was born in.
import {beamUniforms} from './beam.js';
import {shared} from './feel.js';
const {sin,cos,min,max,abs,hypot,sqrt,PI}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b));
const MIST=0,DROP=1,SMOKE=2,SPARK=3,FIRE=4,GLOW=5;
const PIPE=[[.143,.284,-2.27],[-.143,.284,-2.27]],F=16;
export function spray(T,scene,low,ctx={}){
 const J=shared(ctx),U=ctx.U||{},fx=J.fx;J.owner='fx';
 const POOL=low?[80,44,56,40,16]:[300,190,190,240,32],start=[],head=[0,0,0,0,0];let N=0;for(const n of POOL){start.push(N);N+=n}
 let seed=77;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,spread=()=>rnd()*2-1;
 // ---- airborne things
 const data=new Float32Array(N*F),buf=new T.InstancedInterleavedBuffer(data,F).setUsage(T.DynamicDrawUsage),g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 ['iA','iB','iC','iD'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(buf,4,i*4)));g.instanceCount=N;
 for(let i=0;i<N;i++)data[i*F+3]=-1e6;
 // one soft, lumpy puff for all of them
 const S=64,px=new Uint8Array(S*S*4),grid=Array.from({length:3},(_,o)=>Float32Array.from({length:(4<<o)**2},rnd));
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=0;for(let o=0;o<3;o++){const n=4<<o,u=x*n/S,w=y*n/S,i=u|0,j=w|0,a=u-i,b=w-j,q=a*a*(3-2*a),r=b*b*(3-2*b),G=(p,k)=>grid[o][(k%n)*n+p%n];v+=((G(i,j)*(1-q)+G(i+1,j)*q)*(1-r)+(G(i,j+1)*(1-q)+G(i+1,j+1)*q)*r)*[.55,.3,.15][o]}px.fill(v*255,(y*S+x)*4,(y*S+x)*4+4)}
 const puff=new T.DataTexture(px,S,S);puff.wrapS=puff.wrapT=T.RepeatWrapping;puff.magFilter=T.LinearFilter;puff.minFilter=T.LinearMipmapLinearFilter;puff.generateMipmaps=true;puff.needsUpdate=true;
 const time=U.uTime||{value:0},lamps=U.uNear;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,
 uniforms:{time,puff:{value:puff},...(lamps?{lamps}:{}),cbPos:beamUniforms.cbPos,cbDir:beamUniforms.cbDir,cbOn:beamUniforms.cbOn},
 vertexShader:`
 attribute vec4 iA,iB,iC,iD; // A: from, born  B: velocity, life  C: size at birth, size at death, kind, chance  D: road height, strength
 uniform float time;uniform vec3 cbPos[2],cbDir[2],cbOn;${lamps?`uniform vec4 lamps[${lamps.value.length}];`:''}
 varying vec2 q;varying vec3 tint;varying vec4 k; // k: kind, strength, chance, age 0..1
 varying float h;
 vec3 fly(float a){
  float kind=iC.z,drag=kind<.5?2.3:kind<1.5?.55:kind<2.5?1.7:kind<3.5?.7:.01,fall=kind<.5?-1.3:kind<1.5?-8.:kind<2.5?.42:kind<3.5?-9.2:0.;
  vec3 p=iA.xyz+iB.xyz*(1.-exp(-drag*a))/drag;p.y+=.5*fall*a*a*(kind<.5||kind>1.5&&kind<2.5?1./(1.+a):1.);
  if(kind>2.5&&kind<3.5){float o=p.y-iD.x;if(o<0.)p.y=iD.x+min(-o*.32,.16);} // sparks skip along the road
  return p;
 }
 void main(){
  float a=time-iA.w,life=iB.w,f=a/life,kind=iC.z;q=position.xy;k=vec4(kind,iD.y,iC.w,f);
  if(a<0.||f>=1.||iD.y<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 p=fly(a);vec4 v=viewMatrix*vec4(p,1.);vec2 mid=v.xy;
  float s=mix(iC.x,iC.y,kind<2.5?sqrt(f):f);
  if(kind>.5&&kind<1.5||kind>2.5&&kind<3.5){
   // a streak as long as a sixtieth of a second or so
   vec3 w=(viewMatrix*vec4(fly(max(0.,a-(kind<2.?.022:.042))),1.)).xyz;vec2 d=v.xy-w.xy;float l=length(d);d=l>1e-4?d/l:vec2(0.,1.);
   float thin=max(s,-v.z*.0011);v.xy=mix(v.xy,w.xy,.5)+d*q.y*(l*.5+thin)+vec2(d.y,-d.x)*q.x*thin;k.y*=s/thin*smoothstep(.8,2.4,-v.z);
  }else{
   float r=iC.w*6.283+(iC.w-.5)*a*(kind<.5?2.6:1.1),c=cos(r),n=sin(r);vec2 e=kind>3.5?q:mat2(c,n,-n,c)*q;
   if(kind>3.5&&kind<4.5){vec2 d=(viewMatrix*vec4(cbDir[0],0.)).xy;float l=length(d);d=l>.05?d/l:vec2(0.,1.);e=d*q.y*(.8+1.5*l)+vec2(d.y,-d.x)*q.x*.8;} // a tongue, seen end on from behind
   v.xy+=e*s;
   k.y*=smoothstep(.7,2.6,-v.z);
  }
  h=kind>2.5?1.:clamp((p.y+dot(viewMatrix[1].xy,v.xy-mid)-iD.x)*(kind<2.?5.:3.2),0.,1.); // soft where it meets the road
  gl_Position=projectionMatrix*v;
  // ---- lit by the street lamps, more so when they stand behind it, and by the car's own lights
  tint=vec3(0.);
  if(kind<2.5){
   vec3 look=normalize(p-cameraPosition),L=vec3(.108,.115,.128);
   ${lamps?`for(int i=0;i<${low?6:lamps.value.length};i++){vec3 d=lamps[i].xyz-p;float r=dot(d,d);float fw=max(0.,dot(look,d)/sqrt(r+.01));fw*=fw;L+=vec3(1.,.8,.55)*lamps[i].w*(.17+.75*fw*fw*fw)/(5.+r);}`:'L+=.08;'}
   vec3 D=normalize(cbDir[0]+cbDir[1]),X=normalize(cross(vec3(0.,1.,0.),D)),t=(cbPos[0]+cbPos[1])*.5-D*4.36+vec3(0.,.12,0.),d=p-t;
   float back=dot(d,D);d-=X*clamp(dot(d,X),-.76,.76);
   L+=vec3(1.,.035,.012)*(cbOn.x*.07+cbOn.y*.42)*(1.-smoothstep(-.25,.35,back))/(.35+dot(d,d));
   for(int i=0;i<2;i++){vec3 e=p-cbPos[i];float z=dot(e,cbDir[i]),r=length(e-cbDir[i]*z)/(.4+.33*max(z,0.));L+=cbOn.x*vec3(.9,.96,1.)*smoothstep(0.,.8,z)*exp(-r*r)*1.6/(1.+.09*z*z);}
   tint=L;
  }
 }`,
 fragmentShader:`
 uniform sampler2D puff;varying vec2 q;varying vec3 tint;varying vec4 k;varying float h;
 void main(){
  float kind=k.x,f=k.w,r=dot(q,q);vec3 c;float a,solid=1.;
  if(kind<.5||kind>1.5&&kind<2.5){
   if(r>1.)discard;
   vec2 u=q*(kind<1.?.30:.24)+vec2(k.z*7.3,k.z*3.1+f*.11);float n=texture2D(puff,u).r*.62+texture2D(puff,u*2.7+f*.2).r*.38;
   float edge=1.-r;a=edge*edge*smoothstep(.20+.32*f,.74,n+.34*edge);
   a*=kind<1.?smoothstep(0.,.10,f)*(1.-f)*(1.-.4*f):smoothstep(0.,.09,f)*(1.-f)*(1.-f);
   a*=k.y*h;c=tint*(kind<1.?vec3(.86,.94,1.):vec3(.94,.95,1.))*(.72+.75*n);
  }else if(kind<1.5){float b=exp(-q.x*q.x*3.5)*(1.-q.y*q.y);a=b*k.y*h*(1.-f*f);c=tint*2.6;}
  else if(kind<3.5){float b=exp(-q.x*q.x*4.)*(1.-q.y*q.y);a=b*k.y*(1.-f*f);c=mix(vec3(19.,9.,2.4),vec3(10.,2.2,.2),smoothstep(.05,.75,f+k.z*.25));solid=0.;}
  else if(kind<4.5){float b=exp(-r*3.4)*(1.-r);if(r>1.)discard;float core=exp(-(q.x*q.x*9.+(q.y+.35)*(q.y+.35)*5.));a=k.y*b*(1.-f);c=mix(vec3(10.,3.3,.45),vec3(.9,2.2,9.5),clamp(core*1.5-f*1.3,0.,1.))+core*vec3(5.,4.,3.5)*(1.-f);solid=0.;}
  else{if(r>1.)discard;float b=1.-r;a=k.y*b*b*b*(1.-f)*(1.-f);c=k.z<.5?vec3(1.6,.75,.30):vec3(1.7,1.15,.62);solid=0.;}
  if(a<.0015)discard;
  gl_FragColor=vec4(c*a,a*solid);
 }`});
 const air=new T.Mesh(g,m);air.frustumCulled=false;air.renderOrder=19;air.name='carfx';air.matrixAutoUpdate=false;if(low)air.layers.set(1);scene.add(air);
 let now=0,dirty=false,wake=-1;
 function emit(kind,x,y,z,vx,vy,vz,life,s0,s1,ground,strength,born=now,chance=rnd()){
  const p=kind===GLOW?FIRE:kind,i=(start[p]+head[p])*F;head[p]=(head[p]+1)%POOL[p];
  data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=born;data[i+4]=vx;data[i+5]=vy;data[i+6]=vz;data[i+7]=life;data[i+8]=s0;data[i+9]=s1;data[i+10]=kind;data[i+11]=chance;data[i+12]=ground;data[i+13]=strength;
  dirty=true;wake=max(wake,born+life);
 }
 // ---- marks on the road: one ring of short quads, each with its own birthday
 const M=low?180:640,mp=new Float32Array(M*12),mk=new Float32Array(M*12),mg=new T.BufferGeometry(),idx=new Uint16Array(M*6);
 for(let i=0;i<M;i++){idx.set([i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3],i*6);for(let j=0;j<4;j++){mk[(i*4+j)*3]=j%2?1:-1;mk[(i*4+j)*3+1]=-1e6}}
 const pa=new T.BufferAttribute(mp,3).setUsage(T.DynamicDrawUsage),ka=new T.BufferAttribute(mk,3).setUsage(T.DynamicDrawUsage);mg.setAttribute('position',pa);mg.setAttribute('mark',ka);mg.setIndex(new T.BufferAttribute(idx,1));
 const mm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:{time},
 vertexShader:'attribute vec3 mark;uniform float time;varying vec3 k;varying vec2 w;void main(){float a=time-mark.y;k=vec3(mark.x,mark.z,a<0.?0.:1.-smoothstep(25.,70.,a));w=position.xz;gl_Position=k.z<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}',
 // rubber laid in tread bands, thinner where the road is coarse
 fragmentShader:'varying vec3 k;varying vec2 w;float n(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23)))*43758.5);}void main(){float e=abs(k.x),a=(1.-smoothstep(.78,1.,e))*(.72+.28*smoothstep(.10,.2,abs(fract(e*2.2+.1)-.5)));a*=.78+.22*n(w*46.);gl_FragColor=vec4(.0045,.0045,.005,a*k.y*k.z);}'});
 const marks=new T.Mesh(mg,mm);marks.frustumCulled=false;marks.renderOrder=3;marks.layers.set(1);marks.matrixAutoUpdate=false;marks.visible=false;marks.name='skidmarks';scene.add(marks);
 let mh=0,laid=false;const lay=Array.from({length:4},()=>({on:false,x:0,z:0,ax:0,ay:0,az:0,bx:0,by:0,bz:0,k:0,n:0}));
 const high=(x,z)=>ctx.terrain?ctx.terrain.groundAt(x,-z).y:0;
 function mark(i,w,k,root,fresh){
  const L=lay[i];if(k<=.02||w.air){L.on=false;return}
  const dx=w.x-L.x,dz=w.z-L.z,d=hypot(dx,dz);
  if(!L.on||d>3){L.on=true;L.n=0;L.x=w.x;L.z=w.z;L.k=0;L.lone=true;return}
  if(d<.24)return;
  // as wide as the tread seen along the way it slides
  const yaw=root.rotation.y,t=abs(dx*sin(yaw)+dz*cos(yaw))/d,hw=(i<2?.115:.15)*(t+.55*(1-t)),nx=dz/d*hw,nz=-dx/d*hw;
  if(L.lone){L.ax=L.x+nx;L.az=L.z+nz;L.bx=L.x-nx;L.bz=L.z-nz;L.ay=high(L.ax,L.az)+.012;L.by=high(L.bx,L.bz)+.012;L.lone=false}
  const ax=w.x+nx,az=w.z+nz,bx=w.x-nx,bz=w.z-nz,ay=high(ax,az)+.012,by=high(bx,bz)+.012,o=mh*12;
  mp[o]=L.ax;mp[o+1]=L.ay;mp[o+2]=L.az;mp[o+3]=L.bx;mp[o+4]=L.by;mp[o+5]=L.bz;mp[o+6]=ax;mp[o+7]=ay;mp[o+8]=az;mp[o+9]=bx;mp[o+10]=by;mp[o+11]=bz;
  for(let j=0;j<4;j++){mk[o+j*3+1]=now;mk[o+j*3+2]=j<2?L.k:k}
  L.ax=ax;L.ay=ay;L.az=az;L.bx=bx;L.by=by;L.bz=bz;L.x=w.x;L.z=w.z;L.k=k;mh=(mh+1)%M;laid=true;
 }
 // ---- per frame
 const due=new Float32Array(16),wetWas=new Float32Array(4),burn=new Float32Array(4),prev=new Float32Array(8);let last=-1,mute=null,lens=0,spark=0,bang=0,known=false;
 const count=(i,rate,dt)=>{due[i]=min(due[i]+rate*dt,12);const n=due[i]|0;due[i]-=n;return n};
 const at=new T.Vector3(),less=low?.36:1;
 return {update(t,enabled,s,hubs,root){
  now=t;let dt=t-last;last=t;const ev=s.events||[];
  if(!enabled){mute=ev[0]||null;J.lens=fx.blur=fx.shock=fx.drops=0;for(const L of lay)L.on=false;air.visible=wake>t;known=false;J.pops.reset();return}
  if(!(dt>0))dt=0;const jump=dt>.3;if(jump)dt=0;dt=min(dt,.1);
  const v=s.v,speed=s.speed||0,yaw=root.rotation.y,S=sin(yaw),C=cos(yaw),W=s.wheels||[],throttle=s.throttle??s.load??0;
  let splash=0;
  for(let i=0;i<W.length;i++){
   const w=W[i];if(w.x===undefined)continue;
   const px=known&&!jump?prev[i*2]:w.x,pz=known&&!jump?prev[i*2+1]:w.z,rear=i>1,side=i%2?-1:1,wet=w.wet||0;prev[i*2]=w.x;prev[i*2+1]=w.z;
   if(w.air||!dt){lay[i].on=false;continue}
   const go=clamp((speed-3.5)/17),film=(w.road===false?.35:.42)+.58*wet;
   // spray: a low sheet from every tyre, and behind the driven wheels a tail that climbs with speed
   let n=count(i,go*film*(rear?86:34)*less,dt);
   for(let j=0;j<n;j++){const f=rnd(),lift=rear?.7+rnd()*(1.1+3.1*go):.4+rnd()*1.1;
    emit(MIST,w.x+(px-w.x)*f+C*spread()*.13-S*.22,w.y+.07+rnd()*.12,w.z+(pz-w.z)*f-S*spread()*.13-C*.22,
     v.x*(.42+.2*rnd())+C*side*(rear?.5:1.3)*rnd()+spread()*.45,lift,v.z*(.42+.2*rnd())-S*side*(rear?.5:1.3)*rnd()+spread()*.45,
     .5+.55*rnd()+.25*go,.10,rear?.62+.75*go*rnd()+.25*wet:.42+.2*rnd(),w.y,(rear?.36:.24)*(.4+.6*go)*(.7+.5*wet),now-f*dt)}
   n=count(4+i,go*film*(rear?60:26)*(.35+wet)*less,dt);
   for(let j=0;j<n;j++){const f=rnd();emit(DROP,w.x+(px-w.x)*f,w.y+.05,w.z+(pz-w.z)*f,v.x*(.35+.45*rnd())+C*side*rnd()*1.6+spread()*.5,.9+rnd()*(1.4+3*go),v.z*(.35+.45*rnd())-S*side*rnd()*1.6+spread()*.5,.3+.35*rnd(),.006+.006*rnd(),.005,w.y,.8,now-f*dt)}
   // running into standing water throws a sheet out to the side
   const into=wet-wetWas[i];wetWas[i]+=into*(1-Math.exp(-dt*9));
   if(known&&into>.22&&speed>3&&wet>.4){const k=clamp(into*1.5)*clamp(speed/14);splash=max(splash,k);wetWas[i]=wet;
    for(let j=0;j<18*k*less+3;j++){const f=rnd(),o=1+rnd()*3.4*k+speed*.07;emit(DROP,w.x+S*spread()*.2,w.y+.04,w.z+C*spread()*.2,v.x*(.55+.35*rnd())+C*side*o,.8+rnd()*2.9*k,v.z*(.55+.35*rnd())-S*side*o,.35+.4*rnd(),.007+.008*rnd(),.006,w.y,.62)}
    for(let j=0;j<9*k*less+2;j++){const o=.8+rnd()*2.7*k;emit(MIST,w.x,w.y+.08,w.z,v.x*(.5+.25*rnd())+C*side*o,.5+rnd()*1.9*k,v.z*(.5+.25*rnd())-S*side*o,.45+.5*rnd(),.12,.55+.7*k*rnd(),w.y,.2)}}
   // tyres that slide: steam first, smoke once they are hot, rubber on the road
   const rub=max(w.spin||0,(w.lock||0)*clamp(speed/5),clamp(((w.slip||0)-.32)*1.5)*clamp((speed-3)/6)),hot=max(w.spin||0,go);
   burn[i]+=(rub-burn[i])*(1-Math.exp(-dt*(rub>burn[i]?2.6:1.5)));
   const k=rub*burn[i]*(.4+.6*hot);n=k>.03?count(8+i,(8+30*k)*less*(rear?1:.6),dt):0;
   for(let j=0;j<n;j++){const f=rnd(),sp=(w.spin||0)*2.2;emit(SMOKE,w.x+(px-w.x)*f+spread()*.12,w.y+.10,w.z+(pz-w.z)*f+spread()*.12,v.x*.22-S*sp*rnd()+spread()*.7,.45+rnd()*(.8+1.1*k),v.z*.22-C*sp*rnd()+spread()*.7,1.1+1.3*rnd(),.16,.85+1.25*rnd()*(.5+k),w.y,(.09+.30*k)*(1-.5*wet),now-f*dt)}
   mark(i,w,w.road===false?0:rub>.12?min(.82,.16+rub*.8)*(1-.55*wet):0,root);
  }
  known=true;
  // ---- the exhaust
  const pipe=(i,back=0)=>at.set(PIPE[i][0],PIPE[i][1],PIPE[i][2]-back).applyMatrix4(root.matrixWorld),ground=W[2]?.y??root.position.y;
  let n=speed<6?count(12,(5+7*(s.rpm||850)/3000)*(1-speed/6)*less,dt):0;
  for(let j=0;j<n;j++){pipe(j%2);emit(SMOKE,at.x,at.y,at.z,v.x-S*(.7+rnd()*.5+throttle*1.6)+spread()*.12,.05+rnd()*.12,v.z-C*(.7+rnd()*.5+throttle*1.6)+spread()*.12,1.2+1.1*rnd(),.045,.42+.42*rnd(),ground,.15)}
  const pop=J.pop=J.pops.step(s,dt);
  if(pop){for(let i=0;i<2;i++){if(pop<.6&&i===(seed&1))continue;const k=pop*(.7+.3*rnd());pipe(i,.05);
    emit(FIRE,at.x-S*.07,at.y,at.z-C*.07,v.x-S*(.8+1.2*k),0,v.z-C*(.8+1.2*k),.06+.05*k,.07+.05*k,.10+.12*k,ground,.55+.45*k);emit(FIRE,at.x-S*.20*k,at.y,at.z-C*.20*k,v.x-S*(1.6+2*k),.1,v.z-C*(1.6+2*k),.045+.04*k,.04,.07+.08*k,ground,.7*k);
    for(let j=0;j<3*k*less;j++)emit(SPARK,at.x,at.y,at.z,v.x*.9-S*(3+rnd()*5)+spread(),.3+rnd(),v.z*.9-C*(3+rnd()*5)+spread(),.12+.2*rnd(),.004,.002,ground,.7)}
   pipe(0,.2);emit(GLOW,at.x-C*.143,at.y-.02,at.z+S*.143,v.x,0,v.z,.10,.75*pop+.2,.4,ground,.30*pop,now,.2);
   pipe(seed&1,.1);emit(SMOKE,at.x,at.y,at.z,v.x*.7-S*2,.3,v.z*.7-C*2,.8,.08,.6,ground,.13*pop)}
  // ---- metal
  if(ev.length&&ev[0]!==mute){let burst=0;for(const e of ev){
   if(e.type!=='hit'&&e.type!=='scrape')continue;
   const hit=e.type==='hit',nx=e.nx||0,nz=e.nz||0,V=e.speed||0,tx=v.x-nx*(v.x*nx+v.z*nz),tz=v.z-nz*(v.x*nx+v.z*nz),y=e.y??ground+.45;
   if(hit&&V<2.2||!hit&&V<1.5)continue;if(burst++>3)break;
   spark=min(spark+(hit?min(46,V*4.2):(110+V*24)*dt*1.5)*less,60);const m=spark|0;spark-=m;
   for(let j=0;j<m;j++){ // from the whole flank when it runs along a wall, thrown back and outwards so that they are seen from behind
    const o=hit?1.4+rnd()*V*.5:.7+rnd()*3.6,f=hit?.35+.6*rnd():.05+.75*rnd(),l=!hit&&e.with==='wall'?rnd()*3.4/max(1,hypot(tx,tz)):0;
    emit(SPARK,e.x+nx*.05-tx*l,y+spread()*.2,e.z+nz*.05-tz*l,tx*f+nx*o+spread()*1.4,.4+rnd()*(hit?4:3.2),tz*f+nz*o+spread()*1.4,.25+.65*rnd()*rnd()+.1,.0075+.005*rnd(),.003,ground,.6+.4*rnd())}
   if(hit){if(now>bang){bang=now+.12;const k=clamp(V/10);emit(GLOW,e.x+nx*.2,y,e.z+nz*.2,v.x*.3,0,v.z*.3,.13,1.1*k+.3,.7,ground,.75*k,now,.9)}for(let j=0;j<5*less;j++)emit(SMOKE,e.x,y,e.z,tx*.2+nx*1.2+spread(),.3+rnd()*.7,tz*.2+nz*1.2+spread(),.7+.7*rnd(),.12,.8,ground,.16)}
   else if(m&&now>bang){bang=now+.045;{const l=e.with==='wall'?rnd()*2.6/max(1,hypot(tx,tz)):0;emit(GLOW,e.x+nx*.12-tx*l,y,e.z+nz*.12-tz*l,v.x*.7,0,v.z*.7,.085,.6+.5*rnd(),.3,ground,.7+.5*rnd(),now,.9)}}
  }}else if(!ev.length)mute=null;
  // ---- what reaches the lens
  lens=max(lens-dt*.55,0);lens=max(lens,splash*.6);J.lens=clamp(max(lens,(J.view===2?.07:.03)+.13*clamp((speed-10)/26)));J.splash=splash;
  if(dirty){buf.needsUpdate=true;dirty=false}air.visible=wake>t;
  if(laid){laid=false;pa.needsUpdate=ka.needsUpdate=true;marks.visible=true}
 },
 get live(){let n=0;for(let i=0;i<N;i++){const a=now-data[i*F+3];if(a>=0&&a<data[i*F+7])n++}return n},
 dispose(){for(const o of [air,marks])o.removeFromParent();for(const o of [g,m,mg,mm,puff])o.dispose();fx.blur=fx.shock=fx.drops=0}};
}
