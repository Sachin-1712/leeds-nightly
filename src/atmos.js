import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {Pass,FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import {U} from './materials.js';import {cfg,PHONE} from './quality.js';import {makeHistory} from './ssr.js';
import {SLOPE,N0} from './kit.js';
import {Wf,Ef,ix} from './street.js';

const EXPOSURE_BIAS=0., FOG_DENSITY=.0092;
const vertexShader=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export async function makeSky({scene}){
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.)).xyww;}`,
    fragmentShader:`varying vec3 d;
    void main(){
      vec3 n=normalize(d);
      float city=exp(-abs(n.y)*8.)*(.62+.38*n.z*n.z);
      gl_FragColor=vec4(vec3(.0010,.0021,.0060)+city*vec3(.0080,.0088,.0122),1.);
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(400,48,32),material);
  mesh.name='sky'; mesh.frustumCulled=false;mesh.renderOrder=999;scene.add(mesh);
  return mesh;
}

// A single top-down depth capture rejects the entire streak below solid roofs.
// Filter the distribution to the street so no drops appear through the glass arcade.
function drizzle(R,scene,lights,low){
  const top=new T.OrthographicCamera(-32,32,100,-100,.1,80);
  top.position.set(-45,55,-35);top.up.set(0,0,-1);top.lookAt(-45,0,-35);
  const roof=new T.WebGLRenderTarget(low?512:1024,low?1536:3072,{...(PHONE?{format:T.RedFormat}:{}),depthTexture:new T.DepthTexture(4,4)});
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
  const saved=scene.overrideMaterial;scene.overrideMaterial=depth;
  R.setRenderTarget(roof);R.render(scene,top);R.setRenderTarget(null);scene.overrideMaterial=saved;
  depth.dispose();
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  let seed=271;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const drops=[];
  for(let i=0;i<(low?7500:33000);i++){
    const n=rand()*198-64,x=T.MathUtils.lerp(ix(Wf,n)+.35,ix(Ef,n)-.35,rand());
    drops.push(x,-n,rand(),rand());
  }
  g.instanceCount=drops.length/4;
  g.setAttribute('drop',new T.InstancedBufferAttribute(new Float32Array(drops),4));
  const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:U.uTime,roof:{value:roof.depthTexture},sun:{value:new T.Matrix4().multiplyMatrices(top.projectionMatrix,top.matrixWorldInverse)},lights},
    vertexShader:`attribute vec4 drop;uniform float time;uniform sampler2D roof;uniform mat4 sun;
    uniform vec4 lights[12]; varying vec2 st; varying vec3 tint;
    void main(){
      st=uv*2.-1.;
      float h=fract(drop.z-time*(.32+.12*drop.w))*15.;
      vec3 p=vec3(drop.x+.066*h,-(drop.y+${N0.toFixed(1)})*${SLOPE}+h,drop.y);
      vec4 s=sun*vec4(p,1.)*.5+.5;
      float d=distance(cameraPosition,p);
      if(d>32.||s.z>texture2D(roof,s.xy).r){gl_Position=vec4(2.);gl_Position.z=3.;return;}
      tint=vec3(.27,.34,.43);
      for(int i=0;i<12;i++){
        vec3 a=p-lights[i].xyz;
        tint+=vec3(1.,.73,.4)*lights[i].w*.32/(1.+dot(a,a));
      }
      tint*=smoothstep(.45,2.5,d)*(1.-smoothstep(5.,32.,d))*(.027+.094*drop.w);
      vec4 eye=viewMatrix*vec4(p,1.);
      if(h<.16){
        eye.xy+=vec2(st.x*.028,st.y*.012+.01-h);
        tint*=.7;
      }else{
        eye.xyz+=mat3(viewMatrix)*vec3(.005,.072,0.)*st.y;
        eye.x+=st.x*max(.002,d*.0011);
      }
      gl_Position=projectionMatrix*eye;
    }`,fragmentShader:`varying vec2 st;varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.-smoothstep(.08,1.,dot(st,st)));}`});
  const rain=new T.Mesh(g,mat); rain.frustumCulled=false;rain.renderOrder=20;
  rain.name='drizzle';scene.add(rain);rain.visible=false;
  return rain;
}

const air=`
varying vec2 v;
uniform sampler2D colour,zbuf,shop;uniform vec4 uGP;
uniform mat4 world,inv;
uniform vec4 aO[3],aD[3]; // the three arcades: entrance and half width, direction and length
float under(vec3 q){float k=0.;for(int i=0;i<3;i++){vec3 l=q-aO[i].xyz;float d=dot(l,aD[i].xyz),s=abs(dot(l.xz,vec2(aD[i].z,-aD[i].x)));k=max(k,smoothstep(0.,1.6,d)*(1.-smoothstep(aO[i].w,aO[i].w+1.,s))*step(d,aD[i].w+4.));}return k;}
uniform vec4 lights[12];
uniform vec2 pixel;
uniform float time;
vec3 viewAt(vec2 uv){
  vec4 p=inv*vec4(uv*2.-1.,texture2D(zbuf,uv).x*2.-1.,1.);
  return p.xyz/p.w;
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=fract((i.x+vec4(0,1,0,1))*.1031+(i.y+vec4(0,0,1,1))*.179);
  a=fract(a*(a+31.71)*15.);
  return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
// Reconstruct the tangent plane on the closest side of a depth discontinuity.
vec3 slope(vec3 p,vec2 stepUV){
  vec3 a=viewAt(v+stepUV)-p,b=p-viewAt(v-stepUV);
  return abs(a.z)<abs(b.z)?a:b;
}
#if AO>0
float obscurance(vec3 p){
  vec3 n=normalize(cross(slope(p,vec2(pixel.x,0)),slope(p,vec2(0,pixel.y))));
  float radius=min(82.,.32/(-p.z*pixel.y));
  float occ=0.;
  vec2 dir=vec2(.85,.527);
  for(int i=0;i<AO;i++){
    dir=mat2(-.737,.675,-.675,-.737)*dir;
    float f=(float(i)+1.)/float(AO);
    vec3 delta=viewAt(v+pixel*round(dir*(1.4+radius*f*f)))-p;
    float r=length(delta);
    occ+=max(0.,dot(n,delta)/max(r,.001)-.08)*(1.-smoothstep(.12,.92,r));
  }
  return exp(-occ*3.24/float(AO));
}
#endif
void main(){
  vec3 p=viewAt(v),eye=world[3].xyz;
  float dist=length(p);
  vec3 ray=mat3(world)*p/dist;
  vec3 c=texture2D(colour,v).rgb;
  if(!(dot(c,vec3(1.))<1e6))c=vec3(0.); // one bad number must not spread through the glow
  #ifndef MOBILE
    #if AO>0
    if(dist<65.)c*=mix(obscurance(p),1.,smoothstep(40.,65.,dist));
    #endif
    float blur=clamp(abs(1./dist-.12)*1.6+smoothstep(30.,100.,dist)*.45,0.,1.);
    vec2 o=pixel*blur;
    vec3 soft=texture2D(colour,v+o).rgb+texture2D(colour,v-o).rgb;
    o.x=-o.x;
    soft+=texture2D(colour,v+o).rgb+texture2D(colour,v-o).rgb;
    c=mix(c,soft*.25,blur*.48);
  #endif
  float d=min(dist,160.);
  float inside=under(eye);
  float thick=0.;vec3 spill=vec3(0.);
  for(int i=0;i<5;i++){
    vec3 m=eye+ray*d*(float(i)+.5)*.2;
    float y=max(0.,m.y-dot(uGP,vec4(1.,m.x,-m.z,0.)));
    float arcade=under(m);
    float drift=noise2(m.xz*.045+vec2(.021,-.013)*time+m.y*.034);
    float bank=noise2(m.xz*.14+time*.028);
    float density=.37+exp(-y*.32)*(.31+.56*bank)+.41*exp(-y*1.8)*bank;
    thick+=.2*mix(1.,.16,arcade)*density*mix(.68,1.45,drift);
    vec2 st=vec2(m.x+75.,65.-m.z)/vec2(60.,200.);
    vec3 light=textureLod(shop,st,0.).rgb*step(abs(st.x-.5),.5)*step(abs(st.y-.5),.5);
    spill+=min(light,vec3(2.))*exp(-abs(y-1.6)*.78)*(1.-arcade)*(.07+.12*bank);
  }
  float tau=${FOG_DENSITY}*d*thick*mix(.28,1.,smoothstep(3.,46.,d));
  vec3 mist=mix(vec3(.0028,.0037,.0062),vec3(.049,.043,.034),inside);
  tau*=1.-.16*smoothstep(24.,68.,d);
  mist+=vec3(.102,.074,.05)*spill;
  if(dist<650.) c=mix(c,mist,1.-exp(-tau));
  // Integral of 1/(b^2+s^2) over the visible chord of each lamp's scattering sphere.
  for(int i=0;i<12;i++){
    vec3 l=lights[i].xyz-eye;
    float a=dot(l,ray),b2=max(.004,dot(l,l)-a*a+.004);
    float r=sqrt(max(0.,20.-b2)),lo=max(-a,-r),hi=min(dist-a,r);
    if(hi>lo){
      float b=sqrt(b2);
      float integral=(atan(hi/b)-atan(lo/b))/b-(hi-lo)/20.;
      float core=exp(-b2*9.)*smoothstep(-.3,.25,dist-a)*step(0.,a);
      c+=vec3(1.,.857,.687)*lights[i].w*(.00081*integral+.017*core)*exp(-.016*a)*mix(1.,.4,inside);
    }
  }
  // very bright pure colours turn orange or white on film: hold brake lights and neon where they keep their colour
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),lim=mix(60.,2.7,smoothstep(.72,.95,(mx-mn)/max(mx,1e-3)));
  gl_FragColor=vec4(c*min(1.,lim/max(mx,1e-3)),1.);
}`;


// the same glow for phones and small laptops: a quarter and a twelfth of the size, three small draws and one that adds them
class LightGlow extends Pass{constructor(){super();this.needsSwap=false;const rt=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}),m=(f,o={})=>new FullScreenQuad(new T.ShaderMaterial({vertexShader,depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},px:{value:new T.Vector2()}},fragmentShader:'varying vec2 v;uniform sampler2D a,b;uniform vec2 px;'+f,...o}));this.A=rt();this.B=rt();this.C=rt();
  this.down=m('void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.);vec3 c=min(texture2D(a,v+o*px*1.5).rgb,vec3(24.));s+=c*smoothstep(1.35,3.5,max(c.r,max(c.g,c.b)));}gl_FragColor=vec4(s*.25,1.);}');
  this.blur=m('void main(){vec3 s=texture2D(a,v).rgb*.2;for(int i=0;i<8;i++){float t=float(i)*2.4,r=.55+float(i)*.32;s+=texture2D(a,v+px*r*vec2(cos(t),sin(t))).rgb*.1;}gl_FragColor=vec4(s,1.);}');
  this.add=m('void main(){gl_FragColor=vec4(texture2D(a,v).rgb*.20+texture2D(b,v).rgb*.26,1.);}',{blending:T.AdditiveBlending,transparent:true})}
 setSize(w,h){const s=(r,k)=>r.setSize(Math.max(4,Math.round(w/k)),Math.max(4,Math.round(h/k)));s(this.A,4);s(this.B,4);s(this.C,12)}
 render(R,_,rb){const go=(q,to,a,b,w,h)=>{const u=q.material.uniforms;u.a.value=a;u.b.value=b;u.px.value.set(1/w,1/h);R.setRenderTarget(to);q.render(R)},ac=R.autoClear;R.autoClear=false;
  go(this.down,this.A,rb.texture,null,rb.width,rb.height);go(this.blur,this.B,this.A.texture,null,this.A.width,this.A.height);go(this.blur,this.C,this.B.texture,null,this.C.width*.8,this.C.height*.8);go(this.add,rb,this.B.texture,this.C.texture,1,1);R.autoClear=ac}}
// fx = {blur,shock,drops}, 0..1, written by the driving effects: speed blur at the edges, colour split and flash of a crash, rain on the lens
export function makePost({R,scene,cam,low,lamps,fx={blur:0,shock:0,drops:0}}){
  const uFx={value:new T.Vector4()},uEye={value:new T.Vector4()}; // uEye: 1 in the driver's seat, where the head points (yaw, pitch as a share of the picture), for the drops
  R.toneMappingExposure*=2**EXPOSURE_BIAS;
  const hdr=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:cfg.msaa,depthTexture:new T.DepthTexture(4,4)});
  const comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}));
  const lights=U.uNear,history=makeHistory(R);
  const rain=drizzle(R,scene,lights,low);
  const pixel={value:new T.Vector2()};
  const airM=new T.ShaderMaterial({vertexShader,fragmentShader:air,
    defines:low?{MOBILE:1,AO:0}:{AO:cfg.ao},uniforms:{
      colour:{value:hdr.texture},zbuf:{value:hdr.depthTexture},pixel,lights,shop:U.uGL,uGP:U.uGP,
      world:{value:cam.matrixWorld},inv:{value:cam.projectionMatrixInverse},time:U.uTime,
      aO:U.uArcO,aD:U.uArcD
    }});comp.addPass(new ShaderPass(airM));
  // glow round everything brighter than white: lamps, headlights, brake lights, neon. Half resolution, a quarter on phones
  const bloom=low?new LightGlow():new UnrealBloomPass(new T.Vector2(4,4),.27,.72,1.35);bloom.enabled=!!cfg.bloom;if(!low)bloom.highPassUniforms.smoothWidth.value=2.2;
  // by the strongest channel, not by luminance: a red brake light or blue neon glows as readily as a white lamp
  if(!low){const m=bloom.materialHighPassFilter,q=m.fragmentShader.replace(/float v = luminance\( texel\.xyz \);/,'texel.rgb=min(texel.rgb,vec3(24.));float v=max(texel.r,max(texel.g,texel.b));');if(q===m.fragmentShader)console.warn('bloom: threshold not patched');m.fragmentShader=q;m.needsUpdate=true}
  comp.addPass(bloom);
  // look.x saturation, y contrast curve, z black lift, w vignette
  const look={value:new T.Vector4(.99,.04,.004,.55)};
  comp.addPass(new OutputPass());
  const aa=new ShaderPass(FXAAShader);
  if(!low)comp.addPass(aa);
  comp.addPass(new ShaderPass(new T.ShaderMaterial({vertexShader,defines:low?{MOBILE:1}:{},uniforms:{tDiffuse:{value:null},time:U.uTime,pixel,look,fx:uFx,eye:uEye,zbuf:{value:hdr.depthTexture},lens:{value:cam.projectionMatrix}},
    fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float time;uniform vec2 pixel;uniform vec4 look,fx,eye;uniform sampler2D zbuf;uniform mat4 lens;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    // water on the lens, or on the windscreen from the driver's seat: a few uneven beads that come and go, and now and then one that runs down and leaves a trail.
    // Returns where the drop bends the light from (xy), how much of it covers this pixel (z) and its glint (w)
    float clear(vec2 p){return smoothstep(.20,.52,length((p-vec2(.5,.45))*vec2(1.,.8)));} // the middle of the picture stays free
    vec4 bead(vec2 q,float R,float h){float a=atan(q.y,q.x),k=length(q)/(R*(1.+.12*sin(a*2.+h*40.)+.05*sin(a*3.+h*90.)-.13*sin(a)));if(k>=1.)return vec4(0.);
      vec2 n=q/R;return vec4(-n*k,1.-smoothstep(.35,1.,k),smoothstep(.34,.0,length(n-vec2(-.24,.42)))*.8+smoothstep(.5,.95,k)*(1.-smoothstep(.8,1.,k))*max(0.,-n.y)*.35);}
    vec4 water(vec2 u,float amount){vec2 a=vec2(fx.w,1.);vec4 o=vec4(0.);
      for(int i=0;i<2;i++){float k=i==0?5.:11.;vec2 g=u*a*k+float(i)*3.7,id=floor(g),f=fract(g)-.5;float h=h2(id+float(i)*17.),life=fract(time*.045*(.6+h)+h*7.);
        vec2 off=(vec2(h,h2(id+2.))-.5)*.5;float on=step(h2(id+5.+floor(time*.045*(.6+h)+h*7.)),amount*.8*clear(v-(f-off)/a/k))*smoothstep(0.,.03,life)*(1.-smoothstep(.6,1.,life));
        if(on>0.){vec4 b=bead(f-off,mix(.07,.19,h2(id+8.))*(i==0?.8:1.),h);b.zw*=on;if(b.z>o.z)o=vec4(b.xy*(i==0?.055:.03),b.zw);}}
      float x=u.x*a.x*9.,c=floor(x),T=time*(.10+.07*h2(vec2(c,3.)))+h2(vec2(c,4.)),e=floor(T);T-=e;float h=h2(vec2(c,e)),y=1.08-1.3*(T+.035*sin(T*23.+h*9.)),R=.0115+.007*h;
      if(h<amount*.55){float w=(fract(x)-.5-(h2(vec2(e,c))-.5)*.4)/9.-.0035*sin(u.y*37.+h*20.),d=u.y-y;vec4 b=bead(vec2(w,d*.72),R,h);b*=smoothstep(.10,.30,abs(v.x-.5));if(b.z>o.z)o=vec4(b.xy*.04,b.zw);
        float t=(1.-smoothstep(R*.15,R*.5,abs(w)))*smoothstep(0.,R,d)*(1.-smoothstep(.05,.30,d))*(.35+.4*step(.45,h2(vec2(c,floor(u.y*70.)))))*smoothstep(.10,.30,abs(v.x-.5));if(t>o.z)o=vec4(-w*1.2,0.,t,0.);}
      return o;}
    void main(){
      vec2 q=(v-.5)*vec2(1.,.87);
      float r=dot(q,q);
      vec2 V=v;
      vec4 wet=vec4(0.);if(fx.z>.01){wet=water(v+eye.yz,fx.z);if(eye.x>.5)wet.zw*=smoothstep(1.2,1.4,lens[3][2]/(texture2D(zbuf,v).x*2.-1.+lens[2][2]));} // indoors only what lies beyond the glass gets wet
      vec3 c=texture2D(tDiffuse,V).rgb;
      if(fx.x>.01){vec2 d=(v-vec2(.5,.52))*r*fx.x*.20;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=1;i<7;i++)c+=texture2D(tDiffuse,V-d*(float(i)-.5+j)/6.).rgb;c/=7.;}
      #ifndef MOBILE
      vec2 ca=pixel*q*r*2.8*(1.-min(1.,fx.x*20.))+q*fx.y*.011;
      if(fx.x<.05||fx.y>.01){c.r=texture2D(tDiffuse,V+ca).r;c.b=texture2D(tDiffuse,V-ca).b;}
      c+=c*fx.y*.18+fx.y*.012;
      #endif
      if(wet.z>.004){vec3 s=vec3(0.);float j=h2(gl_FragCoord.xy)*.6;for(int i=0;i<14;i++)s+=texture2D(tDiffuse,clamp(v+wet.xy+vec2(cos(float(i)*2.4+j),sin(float(i)*2.4+j))*vec2(1./fx.w,1.)*.0024*sqrt(float(i)+.5),.001,.999)).rgb;s/=14.;c=mix(c,s*.94,wet.z)+wet.w*(.05+.45*s);}
      float l=dot(c,vec3(.24,.68,.08));
      vec3 g=mix(vec3(l),c,look.x);
      g*=mix(vec3(.84,.94,1.06),vec3(1.02,1.,.97),smoothstep(.10,.70,l)); // cool shadows, warm lights
      c=(mix(g,g*g*(3.-2.*g),look.y)+look.z)*(1.-r*look.w);
      float h=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+fract(time*.73)));
      gl_FragColor=vec4(c+(h-.5)*.014,1.);
    }`})));
  return {composer:comp,history,
  // prepare the shaders of everything, hidden things too, so that no first appearance stops the picture
  warm(){R.setRenderTarget(hdr);R.compile(scene,cam);R.setRenderTarget(null);for(const p of R.info.programs)p.getUniforms()},bloom,look,tier(){bloom.enabled=!!cfg.bloom;const a=low?0:cfg.ao;if(airM.defines.AO!==a){airM.defines.AO=a;airM.needsUpdate=true}if(hdr.samples!==cfg.msaa){hdr.samples=cfg.msaa;hdr.dispose()}},setSize(w,h,pr){
    comp.setPixelRatio(pr);comp.setSize(w,h);
    hdr.setSize(Math.floor(w*pr),Math.floor(h*pr));
    pixel.value.set(1/hdr.width,1/hdr.height);history.size(hdr.width,hdr.height);aa.uniforms.resolution.value.copy(pixel.value);
  },render(t,dt){
    // Fade toward the next lamp's distance to avoid popping as the nearest set changes.
    const near=lamps.slice().sort((a,b)=>cam.position.distanceToSquared(a.p)-cam.position.distanceToSquared(b.p));
    const limit=near[12]?cam.position.distanceTo(near[12].p):1000;
    lights.value.forEach((l,i)=>{
      const a=near[i];
      if(a)l.set(a.p.x,a.p.y,a.p.z,a.I*T.MathUtils.smoothstep(limit-cam.position.distanceTo(a.p),0,4));
    });
    uFx.value.set(fx.blur||0,fx.shock||0,fx.drops||0,cam.aspect);uEye.value.set(fx.seat||0,fx.yaw||0,fx.pitch||0,0);
    rain.visible=true;R.setRenderTarget(hdr);R.clear();R.render(scene,cam);rain.visible=false;history.keep(hdr,cam);
    R.setRenderTarget(null);comp.render(dt);
  }};
}
