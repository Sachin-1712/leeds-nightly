import * as T from 'three';
import {SLOPE} from './kit.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=T.Vector3,pi=Math.PI;
export function umbrella({lit},color){
 const g=new T.Group(),pts=[],idx=[],ribs=[],metal=lit(new T.MeshStandardMaterial({color:0x303438,metalness:.54,roughness:.34}));
 const point=(a,t,b)=>new V(Math.sin(a)*t*.605,.91-.255*t*t-.04*t**6*b,Math.cos(a)*t*.605);
 for(let j=0;j<=48;j++){
   const a=j*pi/24;
   for(let k=0;k<=6;k++){
     pts.push(...point(a,k/6,Math.cos(j*pi/3)).toArray());
     const i=pts.length/3-1;
     if(j&&k)idx.push(i-8,i-7,i,i-8,i,i-1);
   }
   if(j%6===0&&j<48){
     const path=Array.from({length:7},(_,k)=>point(a,k/6,1).add(new V(0,-.006,0)));
     ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),8,.004,4));
     ribs.push(new T.TubeGeometry(new T.LineCurve3(new V(0,.62,0),path[3]),1,.003,4));
   }
 }
 const fabric=new T.BufferGeometry();fabric.setAttribute('position',new T.Float32BufferAttribute(pts,3));fabric.setIndex(idx);fabric.computeVertexNormals();
 const mat=lit(new T.MeshStandardMaterial({color:[0,0x14141a,0x192844,0x651c2a,0x92999f][color],side:T.DoubleSide,transparent:true,opacity:color===4?.39:.95,roughness:.34,depthWrite:false}));
 mat.forceSinglePass=true;
 ribs.push(new T.CylinderGeometry(.007,.008,1.08,8).translate(0,.415,0),new T.CylinderGeometry(.016,.018,.18,8).translate(0,-.035,0));
 g.add(new T.Mesh(fabric,mat),new T.Mesh(mergeGeometries(ribs),metal));return g;
}


// Seeded, clustered deposits. All horizontal detail shares the same slope as the paving.
function tint(g,c){
 const rgb=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);
 for(let j=0;j<a.length;j+=3)rgb.toArray(a,j);
 g.setAttribute('color',new T.BufferAttribute(a,3));return g;
}
function oval(x,y,z,w,h,d,c,pitch=0){
 return tint(new T.SphereGeometry(1,7,5).scale(w,h,d).rotateX(pitch).translate(x,y,z),c);
}
function sheet(leaf){
 const g=new T.BufferGeometry(),xyz=[],idx=[],colors=[];
 for(let k=0;k<=6;k++){
   const f=k/6,r=leaf?[.01,.32,.24,.51,.32,.28,.01][k]:.5;
   for(let j=-1;j<=1;j++){
     xyz.push(j*r,.03+.055*Math.abs(j)+.085*Math.sin(k*2.7+j)**2,f-.5);
     colors.push(...new T.Color(j===0?0xffffff:j===1?0xb5a692:0xd8d4cf).toArray());
     const i=xyz.length/3-1;if(k&&j>-1)idx.push(i-4,i-1,i,i-4,i,i-3);
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function streetDetails({root,lit,shadow,west,east,GP,low,updates}){
 let seed=703;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const choose=a=>a[Math.floor(rand()*a.length)],slope=Math.atan(SLOPE);
 function batch(g,n,roughness=.55){
   const m=new T.InstancedMesh(g,lit(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness})),n);
   root.add(m);return m;
 }
 const stub=mergeGeometries([tint(new T.CylinderGeometry(.004,.004,.016,6).translate(0,-.005,0),0xba7644),tint(new T.CylinderGeometry(.004,.004,.011,6).translate(0,.008,0),0xd6cfbe)]).rotateX(pi/2).translate(0,.005,0);
 const crushed=(cup)=>{
   const g=new T.CylinderGeometry(cup?.042:.032,.031,.111,10,5),p=g.attributes.position;
   for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(.82-.45*Math.cos(p.getY(i)*45)**2));
   g.computeVertexNormals();
   return mergeGeometries([tint(g,0xbfaca3),tint(new T.TorusGeometry(cup?.042:.032,.003,4,12).rotateX(pi/2).translate(0,.056,0),0xffffff)]).rotateZ(pi/2).translate(0,.029,0);
 };
 const bag=mergeGeometries([oval(0,.036,0,.113,.043,.143,0xcccabe),...[-1,1].map(x=>tint(new T.TorusGeometry(.048,.008,5,10).rotateX(pi/2).translate(x*.038,.026,.127),0xe9e5dc))]);
 for(const [type,geo,total,palette] of [
   ['leaf',sheet(true),1550,[0x753718,0xa16626,0x9b4121,0x524122,0x55331d,0xc08236]],
   ['paper',sheet(false),67,[0xd9d2bf,0xada99c,0xc9c9c6,0x896867]],
   ['end',stub,240,[0xffffff]],['cup',crushed(true),12,[0x874138,0xf2e7ca]],
   ['can',crushed(false),9,[0x853934,0xb9b7b1,0x405870]],['bag',bag,5,[0xdeddd7,0x7e8784]]]){
   const n=low?Math.ceil(total*.4):total,m=batch(geo,n,type==='leaf'?.39:.59);
   let centre;
   for(let j=0;j<n;j++){
     if(j%(type==='leaf'?14:type==='end'?6:1)===0){
       const north=rand()*158-49,side=rand()<.5?1:-1;
       centre=rand()<.46?(side>0?east:west)(north,.37+rand()*.7):GP(-45.9+.095*north+side*(rand()<.88?4.6:rand()*4),north,0);
     }
     const p=GP(centre.x+(rand()-.5)*.75,-centre.z+(rand()-.5)*2,.004+rand()*.003);
     const size=type==='leaf'?.06+.085*rand():type==='paper'?.079+rand()*.1:.8+rand()*.35;
     m.setMatrixAt(j,new T.Matrix4().makeRotationFromEuler(new T.Euler(slope,rand()*pi*2,0)).scale(new V(size*.81,size,size)).setPosition(p));
     m.setColorAt(j,new T.Color(choose(palette)));
     if(['cup','can','bag'].includes(type))shadow(p,size*.32,size*.32);
   }
 }
 // Rock doves. Hinge the neck at the breast and fold the primaries along the tail.
 const birds=low?9:22;
 const body=batch(mergeGeometries([
   oval(0,.122,0,.063,.068,.122,0x646977,-.34),
   oval(0,.084,-.133,.051,.014,.092,0x373941,-.27),
   oval(0,.108,-.151,.05,.01,.047,0x222731,-.27)
 ]),birds);
 const head=batch(mergeGeometries([
   oval(0,.032,.009,.041,.067,.044,0x374e50,.24),
   oval(0,.047,.012,.038,.046,.04,0x465054,.26),
   oval(0,.084,.024,.034,.036,.041,0x454d5c),
   oval(0,.078,.07,.009,.008,.026,0x28272a,.14),
   oval(0,.086,.061,.01,.007,.012,0xb2aba1),
   ...[-1,1].flatMap(s=>[oval(s*.031,.09,.036,.003,.006,.006,0xc88737),oval(s*.033,.09,.036,.002,.003,.003,0x0b0a09)])
 ]),birds);
 const wing=batch(mergeGeometries([
   oval(.008,0,-.06,.023,.047,.124,0x828793,.31),
   ...[.084,.112].map(z=>oval(.012,-.017,-z,.021,.044,.011,0x30343d,-.32)),
   oval(.004,-.036,-.147,.014,.025,.064,0x353c49,.28)
 ]),birds*2);
 const leg=batch(mergeGeometries([oval(0,.046,0,.005,.039,.005,0x914e46),oval(0,.007,.012,.009,.004,.029,0x984c44)]),birds*2);
 const flock=Array.from({length:birds},(_,i)=>{
   const [x,n]=i>=15?[-43.3,35.65]:[[-48,-16],[-42,15],[-41,38],[-37,64],[-39,84]][i%5];
   const p=GP(x+rand()*2-1,n+rand()*2-1,0);
   return {p,angle:rand()*pi*2,place:shadow(p,.45,.53),phase:rand()*12};
 });
 const base=new T.Matrix4(),m=new T.Matrix4(),r=new T.Matrix4(),pos=new V();
 updates.push(t=>{
   for(let j=0;j<birds;j++){
     const {p,angle,place,phase}=flock[j],u=t+phase;
     const fly=j%6===0&&j<15?Math.max(0,Math.sin(u*pi/8))**2:0;
     const a=angle+u*.42+fly*pi,dist=.48+fly*2.2;
     pos.copy(p);pos.x+=Math.sin(a)*dist;pos.z+=Math.cos(a)*dist;pos.y-=SLOPE*(pos.z-p.z);place(pos,1-fly);
     pos.y+=fly*3.2;base.makeRotationY(a+pi/2).setPosition(pos);body.setMatrixAt(j,base);
     const peck=(Math.max(0,Math.sin(u*3.3))**4)*2.35*(1-fly);
     head.setMatrixAt(j,m.makeRotationX(peck).setPosition(0,.158-peck*.014,.073+peck*.013).premultiply(base));
     for(let k=0;k<2;k++){
       const s=k?1:-1,step=Math.sin(u*12)*s;
       leg.setMatrixAt(j*2+k,m.makeTranslation(.022*s,Math.max(0,step)*.019,.023*Math.cos(u*12)*s).premultiply(base));
       const spread=Math.min(1,fly*14);
       m.makeRotationZ(s*spread*Math.sin(u*39)*1.12).multiply(r.makeRotationY(-s*spread*1.42));
       wing.setMatrixAt(j*2+k,m.scale(pos.set(s,1,1+spread*.42)).setPosition(s*.045,.147,.037).premultiply(base));
     }
   }
   for(const g of [head,body,leg,wing]){g.frustumCulled=false;g.instanceMatrix.needsUpdate=true}
 });
}
export function winterKit({lit},bag,colour,arc){
 const parts=[];
 if(bag){
   parts.push(tint(new T.BoxGeometry(.29,.31,.116).translate(0,-.287,0),colour));
   for(const z of [-.05,.05]){
     const cord=new T.CatmullRomCurve3([new V(-.087,-.14,z),new V(-.045,-.02,0),new V(.045,-.02,0),new V(.087,-.14,z)]);
     parts.push(tint(new T.TubeGeometry(cord,10,.005,4),0x342520));
   }
 }else{
   for(let k=0;k<3;k++){
     const loop=new T.TorusGeometry(.107-k*.006,.029,6,22).rotateX(pi/2+.13-k*.14).scale(1.1,1,1.05);
     parts.push(tint(loop.translate(0,k*.028-.021,.009),new T.Color(colour).multiplyScalar(.82+.09*k)));
   }
 }
 return new T.Mesh(mergeGeometries(parts),lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),arc));
}

// Beyond the shopfronts, draw the entire crowd in three batches. Keep the same
// height, gait phase, canopy and heading when changing to a skinned character.
export function distantCrowd({root,lit}){
 const white=0xffffff;
 function batch(parts,n){
   const mesh=new T.InstancedMesh(mergeGeometries(parts),lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.83})),n);
   mesh.frustumCulled=false;root.add(mesh);return mesh;
 }
 function profile(points,depth,x=0,z=0,c=white){
   return tint(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),8).scale(1,1,depth).translate(x,0,z),c);
 }
 const body=batch([
   profile([[.202,.73],[.191,1.08],[.21,1.34],[.19,1.4],[.09,1.45],[.08,1.55]],.75),
   profile([[.211,.71],[.203,.79]],.76,0,0,0xdad8db),
   ...[-1,1].map(s=>profile([[.045,.8],[.068,1.09],[.079,1.33],[.035,1.405],[0,1.41]],1.2,.206*s)),
   oval(0,1.574,.018,.107,.137,.122,0xffdac3),
   oval(0,1.636,-.024,.115,.113,.123,0x776563),
   profile([[.116,1.4],[.126,1.48],[.09,1.515]],1,0,0,0x978886)
 ],230);
 const leg=batch([profile([[.056,-.81],[.071,-.43],[.099,.034]],1.25,0,0,0x343440),oval(0,-.797,.047,.079,.061,.152,0x211e21)],460);
 const canopy=batch([profile([[.63,1.81],[.52,1.948],[.31,2.04],[0,2.08]],1),oval(.17,1.57,0,.014,.42,.014,0x151515)],90);
 const m=new T.Matrix4(),base=new T.Matrix4(),v=new V(),c=new T.Color();
 function place(p,yaw,size,u,walk,rain,index){
   const stride=walk?Math.sin(u*pi/16)*.39:0;
   base.makeRotationY(yaw).scale(v.setScalar(size)).setPosition(p);
   body.setMatrixAt(body.count,base);
   body.setColorAt(body.count++,c.setHex([0x262426,0x353439,0x494b52,0x876a53,0x273041,0x575652,0x1c1c24,0x353b30,0x2c2828][index%9]));
   for(const s of [-1,1])leg.setMatrixAt(leg.count++,m.makeRotationX(s*stride).setPosition(.095*s,.855,0).premultiply(base));
   if(rain){
     canopy.setMatrixAt(canopy.count,base);
     canopy.setColorAt(canopy.count++,c.setHex([0,0x14141a,0x192844,0x651c2a,0x777e84][rain]));
   }
 }
 const batches=[body,leg,canopy];
 return{place,begin(){for(const b of batches)b.count=0},end(){for(const b of batches){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}}};
}

// Knit cap, rucksack and raised parka hood in the actor's local frame.
export function outerwear({lit},style,arc){
 const fabric=style===0?0x34343b:style===1?0x29272b:0x323934;
 const parts=style===0?[
   oval(0,.166,-.012,.108,.098,.119,fabric),
   tint(new T.CylinderGeometry(.113,.112,.05,14).scale(1,1,1.07).translate(0,.134,-.012),0x484751)
 ]:style===1?[
   oval(0,-.07,-.21,.165,.234,.106,fabric),
   oval(0,-.143,-.279,.134,.116,.061,0x353438),
   ...[-1,1].map(s=>tint(new T.TorusGeometry(.177,.018,5,15).rotateY(pi/2).scale(1,1.19,1).translate(s*.134,-.034,-.013),fabric))
 ]:[
   oval(0,.028,-.098,.142,.07,.072,fabric),oval(0,.052,-.072,.112,.045,.05,0x24282a), // hood worn down
  
   tint(new T.TorusGeometry(.098,.03,6,16).rotateX(1.35).translate(0,.028,-.012),0x3a3d36)
 ];
 return new T.Mesh(mergeGeometries(parts),lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.89}),arc));
}
