import * as T from 'three';import {makeTraffic} from '../../src/city/traffic.js';import {TYPES} from '../../src/city/trafficsim.js';
const Q=new URLSearchParams(location.search),day=Q.has('day');
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=1.6;R.setSize(innerWidth,innerHeight);document.body.appendChild(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,innerWidth/innerHeight,.08,400);cam.layers.enable(1);scene.background=new T.Color(day?0x59606a:0x0a0c12);
// environment: a night street, lit windows both sides, lamps, wet ground
const env=new T.Scene();env.background=new T.Color(day?.55:.012,day?.6:.014,day?.7:.022);const add=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,.5),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)}));m.position.set(x,y,z);m.lookAt(0,2,0);env.add(m)};
for(let i=-5;i<=5;i++)for(const s of[1,-1]){add(i*7,2.4,s*13,5,2.6,'#ffd7a0',1.6);add(i*7,8,s*14,6,9,'#4a3c34',.10);add(i*8,8.5,s*6,1,.4,'#ffe0b0',30)}const fl=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({color:new T.Color(.03,.028,.027)}));fl.rotation.x=-Math.PI/2;env.add(fl);
const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(env,.0).texture;scene.environmentIntensity=1.1;
const g=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x15161a,roughness:.55}));g.rotation.x=-Math.PI/2;scene.add(g);if(day){const d=new T.DirectionalLight(0xffffff,3);d.position.set(5,9,7);scene.add(d);const e=d.clone();e.position.set(-6,5,-7);e.intensity=1.6;scene.add(e)}
(async()=>{const types=Object.keys(TYPES),tr=await makeTraffic({T,scene,R,cam,url:n=>'assets/'+n,cfg:{name:Q.get('q')||'high'},low:false,applySH:null,light:{baked:false},types,terrain:{}});
 // stand each type at the origin on a flat floor
 window.shot=(type,cx,cy,cz,tx,ty,tz,o={})=>{const Y=TYPES[type],c={id:o.id||0,trip:o.trip||0,type,x:0,z:0,y:0,yf:0,yr:0,yaw:0,len:Y.len,wid:Y.wid,v:0,a:0,brake:!!o.brake,steer:o.steer||0,roll:o.roll||.3,ind:o.ind||0,door:o.door||0,route:o.route||0};tr.show([c]);cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);cam.fov=o.fov||40;cam.updateProjectionMatrix();for(let i=0;i<90;i++)tr.update(20+i/60,1/60,null);
  const h=tr.root;h.children.forEach(m=>{});R.render(scene,cam);return{png:R.domElement.toDataURL('image/jpeg',.93),calls:R.info.render.calls,tris:R.info.render.triangles}};window.ready=1})().catch(e=>{console.error(e);window.err=String(e.stack||e)});
