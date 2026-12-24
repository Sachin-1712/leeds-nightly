// Plants feet. For one avatar and one clip: measure the stride that this skeleton really makes, find when each foot is
// on the ground, pin it there (heel first, then the ball of the foot) and bend hip, knee and ankle to suit.
// Done once per avatar and clip at load, so walking costs nothing extra per frame. OWNER: life
import * as T from 'three';
const V=T.Vector3,Q=T.Quaternion,FPS=30;
export async function loadMotion(url){
 const b=await(await fetch(url)).arrayBuffer(),n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),J=H.names.length,out={names:H.names,clips:{}};
 for(const[k,c]of Object.entries(H.clips)){
   const p=new Int16Array(b.slice(4+n+c.at,4+n+c.at+c.n*6)),q=new Int16Array(b.slice(4+n+c.at+c.n*6,4+n+c.at+c.n*(6+J*8)));
   out.clips[k]={name:k,n:c.n,walk:c.walk,pos:Float32Array.from(p,v=>v/4096),rot:Float32Array.from(q,v=>v/32767)};
 }
 return out;
}
// bind-pose measurements of an avatar, in metres and in the space of its root group
export function measure(g){
 const bones={};g.updateMatrixWorld(true);g.traverse(o=>{if(o.isBone)bones[o.name.replaceAll('_','')]=o});
 const inv=g.matrixWorld.clone().invert(),at=n=>bones[n].getWorldPosition(new V()).applyMatrix4(inv),rot=n=>bones[n].getWorldQuaternion(new Q()),hip=bones.Bip01Pelvis,s=hip.parent.getWorldScale(new V()).x;
 const S={s,hip:at('Bip01Pelvis').y,off:{},feet:{}};
 for(const n in bones)S.off[n]=bones[n].position.clone().multiplyScalar(s);
 for(const k of['L','R']){const a=at('Bip01'+k+'Foot'),t=at('Bip01'+k+'Toe0'),r=rot('Bip01'+k+'Foot').invert();
   const fwd=t.clone().sub(a).setY(0).normalize(),heel=a.clone().addScaledVector(fwd,-.045).setY(0),ball=t.clone().setY(0);
   S.feet[k]={heel:heel.sub(a).applyQuaternion(r),ball:ball.sub(a).applyQuaternion(r)}}
 return S;
}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const RAW=typeof location!=='undefined'&&location.search.includes('rawfeet'); // for measuring how much this helps
export function plant(clip,names,S){
 const J=names.length,ix=n=>names.indexOf(n),N=clip.walk?clip.n-1:clip.n,k=S.hip/(clip.name[0]==='f'?.919:.895);
 const travel=clip.walk?clip.pos[(clip.n-1)*3+2]*k:0,step=travel/N; // metres per frame
 const rot=clip.rot.slice(0,N*J*4),pos=new Float32Array(N*3);
 for(let f=0;f<N;f++){pos[f*3]=clip.pos[f*3]*k;pos[f*3+1]=clip.pos[f*3+1]*k;pos[f*3+2]=clip.pos[f*3+2]*k-step*f}
 const q=(f,j,t=new Q())=>t.fromArray(rot,(f*J+j)*4),hipQ=f=>q(f,0);
 if(clip.name==='sit')return{name:clip.name,N,walk:0,rot,pos,J,step:0,speed:0};
 const leg={};
 for(const c of['L','R']){
   const jt=ix('Bip01'+c+'Thigh'),jc=ix('Bip01'+c+'Calf'),jf=ix('Bip01'+c+'Foot'),F=S.feet[c],tO=S.off['Bip01'+c+'Thigh'],cO=S.off['Bip01'+c+'Calf'],fO=S.off['Bip01'+c+'Foot'],L=leg[c]={jt,jc,jf,F,tO,l1:cO.length(),l2:fO.length(),cO,fO,fr:[]};
   // the thigh hangs from the pelvis or from the first spine bone, depending on the export
   for(let f=0;f<N;f++){const h=new V().fromArray(pos,f*3);let qp=hipQ(f);let base=h;{const js=ix('Bip01Spine');base=h.clone().add(S.off.Bip01Spine.clone().applyQuaternion(qp));qp=qp.clone().multiply(q(f,js))}
     const qt=qp.clone().multiply(q(f,jt)),qc=qt.clone().multiply(q(f,jc)),qf=qc.clone().multiply(q(f,jf)),th=base.clone().add(tO.clone().applyQuaternion(qp)),kn=th.clone().add(cO.clone().applyQuaternion(qt)),an=kn.clone().add(fO.clone().applyQuaternion(qc)),z=step*f;
     L.fr.push({qp,qt,qc,qf,th,kn,an,hl:an.clone().add(F.heel.clone().applyQuaternion(qf)),bl:an.clone().add(F.ball.clone().applyQuaternion(qf)),z})}
   const G=L.fr,low=Math.min(...G.map(a=>Math.min(a.hl.y,a.bl.y)));L.low=low;
   if(!clip.walk){ // both feet stay where the clip first puts them
     const m=new V();for(const a of G)m.add(a.bl);m.divideScalar(N);m.copy(G[0].bl);m.y=0;const hA=m.clone().add(G[0].hl).sub(G[0].bl);hA.y=0;
     L.goal=G.map(a=>{const w=ss(-.012,.012,a.bl.y-a.hl.y);const A=hA.clone().sub(F.heel.clone().applyQuaternion(a.qf)),B=m.clone().sub(F.ball.clone().applyQuaternion(a.qf));return B.lerp(A,w)});L.stance=G.map(()=>1);continue}
   // stance: the longest run of frames in which the lowest point of the foot is near the floor and nearly still
   const g=f=>G[((f%N)+N)%N],wz=(f,p)=>g(f)[p].z+step*f+0*Math.floor(f/N),down=[];
   for(let f=0;f<N;f++){const a=g(f),p=a.hl.y<a.bl.y?'hl':'bl',v=Math.abs((g(f+1)[p].z-g(f-1)[p].z)/2+step);down.push(Math.min(a.hl.y,a.bl.y)-low<.034&&v<step*.42)}
   let best=[0,0];for(let s=0;s<N;s++){if(!down[s]||down[(s+N-1)%N])continue;let n=0;while(n<N&&down[(s+n)%N])n++;if(n>best[1])best=[s,n]}
   const[s0,len]=best;if(!len)throw Error('no stance in '+clip.name);
   // the flattest frame of the run fixes where the foot stands
   let fm=s0,fl=9;for(let j=0;j<len;j++){const a=g(s0+j),d=Math.abs(a.hl.y-a.bl.y)+.15*Math.abs(j/len-.4);if(d<fl){fl=d;fm=s0+j}}
   const M=g(fm),bA=new V(M.bl.x,0,wz(fm,'bl')),dir=M.bl.clone().sub(M.hl).setY(0),hA=bA.clone().sub(dir);
   const want=f=>{const a=g(f),w=ss(-.014,.014,a.bl.y-a.hl.y),A=hA.clone().sub(F.heel.clone().applyQuaternion(a.qf)),B=bA.clone().sub(F.ball.clone().applyQuaternion(a.qf));B.lerp(A,w);B.z-=step*f;return B};
   const goal=[],st=[],e0=s0+len-1,off=f=>want(f).sub(g(f).an),d1=off(e0),d2=off(s0+0);
   for(let j=0;j<N;j++){const f=s0+j,i=f%N;if(j<len){goal[i]=want(f);st[i]=1}else{const t=(j-len+1)/(N-len+1),u=t*t*(3-2*t),p=g(f).an.clone().add(d1.clone().lerp(d2,u));
       const a=g(f),lo=Math.min(p.y+F.heel.clone().applyQuaternion(a.qf).y,p.y+F.ball.clone().applyQuaternion(a.qf).y),need=.012*Math.sin(Math.PI*t);if(lo<need)p.y+=need-lo;goal[i]=p;st[i]=0}}
   L.goal=goal;L.stance=st;L.len=len;
 }
 if(RAW)return{name:clip.name,N,walk:clip.walk,rot,pos,J,step,speed:step*FPS,stance:{L:leg.L.stance,R:leg.R.stance},reach:0,drop:0};
 // lower the hips a little wherever a leg would have to stretch
 const drop=new Float32Array(N);for(let f=0;f<N;f++)for(const L of Object.values(leg)){const R=(L.l1+L.l2)*.9945,th=L.fr[f].th,g=L.goal[f],h=Math.hypot(th.x-g.x,th.z-g.z),y=g.y+Math.sqrt(Math.max(0,R*R-h*h));drop[f]=Math.max(drop[f],th.y-y)}
 let D=drop;const at=(a,f)=>clip.walk?a[((f%N)+N)%N]:a[Math.min(N-1,Math.max(0,f))];for(let r=0;r<2;r++)D=D.map((_,f)=>Math.max(at(D,f-1),at(D,f),at(D,f+1)));for(let r=0;r<3;r++)D=D.map((_,f)=>.25*at(D,f-1)+.5*at(D,f)+.25*at(D,f+1));
 let err=0;
 for(let f=0;f<N;f++){pos[f*3+1]-=D[f];
   for(const L of Object.values(leg)){const a=L.fr[f],th=a.th.clone();th.y-=D[f];const g=L.goal[f],ax=g.clone().sub(th),d=Math.min(ax.length(),(L.l1+L.l2)*.99995);ax.normalize();
     const pole=a.kn.clone().sub(a.th);pole.addScaledVector(ax,-pole.dot(ax));if(pole.lengthSq()<1e-7)pole.set(0,0,1);pole.normalize();
     const x=(L.l1*L.l1-L.l2*L.l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,L.l1*L.l1-x*x)),kn=th.clone().addScaledVector(ax,x).addScaledVector(pole,y),an=th.clone().addScaledVector(ax,d);
     const qt=new Q().setFromUnitVectors(a.kn.clone().sub(a.th).normalize(),kn.clone().sub(th).normalize()).multiply(a.qt),qc=new Q().setFromUnitVectors(a.an.clone().sub(a.kn).normalize(),an.clone().sub(kn).normalize()).multiply(a.qc);
     a.qp.clone().invert().multiply(qt).toArray(rot,(f*J+L.jt)*4);qt.clone().invert().multiply(qc).toArray(rot,(f*J+L.jc)*4);qc.clone().invert().multiply(a.qf).toArray(rot,(f*J+L.jf)*4);if(L.stance[f])err=Math.max(err,an.distanceTo(g))}}
 return{name:clip.name,N,walk:clip.walk,rot,pos,J,step,speed:step*FPS,stance:{L:leg.L.stance,R:leg.R.stance},reach:err,drop:Math.max(...D)};
}
