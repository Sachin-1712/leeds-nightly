// The crowd. Everyone walks on planted feet (gait.js); the nearest few get full faces, cloth and highlights. OWNER: life
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {patch,U} from './materials.js';
import {applySH} from './lightmap.js';
import {SLOPE} from './kit.js';
import {cfg,PHONE as ONPHONE,CROWD} from './quality.js';import {picture,settle,turn} from './phone.js';
import {loadMotion,measure,plant} from './gait.js';
import {streetDetails,umbrella,winterKit,distantCrowd,outerwear} from './lifeDetails.js';

const ALL='M03 F20 M21 F05 M13 F09 M22 F15 M10 F08 M05 F04 M23 F21 M02 F07 M12 F14 M18 M07'.split(' ');
// coat style each avatar was tailored for (tools/life/people.py), and whether its own jacket can go without one
const STYLE={M03:1,M05:2,M07:1,M10:2,M12:1,M18:0,F04:0,F07:2,F09:1,F14:0,F20:0,F21:0,F05:1,F08:2,F15:0,M13:2,M21:1,M22:0,M02:0,M23:2};
const OWNJACKET=new Set(['F20','F21','M05','M07','F07']);
const PAL=[[0x23252b,0x7a5f43,0x2c3444,0x55524d,0x8d8273,0x3a2a2a,0x1d2a27,0x9a8f80],[0x17191d,0x5a1f22,0x24364f,0x3f4a34,0x6e6a62,0x8a6a2a,0x2f2f36,0x1f4a4a],[0x3c4032,0x5d4f38,0x23303f,0x2a2a2c,0x6a5a45,0x474e52,0x39241f,0x7b7460]];
const KNIT=[0x7c2230,0x2b3b55,0x8b8272,0x33302f,0xa9803a,0x4d5a48,0x6a5470,0xb9b1a2];
const scans='trashbag metal_trash_can cardboard_box_01 plastic_crate_01 hand_truck WetFloorSign_01 standing_chalkboard_01 outdoor_table_chair_set_01'.split(' ');
const mod=T.MathUtils.euclideanModulo,V=T.Vector3,pi=Math.PI;
const safe=p=>p.catch(e=>{console.warn('Street detail unavailable',String(e));return null});
// cloth, skin and hair on top of the baked light. kind: 0 plain, 1 skin, 2 coat, 3 knit
const PERSON=(kind,near)=>s=>{
 s.uniforms.uNear=U.uNear;
 if(near||kind>1)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
  #ifdef USE_NORMALMAP_TANGENTSPACE
   vec4 mapP=texture2D(normalMap,vNormalMapUv);vec3 mapN;mapN.xy=(mapP.xy*2.-1.)*normalScale;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);
  #endif`).replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
  #ifdef USE_NORMALMAP_TANGENTSPACE
   {float gl=texture2D(normalMap,vNormalMapUv).b;${kind>1?'diffuseColor.rgb*=gl*1.28;roughnessFactor=clamp(roughness+.12*(gl-.7),.3,1.);':`roughnessFactor=mix(.82,${kind===1?'.30':'.42'},smoothstep(.04,.6,gl));`}}
  #endif`);
 if(near)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uNear[12];').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  {vec3 pN=inverseTransformDirection(normal,viewMatrix),pV=normalize(cameraPosition-bkP);float a=max(.05,material.roughness*material.roughness),nv=max(dot(pN,pV),.02);vec3 sp=vec3(0.);
   for(int i=0;i<7;i++){vec3 l=uNear[i].xyz-bkP;float q=dot(l,l);l/=sqrt(q);float nl=max(dot(pN,l),0.);vec3 h=normalize(l+pV);float nh=max(dot(pN,h),0.),d=nh*nh*(a*a-1.)+1.,f=.04+.96*pow(clamp(1.-dot(pV,h),0.,1.),5.);sp+=uNear[i].w*nl*a*a/(d*d)*f/(4.*mix(nv,1.,a)*(q+.6));}
   reflectedLight.directSpecular+=min(sp*vec3(1.,.8,.55)*${kind===1?'.55':kind>1?'.38':'.5'},vec3(3.));
   ${kind>1?'reflectedLight.indirectDiffuse*=1.+.55*pow(max(1.-nv,0.),3.);':''}}`);
};
export async function addLife(ctx){
 const {scene,low,url,ix,Wf,Ef,GP,AP,light}=ctx;
 const root=new T.Group(),meshes=[],updates=[];
 root.name='Briggate life';scene.add(root);
 if(new URLSearchParams(location.search).has('nolife'))return{meshes,update(){},people:[]};
 // Static geometry uses atlas attributes. Moving geometry samples probes directly.
 function lit(m,arc=false,o={}){
   if(light.baked)return applySH(m,o);
   patch(m,{arc:+arc,dirt:.12});
   const base=m.onBeforeCompile;
   m.onBeforeCompile=s=>{
     base(s);
     s.vertexShader=s.vertexShader.replace('vWP=(modelMatrix*vec4(transformed,1.)).xyz;','').replace('#include <project_vertex>',`#include <project_vertex>
     vec4 lp=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       lp=instanceMatrix*lp;
     #endif
     vWP=(modelMatrix*lp).xyz;`);
   };
   return m;
 }
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const path=f=>url('life/'+f),small=f=>url('life-m/'+f),read=async f=>(await loader.loadAsync((ONPHONE&&scans.includes(f)?small:path)(f+'.glb'))).scene,model=ONPHONE?f=>turn(async()=>{const g=await read(f);settle(g);return g}):read;
 const image=async(f,size,srgb)=>{if(ONPHONE)return picture(small(f+'.webp'),{srgb});const b=await(await fetch(path(f+'.webp'))).blob(),i=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none',...(size?{resizeWidth:size,resizeHeight:size,resizeQuality:'high'}:{})}),t=new T.Texture(i);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,cfg.aniso);t.needsUpdate=true;return t};
 const flatN=new T.DataTexture(new Uint8Array([128,128,40,255]),1,1);flatN.needsUpdate=true;
 const actors={},objects={},ids=ALL.slice(0,cfg.avatars),sz=cfg.tex<1024?cfg.tex:0;
 const cloth=await Promise.all(['coat0','coat1','coat2','knit'].map(f=>image(f,f==='knit'?0:sz)));
 const motion=await Promise.all([
   safe(loadMotion(path('motion.bin'))),
   ...ids.map(async id=>{
     const hair=!['M12','M18','M13','M21','M22','M23'].includes(id);
     const [near,far,body,head,hr]=await Promise.all([low?null:safe(model(id)),safe(model(id+'L')),safe(image(id+'_body',sz,1)),safe(image(id+'_head',low?512:0,1)),hair?safe(image(id+'_hair',0,1)):null]);
     if(!body||!head||!(near||far))return;
     const A=actors[id]={id,geo:[near||far,far||near],map:{body,torso:body,head,hair:hr},nrm:{},clips:{},S:measure(far||near)};
     // surface detail for close-ups is fetched after the page is running
     if(!low)for(const k of['body','head'])A.nrm[k]={value:flatN};
   }),
   ...scans.map(async id=>{objects[id]=await safe(model(id))})
 ]).then(a=>a[0]);
 const clipOf=(A,k)=>A.clips[k]??=plant(motion.clips[k],motion.names,A.S);
 const west=(n,d)=>GP(ix(Wf,n)+d,n,0),east=(n,d)=>GP(ix(Ef,n)-d,n,0);
 const floor=(d,u)=>AP(d,u,.014);
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;void main(){float q=dot(v,v);gl_FragColor=vec4(.003,.004,.008,.75*exp(-23.*q)+.2*exp(-85.*q));}',
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 }),540);
 shadows.count=0;shadows.frustumCulled=false;root.add(shadows);
 const matrix=new T.Matrix4();
 function shadow(p,w,d,arc=false){
   const i=shadows.count++,base=new T.Matrix4().makeRotationX(-pi/2+(arc?0:Math.atan(SLOPE))).scale(new V(w,d,1));
   function place(pos,size=1){matrix.copy(base).scale(new V(size,size,1)).setPosition(pos.x,pos.y+.009,pos.z);shadows.setMatrixAt(i,matrix)}
   place(p);return place;
 }
 const solid=[];
 // Round the corner: at the top of Briggate people carry on along The Headrow's south pavement and leave by the yard beside the
 // Horse and Trumpet, so nobody vanishes in the open. SPAN = length of the whole walk, WRAP = where it starts again.
 let ground=null;const SPAN=245,TOP=112,HEAD=x=>124.3-(x+33.8)*.1741-7.9,gy=(x,n)=>ground?ground(x,n):GP(x,n,0).y;
 const cut=q=>{for(let r=0;r<3;r++){const o=[q[0]];for(let i=0;i<q.length-1;i++)o.push([q[i][0]*.75+q[i+1][0]*.25,q[i][1]*.75+q[i+1][1]*.25],[q[i][0]*.25+q[i+1][0]*.75,q[i][1]*.25+q[i+1][1]*.75]);o.push(q.at(-1));q=o}return q};
 const corner=(x0,j)=>cut([[x0,TOP],[x0+.3,HEAD(x0)-1.2+j*.5],[x0-3,HEAD(x0-3)+j],[-60,HEAD(-60)+j],[-74.6,HEAD(-74.6)+j],[-76.7,119.5],[-76.9,112],[-77.6,100],[-78,40]]);
 const walkAlong=(P,D,e)=>{let i=1;while(i<D.length-1&&D[i]<e)i++;const a=P[i-1],b=P[i],l=D[i]-D[i-1]||1,t=(e-D[i-1])/l;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l]},measureLine=P=>{const D=[0];for(let i=1;i<P.length;i++)D.push(D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return D};
 // `round` (walkers.js, once The Headrow is there) leads them round the shelters and whoever stands there
 let round=null;const beyond=(f,j,want=0)=>{let P,D,K;return n=>{if(n<=TOP)return f(n);P??=corner(f(TOP).x,j);D??=measureLine(P);let[x,m,tx,tn]=walkAlong(P,D,n-TOP);if(round){K??=round(e=>{const[x,n,tx,tn]=walkAlong(P,D,e);return{x,n,tx,tn}},D.at(-1),false,want);const o=K(n-TOP);x-=tn*o;m+=tx*o}const p=new V(x,gy(x,m),-m);p.flat=T.MathUtils.smoothstep(n-TOP,0,3);return p}};
 function prop(index,p,yaw,height,arc=false){
   const g=objects[scans[index]]?.clone();if(!g)return;
   const box=new T.Box3().setFromObject(g),size=box.getSize(new V()),centre=box.getCenter(new V());
   if(!size.y)return;
   const k=height/size.y;
   g.scale.setScalar(k);g.position.set(-centre.x,-box.min.y,-centre.z).multiplyScalar(k);
   const holder=new T.Group();holder.add(g);holder.position.copy(p);holder.rotation.set(arc?0:Math.atan(SLOPE),yaw,0,'XYZ');
   g.traverse(o=>{if(o.isMesh){o.material=lit(o.material.clone(),arc);o.material.color.multiplyScalar(.79);o.material.roughness*=.86}});
   root.add(holder);solid.push({x:p.x,z:p.z,r:.2+.35*Math.max(size.x,size.z)*k});
   updates.push((t,cam)=>{holder.visible=p.distanceToSquared(cam.position)<cfg.mid**2 && inView(p,2)});
   shadow(p,Math.max(.65,size.x*k*1.8),Math.max(.65,size.z*k*1.8),arc);
 }
 for(const [side,n] of [[west,-25],[east,18],[west,53],[east,95]]){
   prop(4,side(n,.65),1.37,1.22);prop(2,side(n+1,.72),.27,.46);
   prop(3,side(n+.7,1.52),-.24,.28);
 }
 for(const [side,n] of [[east,-21.6],[west,-36],[east,28],[west,100]]){
   prop(1,side(n,.53),.15,.81);prop(0,side(n-.68,.67),2,.54);prop(0,side(n-.25,1.1),-.6,.42);
 }
 for(const n of [75,76.85,78.7])prop(7,west(n,2),.09,.87);
 for(const n of [-12,73.5,85])prop(6,west(n,1.35),.65,.99);
 prop(5,floor(3.7,1.48),-.2,.64,true);prop(6,floor(36,-1.52),1.18,1,true);
 const detail={root,lit,shadow,west,east,GP,low,updates};
 streetDetails(detail);
 const crowd=distantCrowd(detail);
 const lowCast=new Set([0,3,4,6,7,9,11,12,14,17,18,19,22,23,24,25,30,35,36,38,40,45,48,58,61,64,66,72,80,87]);
 let count=0;const people=[],shapes={},stats={split:0};
 // o: arc = on a level arcade floor, speed = metres a second along the path (walkers)
 function person(id,point,yaw,clip='idle',rain=0,arc=false,speed=1.248){
   const i=count++,walk=clip==='walk';
   if(typeof id!=='string'||!actors[id])id=ids[(i*7+Math.floor(i/ids.length)*3)%ids.length];
   const A=actors[id];if(!motion||!A||(low&&!lowCast.has(i)&&i<92)||people.length>=CROWD)return;
   const male=id[0]==='M',scale=(.93+.13*mod(i*.618,1))*(male?1:.985),j3=Math.floor(i/3)%3;
   if(walk)clip=speed>1.4?(male?'mw3':'fw3'):speed<1?(male?'mw4':'fw2'):male?'mw0':['fw0','fw1'][i%2];
   else if(clip==='idle')clip=male?['midle','mwait','idle'][i%3]:['fidle','fwait'][i%2];else if(clip==='look')clip=male?'look':'flook';
   const C=clipOf(A,clip),P0={p:new V(),dist:0,seen:0,i,walk,point,speed,r:null,s:0},group=new T.Group();
   group.name=id+' '+clip;group.matrixAutoUpdate=false;root.add(group);
   const names=motion.names,q=new T.Quaternion(),temp=new V(),frames=C.N,J=C.J;
   // who wears what
   const st=STYLE[id],h=mod(i*.7548,1),coat=!(OWNJACKET.has(id)&&h<.5)&&!(id==='M21'&&h<.4),scarf=mod(i*.5698,1)<.42,hat=!['M21','F04','F07'].includes(id)&&mod(i*.3819+.2,1)<(id[0]==='F'?.22:.34);
   const cc=new T.Color(PAL[st][(i*5+j3)%8]),kc=new T.Color(KNIT[(i*3+j3)%8]),hc=new T.Color(KNIT[(i*5+1+j3)%8]),dim=.80+.2*mod(i*.41,1);
   const phase=mod(i*.347,1)*frames;
   const rigs=[];
   function rig(lod){
     if(lod===0&&low)return null;
     const g=clone(A.geo[lod]),bones={},near=lod===0,show=[];
     g.traverse(o=>{
       if(o.isBone)bones[o.name.replaceAll('_','')]=o;
       if(!o.isMesh)return;
       const k=o.material.name;o.frustumCulled=false;
       if(k==='torso'?coat:k==='coat'?!coat:k==='scarf'?!scarf:k==='hat'?!hat:k==='glasses'||!A.map[k]&&!['coat','scarf','hat'].includes(k)){o.visible=false;show.push(o);return}
       const key=[id,k,near,['coat','scarf','hat'].includes(k)?i:Math.round(dim*8)].join();
       o.material=shapes[key]??=(()=>{
         const kind=k==='head'?1:k==='coat'?2:k==='scarf'||k==='hat'?3:0;
         const m=new T.MeshStandardMaterial({roughness:kind===2?[.86,.46,.72][st]:.8});
         if(kind<2){m.map=A.map[k];m.color.setScalar(k==='head'?.93:dim);if(k==='hair'){m.alphaTest=.4;m.side=T.DoubleSide;m.roughness=.55;m.color.setScalar(.85)}else if(near){m.normalMap=flatN;A.nrm[k==='head'?'head':'body'].users??=[];A.nrm[k==='head'?'head':'body'].users.push(m);const n=A.nrm[k==='head'?'head':'body'].tex;if(n)m.normalMap=n}}
         else{m.color.copy(kind===2?cc:k==='scarf'?kc:hc);m.normalMap=cloth[kind===2?st:3];m.side=kind===2?T.DoubleSide:T.FrontSide;if(kind===3)m.normalScale.setScalar(.8)}
         if(light.baked){m.onBeforeCompile=PERSON(kind,near);m.customProgramCacheKey=()=>'person'+kind+near}
         return lit(m,arc,{skin:kind===1?1:0});
       })();
     });
     for(const o of show)o.parent.remove(o);
     // every garment follows the same bones, so work them out once and not once per garment
     {let one=null;g.traverse(o=>{if(!o.isSkinnedMesh)return;const k=o.skeleton;if(!one){one=k;return}if(k.bones.length===one.bones.length&&k.bones.every((b,i)=>b===one.bones[i])&&k.boneInverses.every((m,i)=>m.elements.every((v,j)=>Math.abs(v-one.boneInverses[i].elements[j])<1e-4)))o.skeleton=one;else stats.split++})}
     const hip=bones.Bip01Pelvis,inv=hip.parent.quaternion.clone().invert(),R={g,bones,inv,joints:names.map(n=>bones[n]),lids:['L','R'].map(s=>['Top','Bottom'].map(k=>bones['Bip01'+s+'EyeBlink'+k])),jaw:bones.Bip01MJaw};
     R.lid0=R.lids.map(a=>a.map(b=>b?.position.clone()));R.jaw0=R.jaw?.quaternion.clone();
     // which way is down for the eyelids, in the head's own frame
     g.updateMatrixWorld(true);if(bones.Bip01Head){const e=R.lids[0];R.down=e[0]&&e[1]?e[1].getWorldPosition(new V()).sub(e[0].getWorldPosition(new V())):null;if(R.down){const pq=e[0].parent.getWorldQuaternion(new T.Quaternion()).invert(),ps=e[0].parent.getWorldScale(new V()).x;R.down.applyQuaternion(pq).divideScalar(ps)}}
     return R;
   }
   const phone=clip==='cell';
   const phoneMesh=()=>new T.Mesh(PHONE,lit(new T.MeshStandardMaterial({color:0x171b1f}),arc));let film=null;
   const accessory=rain?umbrella(detail,rain):phone?phoneMesh():null;
   if(accessory)group.add(accessory);
   const bag=walk&&i%3===1,extra=!low&&bag?winterKit(detail,true,[0x9f825e,0x333d49,0x81312c][j3],arc):null;
   if(extra)group.add(extra);
   const pack=!low&&i%6===1&&!bag?outerwear(detail,1,arc):null;
   if(pack)group.add(pack);
   const moveShadow=shadow(new V(),1.36,1.4,!!arc);
   let active,metre=1;const home=yaw;
   if(walk){const a=point(10),b=point(10.05);metre=a.distanceTo(b)/.05}
   let slope=arc===true?0:-SLOPE;P0.stride=walk?C.step*scale*frames/metre:0;const gait=walk?null:male?'mw0':'fw0';
   // on top of the clip he is in: steps of his own, a phone held up, and the head and shoulders turned to the car. r = rig, s = state (walkers.js)
   function reacting(r,s,hip){
     const mix=(K,u,w,loop,skipLegs)=>{const N=K.N,f0=Math.floor(u),f1=loop?(f0+1)%N:Math.min(f0+1,N-1),f=u-f0,a=f0*J*4,b=f1*J*4;
       if(!skipLegs)hip.position.lerp(temp.fromArray(K.pos,f0*3).lerp(tempB.fromArray(K.pos,f1*3),f).sub(hip.parent.position).applyQuaternion(r.inv).divide(hip.parent.scale),w);
       for(let j=skipLegs?1:0;j<J;j++){if(!r.joints[j]||skipLegs&&LEG[j]||rain&&ARM[j])continue;q.fromArray(K.rot,a+j*4).slerp(qB.fromArray(K.rot,b+j*4),f);r.joints[j].quaternion.slerp(q,w)}};
     if(gait&&s.w>.01){const K=clipOf(A,gait);mix(K,mod(s.trav/(K.step*scale),K.N),s.w,true)}
     if(s.film>.01&&!rain&&!phone){const K=clipOf(A,'cell');mix(K,Math.abs(mod(s.trav*0+P0.u,2*(K.N-1))-(K.N-1)),s.film,false,true);if(!film){film=phoneMesh();group.add(film)}}
     // turning: each joint takes a share, about the vertical of the body, whatever its own axes are
     if(Math.abs(s.head)>.01||s.film>.01||s.hop>.01){qA.copy(r.joints[0].quaternion);
       for(const[j,share]of TURN){const b=r.joints[j];if(!b)continue;if(share){q.setFromAxisAngle(UPV,s.head*share);qB.copy(qA).invert().multiply(q).multiply(qA);b.quaternion.premultiply(qB)}qA.multiply(b.quaternion);
         if(j===SPINE2&&(s.film>.01||s.hop>.01))for(const c of ARMS){const k=r.joints[c],u=r.joints[c+1];if(!k||!u)continue;qC.copy(qA).multiply(k.quaternion);q.setFromAxisAngle(RIGHT,-.62*s.film*(rain?0:1)-1.1*Math.min(1,s.hop*5));qB.copy(qC).invert().multiply(q).multiply(qC);u.quaternion.premultiply(qB)}}}
     if(s.hop>.01)for(const c of THIGHS)if(r.joints[c]&&r.joints[c+1]){const k=Math.min(1,s.hop*5);r.joints[c].quaternion.multiply(q.setFromAxisAngle(BEND,-.45*k*KNEE));r.joints[c+1].quaternion.multiply(q.setFromAxisAngle(BEND,.95*k*KNEE))}
   }
   function pose(t,lod){
     const r=rigs[lod]??=rig(lod);
     if(active!==r){if(active)group.remove(active.g);group.add(r.g);active=r;P0.bones=r.bones}
     // feet stand square on the sloping street while the body stays upright
     const e=group.matrix.elements,c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale;
     e[0]=c;e[1]=slope*-s;e[2]=-s;e[3]=0;e[4]=0;e[5]=scale;e[6]=0;const r_=P0.r;if(r_&&r_.lean>.004){e[4]=Math.sin(yaw)*r_.lean*scale;e[6]=Math.cos(yaw)*r_.lean*scale}e[7]=0;e[8]=s;e[9]=slope*c;e[10]=c;e[11]=0;e[12]=P0.p.x;e[13]=P0.p.y;e[14]=P0.p.z;e[15]=1;group.matrixWorldNeedsUpdate=true;
     const u=P0.u,f0=Math.floor(u),f1=walk?(f0+1)%frames:Math.min(f0+1,frames-1),f=u-f0,a=f0*J*4,b=f1*J*4;
     const hip=r.joints[0];
     hip.position.fromArray(C.pos,f0*3).lerp(temp.fromArray(C.pos,f1*3),f).sub(hip.parent.position).applyQuaternion(r.inv).divide(hip.parent.scale);
     for(let j=0;j<J;j++){
       const bone=r.joints[j];if(!bone)continue;
       if(rain&&walk&&ARM[j])bone.quaternion.fromArray(motion.clips.umbrella.rot,j*4);
       else bone.quaternion.fromArray(C.rot,a+j*4).slerp(q.fromArray(C.rot,b+j*4),f);
     }
     if(r_)reacting(r,r_,hip);
     hip.quaternion.premultiply(r.inv);
     if(lod===0){ // blinking, and a moving jaw for people in conversation
       if(r.down){const w=mod(t+i*1.7,3.1+i%4*.7),k=w<.16?Math.sin(w/.16*pi):0;for(let s=0;s<2;s++)if(r.lids[s][0]){r.lids[s][0].position.copy(r.lid0[s][0]).addScaledVector(r.down,.78*k);r.lids[s][1].position.copy(r.lid0[s][1]).addScaledVector(r.down,-.16*k)}}
       if(r.jaw&&clip==='gestic'){const talk=Math.max(0,Math.sin(t*.55+i*2.4)),k=talk*(.5+.5*Math.sin(t*11+i))*(.5+.5*Math.sin(t*6.3))*.10;r.jaw.quaternion.copy(r.jaw0).multiply(q.setFromAxisAngle(JAW,k))}
     }
     if(extra)extra.visible=P0.dist<18;if(pack)pack.visible=P0.dist<24;
     if(film)film.visible=P0.r?.film>.35;
     if(accessory||film?.visible||extra?.visible||pack?.visible){
       group.updateMatrixWorld(true);const local=n=>group.worldToLocal(r.bones[n].getWorldPosition(temp));
       if(pack?.visible){pack.position.copy(local('Bip01Spine2'));pack.position.z-=coat?.03:0}
       if(extra?.visible){extra.position.copy(local('Bip01RFinger1'));extra.position.x-=.055;extra.rotation.y=1.48}
       if(film?.visible){const a=film.position.copy(local('Bip01LFinger1')),b=local('Bip01RFinger1');if(a.distanceTo(b)<.24)a.lerp(b,.5);else if(b.y>a.y)a.copy(b);a.y+=.045;a.z+=.02;film.rotation.set(-.14,0,Math.PI/2)}
       if(!accessory)return;
       accessory.position.copy(local('Bip01LFinger1'));
       if(rain){accessory.position.x-=.022;accessory.rotation.z=.16}
       else{accessory.position.lerp(local('Bip01RFinger1'),.5);accessory.rotation.x=-.58}
     }
   }
   people.push(Object.assign(P0,{id,clip,C,scale,group,rigs,arc,
     // where and how far away; the crowd manager then decides how much detail to spend
     locate(t,cam,me){
       if(walk){const s=P0.s=t*speed-(P0.r?react.lagOf(P0,t):0),p=point(s),n=point(s+.05).sub(p);if(n.lengthSq()<.02)yaw=Math.atan2(n.x,n.z);if(arc===2)slope=-SLOPE*(1-(p.flat||0));P0.p.copy(p);P0.u=mod(s*metre/(C.step*scale)+phase,frames);
         if(me){ // step round a visitor standing in the way
           const dx=p.x-me.x,dz=p.z-me.z,al=dx*Math.sin(yaw)+dz*Math.cos(yaw),la=dx*Math.cos(yaw)-dz*Math.sin(yaw);if(Math.abs(al)<3&&Math.abs(la)<.95){const w=Math.cos(al/3*pi/2)**2,m=(.95-Math.abs(la))*w*(la<0?-1:1);P0.p.x+=Math.cos(yaw)*m;P0.p.z-=Math.sin(yaw)*m}}
       }else{P0.p.copy(point);P0.u=Math.abs(mod((t+i*.347)*10,2*(frames-1))-(frames-1))}
       if(react&&arc!==true){const x0=P0.p.x,z0=P0.p.z,r=react.react(P0,x0,-z0,walk?yaw:home,t);if(r){P0.p.set(r.x,gy(r.x,r.n)+.005+r.hop,-r.n);if(walk)P0.u=mod((P0.s+r.extra)*metre/(C.step*scale)+phase,frames);yaw=r.yaw}else if(!walk)yaw=home}
       P0.yaw=yaw;P0.dist=P0.p.distanceTo(cam.position);P0.seen=P0.dist<(low?66:115)&&inView(P0.p,1.65)},
     draw(t,lod){
       group.visible=lod<2;moveShadow(P0.p,P0.seen?(P0.cast?.62:1):0);if(lod===2){crowd.place(P0.p,yaw,scale,P0.u/frames*32,walk,rain,i);return}if(lod>2)return;pose(t,lod)}}));
   if(!walk)solid.push({x:point.x,z:point.z,r:.42,who:P0});
   return P0;
 }
 let react=null;const PHONE=new T.BoxGeometry(.073,.143,.012),tempB=new V(),qA=new T.Quaternion(),qB=new T.Quaternion(),qC=new T.Quaternion(),UPV=new V(0,1,0),RIGHT=new V(1,0,0),BEND=new V(0,0,1),KNEE=1,NM=motion?motion.names:[],at_=n=>NM.indexOf('Bip01'+n),SPINE2=at_('Spine2'),TURN=[['Spine',0],['Spine1',.16],['Spine2',.24],['Neck',.26],['Head',.34]].map(([n,s])=>[at_(n),s]),ARMS=[at_('LClavicle'),at_('RClavicle')],THIGHS=[at_('LThigh'),at_('RThigh')],LEG=NM.map(n=>/Pelvis|Thigh|Calf|Foot|Toe|Bip01Spine$/.test(n));
 const JAW=new V(0,0,1),ARM=motion?motion.names.map(n=>/^Bip01L(Clavicle|UpperArm|Forearm|Hand|Finger)/.test(n)):[];
 // Northbound and southbound streams between the lamp rows. Wrap beyond the pedestrian area.
 const starts=[-42,-22,-25,-10,-14,-4,-10.5,28,2.6,47,46,61,59,79,81,92,104,119];
 for(let i=0;i<starts.length;i++){
   const north=i%2===0,n0=starts[i];
   const side=north?west:east,offset=4.88+(i%3)*.31;
   const at=beyond(n=>{
     // Give the Christmas tree a three metre berth at the northern end.
     const bend=north?T.MathUtils.smoothstep(n,104,111)*(1-T.MathUtils.smoothstep(n,115,122)):0;
     return side(n,T.MathUtils.lerp(offset,3.03,bend));
   },north?-.9-.3*(i%3):1.0+.3*(i%3),north?0:3.2+.3*(i%3));
   person(0,s=>at(-62+mod(n0+62+(north?s:-s),SPAN)),north?3.03:-.1,'walk',i%6===0||i===11?1+i%4:0,2,north?1.248:1.185);
 }
 for(const [n,s,a] of [[-18,west,3],[9,east,6],[29,west,5],[49,east,4],[86,west,0]]){
   person(0,s(n,1.5),2.94,'gestic');person(0,s(n+1.35,1.52),-.22,a%2?'idle':'umbrella',a%2?0:1+a%4);
 }
 for(const [n,s,id] of [[-39,east,6],[-7,west,5],[15,east,9],[42,east,1],[55,west,8],[68,west,3],[94,east,2]])
   person(0,s(n,1.05),s===east?1.42:-1.76,id%2?'cell':'look');
 person('M03',west(36,3.32),pi/2,'sit');
 for(const [d,u,c] of [[9,1.59,'look'],[17,-1.52,'cell'],[28,1.66,'idle'],[43,-1.4,'gestic'],[44.2,-1.42,'idle'],[54,1.4,'look']])
   person(0,floor(d,u),d===43?-1.45:d===44.2?1.64:u>0?3.05:-.1,c,0,true);
 // Walking companions share speed, with independent footfall and shopping bags.
 for(let j=0;j<16;j++){
   const side=j%2?east:west,start=starts[j];
   const at=beyond(n=>{
     const bend=T.MathUtils.smoothstep(n,97,108)*(1-T.MathUtils.smoothstep(n,115,123));
     return side(n,T.MathUtils.lerp(6.27+.22*(j%3),j%2?j%3===1?5.75:4.97:4.13,bend));
   },j%2?j%3===1?.7:1.6-.3*(j%3):-1.7+.3*(j%3),j%2?j%3===1?3.45:4.35-.3*(j%3):0);
   person(0,s=>at(-62+mod(start+62+(j%2?-s:s)+(j%3-1)*.54,SPAN)),j%2?-.1:3.03,'walk',j===5?2:0,2,j%2?1.185:1.248);
 }
 // Shoppers bound for an arcade come down the street, turn in at the entrance and leave by the far doors (or the reverse),
 // so nobody appears or vanishes in plain sight. P: {F frame, len, w}, side: which frontage it opens from.
 function route(P,side,u,from,out){
   const w=(d,x)=>new V(x,0,-d).applyMatrix4(P.F),m=w(0,0),n0=-m.z,dir=from<n0?1:-1,L=[],top=from>TOP;if(top){const P=corner(side(TOP,5.55).x,u>0?.5:-.6),D=measureLine(P);for(let e=70;e>1;e-=3){const[x,m]=walkAlong(P,D,e);L.push(new V(x,0,-m))}}
   for(let n=top?TOP-1:from;(n0-n)*dir>7;n+=dir*3)L.push(side(n,5.55));
   L.push(side(n0-dir*3.6,4.4),w(-1.6,u*1.05),w(1.5,u),w(P.len*.5,u),w(P.len-.7,u*.7));
   let q=L;for(let r=0;r<3;r++){const o=[q[0]];for(let i=0;i<q.length-1;i++)o.push(q[i].clone().lerp(q[i+1],.25),q[i].clone().lerp(q[i+1],.75));o.push(q.at(-1));q=o}
   if(out)q.reverse();const D=[0];for(let i=1;i<q.length;i++)D.push(D[i-1]+Math.hypot(q[i].x-q[i-1].x,q[i].z-q[i-1].z));const T0=D.at(-1),I=P.F.clone().invert(),t=new V(),fy=m.y;let K;const line=s=>{let lo=0,hi=D.length-1;while(hi-lo>1){const k=lo+hi>>1;D[k]<=s?lo=k:hi=k}const a=q[lo],b=q[hi],l=D[hi]-D[lo]||1,p=a.clone().lerp(b,(s-D[lo])/l);p.tx=(b.x-a.x)/l;p.tn=(a.z-b.z)/l;p.n=-p.z;return p};
   return Object.assign(s=>{s=mod(s,T0);const p=line(s);if(top&&round){K??=round(line,T0);const o=K(s);p.x-=p.tn*o;p.z-=p.tx*o}const d=-t.copy(p).applyMatrix4(I).z,g=-p.z>TOP?gy(p.x,-p.z):GP(p.x,-p.z,0).y,fl=T.MathUtils.smoothstep(d,-.7,.5);p.flat=Math.max(fl,T.MathUtils.smoothstep(-p.z,TOP,TOP+3));p.y=T.MathUtils.lerp(g,fy+.014,fl);return p},{total:T0});
 }
 function arcadeCrowd(P,side,n,seed=0){const u=Math.min(1.05,P.w*.25);
   for(let j=0;j<n;j++){const out=j%2,from=j%4<2?-60:118,r=route(P,side,out?u:-u,from,out),o=mod(.13+j*.618+seed,1)*r.total;person(0,s=>r(s+o),0,'walk',0,2,[.93,1.12,.97,1.2][j%4])}}
 arcadeCrowd({F:ctx.arcF,len:ctx.arcLen,w:4.1},west,8);
 // A pair of short queues and knots of late shoppers beyond the lamp rows.
 for(const [side,n] of [[west,80.6],[east,33.2]]){
   for(let j=0;j<4;j++)person(0,side(n+j*.96,1.35+.27*j),side===west?-.46:.38,j===3?'umbrella':j===1?'cell':'idle',j===3?2:0);
 }
 for(const [n,side,d] of [[-33,east,2.2],[-24,west,2.8],[-3,east,2.3],[18,west,2.8],[44,west,2.3],[53,east,1.9],[74.2,east,2.5],[90,west,2.5],[103,east,2.6],[106,west,2.1]]){
   const j=Math.floor(Math.abs(n));
   person(0,side(n,d),2.85,j%3?'idle':'umbrella',j%3?0:1+j%4);
   person(0,side(n+1.32,d+.32),-.25,j%2?'gestic':'idle');
 }
 // A dense pocket of Christmas shoppers south of Harvey Nichols.
 // Small, irregular groups leave a clear path on either side.
 for(let j=0;j<18;j++){
   const [n,offset]=[[-29,5.2],[-26,13.6],[-23,8.4],[-20,3.1],[-17,14.2],[-15,10.5],
     [-11,2.7],[-5,4.3],[.5,2.6],[6,2.2],[10,6.8],[13,3.6],[17,5.5],[10.8,13.2],
     [21,3.4],[27,16.4],[23.8,5.8],[28,13.5]][j];
   const x=ix(Wf,n)+offset;
   const a=j*2.39;
   for(let k=0;k<3;k++){
     const theta=a+k*2.09,r=.69+.28*Math.sin(j*3.35+k);
     const p=GP(x+r*Math.sin(theta),n-r*Math.cos(theta),0);
     const rain=k===2&&j%7===1;
     person(0,p,theta+pi,rain?'umbrella':['idle','cell','gestic','look'][(j+k)%4],rain?1:0);
   }
 }
 // People in a hurry, in their own lanes on either side of the lamps.
 for(let j=0;j<8;j++){
   const north=j%2===0;
   const at=beyond(n=>{const b=T.MathUtils.smoothstep(n,97,108)*(1-T.MathUtils.smoothstep(n,115,123));return north?west(n,T.MathUtils.lerp(7.75,5.4,b)):east(n,T.MathUtils.lerp(7.5,6.1,b))},north?-.3:.4,north?0:3.5);person(0,s=>at(-62+mod(j*30.6+(north?s:-s),SPAN)),north?3.03:-.1,'walk',0,2,north?1.56:1.6);
 }
 ctx.more?.({person,prop,shadow,solid,arcadeCrowd,west,east});
 const frustum=new T.Frustum(),pv=new T.Matrix4(),sphere=new T.Sphere();
 function inView(p,r){
   sphere.center.copy(p);sphere.center.y+=.94;sphere.radius=r;
   return frustum.intersectsSphere(sphere);
 }
 root.traverse(o=>{if(o.isMesh)meshes.push(o)});for(const o of root.children)if(o.isInstancedMesh&&o.instanceMatrix.count>200)o.layers.set(1);
 // capsules for the soft shadows that the nearest people throw on the paving (wet.js)
 const CA=U.uCapA.value,CB=U.uCapB.value,CD=U.uCapD.value,sh={c:new Float32Array(12)},w1=new V(),w2=new V();
 function capsules(list){
   let n=0;for(const p of list){p.cast=0;if(n>=Math.min(cfg.caps,CD.length)||p.arc===true||p.dist>20||!p.bones)continue;p.cast=1;light.sh(p.p,sh);const c=sh.c,l=(k)=>c[k]*.3+c[k+1]*.59+c[k+2]*.11,d=CD[n].set(l(3),Math.max(l(6),.02),l(9),0),m=Math.hypot(d.x,d.y,d.z);d.x/=m;d.y/=m;d.z/=m;if(d.y<.42){const h=Math.sqrt((1-.1764)/Math.max(1e-6,d.x*d.x+d.z*d.z));d.x*=h;d.z*=h;d.y=.42}d.w=Math.min(.8,.35+.9*m/Math.max(.001,l(0)))*(1-T.MathUtils.smoothstep(p.dist,14,20));
     const g=(k,a,b,r)=>{p.bones[a].getWorldPosition(w1);p.bones[b].getWorldPosition(w2);CA[n*3+k].set(w1.x,w1.y,w1.z,r);CB[n*3+k].set(w2.x,w2.y,w2.z,0)};
     g(0,'Bip01LFoot','Bip01LThigh',.085);g(1,'Bip01RFoot','Bip01RThigh',.085);g(2,'Bip01Pelvis','Bip01Neck',.20);n++}
   U.uCapN.value=n}
 let nearSet=new Set(),fetched=0,frame=0;
 async function details(){if(low)return; // skin and fabric relief for close-ups, nearest people first
   fetched=1;const order=[...new Set(people.slice().sort((a,b)=>a.dist-b.dist).map(p=>p.id))];
   for(const id of order){const A=actors[id];await Promise.all(['head','body'].map(async k=>{const t=await safe(image(id+'_'+k+'N',k==='body'?512:sz));if(!t)return;A.nrm[k].tex=t;for(const m of A.nrm[k].users||[])m.normalMap=t}))}}
 // people of a further district, written against person(); `ground` gives them (and Briggate's walkers) the real pavement
 function cityCrowd(make,o){ground=o.ground;const n=root.children.length,a=make({person,traffic:o.traffic,solids:o.solids||o.traffic?.solids,people:()=>people,cfg,low});react=a?.react||null;round=a?.round||null;if(round)for(const q of people)if(q.walk&&q.arc!==true)for(let s=0;s<280;s+=9)q.point(s); // the ways round are worked out now, not in the street
   // everybody's own walk and phone pose is worked out now, so that nobody hesitates the first time a car comes
   if(react)for(const id of ids)if(actors[id]){const A=actors[id];clipOf(A,id[0]==='M'?'mw0':'fw0');clipOf(A,'cell')}
   if(a?.update)updates.push((t,cam,dt)=>a.update(t,dt,o.player?.()));root.updateMatrixWorld(true);return a}
 // heel and ball of a foot in the world, for checking that they stay put
 const feet=(p,s)=>{const b=p.bones['Bip01'+s+'Foot'],a=b.getWorldPosition(new V()),r=b.getWorldQuaternion(new T.Quaternion()),F=actors[p.id].S.feet[s];return['heel','ball'].map(k=>F[k].clone().multiplyScalar(p.scale).applyQuaternion(r).add(a))};
 return{meshes,people,solid,details,feet,stats,cityCrowd,update(t,dt,me){
   const cam=ctx.cam||window.LEEDS?.cam;if(!cam)return;
   if(!root.visible)return;
   cam.updateMatrixWorld();
   frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   crowd.begin();frame++;
   for(const fn of updates)fn(t,cam,dt);
   const zoom=cam.projectionMatrix.elements[5],reach=Math.min(cfg.skin,low?cfg.skin:24+3.5*zoom+(cfg.skin-28)*.2),seen=[];
   for(const p of people){p.locate(t,cam,react?.C.driving?null:me);if(p.seen)seen.push(p)}
   seen.sort((a,b)=>a.dist-b.dist);
   const next=new Set();for(let k=0;k<seen.length&&k<cfg.near+2;k++)if(seen[k].dist<15&&(k<cfg.near||nearSet.has(seen[k])))next.add(seen[k]);nearSet=next;
   for(const p of people)if(!p.seen)p.draw(t,3);
   for(const p of seen)p.draw(t,p.dist<reach?(next.has(p)?0:1):2);
   for(const p of seen)if(p.group.visible)p.group.updateMatrixWorld(true);
   if(cfg.caps)capsules(seen);else U.uCapN.value=0;
   crowd.end();
   shadows.instanceMatrix.needsUpdate=true;
 }};
}
