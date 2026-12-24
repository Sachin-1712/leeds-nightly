// Runs inside the page (serialised by bake.mjs): sends world-space triangles, per-face albedo and emission,
// lights and camera positions. Nothing here knows mesh names; everything is decided from three.js material settings.
export async function dump(post,opt,fingerprint){
  const L=window.LEEDS,U=L.U,lin=new Float32Array(256).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
  const tc=new Map();
  const tex=t=>{if(!t?.image)return null;if(tc.has(t))return tc.get(t);const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d',{willReadFrequently:true});let r=null;
    try{g.drawImage(t.image,0,0,s,s);const d=g.getImageData(0,0,s,s).data,o=new Float32Array(s*s*4),srgb=t.colorSpace==='srgb';for(let i=0;i<s*s*4;i++)o[i]=i%4===3||!srgb?d[i]/255:lin[d[i]];t.updateMatrix();r={s,o,m:t.matrix.elements,f:t.flipY}}catch(e){console.warn('texture unreadable',e.message)}tc.set(t,r);return r};
  const look=(t,u,v,o)=>{const m=t.m;let x=m[0]*u+m[3]*v+m[6],y=m[1]*u+m[4]*v+m[7];x-=Math.floor(x);y-=Math.floor(y);if(t.f)y=1-y;const i=(Math.min(t.s-1,y*t.s|0)*t.s+Math.min(t.s-1,x*t.s|0))*4;for(let k=0;k<4;k++)o[k]+=t.o[i+k]};
  const BC=[[1/3,1/3],[.1,.1],[.8,.1],[.1,.8],[.45,.1],[.1,.45],[.45,.45]];
  const info=[],send=async(m,name,zone,recv)=>{const mat=m.material,g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,P=g.attributes.position,N=g.attributes.normal,UV=g.attributes.uv,C=g.attributes.color,n=P.count,nt=n/3;m.updateMatrixWorld(true);
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),alb=new Float32Array(nt*3),emi=new Float32Array(nt*3),cov=new Float32Array(nt).fill(1),v=L.cam.position.clone(),nm=m.matrixWorld,q=m.matrixWorld.clone().invert().transpose();
    for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(nm);pos.set([v.x,v.y,v.z],i*3);if(N){v.fromBufferAttribute(N,i);const x=v.x,y=v.y,z=v.z,e=q.elements;v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z).normalize();nor.set([v.x,v.y,v.z],i*3)}}
    const std=mat.isMeshStandardMaterial||mat.isMeshLambertMaterial||mat.isMeshPhongMaterial,basic=mat.isMeshBasicMaterial;
    const c=mat.color||{r:.5,g:.5,b:.5},mp=tex(mat.map),em=tex(mat.emissiveMap),E=mat.emissive,ei=mat.emissiveIntensity??1,vc=mat.vertexColors&&C,op=mat.opacity??1,see=mat.transparent||mat.alphaTest>0||mat.transmission>0;
    let kind=std?0:basic?1:9;if(mat.transmission>0||(see&&!(mat.alphaTest>0)))kind=basic&&mp?6:std&&!(mat.transmission>0)?7:3;else if(mat.alphaTest>0)kind=4;if(mat.isShaderMaterial&&!std)kind=9;
    const a=[0,0,0,0],e=[0,0,0,0];
    for(let t=0;t<nt;t++){const i=t*3;a.fill(0);e.fill(0);let k=1;if((mp||em)&&UV){const u0=UV.getX(i),v0=UV.getY(i),u1=UV.getX(i+1)-u0,v1=UV.getY(i+1)-v0,u2=UV.getX(i+2)-u0,v2=UV.getY(i+2)-v0;k=Math.abs(u1*v2-u2*v1)<2e-4?1:7;for(let j=0;j<k;j++){const x=u0+u1*BC[j][0]+u2*BC[j][1],y=v0+v1*BC[j][0]+v2*BC[j][1];if(mp)look(mp,x,y,a);if(em)look(em,x,y,e)}}
      if(!mp||!UV)a.fill(k);if(!em)e.fill(k);let r=1,g2=1,b=1;if(vc){r=(C.getX(i)+C.getX(i+1)+C.getX(i+2))/3;g2=(C.getY(i)+C.getY(i+1)+C.getY(i+2))/3;b=(C.getZ(i)+C.getZ(i+1)+C.getZ(i+2))/3}
      const R=[c.r*r*a[0]/k,c.g*g2*a[1]/k,c.b*b*a[2]/k],al=op*(see?a[3]/k:1);cov[t]=al;
      // flat light panels in shop ceilings and lamp heads would count as lanterns (forty times brighter): keep them ordinary glowing surfaces
      if(basic&&L.city){const q=i*3,X=[0,1,2].map(j=>pos[q+3+j]-pos[q+j]),Y=[0,1,2].map(j=>pos[q+6+j]-pos[q+j]),ar=Math.hypot(X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0])/2,m=Math.max(...R);if(ar>.03&&m>2.2)for(let j=0;j<3;j++)R[j]*=2.2/m}
      if(basic){emi.set(R,t*3)}else if(std){alb.set(R,t*3);if(E){const w=vc&&mat.emissiveMap&&mat.emissiveMap===mat.map?[r,g2,b]:[1,1,1];emi.set([E.r*ei*e[0]/k*w[0],E.g*ei*e[1]/k*w[1],E.b*ei*e[2]/k*w[2]],t*3)}}}
    const id=info.length;info.push({name,zone,nt,kind,dim:m.userData.dim,two:mat.side===2,back:mat.side===1,recv:recv&&!!mat.isMeshStandardMaterial,f:fingerprint(g)});
    for(const[k,x]of Object.entries({pos,nor,alb,emi,cov}))await post(id+'.'+k,x)};
  for(const m of L.static){if(m.isInstancedMesh)continue;await send(m,m.name,m.userData.zone||'',true)}
  if(L.city){for(const m of L.ground)await send(m,m.name,'cityground',false)}else
  // ground: one big sloping sheet is cut where the page's shader discards it (inside buildings and the arcade)
  {const m=L.ground,g=m.geometry;if(g.attributes.position.count<=64&&U.uGL.value?.image?.data){const im=U.uGL.value.image,d=im.data,w=im.width,h=im.height,o=[],s=.3125,V=m.position.constructor,gy=n=>L.GP(0,n,0).y,ao=U.uAO.value,ad=U.uAD.value,open=(x,n)=>{const i=Math.min(w-1,Math.max(0,Math.floor((x+75)/60*w))),j=Math.min(h-1,Math.max(0,Math.floor((n+65)/200*h)));if(d[(j*w+i)*4+3]<.5)return 0;const p=new V(x-ao.x,gy(n)-ao.y,-n-ao.z),q=p.dot(ad);if(q>.02&&q<72&&p.addScaledVector(ad,-q)&&Math.hypot(p.x,p.z)<3)return 0;return 1};
      const quad=(x0,x1,n0,n1)=>{const A=[x0,gy(n0),-n0],B=[x1,gy(n0),-n0],C=[x1,gy(n1),-n1],D=[x0,gy(n1),-n1];o.push(...A,...B,...C,...A,...C,...D)};
      for(let n=-65;n<135;n+=s){let a=null;for(let x=-130;x<=-15;x+=s){const k=x<-15&&open(x+s/2,n+s/2);if(k&&a===null)a=x;if(!k&&a!==null){quad(a,x,n,n+s);a=null}}}
      quad(-210,110,-150,-65);quad(-210,110,135,270);quad(-210,-130,-65,135);quad(-15,110,-65,135);const pos=new Float32Array(o),nt=o.length/9,f=(a)=>{const r=new Float32Array(nt*3);for(let i=0;i<nt;i++)r.set(a,i*3);return r},id=info.length;info.push({name:'ground',zone:'ground',nt,kind:0,recv:false});await post(id+'.pos',pos);await post(id+'.nor',new Float32Array(nt*9));await post(id+'.alb',f(opt.groundAlbedo));await post(id+'.emi',f([0,0,0]));await post(id+'.cov',new Float32Array(nt).fill(1))}
    else await send(m,'ground','ground',false)}
  // instanced glowing points (Christmas bulbs) become one soft light per cell
  const cells=new Map();L.scene.traverse(o=>{if(!o.isInstancedMesh||!o.material.isMeshBasicMaterial||!o.visible)return;o.geometry.computeBoundingSphere();const M=o.matrixWorld.clone(),r0=o.geometry.boundingSphere.radius,c=o.material.color;if(r0>.2)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);const e=M.elements,r=r0*Math.hypot(e[0],e[1],e[2]),k=o.instanceColor?.array,f=Math.PI*r*r,w=[c.r*(k?k[i*3]:1)*f,c.g*(k?k[i*3+1]:1)*f,c.b*(k?k[i*3+2]:1)*f],key=[12,13,14].map(j=>Math.floor(e[j]/opt.bulbCell)).join();let q=cells.get(key);if(!q)cells.set(key,q={p:[0,0,0],I:[0,0,0],n:0});q.n++;for(let j=0;j<3;j++){q.p[j]+=e[12+j];q.I[j]+=w[j]}}});
  const bulbs=[...cells.values()].map(q=>({p:q.p.map(x=>x/q.n),I:q.I,n:q.n})),lights=[];for(let i=0;i<U.uLP.value.length;i++){const p=U.uLP.value[i],c=U.uLC.value[i],d=U.uLD.value[i];if(c.x+c.y+c.z>0&&p.y>-900)lights.push({p:p.toArray(),I:c.toArray(),d:d.toArray()})}
  if(L.city){for(const l of [...L.city.lamps,...L.city.spots]){const d=l.d;if(!d&&l.I>=20){lights.push({p:[l.p.x,l.p.y-.18,l.p.z],I:l.c.map(x=>x*(60+l.I*1.6)),d:[0,-1,0,.3]});continue} /* street lamp heads: a wide downward beam */if(!lights.some(q=>Math.hypot(q.p[0]-l.p.x,q.p[1]-l.p.y,q.p[2]-l.p.z)<.05))lights.push({p:l.p.toArray(),I:l.c.map(x=>x*l.I),d:d?[d.x,d.y,d.z,.15]:[0,0,0,0]})}
    const Y=[];{const x0=L.rect.x0,n0=L.rect.n0,s=1;for(let n=n0;n<=L.rect.n1;n+=s)for(let x=x0;x<=L.rect.x1;x+=s){const g=L.groundAt(x,n);Y.push(+g.y.toFixed(3),+Math.min(99,g.d).toFixed(2))}}
    return{info,bulbs,lights,eyes:L.eyes(),gy0:0,slope:0,arc:[],cam:[L.P(-95,136,4.5).toArray()],city:{rect:L.rect,y:Y}}}
  // where people can stand, to decide detail and which faces can never be seen
  const eyes=[],arr=v=>v.toArray();for(let t=0;t<=L.D;t+=.5){L.tour(t);eyes.push(arr(L.cam.position))}for(let n=-54;n<=108;n+=3)for(const u of[-6,0,6])eyes.push(arr(L.GP(-46.3+.095*n+u,n,1.7)));for(let d=0;d<=66;d+=2)for(const u of[-1.4,1.4])eyes.push(arr(L.AP(d,u,1.7)));
  // side arcades: every place their own walk test allows
  const V=L.cam.position.constructor,PA=(L.passages||[]).map(p=>({...p,at:(d,u,y)=>arr(new V(u,y,-d).applyMatrix4(p.F))}));for(const p of PA)for(let d=0;d<=p.len;d+=2)for(let u=-6;u<=6;u+=1.5)if(p.inside(new V(u,0,-d)))eyes.push(p.at(d,u,1.7));
  const A=(d,u,y)=>arr(L.AP(d,u,y));return{info,bulbs,lights,eyes,gy0:L.GP(0,0,0).y,slope:L.GP(0,1,0).y-L.GP(0,0,0).y,arc:[{o:A(0,0,0),x:A(0,1,0),y:A(1,0,0)},...PA.map(p=>({key:p.key,o:p.at(0,0,0),x:p.at(0,1,0),y:p.at(1,0,0)}))],cam:[arr(L.GP(-44,40,4.5)),A(31,0,5.6),...PA.map(p=>p.at(p.stops[1].d,0,4.6))]}}
