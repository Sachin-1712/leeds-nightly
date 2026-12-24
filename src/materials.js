// Surface materials. OWNER: architecture agent
import * as T from 'three';
import {SLOPE,N0,Grime,LOW} from './kit.js';import {PITCH,NB} from './dims.js';
import {bakeHook,inSet} from './lightmap.js';
import {ct,roomAtlas,dressAtlas,decals} from './tex.js';import * as MO from './mosaic.js';
// uniforms shared by every patched material. uGr = weathering atlas, uWf = curtains and blinds
const v4=n=>Array.from({length:n},()=>new T.Vector4());
export const CAPS=14;
export const U={uNear:{value:v4(12)},uCapA:{value:v4(CAPS*3)},uCapB:{value:v4(CAPS*3)},uCapD:{value:v4(CAPS)},uCapN:{value:0},uArcO:{value:v4(3)},uArcD:{value:v4(3)},uAO:{value:new T.Vector3()},uAD:{value:new T.Vector3()},uNL:{value:0},uLP:{value:[]},uLC:{value:[]},uLD:{value:[]},uGL:{value:null},uRef:{value:null},uRefOn:{value:0},uRM:{value:new T.Matrix4()},uTime:{value:0},uGP:{value:new T.Vector4(-SLOPE*N0,0,SLOPE,0)},uSeam:{value:0},uBaked:{value:0},uGr:{value:null},uWf:{value:null},uNz:{value:null}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}`;
// The same noises read from a small tiling texture: far cheaper to compile and to run. r = fbm, g = single octave
const NOISET=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}uniform sampler2D uNz;float vn(vec2 p){return texture2D(uNz,p*.0625).g;}float fbm(vec2 p){return texture2D(uNz,p*.0625).r;}`;
const noiseTex=()=>{const N=512,C=16,d=new Uint8Array(N*N*4);let s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647},oct=c=>{const g=Float32Array.from({length:c*c},r),o=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x*c/N,v=y*c/N,i=u|0,j=v|0;let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const I=(i+1)%c,J=(j+1)%c;o[y*N+x]=(g[j*c+i]*(1-a)+g[j*c+I]*a)*(1-b)+(g[J*c+i]*(1-a)+g[J*c+I]*a)*b}return o},O=[1,2,4,8].map(k=>oct(C*k));for(let i=0;i<N*N;i++){d[i*4]=255*(O[0][i]*.5+O[1][i]*.27+O[2][i]*.15+O[3][i]*.08);d[i*4+1]=255*O[0][i];d[i*4+2]=255*O[3][i];d[i*4+3]=255}const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// Weathering. g = painted atlas (soot, running water, damp) for this spot on this facade; ed = 1 on arrises.
const weather=(kd,arc)=>kd===0?'':`{vec4 g=texture2D(uGr,vAux.xy);vec3 wn=normalize(vWN);if(!gl_FrontFacing)wn=-wn;float ed=vAux.z,up=wn.y;vec2 hp=vec2(dot(vWP.xz,normalize(vec2(-wn.z,wn.x)+1e-4)),vWP.y);
 float n1=fbm(hp*.31+vWP.xz*.05),n2=fbm(hp*1.7+9.),n3=fbm(hp*6.3+vWP.xz),st=fbm(vec2(hp.x*3.1,hp.y*.22));vec3 al=diffuseColor.rgb;float ro=roughnessFactor,soot=g.r*(.55+.9*n2),run=g.g*(.4+1.1*st),damp=g.b*(.5+n2);
`+[
,`{vec2 c=vec2(hp.x*.42+n1*.6,hp.y*.93);float h=h21(floor(c)+7.),p=h21(floor(c*vec2(1.,.5))+3.);al*=mix(vec3(1.),h<.5?vec3(.82,.8,.86):vec3(1.12,1.04,.97),.5);if(p<.075)al=mix(al,dot(al,vec3(.4))*vec3(1.5,1.1,.86)+.02,.75);
  float ov=smoothstep(.36,.68,n1*.62+st*.38)*D;al*=mix(1.,.36,ov);al=mix(al,al*vec3(.17,.155,.17)+.0035,clamp(soot*.92,0.,.9));
  float ef=smoothstep(.55,.8,n2)*run;al=mix(al,vec3(.3,.275,.25)*(.5+n3),ef*.32);al*=1.-.3*run;}`
,`{float ov=smoothstep(.32,.7,n1*.55+st*.45)*D;al*=mix(1.,.42,ov);float cr=clamp(soot*(.55+.75*uDR.x)+step(up,-.5)*.4,0.,1.);al=mix(al,al*vec3(.17,.16,.16)+.004,cr*.85);
  al=mix(al,al*1.35+.012,run*.4*(1.-cr));al*=.86+.28*n3;al=mix(al,al*1.25,ed*.45*smoothstep(.35,.6,n3));}`
,`{float ch=texelRoughness.b,w=smoothstep(.62,.8,ed*(.26+.30*n2)+n3*.46+ch*.05);al*=.85+.3*n3;al=mix(al,mix(al*2.1+.012,vec3(.17,.155,.135),.35+.4*n2),w*.55);ro=mix(ro,.75,w);al*=1.-.5*soot;al=mix(al,al*.6+vec3(.03,.026,.021)*n2,smoothstep(.45,.75,n2)*.35*D);ro+=.25*soot+.18*(n2-.5);}`
,`{float r=smoothstep(.68,.86,n3*.55+n2*.28+ed*.10+run*.35+.16*R);r*=step(.01,R);al*=.75+.5*n2;al=mix(al,mix(vec3(.105,.036,.013),vec3(.21,.085,.03),n3),r);ro=mix(ro,.86,r);metalnessFactor*=1.-r;al*=1.-.4*soot;}`
,`{float ov=smoothstep(.36,.72,n1*.6+st*.4)*D;al*=mix(vec3(1.),vec3(.55,.52,.46),ov);al=mix(al,al*vec3(.32,.295,.25),clamp(soot*.95,0.,.9));al=mix(al,al*vec3(.74,.66,.5),run*.7);
  vec2 q=hp*1.15+n2*.5;float ck=1.;{vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 r=o+vec2(h21(i+o),h21(i+o+17.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}ck=smoothstep(.0,.011,sqrt(b)-sqrt(a));}
  float cz=smoothstep(.52,.68,fbm(hp*.42+31.));al*=mix(1.,.42,(1.-ck)*cz*.85);al=mix(al,al*1.18,smoothstep(.62,.72,fbm(hp*1.2+3.))*.5);al*=.92+.16*n3;al=mix(al,vec3(.33,.30,.25)*(.7+.5*n3),smoothstep(.70,.735,fbm(hp*1.1+53.)+damp*.12)*.7);}`
,`al*=1.;`
,`{al*=.62+.6*n2;al=mix(al,vec3(.055,.066,.03),smoothstep(.5,.75,n2+run*.2)*.45);}`
,`al=mix(vColor.rgb*.74,al,.28);`
// worn York stone: joints softened towards the slab colour, slabs told apart by a low mip, damp and footprints carried in from the street
,`{vec3 q=vWP-uAO;float d=dot(q,uAD);vec3 sv=q-uAD*d;float sd=dot(sv,vec3(uAD.z,0.,-uAD.x)),as=abs(sd);vec3 W=vec3(.3,.55,.15),sl=textureLod(map,vMapUv,4.6).rgb;float raw=dot(sl,W);sl*=vColor.rgb;float ls=dot(sl,W),lum=dot(al,W);
 al=mix(al,sl*.72,.8*smoothstep(.1,.5,(ls-lum)/max(ls,.001)));al=mix(vec3(dot(al,W)),al,.5)*vec3(1.03,1.,.955);al*=pow(clamp(raw/.27,.45,1.7),1.5);
 al*=.74+.34*n2+.18*n3;al=mix(al,al*vec3(.55,.52,.47),smoothstep(.55,.75,n1)*.55);al*=mix(1.,.36,smoothstep(1.25,2.02,as+.34*(n2-.5)));
 {vec2 g=floor(vec2(sd,d)*7.);vec2 c=fract(vec2(sd,d)*7.)-.5-.6*(vec2(h21(g),h21(g+9.))-.5);al*=1.-.5*step(.93,h21(g+4.))*smoothstep(.17,.10,length(c));}
 float wt=(1.-smoothstep(1.,10.5,d+5.*(n1-.45)+as*.6))*(.42+.8*n2),ft=0.;for(int i=0;i<3;i++){float I=float(i),st=.37+.03*I,k=floor(d/st+I*.33),sg=mod(k,2.)*2.-1.;vec2 p=vec2(sd-(I-1.)*.62-.12*sin(d*.35+I*2.)-sg*.085,(fract(d/st+I*.33)-.5)*st);p.x-=sg*p.y*.12;float so=length(vec2(p.x/.048,(p.y-.045)/.085)),he=length(vec2(p.x/.036,(p.y+.085)/.04));ft=max(ft,(smoothstep(1.1,.75,min(so,he)))*step(.25,h21(vec2(k,I))));}
 ft*=exp(-max(d-1.,0.)*.095)*smoothstep(.2,.55,n3*.6+n2*.4);wt=clamp(max(wt,ft*.8),0.,1.);al*=1.-.5*wt;ro=mix(clamp(ro*.95-.16*smoothstep(1.2,.2,as)*n2,.3,1.),.13+.12*n3,wt*.9);gWet=max(wt,.10*smoothstep(1.3,.1,as)*n2);}`][kd].replaceAll('*D','*uDR.x').replaceAll('*R','*uDR.y').replaceAll('.01,R','.01,uDR.y')+(kd===8?'':arc?`al*=1.-.35*clamp(damp,0.,1.);`:`
 al*=1.-.42*clamp(damp,0.,1.);al=mix(al,vec3(.035,.045,.018)*(.6+n3),smoothstep(.45,.9,damp*n2*1.7)*.55);
 {float wt=smoothstep(.15,.85,up)*(.55+.6*n2)+.45*run*(1.-soot*.5)+.3*damp;wt=clamp(wt,0.,1.);al*=1.-.42*wt;ro=mix(ro,.13,wt*.8);}`)+`
 diffuseColor.rgb=max(al,vec3(0.));roughnessFactor=clamp(ro,.05,1.);}`;
// Upper windows: a room seen with parallax behind curtains or blinds. aux.z = which dressing, vertex colour = brightness.
const WIN=`{vec2 cu=vMapUv*vec2(4.,2.),ci=min(floor(cu),vec2(3.,1.)),lu=cu-ci;vec3 wn=normalize(vWN),V=normalize(cameraPosition-vWP),tx=normalize(cross(vec3(0.,1.,0.),wn));float vz=max(dot(V,wn),.12);
 vec2 off=-vec2(dot(V,tx),V.y)/vz*.16;vec2 ru=clamp((lu-.5)*.72+.5+clamp(off,-.4,.4)*.36,.012,.988);float bx=vAux.z*8.-.5;bx=clamp(floor(bx+.5),0.,7.);
 vec3 room=textureLod(emissiveMap,(ci+ru)*vec2(.25,.5),0.).rgb;vec4 fr=texture2D(uWf,vec2((bx+clamp(lu.x,.01,.99))*.125,lu.y));
 vec3 av=textureLod(emissiveMap,(ci+vec2(.5,.62))*vec2(.25,.5),7.).rgb;diffuseColor.rgb=mix(vec3(.012,.014,.017),fr.rgb*.55,fr.a);
 totalEmissiveRadiance=emissive*vColor*mix(room,av*fr.rgb*.85,fr.a);}`;
// lamp slots for the unbaked view and for the bake export; phones get few because of their uniform limit
export const NL=LOW?24:112;
const K_={none:0,brick:1,stone:2,wood:3,metal:4,plaster:5,win:6,slate:7,int:8,flag:9};
// adds many cheap diffuse lamps (street or arcade) and large-scale weathering to a standard material
export function patch(m,{arc=0,dirt=.35,ground=0,kind='none',rust=0,own=null}={}){const kd=K_[kind],wx=!ground;const DR={value:new T.Vector2(dirt*1.5,rust)};m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,own);s.uniforms.uDR=DR;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(wx?'attribute vec4 aux;varying vec4 vAux;varying vec3 vWN;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;'+(wx?'vAux=aux;vWN=mat3(modelMatrix)*normal;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform vec3 uAO,uAD;uniform vec3 uLP[${NL}],uLC[${NL}];uniform vec4 uLD[${NL}];uniform int uNL;uniform sampler2D uGL,uRef;uniform float uSeam;uniform float uRefOn;uniform mat4 uRM;${wx?NOISET:NOISE}${wx?'uniform vec2 uDR;varying vec4 vAux;varying vec3 vWN;uniform sampler2D uGr,uWf;':''}
float gWet=0.;
vec3 lamps(vec3 p,vec3 n){vec3 o=vec3(0.);${arc?`
  float d=dot(p-uAO,uAD),i0=floor((d-2.2)/${PITCH.toFixed(2)});vec3 b=p-uAD*d;float y=p.y-uAO.y;
  for(int k=-1;k<=1;k++){float i=clamp(i0+float(k),0.,${(NB-1).toFixed(1)});vec3 g=vec3(uAO.x,uAO.y+7.4,uAO.z)+uAD*(2.2+${PITCH.toFixed(2)}*(i+.5));vec3 l=g-p;float q=dot(l,l)+.12;l=normalize(l);o+=vec3(1.,.9,.76)*15.*(max(dot(n,l),0.)*.8+.2*max(dot(n,l)*.5+.5,0.))/q;}
  float f=1./(1.+pow(max(y-1.,0.)*.26,2.));vec3 side=p-(uAO+uAD*d);side.y=0.;float up=n.y*.5+.5;o+=vec3(1.,.82,.62)*f*(.45+.5*up);`:`
  for(int i=0;i<${NL};i++){if(i>=uNL)break;vec3 l=uLP[i]-p;float q=dot(l,l);if(q>900.)continue;float r=sqrt(q);l/=r;float c=1.;if(uLD[i].w>0.)c=smoothstep(uLD[i].w,uLD[i].w+.35,dot(-l,uLD[i].xyz));o+=uLC[i]*c*max(dot(n,l)*.9+.1,0.)/(q+.25)*smoothstep(900.,300.,q);}`}
  return o;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>\n{${ground?`{vec3 q=vWP-uAO;float d=dot(q,uAD);q-=uAD*d;if(d>.02&&d<72.&&length(q.xz)<3.||texture2D(uGL,vec2((vWP.x+75.)/60.,(-vWP.z+65.)/200.)).a<.5||uSeam>.5&&(vWP.z<-118.||vWP.z<-108.&&(vWP.x<-46.||vWP.x>-26.)))discard;}vec2 g=vec2(vWP.x-(-46.3+(-vWP.z)*.095),-vWP.z);float e=abs(g.x);
   float slab=max(smoothstep(.05,.0,abs(abs(g.x-.4)-4.6)-.42),smoothstep(.05,0.,abs(mod(g.y,9.6)-4.8)-.4));float side=smoothstep(5.1,5.2,abs(g.x-.4));
   vec3 al=diffuseColor.rgb;float lum=dot(al,vec3(.33));vec3 buff=vec3(.62,.47,.34)*lum*2.5,grey=vec3(.62,.6,.56)*(.30+.22*vn(floor(vec2(g.x*1.6,g.y*1.25))*3.7));vec2 jt=abs(fract(vec2(g.x*1.6,g.y*1.25))-.5);float jn=smoothstep(.5,.475,max(jt.x,jt.y));grey*=mix(.45,1.,jn);
   diffuseColor.rgb=mix(buff,grey,max(slab,side*.9));`:''}
   ${wx?'':`float w=fbm(vWP.xz*.23+vWP.y*.31),st=fbm(vec2((vWP.x+vWP.z)*1.7,vWP.y*.16));diffuseColor.rgb*=mix(1.,.52+.95*mix(w,st,${ground?'0.':'.5'}),${dirt.toFixed(2)}*1.3);`}}`)
  ;if(wx)s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n`+weather(kd,arc));
  if(kd===6)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',WIN);
  if(kd===6)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{vec2 q=vec2(vWP.x+vWP.z,vWP.y);float c=vn(q*2.3);normal=normalize(normal+.045*vec3(vn(q*2.3+vec2(.2,0.))-c,vn(q*2.3+vec2(0.,.2))-c,0.)+.006*vec3(h21(floor(q*1.7))-.5,h21(floor(q*1.7)+3.)-.5,0.));}`);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 ir=lamps(vWP,wn);${ground?'ir+=texture2D(uGL,vec2((vWP.x+75.)/60.,(-vWP.z+65.)/200.)).rgb;':''}${kd===9?`{vec3 v=normalize(vWP-cameraPosition),m=normalize(mix(wn,vec3(0.,1.,0.),.72)+.035*vec3(vn(vWP.xz*9.)-.5,0.,vn(vWP.zx*9.+5.)-.5)),R=reflect(v,m);R.y=abs(R.y)+.002;vec3 q=vWP-uAO;float d=dot(q,uAD);vec3 sx=vec3(uAD.z,0.,-uAD.x);float sd=dot(q,sx),i0=floor((d-2.2)/${PITCH.toFixed(2)}),F=.03+.6*pow(1.-max(dot(-v,m),0.),4.);vec3 rf=vec3(0.);
  for(int k=0;k<4;k++){float i=clamp(i0+float(k),0.,${(NB-1).toFixed(1)});vec3 l=vec3(uAO.x,uAO.y+7.55,uAO.z)+uAD*(2.2+${PITCH.toFixed(2)}*(i+.5))-vWP;float t=dot(l,R);vec3 e=l-R*t;float a=dot(e,sx),b=length(e-sx*a);rf+=vec3(1.,.87,.68)*3.*exp(-a*a/(.10+.0009*t*t)-b*b/(.5+.02*t*t));}
  // shop windows on either side, mirrored
  float Rs=dot(R,sx),tw=(2.05-sd*sign(Rs))/max(abs(Rs),.02),y=vWP.y-uAO.y+R.y*tw,dd=d+dot(R,uAD)*tw,w=fract((dd-2.2)/${PITCH.toFixed(2)});rf+=vec3(1.,.8,.58)*.42*smoothstep(.45,.95,y)*(1.-smoothstep(2.7,3.7,y))*smoothstep(.04,.12,w)*(1.-smoothstep(.88,.96,w))*step(2.2,dd)*(1.-smoothstep(12.,34.,tw));
  reflectedLight.directSpecular+=rf*F*gWet*(.55+.6*vn(vWP.xz*5.));}`:''}/*FAKE*/${wx?'ir+=vec3(1.,.82,.6)*12.*(1.-vAux.w);':''}reflectedLight.directDiffuse+=ir*BRDF_Lambert(material.diffuseColor);/*ENDFAKE*/}`);
  if(!ground)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);outgoingLight=min(outgoingLight,vec3(60.));\n#include <opaque_fragment>');
  if(ground)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{
   vec2 q=vWP.xz;float wt=smoothstep(.36,.62,fbm(q*.17+11.)*.75+fbm(q*.9)*.3);vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 V=normalize(cameraPosition-vWP);
   vec4 c=uRM*vec4(vWP,1.);vec2 uv=c.xy/c.w;float dist=length(cameraPosition-vWP);vec2 pert=(wn.xz)*mix(.045,.012,wt);uv+=pert;
   float cs=clamp(dot(V,normalize(vec3(0.,1.,${SLOPE}))),0.,1.),F=.022+.978*pow(1.-cs,5.);float ro=mix(1.,.3,wt);vec3 rf=vec3(0.);float tw=0.;
   for(int i=0;i<9;i++){float a=float(i)-4.;vec2 o=vec2((h21(gl_FragCoord.xy+a)-.5)*.010,(a*.011+(h21(gl_FragCoord.yx+a*3.)-.5)*.011))*ro*min(1.8,.6+6./dist);float w=exp(-a*a*.1);rf+=min(textureLod(uRef,uv+o,1.2+ro*2.2).rgb,vec3(9.))*w;tw+=w;}
   outgoingLight=mix(outgoingLight,outgoingLight*mix(.8,.5,wt),uRefOn)+rf/tw*F*mix(.35,1.,wt)*uRefOn;}
   if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);
   #include <opaque_fragment>`)
  bakeHook(s,m)};m.customProgramCacheKey=()=>['p',arc,ground?dirt:0,ground,kd].join();return m}

// returns {street:{name:material}, arcade:{name:material}}; `signTex` is the finished sign atlas
// Emitters: basic, goods, win, sign. See-through: glass, pane, roofglass, and the lit alpha layers decal and gilt.
export async function makeMaterials({load,signTex,arcadeSignTex=signTex}){
  const L=(n,rep,c='dnr')=>Promise.all([...c].map(k=>load('arch-'+n+'_'+k+'.webp',k==='d'?1:0,rep)));
  const[b1,b2,b3,as,re,gr,sl,fl,wo,me,fg,oa,ob,fbn,photo,leak,fig]=await Promise.all([L('brick',1.42),L('brickv',2.86),L('brickp',1.05),L('ashlar',2),L('render',2),L('granite',1.8),L('slate',2.4),L('floor',1.9),L('wood',.9),L('metal',1.1,'nr'),L('flags',0),L('orna',0,'nr'),L('ornb',0,'nr'),load('arch-fabric_n.webp',0,.12),load('arch-photo.webp',1),load('arch-leak.webp',0),load('arch-fig.webp',1)]);const figN=fbn.clone();figN.repeat.set(34,23);
  U.uNz.value=noiseTex();U.uGr.value=Grime.paint(leak.image);U.uWf.value=ct(dressAtlas(),true,false);const rA=ct(roomAtlas(),true,false),dec=ct(decals(photo.image),true,false);
  const std=(o,p)=>patch(new T.MeshStandardMaterial({vertexColors:true,...o}),p),V=(x)=>new T.Vector2(x,x),RC=new T.Color(1.9,1.95,1.95),S=(t,n=1)=>({...(t===re?{color:RC}:t===as?{color:new T.Color(1.25,1.25,1.3)}:{}),map:t[0],normalMap:t[1],normalScale:V(n),roughnessMap:t[2],aoMap:t[2],roughness:1});
  const mar=MO.marble(),ter=MO.terrazzo(),tes=MO.tesserae(),teN=MO.tesseraeNormal(),rou=MO.roundel(),pen=MO.pendentives(),peN=teN.clone();peN.repeat.set(7,5);
  const mk=(arc,own=null)=>{const P=(kind,d=.35,rust=0)=>({arc,dirt:d,kind,rust,own});const wt=o=>({color:new T.Color(3,3,3),map:wo[0],normalMap:wo[1],normalScale:V(.2),roughnessMap:wo[2],...o}),mt=o=>({normalMap:me[0],normalScale:V(.35),roughnessMap:me[1],...o});return{
    brick:std(S(b1,1),P('brick',.34)),brickv:std(S(b2,1.15),P('brick',.48)),brickp:std(S(b3,1),P('brick',.5)),
    brickw:std({...S(b3,1.1),color:RC,map:re[0]},P('plaster',.4)),
    stone:std({...S(re,.8)},P('stone',.62)),terra:std({...S(re,.6)},P('stone',.42)),ash:std({...S(as,1.3),roughness:.95},P('stone',.62)),render:std(S(re,.7),P('plaster',.6)),plaster:std(S(re,.55),P('plaster',.42)),
    granite:std({...S(gr,.12),color:new T.Color(1.25,1.25,1.3),roughness:.26},P('wood',.1)),wood:std(wt({roughness:.85}),P('wood',.3)),paint:std(wt({normalScale:V(.12),roughness:.95}),P('wood',.4)),
    metal:std(mt({roughness:1,metalness:.3}),P('metal',.2,.55)),iron:std(mt({roughness:1.05,metalness:.05}),P('metal',.2,.3)),chrome:std(mt({roughness:.55,metalness:.9}),P('none')),
    leaf:std({roughness:.7,side:T.DoubleSide},P('none')),slate:std(S(sl,1.1),P('slate',.4)),
    orn:std({color:RC,map:re[0],normalMap:oa[0],normalScale:V(1.5),roughnessMap:oa[1],aoMap:oa[1],roughness:1},P('stone',.4)),ornb:std({color:RC,map:re[0],normalMap:ob[0],normalScale:V(1.4),roughnessMap:ob[1],aoMap:ob[1],roughness:1},P('stone',.4)),
    flags:std({map:fg[0],normalMap:fg[1],normalScale:V(arc?.4:1.1),roughnessMap:fg[2],aoMap:fg[2],roughness:.95},P(arc?'flag':'none')),
    floorfix:std({color:RC,map:re[0],normalMap:re[1],normalScale:V(1.2),roughness:.7},P('none')),floor:std({...S(fl,.6),roughness:.8},P('none')),int:std({color:RC,map:re[0],roughness:.72},P('int')),fab:std({normalMap:fbn,normalScale:V(.35),roughness:.93,side:T.DoubleSide},P('none')),mann:std({color:new T.Color(2,2,2),map:fig,normalMap:figN,normalScale:V(.4),roughness:.92,side:T.DoubleSide},P('none')),gloss:std({roughness:.28},P('none')),photo:std({map:photo,roughness:.55},P('none')),
    // side arcades: glazed faience, marble, poured floor, mosaic (all drawn in mosaic.js)
    faience:std({...S(re,.22),roughness:.42},P('none')),marble:std({map:mar,roughness:.24},P('none')),terrazzo:std({map:ter,roughness:.27},P('none')),
    tess:std({map:tes,normalMap:teN,normalScale:V(.5),roughness:.42},P('none')),goldmos:std({map:tes,normalMap:teN,normalScale:V(1),roughness:.36,metalness:.45},P('none')),
    roundel:std({map:rou,roughness:.36},P('none')),pend:std({map:pen,normalMap:peN,normalScale:V(.6),roughness:.4,metalness:.12},P('none')),
    win:std({map:rA,color:0xffffff,emissiveMap:rA,emissive:0xffffff,emissiveIntensity:1,roughness:.05,metalness:0},P('win')),
    decal:std({map:dec,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.7},P('none')),gilt:std({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.42,metalness:.25},P('none')),
    basic:new T.MeshBasicMaterial({vertexColors:true}),goods:new T.MeshBasicMaterial({vertexColors:true,map:photo}),sign:new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
    pane:new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}),roofglass:new T.MeshBasicMaterial({color:0x0a1120,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}),
    glass:new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,uniforms:{e:{value:null},on:{value:0},leak:{value:leak},uNz:U.uNz},vertexShader:'varying vec3 p,n;varying vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
      // old float glass: slight waviness, a film of dirt towards the edges and foot, and rain tracks
      fragmentShader:NOISET+'uniform samplerCube e;uniform sampler2D leak;uniform float on;varying vec3 p,n;varying vec2 u;void main(){vec3 v=normalize(p-cameraPosition),m=dot(v,n)>0.?-n:n;vec2 q=vec2(p.x+p.z,p.y);float c0=vn(q*1.6);m=normalize(m+.018*vec3(vn(q*1.6+vec2(.3,0.))-c0,vn(q*1.6+vec2(0.,.3))-c0,vn(q*1.6+.3)-c0));float c=clamp(-dot(v,m),0.,1.),F=.045+.85*pow(1.-c,4.6);vec3 r=reflect(v,m);vec2 d=min(u,1.-u);float ed=exp(-min(d.x,d.y)*26.)*.5+exp(-u.y*9.)*.4,s=texture2D(leak,vec2(q.x*.33,p.y*.3)).r;float a=clamp((ed*(.4+fbm(q*3.))+s*.16+.05)*.55,0.,.55);vec3 amb=textureLod(e,vec3(m.x,.25,m.z),5.).rgb;gl_FragColor=vec4(min(textureLod(e,r,1.7).rgb,vec3(4.))*F*on+amb*a*.35*on,a*.8);}'})}};
  const dress=m=>{m.pane.userData.order=2;m.roofglass.userData.order=2;m.glass.userData.order=3;m.sign.userData.order=m.gilt.userData.order=m.decal.userData.order=1;m.sign.map=signTex;m.gilt.map=signTex;return m};const M=dress(mk(0)),MA=dress(mk(1)),MP=dress(mk(1));MP.sign.map=MP.gilt.map=arcadeSignTex;
  // a further district: the street set again with its own weathering atlas, sign atlas and baked light
  const district=(set,gr,tex)=>{const m=dress(mk(0,{uGr:{value:gr.paint(leak.image)}}));m.sign.map=m.gilt.map=tex;for(const q of Object.values(m))inSet(q,set);return m};
  return{street:M,arcade:MA,passages:MP,std,district}}
