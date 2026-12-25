// Joins districts to the page: loads The Headrow on demand, decides what is drawn, where you may walk, and runs the car. OWNER: lead
import * as T from 'three';
import {PHONE,risky,safe} from './quality.js';import {cleared} from './phone.js';
const V=T.Vector3;
export function makeCityHook(o){
 const{G,R,scene,cam,load,url,cfg,low,G0,district,U,light,lamps,far,street,life}=o;const cineAt={i:-1,l:0};let last=null,who=null,drizzle=null,bare=false,away=0,city=null,job=null,mod=null,drive=null,walls=[],posts=[],probes=[],envs=[],cur=-1;const tmp=new V(),sh0=light.sh;
 // the stand-in blocks at the top of Briggate, and distant massing where the district now stands, are taken out
 const clearFar=()=>{const poly=mod.terrain,hit=cleared;for(const m of far){if(PHONE){m.geometry.setDrawRange(0,m.userData.stay);continue}const P=m.geometry.attributes.position,keep=[];for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,n=-(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3;if(!hit(x,n))keep.push(i,i+1,i+2)}if(keep.length<P.count)m.geometry.setIndex(keep)}};
 // where a mesh lies on the map: west, east, south, north. Worked out while loading, from every seventh corner
 const extent=m=>{if(PHONE&&m.userData.nb)return m.userData.nb;const b=[1e9,-1e9,1e9,-1e9],add=(x,n)=>{if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(n<b[2])b[2]=n;if(n>b[3])b[3]=n};if(m.isInstancedMesh){const a=m.instanceMatrix.array;for(let i=0;i<m.count;i++)add(a[i*16+12],-a[i*16+14])}else{const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=21)add(a[i],-a[i+2])}b[0]-=.6;b[1]+=.6;b[2]-=.6;b[3]+=.6;return m.userData.nb=b};
 // from The Headrow, Briggate is seen only through its open end between the corner buildings: is any of this mesh in that wedge?
 const net=scene.children.find(m=>m.name==='bulbs')||null,wx0=-46.8,wx1=-26.2,wn=117.6;const wedge=(m,x,n)=>{const b=m.userData.nb||extent(m),a=(ex,px,pn)=>(ex-x)*(pn-n)-(wn-n)*(px-x);let w=0,e=0;for(let i=0;i<4;i++){const px=b[i&1],pn=b[2+(i>>1)];if(a(wx0,px,pn)*a(wx0,wx1,wn)<0)w++;if(a(wx1,px,pn)*a(wx1,wx0,wn)<0)e++}return w<4&&e<4},through=(m,x,n)=>wedge(m,x,n)||m.userData.nb[3]>wn+2,
  // and the other way round: from Briggate, The Headrow is the few metres beyond that gap
  back=(m,x,n)=>n>112||wedge(m,x,n)&&m.userData.nb[3]>wn||m.userData.nb[0]<-24&&m.userData.nb[1]>-50&&m.userData.nb[2]<121;
 // and is that end in the picture at all?
 const gapF=new T.Frustum(),gapM=new T.Matrix4(),gapS=new T.Sphere(new V(-36.5,13,-wn),19),gap=()=>{gapF.setFromProjectionMatrix(gapM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));return gapF.intersectsSphere(gapS)};
 const inside=(p,x,n)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>n)!==(b[1]>n)&&x<(b[0]-a[0])*(n-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 const wallNear=(x,n,r)=>{for(const w of walls){if(x<w.x0-r||x>w.x1+r||n<w.n0-r||n>w.n1+r)continue;if(inside(w.poly,x,n))return w;for(let i=0,j=w.poly.length-1;i<w.poly.length;j=i++){const a=w.poly[j],b=w.poly[i],dx=b[0]-a[0],dn=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(n-a[1])*dn)/(dx*dx+dn*dn||1)));if(Math.hypot(x-a[0]-dx*t,n-a[1]-dn*t)<r)return w}}return null};
 const probeAll=()=>{const pm=new T.PMREMGenerator(R),tm=R.toneMapping,rt=new T.WebGLCubeRenderTarget(low?64:128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.3,400,rt),car=city.car?.root,cv=car?.visible;R.toneMapping=T.NoToneMapping;if(car)car.visible=false;U.uRefOn.value=0;
   const big=new T.WebGLCubeRenderTarget(PHONE?128:256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),bc=new T.CubeCamera(.1,500,big),h=(x,n,y)=>new V(x,mod.terrain.groundAt(x,n).y+y,-n);
   for(let k=0;k<2;k++){city.M.glass.uniforms.on.value=0;city.M.glass.uniforms.e.value=null;bc.position.copy(h(-88,131,5));bc.update(R,scene);const e=pm.fromCubemap(big.texture).texture;for(const m of Object.values(city.M))if(m.isMeshStandardMaterial){m.envMap=e;m.envMapIntensity=1.1}for(const m of city.ground.materials){m.envMap=e;m.envMapIntensity=.8}city.M.glass.uniforms.e.value=big.texture;city.M.glass.uniforms.on.value=1}
   const pts=low?[[-90,133],[20,116],[114,140],[40,183]]:[[-215,157],[-175,149],[-140,143],[-108,137],[-78,132],[-48,127],[-15,121],[22,115],[58,108.5],[90,103],[115,112],[117,145],[108,170],[70,174],[30,185],[-8,193],[-23,165],[-30,138]];
   for(const[x,n]of pts){cc.position.copy(h(x,n,1.3));cc.update(R,scene);probes.push([x,n]);envs.push(pm.fromCubemap(rt.texture).texture)}rt.dispose();R.toneMapping=tm;if(car)car.visible=cv};
 // The first picture of a place sends its shapes and textures to the graphics chip, which takes seconds. Done here, a view at a time, while the notice is still up;
 // reading one pixel back waits until the chip has really finished
 const cap=/[?&]cap\b/.test(location.search),pause=()=>new Promise(r=>setTimeout(r,30)),firstLook=async progress=>{const p=new V(),r=new T.Quaternion(),gl=R.getContext(),px=new Uint8Array(4);for(const[i,v]of[[-109,144,-90,139],[-105,138,-180,150],[-60,130,-10,121],[-34,126,-18,180]].entries()){progress(.92+i*.02,'Switching on the lights');await new Promise(r=>setTimeout(r,60));if(G.ctx.lost)return;
   p.copy(cam.position);r.copy(cam.quaternion);G.look(H.P(v[0],v[1],1.7),H.P(v[2],v[3],2));G.draw(U.uTime.value);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);cam.position.copy(p);cam.quaternion.copy(r);cam.updateMatrixWorld()}};
 const carMats=()=>{const s=new Set();city.car?.root.traverse(m=>{for(const q of[].concat(m.material||[]))if(q.isMeshStandardMaterial)s.add(q)});return[...s]};let mats=[];
 const reflect=()=>{if(!mats.length||!envs.length)return;const p=city.car.root.position;let b=0,bd=1e9;probes.forEach((q,i)=>{const d=Math.hypot(q[0]-p.x,q[1]+p.z);if(d<bd-(i===cur?4:0)){bd=d;b=i}});if(b!==cur){cur=b;for(const m of mats)m.envMap=envs[b]}};
 const H={get city(){return city},get drive(){return drive},get loading(){return!!job&&!city},SEAM:117.6,
  load(progress=()=>{}){return job||=(async()=>{try{risky();G.shutArcades?.();progress(.02,'Finding The Headrow');mod=await import('./city/index.js');const c=await mod.buildCity({R,scene,cam,load,url,cfg,low,G0,district,U,light,lamps,progress});
    progress(.9,'Bringing people in');for(const s of[...c.solids,...(mod.terrain.LIMITS||[])]){if(s.poly){const xs=s.poly.map(p=>p[0]),ns=s.poly.map(p=>p[1]);walls.push({poly:s.poly,x0:Math.min(...xs),x1:Math.max(...xs),n0:Math.min(...ns),n1:Math.max(...ns)})}else posts.push(s)}
    if(c.light.baked)light.sh=(p,t)=>p.z<-118.5?c.light.sh(p,t):sh0(p,t);
    G0.render.hide=c.ground.meshes;G0.render.statics.push(...c.static);for(const m of [...street,...c.static,...(net?[net]:[])])extent(m);U.uSeam.value=1;clearFar();
    if(c.car){const x=-105,n=141.3,g=mod.terrain.groundAt(x,n);c.car.root.position.set(x,g.y,-n);c.car.root.rotation.y=Math.PI/2-Math.atan(.1741);c.car.root.updateMatrixWorld(true)}
    city=c;if(mod.walkers.cityCrowd&&life.cityCrowd){c.crowd=life.cityCrowd(mod.walkers.cityCrowd,{traffic:c.traffic,ground:(x,n)=>x>-46.6&&x<-26.4&&n<118?mod.terrain.heightAt(x,n):mod.terrain.groundAt(x,n).y,player:()=>who})}
    if(c.makeDrive&&c.car){drive=c.makeDrive({...c.ctx,solids:[...c.solids,...(mod.terrain.LIMITS||[])],ui:document.getElementById('driveui'),audio:G.explore?.sound,fx:G.fx,people:life.people});drive.people=life.people}
    await pause();probeAll();await pause();mats=carMats();reflect();for(const m of c.static)m.matrixAutoUpdate=false;G.city=c;G.drive=drive;G.post?.warm();if(!cap)await firstLook(progress);progress(1,'');safe();return c}
    catch(e){safe(0);job=null;console.error(e);throw e}})()},
  // where a walker may stand in this district: null, or {k,y}
  zone(p,r=.34){if(!city)return null;const x=p.x,n=-p.z,B=mod.terrain.BOUNDS;if(!mod.mine(x,n)&&!(n>108&&x>-46.6&&x<-26.4)||x<B.x0+1||x>B.x1-1||n<B.n0+1||n>B.n1-1||mod.terrain.inBackland?.(x,n)||wallNear(x,n,r))return null;return{k:'headrow',y:n<117.6&&x>-46.6&&x<-26.4?mod.terrain.heightAt(x,n):mod.terrain.groundAt(x,n).y}},
  bump(push,p,t){if(!city||p.z>-105)return;for(const s of posts)if(Math.abs(s.x-p.x)<2&&Math.abs(s.z-p.z)<2)push(s.x,s.z,s.r+.24);
    const box=(x,z,yaw,len,wid)=>{const dx=p.x-x,dz=p.z-z,s=Math.sin(yaw),c=Math.cos(yaw),a=dx*c-dz*s,b=dx*s+dz*c,W=wid/2+.3,L=len/2+.3;if(Math.abs(a)>=W||Math.abs(b)>=L)return;const ea=W-Math.abs(a),eb=L-Math.abs(b),na=ea<eb?Math.sign(a||1)*W:a,nb=ea<eb?b:Math.sign(b||1)*L;p.x=x+c*na+s*nb;p.z=z-s*na+c*nb};
    if(city.car&&!drive?.active){const q=city.car.root;box(q.position.x,q.position.z,q.rotation.y,4.58,1.9)}for(const c of city.traffic?.cars?.(t)||[])if(Math.hypot(c.x-p.x,c.z-p.z)<9)box(c.x,c.z,c.yaw,c.len,c.wid)},
  // the trailer's shots on The Headrow. t = seconds into them; cine.world(t) = the street's own clock
  cine:Object.assign(t=>{const C=mod.cine,S=C.SHOTS;let i=0,a=0;while(i<S.length-1&&t>=a+S[i].d-1e-6)a+=S[i++].d;const s=S[i],l=Math.min(s.d,Math.max(0,t-a)),k=l/s.d,w=s.T0+l,q=s.car?C.carAt(s.car,l):C.carAt({line:'east',s:C.PARK.s,v:0,park:1,from:99,lights:99},0),sim=city.traffic.sim,fresh=cineAt.i!==i;
    if(fresh){const b={x:q.x,n:q.n,ux:Math.sin(q.yaw),un:-Math.cos(q.yaw),hl:2.28,hw:.93,v:0};sim.park(!s.car||s.car.park?b:null);sim.clean();sim.update(s.T0,null)}
    drive.puppet({...q,snap:fresh},w,fresh?0:Math.max(0,l-cineAt.l));cineAt.i=i;cineAt.l=l;G.me=null;
    if(s.eye){const r=city.car.root;cam.position.copy(city.car.eye.driver).applyMatrix4(r.matrixWorld);cam.lookAt(tmp.set(-.12,.35,14).applyMatrix4(r.matrixWorld))}
    else{const v=s.cam(k,l,q),j=x=>Math.sin(l*x+i*2.1);cam.position.set(v[0]+j(.9)*.006,v[1]+j(1.37)*.005,v[2]);cam.lookAt(tmp.set(v[3]+j(.53)*.01,v[4]+j(.71)*.01,v[5]))}
    if(cam.fov!==s.fov){cam.fov=s.fov;cam.updateProjectionMatrix()}return i},{world:t=>{const S=mod.cine.SHOTS;let i=0,a=0;while(i<S.length-1&&t>=a+S[i].d-1e-6)a+=S[i++].d;return S[i].T0+Math.min(S[i].d,t-a)},total:()=>mod.cine.SHOTS.reduce((a,s)=>a+s.d,0)}),
  shots:()=>mod.cine.SHOTS,
  P:(x,n,h=0)=>new V(x,mod.terrain.groundAt(x,n).y+h,-n),input:i=>last=mod.drive.readInput(i),
  far:()=>city&&(cam.position.z<-119||drive?.active),
  // called every frame before drawing
  frame(t,dt,me){if(!city)return;const n=-cam.position.z,x=cam.position.x,inCity=n>117.2||x<-60||x>-20&&n>60,D=drive?.active;const see=x>-84&&x<8,open=!inCity||n<119||gap();if(net)net.visible=!inCity||see&&open&&(n<119||through(net,x,n)&&Math.hypot(x+36.5,n-117)<cfg.detail*1.6);
    // Briggate's drizzle ends 32 m from the eye. On weak chips Briggate itself, a quarter of a million triangles, is left out of the mirror while seen from The Headrow; its lights stay
    drizzle??=scene.getObjectByName('drizzle')||{layers:{}};drizzle.layers.mask=x<-90||x>8||n>168?0:1;const plain=low&&inCity&&n>=119;if(plain!==bare){bare=plain;for(const m of street){m.userData.lay??=m.layers.mask;m.layers.mask=plain?2:m.userData.lay}}
   
    who={p:D?city.car.root.position:me||tmp.set(0,-99,0),v:drive?drive.state.v:tmp,yaw:drive?.state.yaw||0,inCar:!!D,horn:!!(D&&last?.horn),state:D?drive.state:null,car:city.car?{x:city.car.root.position.x,n:-city.car.root.position.z,yaw:city.car.root.rotation.y,v:D?drive.state.speed:0}:null};city.traffic?.update(t,dt,who);
    if(!D&&G.fx)G.fx.blur=G.fx.shock=G.fx.drops=0;
    // left standing in the way and forgotten: it goes back to its place outside TK Maxx
    if(drive&&!D){const q=city.car.root.position,g=mod.terrain.kerb(q.x,-q.z);away=g<-2.1&&cam.position.distanceTo(q)>45?away+dt:0;if(away>25){away=0;drive.reset()}}
    if(city.car){const d=cam.position.distanceTo(city.car.root.position);city.car.root.visible=d<170;if(city.car.root.visible)city.car.lod?.(D&&drive.view>=2?0:d);if(D)reflect()}
    G.post?.history.car(D&&city.car.root.visible?city.car.root:null);
    city.rain.visible=inCity;for(const m of city.static){const s=m.geometry.boundingSphere;m.visible=(inCity||s.radius>90||back(m,x,n))&&!((m.userData.fine||low&&m.name==='wood')&&s.center.distanceTo(cam.position)-s.radius>cfg.detail*(m.userData.fine?1:2))}for(const m of city.ground.meshes)m.visible=n>-20||inCity;
    if(!inCity){U.uGP.value.set(o.plane0[0],0,o.plane0[1],0);return null}
    const off=Math.hypot(x+36.5,n-117)>cfg.detail*.8;for(const m of street)if(m.visible&&!(see&&(open||m.userData.nb[3]>wn+2)&&(n<119||through(m,x,n)))||off&&n>=119&&(m.userData.fine||m.userData.mid))m.visible=false;return city.plane()}};
 return H}
