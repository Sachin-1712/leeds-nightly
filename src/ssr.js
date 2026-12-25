// Screen-space reflections for standing water, guided by the planar mirror. The mirror knows how far away the reflected thing is but is a
// low-resolution picture of one flat plane; the last frame is sharp and knows the real slope. So: take the distance from the mirror, step along
// the true reflected ray, look it up in the last frame. Off screen or hidden there: keep the mirror. OWNER: lead
import * as T from 'three';import {U} from './materials.js';import {cfg,PHONE} from './quality.js';
Object.assign(U,{uPv:{value:null},uPvM:{value:new T.Matrix4()},uPvOn:{value:0},uCarI:{value:new T.Matrix4()},uCarB:{value:new T.Matrix4()},uCarOn:{value:0}});
export const SSR_GLSL=`
#if defined(SSR)&&SSR>0
uniform sampler2D uPv;uniform mat4 uPvM,uCarI,uCarB;uniform float uPvOn,uCarOn;
// rgb and how sure we are. p,r = place and direction in the world, d0 = distance suggested by the mirror
vec4 ssr(vec3 p,vec3 r,float d0){
 if(uPvOn<.5)return vec4(0.);
 for(int i=0;i<SSR;i++){
  float s=float((i+1)/2)*.045*(i%2==1?1.:-1.);
  vec3 h=p+r*d0*(1.+s);
  // the driven car has moved with the camera since the last frame: look where it was then
  if(uCarOn>.5){vec3 c=abs((uCarI*vec4(h,1.)).xyz-vec3(0.,.65,0.));if(c.x<1.12&&c.y<.8&&c.z<2.45)h=(uCarB*vec4(h,1.)).xyz;}
  vec4 q=uPvM*vec4(h,1.);if(q.w<.15)continue;
  vec2 uv=q.xy/q.w*.5+.5,e=min(uv,1.-uv);if(min(e.x,e.y)<=0.)continue;
  vec4 c=textureLod(uPv,uv,0.);float off=abs(c.a-q.w)/q.w;
  if(off<.045)return vec4(min(c.rgb,vec3(14.)),smoothstep(0.,.07,min(e.x,e.y))*(1.-smoothstep(.02,.045,off)));
 }
 return vec4(0.);
}
#endif
`;
// keeps the last finished frame: colour, and distance from the camera in alpha
export function makeHistory(R){
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}),scene=new T.Scene(),cam=new T.Camera(),m=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:null},z:{value:null},nf:{value:new T.Vector2()}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D c,z;uniform vec2 nf;void main(){float d=texture2D(z,v).r*2.-1.;vec3 q=texture2D(c,v).rgb;if(!(dot(q,vec3(1.))<1e6))q=vec3(0.);gl_FragColor=vec4(q,2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x)));}'});
 const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;scene.add(q);const now=new T.Matrix4(),was=new T.Matrix4(),inv=new T.Matrix4();let had=false;
 U.uPv.value=rt.texture;
 return{rt,size(w,h){if(PHONE)return;const k=cfg.ssrScale||1;rt.setSize(Math.max(4,Math.round(w*k)),Math.max(4,Math.round(h*k)));U.uPvOn.value=0},
  // before drawing: where the driven car was in the last frame. car = its Object3D or null
  car(o){if(!o||!cfg.ssr){U.uCarOn.value=0;had=false;return}now.copy(o.matrixWorld);U.uCarI.value.copy(now).invert();U.uCarB.value.multiplyMatrices(had?was:now,U.uCarI.value);was.copy(now);had=true;U.uCarOn.value=1},
  keep(hdr,view){if(!cfg.ssr){U.uPvOn.value=0;return}m.uniforms.c.value=hdr.texture;m.uniforms.z.value=hdr.depthTexture;m.uniforms.nf.value.set(view.near,view.far);const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);R.render(scene,cam);R.toneMapping=tm;
   U.uPvM.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);U.uPvOn.value=1}}}
