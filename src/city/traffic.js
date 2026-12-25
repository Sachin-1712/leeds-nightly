// Moving traffic of The Headrow: draws what trafficsim.js decides. Every vehicle type is one instanced mesh for bodywork and one
// for glass, in two levels of detail; wheels, doors and lamps move in the shader. OWNER: traffic
import * as T from 'three';import {PHONE} from '../quality.js';import {paint} from '../phone.js';
import {makeSim,TYPES,BUSROUTES,fleet,signal,ped,pedLeft,JUNCTIONS} from './trafficsim.js';import {heightAt,KERB} from './terrain.js';import {LAMPS,HEADS} from './streetplan.js';
export {signal,ped,pedLeft,nextPed,JUNCTIONS} from './trafficsim.js';
const V3=T.Vector3,A=2048,mod=(a,b)=>((a%b)+b)%b,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const hash=(a,b=0)=>{let h=Math.imul(a+11,374761393)+Math.imul(b+7,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
// ---- one drawn sheet: destination blinds, number plates, adverts (all invented), taxi signs, lettering
const PLATES=Array.from({length:16},(_,i)=>'Y'+'JKADEGHLMNP'[i%11]+['21','70','19','23','72','68','22','24'][i*3%8]+' '+'QIBQIDQIKQIPQIW'.slice(i%5*3,i%5*3+2)+'ABDFGHJKLMNPRSTV'[i]); // I and Q together are never issued
export function drawAtlas(){const c=document.createElement('canvas');c.width=c.height=PHONE?A/2:A;const g=c.getContext('2d');if(PHONE)g.scale(.5,.5);const tx=(s,x,y,f,k,al='center',w)=>{g.font=f;g.fillStyle=k;g.textAlign=al;g.textBaseline='middle';g.fillText(s,x,y,w)};
 // blinds: LED matrix
 for(let i=0;i<8;i++){const y=i*112,[n,d]=BUSROUTES[i];g.fillStyle='#050505';g.fillRect(0,y,640,112);tx(n,16,y+60,'700 92px Arial,sans-serif','#ffd89a','left');const w=(g.measureText(n).width|0)+44;tx(d,w+(496-w)/2,y+60,'700 62px "Arial Narrow",Arial,sans-serif','#ffd89a','center',488-w);tx(n,576,y+60,'700 78px Arial,sans-serif','#ffd89a','center',112)}
 g.fillStyle='rgba(0,0,0,.55)';for(let x=0;x<640;x+=4)g.fillRect(x,0,1.3,896);for(let y=0;y<896;y+=4)g.fillRect(0,y,640,1.3);
 for(let i=0;i<16;i++)for(const[x,k]of[[640,'#dfe0da'],[896,'#e0b400']]){const y=i*56;g.fillStyle='#0a0a0a';g.fillRect(x,y,256,56);g.fillStyle=k;g.beginPath();g.roundRect(x+4,y+4,248,48,6);g.fill();tx(PLATES[i],x+128,y+31,'700 42px "Arial Narrow",Arial,sans-serif','#101010','center',228)}
 // adverts, seven strips and one big rear panel
 const AD=[['#12284a','#ffd27a','WINTER LIGHTS','Leeds city centre, every night until 4 January'],['#7c1f2b','#fff1dd','HOT CHOCOLATE WEATHER','The Copper Pan, Queen Square'],['#e8e2d2','#1d3b33','Get out more.','Yorkshire Walks: free maps for every weekend'],['#0e5a57','#eafff8','THE BIG FREEZE','ice rink on the square. Bring gloves.'],['#2a1846','#ff9ecb','NIGHT OWLS','live music, five floors, one ticket'],['#c98a12','#1a1408','Proper pies.','Baked at 5. Gone by 2.'],['#1c1f26','#8fd0ff','Read the city.','Leeds Central Library is open late']];
 AD.forEach(([b,f,h,s],i)=>{const y=i*128,x=1152;g.fillStyle=b;g.fillRect(x,y,896,128);g.save();g.beginPath();g.rect(x,y,896,128);g.clip();for(let k=0;k<26;k++){g.globalAlpha=.10+.12*hash(k,i);g.fillStyle=f;g.beginPath();const r=8+70*hash(k,i+20);if(i%3===0)g.arc(x+896*hash(k,i+40),y+128*hash(k,i+60),r*.35,0,7);else if(i%3===1)g.rect(x+560+k*16,y+128-r*1.4,10,200);else g.arc(x+700,y+150,k*14,0,7);i%3===2?(g.lineWidth=3,g.strokeStyle=f,g.stroke()):g.fill()}g.restore();g.globalAlpha=1;tx(h,x+34,y+50,'900 56px "Arial Black",Arial,sans-serif',f,'left',640);tx(s,x+36,y+98,'400 28px Georgia,serif',f,'left',640)});
 // lettering on the bus sides. White on nothing: the shader lays it over the paint
 tx('leeds lines',16,966,'700 118px "Trebuchet MS",Arial,sans-serif','#fff','left',600);tx('quiet, clean, electric',20,1034,'400 40px "Trebuchet MS",Arial,sans-serif','#fff','left',600);
 {const x=0,y=1072;const l=g.createLinearGradient(x,y,x+512,y+368);l.addColorStop(0,'#1a3e6e');l.addColorStop(1,'#0a1326');g.fillStyle=l;g.fillRect(x,y,512,368);for(let k=0;k<60;k++){g.fillStyle=`rgba(255,${200+k%50},150,${.25+.6*hash(k,3)})`;g.beginPath();g.arc(x+512*hash(k,1),y+200*hash(k,2),1+3*hash(k,4),0,7);g.fill()}g.fillStyle='#050a14';g.beginPath();g.moveTo(x,y+368);for(let k=0;k<=16;k++){const h=250-70*hash(k,9);g.lineTo(x+k*32,y+h);g.lineTo(x+k*32+32,y+h)}g.lineTo(x+512,y+368);g.fill();tx('LATE BUS',x+256,y+120,'900 84px "Arial Black",Arial','#ffe3ae','center',470);tx('home by one, every night',x+256,y+190,'400 34px Georgia,serif','#ffe3ae')}
 for(const[x,s]of[[512,'TAXI'],[768,'TAXI']]){g.fillStyle='#ffb43a';g.fillRect(x,1072,256,64);tx(s,x+128,1107,'900 50px "Arial Black",Arial','#1a0d00')}
 g.fillStyle='#f2f2ee';g.beginPath();g.arc(1104,1152,76,0,7);g.fill();g.strokeStyle='#123a7a';g.lineWidth=7;g.beginPath();g.arc(1104,1152,66,0,7);g.stroke();tx('LICENSED',1104,1118,'700 20px Arial','#123a7a');tx('CAB',1104,1154,'900 42px Arial','#123a7a');tx('no. 218',1104,1190,'700 20px Arial','#123a7a');
 g.fillStyle='#08090a';g.fillRect(1200,1072,256,128);g.fillStyle='#2c2f33';for(let i=0;i<9;i++)g.fillRect(1200,1078+i*14,256,5);
 g.fillStyle='#0f7d72';g.fillRect(1472,1072,256,256);g.fillStyle='#d9efe9';g.fillRect(1472,1284,256,14);tx('ding',1600,1190,'900 92px "Trebuchet MS",Arial','#eafff8');
 // green man, red man, digits and bus-stop flag for the signals
 const man=(x,y,k,walk)=>{g.fillStyle='#020303';g.fillRect(x,y,128,128);g.save();g.translate(x+64,y+64);g.strokeStyle=g.fillStyle=k;g.lineCap='round';g.beginPath();g.arc(0,-41,11,0,7);g.fill();g.lineWidth=19;g.beginPath();g.moveTo(0,-20);g.lineTo(0,8);g.stroke();g.lineWidth=11;const L=walk?[[0,-20,-24,2],[0,-20,24,-4],[0,8,-20,46],[0,8,20,44]]:[[-11,-22,-15,10],[11,-22,15,10],[-5,8,-6,48],[5,8,6,48]];for(const l of L){g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);g.stroke()}g.restore();g.fillStyle='rgba(0,0,0,.5)';for(let i=0;i<128;i+=5){g.fillRect(x+i,y,1.6,128);g.fillRect(x,y+i,128,1.6)}};man(0,1472,'#ff2a1a',0);man(128,1472,'#2dffa0',1);for(let i=0;i<10;i++){g.fillStyle='#020303';g.fillRect(256+i*128,1472,128,128);tx(String(i),256+i*128+64,1540,'700 104px Arial','#ffb52e')}g.fillStyle='#020303';g.fillRect(1536,1472,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return paint(t)}
// ---- colours. sRGB
const CAR=['#e4e5e3','#0c0d10','#3a3e44','#8d9297','#1a2c52','#7d1218','#54585c','#17283a','#c9cbc9','#26382f'],BUS=[['#38186f','#4c2aa0','#d8457f'],['#0f6a3a','#25964c','#d9c53a'],['#38186f','#5a34b4','#e08a2a'],['#0d5f52','#17907a','#f0e6c8']];
export function paintOf(c){const h=hash(c.id,c.trip+3);if(c.type==='decker'||c.type==='single')return BUS[(c.id+(c.type==='single'?1:0))%4];if(c.type==='cab')return['#e6e6e2','#0a0b0d','#0a0b0d'];if(c.type==='van')return h<.6?['#dcdcd8','#dcdcd8','#dcdcd8']:h<.8?['#8d9297','#8d9297','#8d9297']:['#1a2c52','#1a2c52','#1a2c52'];if(c.type==='bike')return['#0f7d72','#c9d61e','#101114'];const k=CAR[Math.floor(h*CAR.length)];return[k,k,k]}
// ---- shaders
const VERT=`attribute vec4 aC,aM,iS,iL,iA;attribute vec3 iC1,iC2,iC3;uniform vec4 uHub;varying vec4 vC,vIL,vIA;varying vec3 vC1,vC2,vC3,vOP,vON,vWP;varying vec2 vTU;flat varying vec4 vM;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s, 0.,1.,0., s,0.,c);}`;
const NRM=`vec3 objectNormal=normal;float pt=aM.w*255.;mat3 WM=mat3(1.);if(pt>.5&&pt<4.5){WM=rx(iS.x/uHub.z);if(pt<2.5)WM=ry(iS.y)*WM;}else if(pt<.5)WM=rx(iS.w);objectNormal=WM*objectNormal;
#ifdef USE_TANGENT
vec3 objectTangent=vec3(tangent.xyz);
#endif`;
const POS=`vec3 transformed=position;if(pt>.5&&pt<4.5){vec3 hb=vec3(uHub.w*(pt<1.5||(pt>2.5&&pt<3.5)?1.:-1.),uHub.z,pt<2.5?uHub.x:uHub.y);transformed=WM*(transformed-hb)+hb;}else if(pt>4.5){float d=pt<5.5?-1.:1.;transformed.z+=d*.56*iS.z;transformed.x-=.055*smoothstep(0.,.2,iS.z);}else transformed=WM*(transformed-vec3(0.,.4,0.))+vec3(0.,.4,0.);
vC=aC;vM=vec4(aM.xy,floor(aM.z*255.+.5),pt);vIL=iL;vIA=iA;vC1=iC1;vC2=iC2;vC3=iC3;vTU=uv;vOP=position;vON=objectNormal;vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`;
const FPAR=`
#ifdef FAR
#define LAMPN 3
#else
#define LAMPN 6
#endif
uniform sampler2D uAtlas;uniform vec4 uSL[8];uniform float uFlat;varying vec4 vC,vIL,vIA;varying vec3 vC1,vC2,vC3,vOP,vON,vWP;varying vec2 vTU;flat varying vec4 vM;
float gAO=1.;
// street lamps mirrored in paint and glass: position and strength of the nearest eight
vec3 lampSpec(vec3 N,vec3 V,float a,float f0,out vec3 dif){vec3 o=vec3(0.);dif=vec3(0.);float nv=max(dot(N,V),.05);for(int i=0;i<LAMPN;i++){vec3 l=uSL[i].xyz-vWP;float q=dot(l,l);l/=sqrt(q);float nl=max(dot(N,l),0.);vec3 h=normalize(l+V);float nh=max(dot(N,h),0.),d=nh*nh*(a*a-1.)+1.,f=f0+(1.-f0)*pow(clamp(1.-dot(V,h),0.,1.),5.);vec3 c=vec3(1.,.84,.64)*uSL[i].w*nl/(q+2.);dif+=c;o+=c*min(a*a/(d*d)*f/(4.*mix(nv,1.,a)),60.);}return o;}`;
const uniq=(m,f)=>{m.onBeforeCompile=f;return m};
export async function makeTraffic(ctx){
 const{scene,cam,url,cfg,low,applySH,light}=ctx,tier=cfg.name||(low?'low':'high'),types=ctx.types||fleet(tier),sim=makeSim({tier,types}),root=new T.Group();root.name='traffic';root.matrixAutoUpdate=false;scene.add(root);
 const raw=new Uint8Array(await new Response((await fetch(url('city/traffic.bin'))).body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),hl=new DataView(raw.buffer).getUint32(0,true),HD=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+hl))),base=4+hl;
 const atlas=drawAtlas(),SL={value:Array.from({length:8},()=>new T.Vector4(0,-99,0,0))},uf={uAtlas:{value:atlas},uSL:SL,uFlat:{value:light?.baked?.35:1}};
 const hook=(m,hub,frag)=>uniq(m,s=>{Object.assign(s.uniforms,uf,{uHub:{value:hub}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <beginnormal_vertex>',NRM).replace('#include <begin_vertex>',POS);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FPAR);frag(s)});
 const solidFrag=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`float grp=vM.z,on=0.;vec3 em=vec3(0.),al=vC.rgb;gAO=vC.a;vec2 tu=vTU;
 if(grp==1.||grp==2.||grp==17.){al*=grp==1.?vC1:grp==2.?vC2:vC3;vec4 t=texture2D(uAtlas,tu);if(tu.x>.001)al=mix(al,t.rgb,t.a*.92);}
 else if(grp==3.||grp==5.||grp==4.||grp==16.||grp==14.){tu.y-=(grp==4.?vIA.x*112.:grp==5.?vIA.y*56.:grp==16.?vIA.z*128.:0.)/2048.;vec4 t=texture2D(uAtlas,tu);al=t.rgb*.8;if(grp==4.){em=t.rgb*vec3(1.,.86,.62)*5.5;al*=.1;}if(grp==5.)em=t.rgb*.10;if(grp==14.){em=t.rgb*vec3(1.,.8,.5)*3.2*vIA.w;}if(grp==16.)em=t.rgb*.012;}
 else if(grp==6.)em=vec3(1.,.95,.86)*46.*vIL.w;else if(grp==19.)em=vec3(1.,.95,.86)*7.*vIL.w;else if(grp==7.)em=vec3(.9,.95,1.)*9.;
 else if(grp==8.)em=vec3(1.,.035,.012)*(1.1+5.*vIL.z);else if(grp==9.)em=vec3(1.,.035,.012)*(.02+2.6*vIL.z);else if(grp==10.)em=vec3(1.,.36,.02)*17.*vIL.x;else if(grp==11.)em=vec3(1.,.36,.02)*17.*vIL.y;
 else if(grp==13.)em=al*vec3(1.,.95,.86)*(.08+.62*gAO*sqrt(gAO));else if(grp==18.)em=vec3(1.,.95,.86)*5.;else if(grp==15.)em=al*.9;
 if(grp<5.5||grp==16.||grp==17.){float low=exp(-max(vOP.y-.35,0.)*.62);em+=al*gAO*(vec3(1.,.93,.82)*(.012+.10*max(vON.z,0.)*low*vIL.w+.02*max(-vON.y+.3,0.)*low)+vec3(1.,.05,.03)*max(-vON.z,0.)*low*(.02+.10*vIL.z));} // light thrown back by the wet road
 diffuseColor.rgb=al;`).replace('#include <roughnessmap_fragment>',`float roughnessFactor=vM.x;float wet=(grp==1.||grp==2.||grp==17.)?1.:0.;
 {float n=fract(sin(dot(floor(vOP.zy*190.),vec2(12.9898,78.233)))*43758.5453);float dirt=(1.-smoothstep(.25,1.05,vOP.y))*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.041,.036),dirt*(.45+.5*n*.5)*step(vM.w,.5)*step(grp,3.5)*.8+dirt*.3*wet);roughnessFactor=mix(roughnessFactor,.62,dirt*wet*.8);}`).replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=em;').replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(gAO*gAO,1.,.12);
 {vec3 wn=inverseTransformDirection(normal,viewMatrix),wv=normalize(cameraPosition-vWP),df;float cc=wet>.5?.10:max(.05,roughnessFactor*roughnessFactor);vec3 sp=lampSpec(wn,wv,cc,wet>.5?.05:mix(.04,.7,metalnessFactor),df);reflectedLight.directSpecular+=sp*gAO*(grp==13.?.15:1.);reflectedLight.directDiffuse+=df*uFlat*diffuseColor.rgb*(1.-metalnessFactor)*gAO*.32;
  // clear coat: a second, sharper mirror of the street in clean paint
  #ifdef USE_ENVMAP
  #ifndef FAR
  if(wet>.5){float F=.04+.96*pow(clamp(1.-dot(wn,wv),0.,1.),5.);reflectedLight.indirectSpecular+=F*gAO*textureLodSafe(reflect(-wv,wn));}
  #endif
  #endif
 }`).replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
 vec3 textureLodSafe(vec3 r){
 #if defined(USE_ENVMAP)&&defined(ENVMAP_TYPE_CUBE_UV)
  return textureCubeUV(envMap,r,.12).rgb*envMapIntensity;
 #else
  return vec3(0.);
 #endif
 }`)};
 const guard=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);outgoingLight=min(outgoingLight,vec3(60.));\n#include <opaque_fragment>')};
 const glassFrag=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vC.rgb;gAO=1.;').replace('#include <roughnessmap_fragment>','float roughnessFactor=.05;').replace('#include <opaque_fragment>',`{vec3 wn=inverseTransformDirection(normal,viewMatrix),wv=normalize(cameraPosition-vWP),df;float nv=abs(dot(wn,wv)),F=.04+.96*pow(clamp(1.-nv,0.,1.),5.);vec3 sp=lampSpec(wn,wv,.05,.05,df);
  // rain on the glass: fine beads, thicker low down
  vec2 q=vOP.zy*vec2(62.,54.)+vOP.x*40.;vec2 i=floor(q),f=fract(q)-.5;float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);float bead=step(.80,h)*(1.-smoothstep(.12,.34,length(f-.3*vec2(h-.9,fract(h*57.)-.5))));
  float a=mix(vM.x,1.,F);vec3 c=vC.rgb*(.25+df*.5)*vM.x+reflectedLight.indirectSpecular+sp+bead*(.018+sp*.1);outgoingLight=c;a=clamp(a+bead*.07,0.,1.);if(!(dot(c,vec3(1.))>=0.))outgoingLight=vec3(0.);gl_FragColor=vec4(min(outgoingLight,vec3(40.)),a);}`)};
 const count={};for(const t of types)count[t]=(count[t]||0)+1;
 const sets={};let tris={near:0,far:0};const IA=['iS','iL','iA'],IC=['iC1','iC2','iC3'];
 for(const[t,n]of Object.entries(count)){const H=HD[t];if(!H){console.warn('no model for',t);continue}const hub=new T.Vector4(...H.hub);let at=base+H.at;sets[t]={hub,n,m:[[],[]],used:[0,0]};
  for(const lod of[0,1])for(const g of[0,1]){const q=H['l'+lod][g],N=q.n,geo=new T.InstancedBufferGeometry(),cut=(l)=>{const b=raw.slice(at,at+l);at+=l;return b.buffer};
   geo.setAttribute('position',new T.BufferAttribute(new Int16Array(cut(N*6)),3,true));geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(cut(N*4)),4,true));geo.setAttribute('aC',new T.BufferAttribute(new Uint8Array(cut(N*4)),4,true));geo.setAttribute('aM',new T.BufferAttribute(new Uint8Array(cut(N*4)),4,true));geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(cut(N*4)),2,true));geo.setIndex(new T.BufferAttribute(new Uint16Array(cut(q.i*2)),1));
   if(!q.i)continue;tris[lod?'far':'near']+=q.i/3*n;geo.boundingSphere=new T.Sphere(new V3(0,1,0),9);
   const m=g?hook(new T.MeshStandardMaterial({roughness:.05,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}),hub,glassFrag):hook(new T.MeshStandardMaterial({roughness:.5}),hub,s=>{solidFrag(s);guard(s)});if(lod)m.defines={...m.defines,FAR:1};m.customProgramCacheKey=()=>'traffic'+g+lod;if(applySH)applySH(m);
   const M=new T.InstancedMesh(geo,m,n);M.instanceMatrix.setUsage(T.DynamicDrawUsage);for(const k of IA)geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));for(const k of IC)geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(n*3),3));M.count=0;M.frustumCulled=false;M.name=t+lod+(g?'glass':'');if(g){M.renderOrder=4;M.layers.set(1)}root.add(M);sets[t].m[lod].push(M)}}
 // the positions are packed as x/6 of a metre range
 const SC=6;for(const s of Object.values(sets))for(const L of s.m)for(const M of L){const p=M.geometry.attributes.position,F=new Float32Array(p.count*3);for(let i=0;i<F.length;i++)F[i]=p.array[i]/32767*SC;M.geometry.setAttribute('position',new T.BufferAttribute(F,3))}
 // ---- light on the road, contact shadow, glare
 const nV=types.length,quad=new T.PlaneGeometry(1,1),flatMat=(o,frag)=>new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'attribute vec4 iK;varying vec2 q;varying vec4 k;void main(){q=uv*2.-1.;k=iK;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;varying vec4 k;'+frag,...o});
 const inst=(m,n,order)=>{const g=quad.clone();g.setAttribute('iK',new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));const I=new T.InstancedMesh(g,m,n);I.count=0;I.frustumCulled=false;I.renderOrder=order;I.layers.set(1);root.add(I);return I};
 const shade=inst(flatMat({},'void main(){vec2 h=k.xy,p=abs(q)*(h+.55),d=max(p-h+.35,0.);float a=1.-smoothstep(0.,.85,length(d));vec2 w=1.-smoothstep(h-.75,h-.1,p);gl_FragColor=vec4(vec3(.002,.0025,.004),a*mix(.62,.93,w.x*w.y)*k.w);}'),nV,-1);
 // two dipped beams: bright near the car, cut off to the right, kicked up to the left as British lamps are
 const beam=inst(flatMat({blending:T.AdditiveBlending},`float L(vec2 p){float z=p.y;if(z<.2)return 0.;float w=.45+z*.30,x=p.x+.0*z;float c=exp(-x*x/(w*w)*1.7);return c*smoothstep(.2,2.2,z)*exp(-z*.17)*(1.+.7*exp(-((x+z*.10)/(.4+z*.09))*((x+z*.10)/(.4+z*.09))));}
  void main(){if(k.z<.5){vec2 p=vec2(-q.x*k.x,(.5-q.y*.5)*k.y);float v=L(p-vec2(.62,0.))+L(p+vec2(.62,0.));v*=(1.-smoothstep(k.y*.6,k.y*.97,p.y))*(1.-smoothstep(.45,.97,abs(q.x)));gl_FragColor=vec4(vec3(1.,.93,.80)*v*k.w,1.);}else{float d=dot(q,q);gl_FragColor=vec4(vec3(1.,.03,.01)*k.w*exp(-d*3.2)*(1.-smoothstep(.6,1.,d)),1.);}}`),nV*2,1);
 const G=inst(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{},vertexShader:'attribute vec4 iK;varying vec2 q;varying vec4 k;void main(){q=position.xy*2.;k=iK;vec4 v=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-v.z;v.xy+=q*instanceMatrix[0][0]*(.55+d*.016);v.xyz*=1.-.35/max(d,1.);gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;varying vec4 k;void main(){float d=length(q);if(d>1.)discard;float r=exp(-d*5.5)*.55+.9*exp(-d*22.);float s=exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.4)*.35;gl_FragColor=vec4(k.rgb*(r+s)*pow(1.-d,1.5),1.);}'}),nV*5+40,6),glares=nV*5+40;G.layers.set(0);
 // ---- changing lamps of the signals
 const dots=new T.InstancedMesh(new T.CircleGeometry(.1,16),new T.MeshBasicMaterial(),HEADS.length*3),men=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:atlas}),HEADS.length*4),mm=new T.Matrix4(),cc=new T.Color(),pp=new V3(),qq=new T.Quaternion(),ss=new V3(1,1,1),UP=new V3(0,1,0);
 {const uv=new T.InstancedBufferAttribute(new Float32Array(HEADS.length*8),2);men.geometry.setAttribute('iU',uv);men.material.onBeforeCompile=s=>{s.vertexShader='attribute vec2 iU;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(iU+vec2(uv.x,uv.y)*124.+2.)/2048.;')};let a=0,b=0;
  for(const h of HEADS){qq.setFromAxisAngle(UP,h.yaw);const f=new V3(Math.sin(h.yaw),0,Math.cos(h.yaw));if(h.kind==='car'){h.at=a;for(let i=0;i<3;i++){pp.set(h.x,h.y+.31-i*.31,-h.n).addScaledVector(f,.045);dots.setMatrixAt(a,mm.compose(pp,qq,ss));dots.setColorAt(a++,cc.set(0))}}else{h.at=b;const side=new V3(f.z,0,-f.x);for(let i=0;i<4;i++){const w=i<2?.2:.10;pp.set(h.x,h.y+(i===0?.125:i===1?-.125:-.36),-h.n).addScaledVector(f,.047);if(i>1)pp.addScaledVector(side,i===2?-.05:.05);men.setMatrixAt(b,mm.compose(pp,qq,new V3(w,i>1?.15:w,1)));men.setColorAt(b++,cc.set(0))}}}
  dots.count=a;men.count=b;dots.frustumCulled=men.frustumCulled=false;root.add(dots,men)}
 const setU=(i,x,y)=>men.geometry.attributes.iU.setXY(i,x,A-y-128),state=new Map();
 function signals(t){let ch=false;for(const h of HEADS){const s=h.kind==='car'?signal(h.j,h.lane,t):ped(h.j,t)?'walk':'stop'+pedLeft(h.j,t);if(state.get(h)===s)continue;state.set(h,s);ch=true;
   if(h.kind==='car'){const r=s==='red'||s==='redamber',a=s==='amber'||s==='redamber',g=s==='green';dots.setColorAt(h.at,cc.setRGB(...(r?[8,.16,.07]:[.03,.004,.003])));dots.setColorAt(h.at+1,cc.setRGB(...(a?[8,2.6,.12]:[.03,.014,.002])));dots.setColorAt(h.at+2,cc.setRGB(...(g?[.25,6.5,3.6]:[.002,.025,.018])))}
   else{const w=s==='walk',n=w?0:+s.slice(4),b=n>0;setU(h.at,0,1472);setU(h.at+1,128,1472);men.setColorAt(h.at,cc.setScalar(!w&&!b?7:.02));men.setColorAt(h.at+1,cc.setScalar(w?6:.02));setU(h.at+2,b&&n>9?256+128*(n/10|0):1536,1472);setU(h.at+3,b?256+128*(n%10):1536,1472);for(const i of[2,3])men.setColorAt(h.at+i,cc.setScalar(b?4.5:.02))}}
  if(ch){dots.instanceColor.needsUpdate=men.instanceColor.needsUpdate=true;men.geometry.attributes.iU.needsUpdate=true}}
 // ---- per frame
 const M4=new T.Matrix4(),R4=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),P=new V3(),S1=new V3(1,1,1),W=new V3(),fr=new T.Frustum(),pv=new T.Matrix4(),sp=new T.Sphere(),smooth=new Map(),col={},lc=h=>col[h]??=new T.Color(h).toArray();let list=[],time=0,freeze=null;
 const seen=(p,r)=>{sp.center.copy(p);sp.radius=r;for(let i=0;i<4;i++)if(i!==2&&i!==3&&fr.planes[i].distanceToPoint(p)<-r)return false;return true};
 const carPose=c=>{const Y=TYPES[c.type],pitch=Math.atan2(c.yf-c.yr,Y.wb),zf=Y.len/2-Y.fo,s=Math.sin(c.yaw),k=Math.cos(c.yaw),lx=k,lz=-s,h=(a)=>heightAt(c.x+lx*a,-(c.z+lz*a)),roll=Math.atan2(h(.9)-h(-.9),1.8);P.set(c.x,c.yf-(c.yf-c.yr)*zf/Y.wb,c.z);E.set(-pitch,c.yaw,roll);Q.setFromEuler(E);return M4.compose(P,Q,S1)};
 // the visitor on foot, and the visitor's car. `plain` = the trailer is driving it: traffic then only minds where the car is, as when the film was cut
 const foot_={x:0,n:0,ux:0,un:1,hl:.35,hw:.35,v:0},car_={x:0,n:0,ux:0,un:0,hl:2.28,hw:.93,v:0,vx:0,vn:0,rate:0,acc:0,plain:false};let hooted=false;
 function update(t,dt,pl){time=t;const D=globalThis.LEEDS?.drive,st=pl?.state||D?.state,foot=pl?.p&&!pl.inCar&&onRoad(pl.p)?foot_:null,k=pl?.car||(pl?.inCar?{x:pl.p.x,n:-pl.p.z,yaw:pl.yaw,v:Math.hypot(pl.v?.x||0,pl.v?.z||0)}:null);let car=null;if(foot){foot.x=pl.p.x;foot.n=-pl.p.z;foot.vx=foot.vn=0}
  if(k){car=car_;car.x=k.x;car.n=k.n;car.ux=Math.sin(k.yaw);car.un=-Math.cos(k.yaw);car.v=k.v;const on=pl.inCar&&k.v>0;car.vx=on&&pl.v?pl.v.x:car.ux*k.v;car.vn=on&&pl.v?-pl.v.z:car.un*k.v;car.rate=on?st?.rate||0:0;car.acc=on?st?.ax||0:0;car.plain=!!D?.held}
  const horn=!!(pl?.horn||st?.events?.some?.(e=>e.type==='horn'));if(horn&&!hooted&&car&&pl.inCar)sim.horn(car.x,car.n);hooted=horn;
  // standing at the kerb it is passed; anywhere else in the road it is waited for, and then driven round
  const still=car&&car.v<.3&&onRoad({x:car.x,z:-car.n});if(still){if(sim.park(car)&&!sim.dirty)car=null}else{sim.park(null);if(car&&!pl.inCar)car=null}
  sim.update(t,car,foot?tt=>[foot,...(api.people?.(tt)||[])]:api.people);list=freeze||sim.cars();signals(t);draw(t,dt||.016)}
 const onRoad=p=>{const k=ctx.terrain?.kerb?.(p.x,-p.z);return k===undefined||k<.35};
 function draw(t,dt){cam.updateMatrixWorld();fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,W1.copy(cam.matrixWorld).invert()));
  // nearest lamps
  const cp=cam.position;if((cp.x-lampAt.x)**2+(cp.z-lampAt.z)**2>.25){lampAt.copy(cp);const L=LAMPS.map(l=>[(l.lx-cp.x)**2+(l.ln+cp.z)**2,l]).sort((a,b)=>a[0]-b[0]);for(let i=0;i<8;i++){const l=L[i]?.[1];if(l)SL.value[i].set(l.lx,l.ly,-l.ln,l.tall?34:20)}}
  for(const s of Object.values(sets))s.used[0]=s.used[1]=0;let nS=0,nB=0,nG=0;const zoom=cam.projectionMatrix.elements[5]/1.8,R0=(low?13:tier==='medium'?26:34)*zoom,put=(I,i,m,a,b,c,d)=>{I.setMatrixAt(i,m);I.geometry.attributes.iK.setXYZW(i,a,b,c,d)};
  const glare=(x,y,z,s,r,g,b)=>{const v=P.set(x,y,z).applyMatrix4(M4);put(G,nG++,R4.makeScale(s,s,s).setPosition(v),r,g,b,1)};
  for(const c of list){const S=sets[c.type];if(!S)continue;const Y=TYPES[c.type];carPose(c);c.m=(c.m||new T.Matrix4()).copy(M4);W.set(c.x,c.y+1.5,c.z);const d=W.distanceTo(cp),vis=d<240&&seen(W,Y.len/2+1);
   let m=smooth.get(c.id);if(!m||m.trip!==c.trip||Math.abs(t-m.t)>1){m={trip:c.trip,brake:+c.brake,door:c.door,pit:0,dp:0,fl:0,sk:0};smooth.set(c.id,m)}const k=1-Math.exp(-dt*14);m.t=t;m.brake+=(+c.brake-m.brake)*k;m.door+=cl(c.door-m.door,-dt*.9,dt*.9);m.fl+=((c.flash?1:0)-m.fl)*(1-Math.exp(-dt*22));m.sk=Math.max(c.skid||0,m.sk-dt*2);
   // ordinary braking leans the body gently; standing on the brakes throws the nose down, and it rocks back when the car has stopped
   if(m.sk>0||Math.abs(m.dp)>.004&&m.hard){m.hard=1;const goal=c.v>.3?cl(-c.a*.0062,-.012,Y.bus?.034:.052):0;for(let q=Math.min(dt,.1);q>0;q-=1/120){const h=Math.min(q,1/120);m.dp+=((goal-m.pit)*120-m.dp*6.5)*h;m.pit+=m.dp*h}}else{m.hard=0;m.dp=0;m.pit+=(cl(-c.a*.0035,-.012,.02)-m.pit)*(1-Math.exp(-dt*5))}
   if(!vis)continue;const lod=d<R0?0:1,i=S.used[lod]++,blink=mod(t*1.45+c.id*.37,1)<.52?1:0,pc=paintOf(c),night=1+1.6*m.fl,indL=c.ind>0||c.hazard?blink:0,indR=c.ind<0||c.hazard?blink:0;
   for(const M of S.m[lod]){M.setMatrixAt(i,M4);const a=M.geometry.attributes;a.iS.setXYZW(i,mod(c.roll,S.hub.z*Math.PI*2),c.steer,m.door,m.pit);a.iL.setXYZW(i,indL,indR,m.brake,night);a.iA.setXYZW(i,c.route%8,Math.floor(hash(c.id,c.trip)*16),Math.floor(hash(c.id,5)*7),hash(c.id,c.trip+9)<.55?1:.03);for(let q=0;q<3;q++)a[IC[q]].setXYZ(i,...lc(pc[q]))}
   if(d<130){put(shade,nS++,R4.makeRotationX(-Math.PI/2).premultiply(M4).multiply(tm.makeScale(Y.wid+1.1,Y.len+1.1,1)).multiply(tm2.makeTranslation(0,0,.03)),Y.wid/2,Y.len/2,0,cl(2-d/65))}
   const bike=c.type==='bike';if(d<150){const l=bike?7:15,w=bike?2.4:4.6;put(beam,nB++,R4.makeRotationX(-Math.PI/2).premultiply(M4).multiply(tm.makeScale(w*2,l,1).setPosition(0,-(Y.len/2+l/2),.05)),w,l,0,(bike?.02:.085)*(1+1.8*m.fl));
    if(!bike)put(beam,nB++,R4.makeRotationX(-Math.PI/2).premultiply(M4).multiply(tm.makeScale(4.4,4.4,1).setPosition(0,Y.len/2+1.2,.05)),2,2,1,.012+.055*m.brake)}
   // glare where the lamps look at us
   const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),f=((cp.x-c.x)*fx+(cp.z-c.z)*fz)/Math.max(d,.1),LP=GL[c.type]||GL.hatch;if(f>.1){const e=f**3*(bike?.5:1.5)*(1+2.4*m.fl);for(const s of bike?[0]:[1,-1])glare(s*LP[0],LP[1],LP[2],.8,e,e*.93,e*.82)}if(c.hazard&&blink&&nG<glares-6){const s=f>0?1:-1,e=3.4*Math.min(1,Math.abs(f)*1.6);for(const q of[1,-1])glare(q*(LP[0]+.12),LP[1]+.02,s*(Math.abs(f>0?LP[2]:LP[5])-.03),.85,e,e*.40,e*.02)}if(f<-.1&&!bike){const e=(-f)**2*(.10+.75*m.brake);for(const s of[1,-1])glare(s*LP[3],LP[4],LP[5],.6,e,e*.06,e*.02)}}
  for(const s of Object.values(sets))for(const l of[0,1])for(const M of s.m[l]){M.count=s.used[l];M.visible=M.count>0;if(M.count){M.instanceMatrix.needsUpdate=true;for(const k of[...IA,...IC])M.geometry.attributes[k].needsUpdate=true}}
  for(const[I,n]of[[shade,nS],[beam,nB],[G,nG]]){I.count=n;I.visible=n>0;I.instanceMatrix.needsUpdate=true;I.geometry.attributes.iK.needsUpdate=true}
  root.updateMatrixWorld(true)}
 const lampAt=new V3(1e9,0,0),W1=new T.Matrix4(),tm=new T.Matrix4(),tm2=new T.Matrix4();
 // head lamp x,y,z and tail lamp x,y,z of each type, for the glare
 const GL=Object.fromEntries(Object.entries(TYPES).map(([k,Y])=>[k,[Y.wid/2-.24,Y.bus?.94:k==='van'?.86:.68,Y.len/2-.05,Y.wid/2-.16,Y.bus?1.3:.88,-Y.len/2+.02]]));
 // physics: the visitor's car has hit vehicle `id` at x,n with an impulse of jx,jn kg m/s (east, north). The list already handed out learns of it at once
 const shove=(id,o)=>{if(!sim.shove(id,o))return false;const v=sim.V.find(v=>v.i===id),c=list.find(c=>c.id===id);if(c&&v.sh){c.vx=v.sh.vx;c.vn=v.sh.vn;c.v=c.vx*v.box.ux+c.vn*v.box.un;c.hazard=v.type!=='bike';c.brake=true}return true};
 const api={shove,solids:ctx.solids||[],root,sim,tris,types,people:null,update,cars:()=>list,signal,ped,pedLeft,show(cars){freeze=cars},get counts(){return Object.fromEntries(Object.entries(sets).map(([k,s])=>[k,[...s.used]]))}};
 return api}
