// Porsche 911 Carrera GTS coupe (992.2), Slate Grey Neo. Geometry: tools/car (own model). OWNER: car model
// loadPorsche(ctx) -> {root,wheels:{fl,fr,rl,rr},steer,doors:{l,r},set(),eye:{driver,passenger},dims,dash(),lod(distance),materials}
// Car space: +z forward, +y up, +x to the car's left, origin on the ground under the middle of the wheelbase.
//   wheels.*.rotation.x rolls (positive = forwards), wheels.fl/fr.rotation.y steers (positive = left), position.y is suspension travel (rest value = dims.rF / dims.rR)
//   steer.rotation.z turns the steering wheel: positive = to the left, the same sense as wheels.fl.rotation.y
//   doors open with doors.l.rotation.y = +1.1 and doors.r.rotation.y = -1.1
//   set({head,tail,brake,reverse,indicatorL,indicatorR,interior}) numbers 0..1 or booleans. Indicators: give the time inside one flash as 0..1 (sweeps outwards, full from about .5), 0 = dark
//   dash({mph,rpm,gear,mode,odo,time,range}) repaints the instruments; call about 15 times a second, only when seated
//   lod(metres to camera) picks the detail level; call each frame or a few times a second
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {applySH as SH} from '../lightmap.js';
export const DIMS={length:4.553,width:1.852,height:1.296,wheelbase:2.45,trackF:1.587,trackR:1.557,rF:.340,rR:.361,wF:.245,wR:.315,front:2.262,rear:-2.291,clearance:.11,massKg:1595,mirrorWidth:2.033};
const LID={head:0,drl:1,tail:2,tail2:3,brake:4,revl:5,ind_l:6,ind_r:7,amb:8,key:9,lens_r:10},c3=(h,k=1)=>new T.Color(h).multiplyScalar(k);
// tiling normal map of rain beads: smooth domes of many sizes, flat between them
function beads(N=512){const h=new Float32Array(N*N);let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<1500;i++){const R=i<60?5+r()*4:i<420?3+r()*2.2:1.6+r()*1.4,x=r()*N,y=r()*N,e=.75+r()*.5;for(let b=-Math.ceil(R*1.4);b<=R*1.4;b++)for(let a=-Math.ceil(R*1.4);a<=R*1.4;a++){const q=(a*a*e+b*b/e)/(R*R);if(q<1){const k=((Math.round(y+b)%N+N)%N)*N+((Math.round(x+a)%N+N)%N);h[k]=Math.max(h[k],R*.42*Math.sqrt(1-q))}}}
 const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=h[y*N+(x+N-1)%N]-h[y*N+(x+1)%N],Y=h[((y+N-1)%N)*N+x]-h[((y+1)%N)*N+x],l=1/Math.hypot(X,Y,2),i=(y*N+x)*4;d[i]=128+X*l*127;d[i+1]=128+Y*l*127;d[i+2]=h[y*N+x]>0?255:0;d[i+3]=255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
export async function loadPorsche(ctx={}){
 const applySH=ctx.applySH||SH,url=ctx.url||(p=>'assets/'+p),low=!!ctx.low,D=DIMS,V3=T.Vector3;
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url('city/porsche.glb'));
 const atlas=await new T.TextureLoader().loadAsync(url('city/porsche_atlas.webp'));atlas.flipY=false;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const root=new T.Group();root.name='porsche';
 const U={uWet:{value:1},uBead:{value:low?null:beads()},uGlow:{value:c3(0)},uEm:{value:Array.from({length:16},()=>new T.Color(0))},uCo:{value:Array.from({length:16},()=>new T.Color(.2,.2,.2))},uSw:{value:new T.Vector2()}};
 if(ctx.U?.uNear)U.uNear=ctx.U.uNear;
 const patch=(m,key,f)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);f(s)};m.customProgramCacheKey=()=>'porsche-'+key;return m};
 // the nearest street lamps as small sharp highlights: the reflection map alone cannot follow a moving car
 const NEAR_=U.uNear?`{vec3 pN=inverseTransformDirection(LN,viewMatrix),pV=normalize(cameraPosition-vW);vec3 sp=vec3(0.);float a=LA,nv=max(dot(pN,pV),.04);
  for(int i=0;i<8;i++){vec3 l=uNear[i].xyz-vW;float q=dot(l,l);l/=sqrt(q);float nl=max(dot(pN,l),0.);vec3 h=normalize(l+pV);float nh=max(dot(pN,h),0.),d=nh*nh*(a*a-1.)+1.;sp+=uNear[i].w*nl*a*a/(d*d)*(.04+.96*pow(1.-max(dot(pV,h),0.),5.))/(4.*mix(nv,1.,a)*(q+.6));}
  LO+=min(sp*vec3(1.,.84,.62)*1.3,vec3(9.));}`:'',nearL=(n,a,o)=>NEAR_.replaceAll('LN',n).replaceAll('LA',a).replaceAll('LO',o),NU=U.uNear?'uniform vec4 uNear[12];varying vec3 vW;':'',NV=s=>{if(U.uNear)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;')};
 // baked occlusion darkens light from the surroundings in gaps, wells and under the car
 const VERT=(s,x='')=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vO,vON;'+(x?'attribute vec2 aU;varying vec2 vU;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vO=(modelMatrix*vec4(0.,0.,0.,1.)).xyz*0.+position;vON=normal;'+(x?'vU=aU;':''))};
 // light probes are coarse: one inside a lamp post would leave a black patch on a door. Hold every pixel near the average light on the whole car, and soften very strong light
 const li=ctx.light?.sh?ctx.light:null;U.uCS={value:Array.from({length:4},()=>new V3())};U.uCK={value:1};
 const CARL=li?`{vec3 wN=inverseTransformDirection(normal,viewMatrix),S=max(uCS[0]+uCS[1]*wN.x+uCS[2]*wN.y+uCS[3]*wN.z,uCS[0]*.2),dc=max(material.diffuseColor,vec3(1e-4)),E=reflectedLight.indirectDiffuse/dc;const vec3 LW=vec3(.3,.59,.11);float e=max(dot(E,LW),1e-4),sl=dot(S,LW),f=clamp(e,sl*.62,sl*1.75);
  vec3 G=mix(S*(f/max(sl,1e-4)),E*(f/e),clamp(e/max(sl*.62,1e-4),0.,1.));reflectedLight.indirectDiffuse=dc*G*uCK/(1.+1.7*dot(G,LW));float r=min(pow(f/e,.65),6.);reflectedLight.indirectSpecular*=r;
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect*=r;
  #endif
 }`:'',CARU=li?'uniform vec3 uCS[4];uniform float uCK;':'';
 const AO=CARL+`{float ao=vC.a,sa=clamp(ao*ao*1.25,0.,1.);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=sa;reflectedLight.directDiffuse*=mix(ao,1.,.35);reflectedLight.directSpecular*=smoothstep(.0,.45,ao);
 #ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect*=sa;clearcoatSpecularDirect*=smoothstep(.0,.45,ao);
 #endif
 }`;
 const paint=patch(new T.MeshPhysicalMaterial({color:0x4f5a63,roughness:.5,metalness:0,clearcoat:1,clearcoatRoughness:.025}),'paint'+low+!!li,s=>{VERT(s);NV(s);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;varying vec3 vO,vON;uniform float uWet;uniform sampler2D uBead;'+CARU+NU)
  .replace('#include <clearcoat_normal_fragment_maps>',low?'':`{vec3 a=abs(vON);float top=smoothstep(.35,.75,a.y),dV=length(vViewPosition);vec2 q=a.y>.55?vO.xz:a.x>a.z?vO.zy:vO.xy;q*=a.y>.55?1./.36:1./.19; // big beads lie on top, fine ones cling to the sides
   vec2 d=(texture2D(uBead,q).xy*2.-1.)*uWet;float k=mix(.075*(1.-smoothstep(.7,2.4,dV)),.24*(1.-smoothstep(1.3,4.8,dV)),top);
   vec3 up=normalize(cross(clearcoatNormal,vec3(.31,.05,.95))),bt=cross(clearcoatNormal,up);clearcoatNormal=normalize(clearcoatNormal+(up*d.x+bt*d.y)*k);}`)
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+nearL('clearcoatNormal','.05','clearcoatSpecularDirect')+AO)});
 const solidOf=(cab)=>patch(new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1}),'solid'+cab+!!li,s=>{VERT(s,1);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;varying vec3 vO,vON;varying vec2 vU;uniform vec3 uGlow;'+CARU)
  .replace('#include <color_fragment>','diffuseColor.rgb=pow(vC.rgb,vec3(2.2));').replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.03,vU.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vU.y;')
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+AO+(cab?'reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor)*uGlow*vC.a*.7*(.6+.4*clamp(vON.y,-1.,1.));':''))});
 const solid=solidOf(0),solidC=solidOf(1);
 const lights=patch(new T.MeshStandardMaterial({roughness:.18}),'lights',s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aU;varying vec2 vU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvU=aU;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vU;uniform vec3 uEm[16],uCo[16];uniform vec2 uSw;').replace('#include <color_fragment>','int id=int(vU.y*16.+.5);diffuseColor.rgb=uCo[id];')
  .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance=uEm[id];if(id==6||id==7){float p=id==6?uSw.x:uSw.y;totalEmissiveRadiance*=1.-smoothstep(p*2.2-.06,p*2.2+.06,vU.x);}`)});
 // glass: tint darkens what is behind it, reflections are added on top at full strength
 const glassOf=(k,a,o={})=>patch(new T.MeshPhysicalMaterial({color:0x020303,roughness:.03,metalness:0,ior:1.5,transparent:true,opacity:a,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,...o}),k,s=>{NV(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NU).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+nearL('normal','.045','reflectedLight.directSpecular')).replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,clamp(opacity+dot(totalSpecular,vec3(.2)),0.,1.));')});
 const glass=glassOf('gl',.14),glassT=glassOf('gt',.52),lens=glassOf('ln',.05,{ior:1.40,specularIntensity:.4});
 const atl=new T.MeshStandardMaterial({map:atlas,roughness:.35,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,emissive:0xffffff,emissiveMap:atlas,emissiveIntensity:.05});
 // instruments
 const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const g=cv.getContext('2d'),scr=new T.CanvasTexture(cv);scr.flipY=false;scr.colorSpace=T.SRGBColorSpace;scr.anisotropy=8;const screen=new T.MeshBasicMaterial({map:scr,color:c3(0xffffff,1.1)});
 for(const[m,gain]of[[paint,1.25],[solid,1.5],[solidC,1.5],[lights,1],[atl,1.1]])applySH(m,{gain});
 const MAT={paint,solid,lights,glass,glass_t:glassT,lens,atlas:atl,screen};
 // ---- assemble
 const N=gltf.parser.json.extras.nodes,near=[],far=[],by={};
 for(const o of[...gltf.scene.children]){const src=o.isMesh?o:o.children[0],[node,mat]=(gltf.parser.json.nodes[gltf.parser.associations.get(o)?.nodes]?.name||o.userData.name||o.name).split('|');const G=src.geometry;
  if(G.attributes.uv){G.setAttribute('aU',G.attributes.uv)}if(G.attributes.color){G.setAttribute('aC',G.attributes.color);G.deleteAttribute('color')}
  (by[node]??=[]).push({G,mat,p:o.position.clone(),s:o.scale.clone()})}
 const add=(node,parent,list)=>{for(const{G,mat,p,s}of by[node]||[]){
  const m=new T.Mesh(G,mat==='solid'&&/^(cabin|steer)$/.test(node)?solidC:MAT[mat]||solid);m.position.copy(p);m.scale.copy(s);m.name=node+' '+mat;m.castShadow=!/glass|lens|atlas/.test(mat);if(/glass|lens/.test(mat))m.renderOrder=mat==='glass'?4:mat==='lens'?5:3;if(mat==='atlas')m.renderOrder=2;
  if(/lens|atlas|screen/.test(mat)||/^(cabin|steer|cal)/.test(node))m.layers.set(1);
  parent.add(m);list.push(m)}};
 add('body',root,near);add('cabin',root,near);add('far_body',root,far);
 const doors={};for(const[k,s]of[['l',1],['r',-1]]){const G=doors[k]=new T.Group();G.name='door_'+k;G.position.set(N.door_l[0]*s,N.door_l[1],N.door_l[2]);
  const a=new T.Group(),b=new T.Group();a.position.copy(G.position);G.position.set(0,0,0);a.rotation.x=b.rotation.x=Math.PI;a.add(G);G.add(b);root.add(a);add('door_'+k,b,near)} // hinge axis points down: +1.1 opens the left door, -1.1 the right one

 const wheels={};for(const[k,x,f]of[['fl',1,1],['fr',-1,1],['rl',1,0],['rr',-1,0]]){const G=wheels[k]=new T.Group(),I=new T.Group(),n=f?'f':'r';G.name='wheel_'+k;G.rotation.order='YXZ';G.position.set(x*(f?D.trackF:D.trackR)/2,f?D.rF:D.rR,(f?1:-1)*D.wheelbase/2);G.add(I);root.add(G);add('wheel_'+n,I,near);add('far_wheel_'+n,I,far);if(x<0)I.rotation.y=Math.PI;
  // the caliper steers and rides with the hub but does not roll
  const C=new T.Group();C.name='caliper_'+k;add('cal'+n+(x<0?'_r':''),C,near);root.add(C);C.updateMatrix=function(){this.position.copy(G.position);this.rotation.set(0,G.rotation.y,0);T.Object3D.prototype.updateMatrix.call(this)}}
 // steering wheel: turn `steer` about its own axis
 const tilt=new T.Group(),steer=new T.Group();steer.name='steer';const sp=N.steer||[-.37,.86,.38];tilt.position.fromArray(sp);tilt.rotation.x=sp[3]??.38;const turn=new T.Group(),back=new T.Group();turn.rotation.y=back.rotation.y=Math.PI;tilt.add(turn);turn.add(steer);steer.add(back);root.add(tilt);add('steer',back,near);
 // soft shadow where car and tyres meet the road
 const sh=new T.Mesh(new T.PlaneGeometry(2.7,5.4),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;float bx(vec2 p,vec2 b,float r,float s){vec2 q=abs(p)-b+r;return 1.-smoothstep(-s,s*.75,length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
  void main(){float a=.90*bx(v,vec2(.86,2.16),.45,.30);vec2 w=vec2(abs(v.x),v.y);a=max(a,.97*bx(w-vec2(.79,1.225),vec2(.12,.13),.05,.10));a=max(a,.97*bx(w-vec2(.775,-1.225),vec2(.155,.14),.05,.10));gl_FragColor=vec4(.002,.002,.003,a);}`}));sh.rotation.x=-Math.PI/2;sh.position.y=.008;sh.renderOrder=1;sh.name='contact shadow';sh.layers.set(1);root.add(sh);
 // ---- lights
 const st={head:0,tail:0,brake:0,reverse:0,indicatorL:0,indicatorR:0,interior:0},E=U.uEm.value,CO=U.uCo.value;
 CO[0].set(.30,.33,.36);CO[1].set(.45,.47,.50);CO[2].set(.16,.004,.006);CO[3].set(.12,.004,.005);CO[4].set(.14,.004,.006);CO[5].set(.30,.31,.32);CO[6].set(.09,.085,.08);CO[7].set(.09,.085,.08);CO[8].set(.02,.02,.03);CO[9].set(.05,.05,.05);CO[10].set(.045,.002,.003);
 const set=(o={})=>{for(const k in o)if(k in st)st[k]=+o[k]||0;const pos=Math.max(st.head,st.tail),b=st.brake;
  E[0].set(0xf4f7ff).multiplyScalar(42*st.head);E[1].set(0xeef3ff).multiplyScalar(17*pos);E[2].set(0xff0800).multiplyScalar(2.6*pos+9.4*b);E[3].set(0xff0800).multiplyScalar(1.1*pos+11*b);E[4].set(0xff0800).multiplyScalar(12*b);E[5].set(0xfff6e8).multiplyScalar(16*st.reverse);
  E[6].set(0xff6a00).multiplyScalar(st.indicatorL>0?20:0);E[7].set(0xff6a00).multiplyScalar(st.indicatorR>0?20:0);U.uSw.value.set(st.indicatorL,st.indicatorR);E[8].set(0x8fb4ff).multiplyScalar(.25*pos+.7*st.interior);E[9].set(0xcfd8e6).multiplyScalar(.05+.10*pos);
  U.uGlow.value.set(0xffe2c0).multiplyScalar(3.4*st.interior).add(c3(0xbfd0ff,.25+.35*pos))};set({});
 // ---- instruments: curved display on the left part of the canvas, centre screen below it
 const Q={mph:0,rpm:0,gear:'P',mode:'NORMAL',odo:1963,time:'19:11',range:287};
 const F=(s,w=500)=>`${w} ${s}px "Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif`,tx=(s,x,y,f,c='#eef1f5',a='center')=>{g.font=f;g.fillStyle=c;g.textAlign=a;g.fillText(s,x,y)};
 function dash(o={}){Object.assign(Q,o);{const g=Q.gear;Q.gearT=typeof g==='number'?(g<0?'R':g===0?'N':'D'+g):g;if(o.time!==undefined&&typeof o.time!=='string'){const m=19*60+11+Math.floor(o.time/60);Q.clock=String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}else if(o.time)Q.clock=o.time;if(String(Q.mode).length<3)Q.mode='SPORT'}g.fillStyle='#020304';g.fillRect(0,0,1024,1024);const pi=Math.PI;
  // curved display 1024x380: rev counter in the middle, speed inside it, side dials
  const cx=512,cy=196,R=158,a0=pi*.75,a1=pi*2.12,an=r=>a0+(a1-a0)*Math.min(1,Math.max(0,r/9000));g.lineCap='butt';g.strokeStyle='#3b4047';g.lineWidth=3;g.beginPath();g.arc(cx,cy,R+8,a0-.06,a1+.06);g.stroke();g.strokeStyle='#d5121a';g.lineWidth=13;g.beginPath();g.arc(cx,cy,R-2,an(7500),an(9000));g.stroke();
  for(let i=0;i<=45;i++){const a=an(i*200),b=i%5===0;g.strokeStyle=i>=37.5?'#ff4a50':'#e8ecf1';g.lineWidth=b?4:2;g.beginPath();g.moveTo(cx+Math.cos(a)*(R+4),cy+Math.sin(a)*(R+4));g.lineTo(cx+Math.cos(a)*(R-(b?18:9)),cy+Math.sin(a)*(R-(b?18:9)));g.stroke()}
  for(let i=0;i<=9;i++){const a=an(i*1000);tx(i,cx+Math.cos(a)*(R-36),cy+Math.sin(a)*(R-36)+10,F(27,600))}
  {const a=an(Q.rpm);g.strokeStyle='#ff2a2a';g.lineWidth=5;g.beginPath();g.moveTo(cx+Math.cos(a)*62,cy+Math.sin(a)*62);g.lineTo(cx+Math.cos(a)*(R-4),cy+Math.sin(a)*(R-4));g.stroke()}
  tx(Math.round(Math.abs(Q.mph)),cx,cy+22,F(74,600));tx('mph',cx,cy+48,F(20),'#9aa3ad');tx(Q.gearT,cx+100,cy+150,F(46,700),'#fff');tx(String(Q.mode).toUpperCase(),cx,cy+92,F(17,600),'#c9ced4');
  for(const[x,t,rows]of[[178,'CAR',[['Range',Q.range+' mi'],['Trip',Number(Q.odo).toLocaleString('en-GB')+' mi'],['Outside','6 °C']]],[846,'GTS',[['Oil','104 °C'],['Coolant','90 °C'],['Boost',(Math.max(0,Q.rpm-1500)/7500*1.1).toFixed(1)+' bar']]]]){tx(t,x,92,F(22,700),'#8d96a0');g.strokeStyle='#23282e';g.lineWidth=2;g.beginPath();g.moveTo(x-104,106);g.lineTo(x+104,106);g.stroke();rows.forEach((r,i)=>{tx(r[0],x-100,150+i*48,F(23),'#a3acb6','left');tx(r[1],x+104,150+i*48,F(25,600),'#eef1f5','right')})}
  tx(Q.clock||'19:11',64,40,F(24,600),'#cfd5dc');tx('BRIGGATE FM',960,40,F(20,600),'#8d96a0','right');
  // centre screen 1024x430 at y 400: a plain map of the streets round here, and a media tile
  g.save();g.translate(0,400);g.fillStyle='#07090c';g.fillRect(0,0,1024,430);g.beginPath();g.roundRect(92,16,560,398,16);g.clip();g.fillStyle='#10151b';g.fillRect(92,16,560,398);g.lineCap='round';
  const rd=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};for(const[p,w]of[[[[80,150],[660,120]],20],[[[250,20],[290,430]],13],[[[430,20],[446,430]],15],[[[560,20],[590,430]],11],[[[80,300],[660,262]],11],[[[120,20],[150,430]],8]])rd(p,w,'#2b333c');rd([[262,410],[256,141],[440,131],[446,262]],8,'#2f7bff');
  tx('THE HEADROW',350,122,F(16,600),'#b8c0c9');g.save();g.translate(286,330);g.rotate(-1.5);tx('BRIGGATE',0,0,F(15,600),'#b8c0c9');g.restore();g.fillStyle='#fff';g.beginPath();g.moveTo(262,344);g.lineTo(274,374);g.lineTo(262,366);g.lineTo(250,374);g.fill();g.restore();
  g.save();g.translate(0,400);g.fillStyle='#11161c';g.beginPath();g.roundRect(672,16,336,190,16);g.fill();g.beginPath();g.roundRect(672,222,336,192,16);g.fill();const gr=g.createLinearGradient(690,40,830,190);gr.addColorStop(0,'#c4552d');gr.addColorStop(1,'#2a1c4a');g.fillStyle=gr;g.fillRect(690,36,112,112);tx('Night Drive',820,74,F(26,600),'#eef1f5','left');tx('Briggate FM',820,106,F(20),'#9aa3ad','left');g.fillStyle='#39414a';g.fillRect(690,172,300,5);g.fillStyle='#e6eaef';g.fillRect(690,172,128,5);tx('21.0°',760,310,F(44,600));tx('21.0°',920,310,F(44,600));tx('AUTO',840,372,F(20,600),'#8d96a0');
  ['#e6eaef','#4aa3ff','#ff5a5a','#59d185','#e6eaef'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.roundRect(30,44+i*74,34,34,9);g.fill()});g.restore();scr.needsUpdate=true}
 dash({});
 let lvl=-1,own=true;const NEAR=low?14:30,fine=near.filter(m=>/^(wheel|cal|steer).* (atlas|lights)$/.test(m.name)),wp=new V3();
 const pick=d=>{const f=d<9;if(lvl===0&&fine[0]&&fine[0].visible!==f)for(const m of fine)m.visible=f;const n=lvl===0?(d>NEAR*1.12?1:0):(d<NEAR?0:1);if(n===lvl)return;lvl=n;for(const m of near)m.visible=!n;for(const m of far)m.visible=!!n};pick(0);const lod=d=>{own=false;pick(d)};
 const LP=[[0,.7,1.5],[0,.7,-1.6],[.8,.7,0],[-.8,.7,0],[0,1.45,-.2]].map(a=>new V3(...a)),tmp={c:new Float32Array(12)},sm=new Float32Array(12);let had=false;
 const relight=()=>{if(!li)return;const a=[];for(const q of LP)a.push(Float32Array.from(li.sh(wp.copy(q).applyMatrix4(root.matrixWorld),tmp).c));const l=c=>c[0]*.3+c[1]*.59+c[2]*.11;a.sort((x,y)=>l(x)-l(y)); // middle three: a probe inside a wall or a lamp does not count
  for(let i=0;i<12;i++){const v=(a[1][i]+a[2][i]+a[3][i])/3;sm[i]=had?sm[i]+(v-sm[i])*.25:v}had=true;for(let k=0;k<4;k++)U.uCS.value[k].fromArray(sm,k*3);const L=l(sm);U.uCK.value=1.12;atl.color.setScalar(Math.min(1,1.3/(1+1.1*L)))};
 // left alone, the car picks its own level from the camera that draws it
 sh.onBeforeRender=(r,s,cam)=>{relight();if(own)pick(wp.setFromMatrixPosition(root.matrixWorld).distanceTo(cam.getWorldPosition(new V3()))/Math.max(.35,(cam.projectionMatrix?.elements[5]||1.7)/1.7))};
 if(ctx.scene&&!root.parent)ctx.scene.add(root);
 root.updateMatrixWorld(true);
 return{root,wheels,steer,doors,set,eye:{driver:new V3(-.37,1.115,-.20),passenger:new V3(.37,1.115,-.20)},dims:D,dash,lod,materials:MAT,wet:v=>{U.uWet.value=v}};
}
