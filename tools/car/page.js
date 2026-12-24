// look-dev page for the car alone: wet dark ground and a night street made of area lights. Driven by view.mjs
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {loadPorsche} from '../../src/city/porsche.js';
const Q=new URLSearchParams(location.search),V3=T.Vector3,W=innerWidth,H=innerHeight;
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H);R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=1.6;document.body.appendChild(R.domElement);
const scene=new T.Scene(),world=new T.Group();scene.add(world);
// environment: street lamps, shop fronts, strings of Christmas lights, pale sky glow
function env(){const s=new T.Scene();s.background=new T.Color(.012,.014,.022);const b=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,1,0);s.add(m)};
 for(const z of[-24,-12,0,12,24]){b(0xffb066,60,.9,.35,-7,8,z);b(0xcfe0ff,45,.9,.35,7,8,z+6)}
 for(const[x,z,w,c,k]of[[-9,-6,5,0xffd9a8,3.2],[-9,3,4,0xfff0d8,4],[-9,12,6,0xffc88a,2.2],[9,-10,6,0xdfe9ff,3],[9,0,5,0xffe2b8,3.4],[9,9,4,0xff7a66,2],[-9,-17,5,0xbfd4ff,2]])b(c,k,w,2.6,x,1.9,z);
 for(let i=0;i<26;i++)b([0xffe0b0,0xffd090,0xcfe4ff][i%3],30,.12,.12,-6+(i%13),6+Math.sin(i*1.3)*.5,-9+18*(i>12));
 b(0x5c6f96,.10,60,30,0,40,0);const g=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({color:new T.Color(.012,.012,.013)}));g.rotation.x=-Math.PI/2;s.add(g);
 // facades
 for(const x of[-9.6,9.6]){const f=new T.Mesh(new T.PlaneGeometry(70,14),new T.MeshBasicMaterial({color:new T.Color(.035,.027,.022),side:2}));f.position.set(x,7,0);f.rotation.y=Math.PI/2;s.add(f)}
 return s}
const studio=()=>{const s=new T.Scene();s.background=new T.Color(.085,.09,.097);const b=(k,w,h,x,y,z,c=[1,1,1])=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k*c[0],k*c[1],k*c[2]),side:2}));m.position.set(x,y,z);m.lookAt(0,.8,0);s.add(m)};
 b(1.25,9,16,0,9,0,[.97,1,1.03]);b(.40,22,5,0,3.5,16);b(.40,22,5,0,3.5,-16);b(.34,22,4,16,3,0);b(.34,22,4,-16,3,0);const g=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({color:new T.Color(.13,.135,.14)}));g.rotation.x=-Math.PI/2;s.add(g);return s};
const pm=new T.PMREMGenerator(R),day=Q.has('day');const E=pm.fromScene(day?studio():env(),.0,.1,100).texture;scene.environment=E;scene.environmentIntensity=day?1:.55;scene.background=day?new T.Color(.33,.345,.36):new T.Color(.006,.007,.011);
if(!day)for(const[x,z,c]of[[-6,3,0xffb066],[6,-4,0xcfe0ff],[-6,-9,0xffb066],[6,9,0xcfe0ff]]){const l=new T.SpotLight(c,70,30,1,.6,2);l.position.set(x,8,z);l.target.position.set(0,0,z*.4);scene.add(l,l.target)}else{const l=new T.DirectionalLight(0xffffff,.9);l.position.set(3,8,4);scene.add(l)}
let ground;{const N=512,d=new Uint8Array(N*N*4);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<N*N;i++){d[i*4]=118+r()*20;d[i*4+1]=118+r()*20;d[i*4+2]=250;d[i*4+3]=255}const n=new T.DataTexture(d,N,N);n.wrapS=n.wrapT=1000;n.repeat.set(24,24);n.generateMipmaps=true;n.minFilter=1008;n.magFilter=1006;n.needsUpdate=true;
 if(!day){const m=new Reflector(new T.PlaneGeometry(60,60),{textureWidth:W,textureHeight:H,clipBias:.001});m.rotation.x=-Math.PI/2;m.position.y=-.004;world.add(m);ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x15161a,roughness:.32,normalMap:n,transparent:true,opacity:.72}))}
 else ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x9a9da0,roughness:.9}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;world.add(ground)}
const cam=new T.PerspectiveCamera(30,W/H,.06,120);cam.layers.enable(1);let car=null,glb=null,cur=cam;
const comp=new EffectComposer(R,new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4})),rp=new RenderPass(scene,cam),bl=new UnrealBloomPass(new T.Vector2(W,H),day?0:.35,.55,1.0);comp.addPass(rp);comp.addPass(bl);comp.addPass(new OutputPass());
const zebra=new T.ShaderMaterial({vertexShader:'varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 n,v;void main(){vec3 r=reflect(normalize(v),normalize(n));float a=atan(r.x,r.y)*9.;float s=smoothstep(-.15,.15,sin(a));gl_FragColor=vec4(vec3(.12+.75*s),1.);}'});
const back=new T.ShaderMaterial({side:2,vertexShader:zebra.vertexShader,fragmentShader:'varying vec3 n,v;void main(){float k=.25+.7*abs(dot(normalize(n),normalize(v)));bool w=dot(n,v)>0.;gl_FragColor=vec4(gl_FrontFacing?(w?vec3(1.,.8,0.):vec3(k)):vec3(1.,.05,.05)*k,1.);}'});
const clay=new T.MeshStandardMaterial({color:0x9a9da2,roughness:.45});
window.CAR={async load(f){if(f){glb=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(f)).scene;scene.add(glb);glb.traverse(o=>{if(o.isMesh)o.material=clay})}else{car=await loadPorsche({T,scene,R,cam,url:p=>'/assets/'+p,cfg:{tex:1024,aniso:12},low:false,light:{baked:false},applySH:m=>m});scene.add(car.root);window.P=car}},
 mode(m){(glb||car.root).traverse(o=>{if(o.isMesh)o.material=m==='zebra'?zebra:m==='back'?back:clay})},
 persp(p,l,f,o={}){cur=cam;cam.clearViewOffset();cam.fov=f;cam.position.set(...p);cam.lookAt(...l);cam.updateProjectionMatrix();rp.camera=cam;world.visible=!o.bare},
 photo(c){R.setSize(c.w,c.h);comp.setSize(c.w,c.h);cur=cam;rp.camera=cam;cam.aspect=c.w/c.h;cam.fov=c.fov;cam.setViewOffset(c.w,c.h,-c.off[0],-c.off[1],c.w,c.h);cam.position.fromArray(c.pos);const m=c.R,M=new T.Matrix4().set(m[0],m[3],m[6],0,m[1],m[4],m[7],0,m[2],m[5],m[8],0,0,0,0,1);cam.quaternion.setFromRotationMatrix(M);cam.updateProjectionMatrix()},
 async over(u){const i=new Image();i.src=u;await i.decode();const o=document.createElement('canvas');o.width=i.width;o.height=i.height;const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.drawImage(i,0,0);g.globalAlpha=.5;g.drawImage(R.domElement,0,0);return o.toDataURL('image/jpeg',.9)},
 // orthographic view over a reference drawing; img = {url,w,h (px),ox,oy (px of origin a=0,b=0),mm (per px),dir}
 async ortho(view,img,a0,a1,b0,b1,opacity=.6){b1=b0+(a1-a0)*H/W;world.visible=false;const c=new T.OrthographicCamera(-(a1-a0)/2,(a1-a0)/2,(b1-b0)/2,-(b1-b0)/2,.1,50),am=(a0+a1)/2,bm=(b0+b1)/2,D={side:[20,bm,-am],front:[am,bm,20],rear:[-am,bm,-20],top:[bm,20,-am]}[view];
  c.position.set(...D);if(view==='top')c.up.set(1,0,0);c.lookAt(...(view==='side'?[0,bm,-am]:view==='top'?[bm,0,-am]:view==='front'?[am,bm,0]:[-am,bm,0]));cur=c;rp.camera=c;scene.background=new T.Color(1,1,1);
  const o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);const im=new Image();im.src=img.url;await im.decode();const k=W/(a1-a0),s=img.mm/1000*k;g.drawImage(im,-(a0/(img.mm/1000)+img.ox)*s,(b1/(img.mm/1000)-img.oy)*s,im.width*s,im.height*s);R.render(scene,c);g.globalAlpha=opacity;g.globalCompositeOperation='multiply';g.drawImage(R.domElement,0,0);return o.toDataURL('image/jpeg',.9)},
 render(n=1){scene.updateMatrixWorld(true);R.info.autoReset=false;R.info.reset();for(let i=0;i<n;i++)comp.render();return R.domElement.toDataURL('image/jpeg',.93)},
 stats(){R.info.autoReset=true;const v=world.visible;world.visible=false;R.render(scene,cur);const o={calls:R.info.render.calls,tris:R.info.render.triangles};world.visible=v;return o}};
window.READY=1;
