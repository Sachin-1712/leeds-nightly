import * as T from 'three'; import {groundY,rnd,rr,pick,LOW} from './kit.js'; import {sign} from './tex.js'; import {HDR,SAN} from './parts.js'; import {Wf,Ef,ix} from './street.js';
// Both the fixtures and LED strings use the same surveyed street frame.
function posts(each){
  let index=0;
  for(let n=-52;n<116;n+=21)for(const east of [false,true]){
    // The eastern lamp by the clock sits just south of the barrier run.
    const y=east?(n===53?52:n===32?36:n+10):n,x=east?ix(Ef,y)-(n===53?2.93:4.1):ix(Wf,y)+4.1;
    each(x,y,east?-1:1,index++);
  }
}
export function props(K,S,LP){LP.solid=[];const at=(e,n,r,f)=>LP.solid.push({x:e,z:-n,r:.34})&&K.at(new T.Matrix4().makeRotationY(r).setPosition(e,groundY(n),-n),f);
  LP.bulbs=[];
  posts((e,n,side,i)=>at(e,n,-.09,()=>{
    const steel='#1b2532';
    K.lathe('metal',[[.16,-.13],[.16,.57],[.13,.64],[.088,.74],[.072,4.98],[.09,5.04],[.062,5.12],[.048,6.97],[.018,7.09],[.03,7.16],[0,7.22]],0,0,0,steel,14);
    for(const y of [2.45,4.85,5.05,5.91,6.06])K.lathe('chrome',[[.077,y],[.079,y+.025]],0,0,0,'#8994a1',12);
    K.lathe('metal',[[0,7.05],[.062,7.15],[0,7.3]],0,0,0,'#aea279',5);
    for(const r of [.81,.533]){
      const arc=Array.from({length:13},(_,j)=>[r*Math.cos(Math.PI*j/12),6.08+r*Math.sin(Math.PI*j/12),0]);
      K.tube('metal',arc,r>.6?.028:.015,steel,28,6);
    }
    for(const y of [5.89,6.04])K.box('metal',-.81,.81,y,y+.062,-.038,.038,steel);
    for(const h of [-1,1]){
      const x=.81*h;
      K.tube('metal',[[.083*h,5.31,0],[.14*h,5.57,0],[.36*h,5.78,0],[.68*h,5.84,0]],.019,steel,12,5);
      K.lathe('metal',[[.026,.59],[.029,.28],[.091,.24],[.175,.16],[.21,.06],[.228,.04],[.227,.018],[.201,.018]],x,5.52,0,steel,20);
      K.lathe('chrome',[[.22,.018],[.226,.028],[.225,.041]],x,5.52,0,'#b1b7ba',18);
      K.lathe('pane',[[0,-.159],[.086,-.142],[.15,-.093],[.183,-.033],[.19,.02]],x,5.52,0,[.88,.83,.73],16);
      K.sphere('basic',.118,x,5.495,0,HDR('#fff2da',36),12);
      LP.bulbs.push(new T.Vector3(x,5.495,0).applyMatrix4(K.M));
    }
    LP.push(new T.Vector3(e,groundY(n)+5.495,-n));
    const banner=i===11?'#64458a':['#654698','#f1bc3c','#293152','#754b90','#d9a932'][i%5],x=-side*.41;
    for(const y of [2.56,4.86])K.box('metal',x-.37,x+.37,y,y+.026,-.018,.018,steel);
    K.box('paint',x-.294,x+.294,2.58,4.86,-.008,.008,banner);
    for(const h of [-1,1]){
      const mat=new T.Matrix4().makeRotationY(h<0?Math.PI:0).multiply(new T.Matrix4().makeRotationZ(-Math.PI/2)).setPosition(x,3.67,h*.012);
      K.at(mat,()=>sign(K,S,['LEEDS','2027','winter','BRIGGATE'][i%4],0,0,.232,0,HDR('#fff8e4',1.16),SAN,7,'sign',1.77));
    }
    if(i%6!==2)for(const y of [2.25,4.52])K.box('metal',Math.min(0,.2*side),Math.max(0,.2*side),y,y+.025,-.018,.018,steel);
  }));
  const bench=(e,n,r)=>LP.solid.push({x:e,z:-n-.6,r:.42},{x:e,z:-n+.6,r:.42})&&at(e,n,r,()=>{for(let k=0;k<5;k++)K.box('wood',-.95,.95,.43,.465,-.24+k*.1,-.165+k*.1,'#8a5a35');for(let k=0;k<4;k++)K.box('wood',-.95,.95,.55+k*.11,.63+k*.11,-.3-k*.025,-.27-k*.025,'#8a5a35');for(const s of[-.75,.75]){K.box('metal',s-.03,s+.03,-.1,.43,-.24,.22,'#1c2226');K.box('metal',s-.03,s+.03,.43,1,-.33,-.29,'#1c2226');K.box('metal',s-.03,s+.03,.66,.7,-.3,.22,'#1c2226');K.box('metal',s-.03,s+.03,.43,.68,.18,.22,'#1c2226')}});
  for(const[n,s]of[[-14,0],[4,1],[12,0],[36,0],[50,1],[57,0],[88,1],[92,0]])bench(s?ix(Ef,n)-3.3:ix(Wf,n)+3.3,n,s?-Math.PI/2:Math.PI/2);
  for(let n=-30;n<112;n+=9)for(const s of[0,1]){if(rnd()<.45)continue;const e=s?ix(Ef,n)-2.6:ix(Wf,n)+2.6;at(e,n,0,()=>K.lathe('chrome',[[.06,-.1],[.06,.92],[.075,.93],[.075,.99],[.05,1.03],[0,1.04]],0,0,0,'#c5cbd0',12))}
  const bin=(e,n)=>at(e,n,.1,()=>{K.lathe('metal',[[.27,-.1],[.27,.06],[.25,.1],[.25,.82],[.29,.86],[.29,.93],[.2,1.05],[0,1.12]],0,0,0,'#20282b',18);K.lathe('metal',[[.293,.87],[.293,.91]],0,0,0,'#b89446',18)});for(const[n,s]of[[-6,1],[22,0],[46,1],[82,0],[102,1]])bin(s?ix(Ef,n)-3.6:ix(Wf,n)+3.6,n);
  const pl=(e,n)=>at(e,n,0,()=>{K.lathe('metal',[[.42,-.1],[.55,.7],[.6,.72],[.6,.8],[.5,.8],[.48,.7],[0,.7]],0,0,0,'#23292d',20);K.lathe('leaf',[[.5,.74],[.46,1.05],[.23,1.83],[.06,2.38],[0,2.54]],0,0,0,'#142e22',12);const g=new T.ConeGeometry(.085,.32,5),d=new T.Matrix4();for(let k=0;k<520;k++){const h=Math.pow(rnd(),1.4)*1.7,r=(1-h/1.75)*.55*rr(.7,1.05),a=rr(0,6.28);d.makeRotationFromEuler(new T.Euler(rr(1,2)*Math.sin(a),0,-rr(1,2)*Math.cos(a)));d.setPosition(Math.cos(a)*r,.82+h,Math.sin(a)*r);K.add(g,'leaf',pick(['#1c3a24','#254a2c','#17301f','#2f5633']),d)}for(let k=0;k<60;k++){const h=Math.pow(rnd(),1.3)*1.6,r=(1-h/1.75)*.6,a=rr(0,6.28);K.sphere('basic',.014,Math.cos(a)*r,.85+h,Math.sin(a)*r,HDR('#ffc877',16),5)}});
  for(const[n,s]of[[17,1],[30.5,1],[61,0],[82.5,0],[41,1],[33.5,0]])pl(s?ix(Ef,n)-1.3:ix(Wf,n)+1.2,n);
  // Glossy black sloped housings along the eastern pedestrian lane.
  for(const n of [55.9,58.8])at(ix(Ef,n)-3.5,n,-.086,()=>{
    K.box('gloss',-.24,.24,-.13,.74,-1.28,1.28,'#101316');
    for(const h of [-1,1])K.at(new T.Matrix4().makeRotationZ(-h*.67).setPosition(.22*h,.878,0),()=>{
      K.box('gloss',-.286,.286,-.055,.055,-1.32,1.32,'#17161a');
      K.box('chrome',-.275,.275,.055,.062,-1.31,1.31,'#373635');
    });
    for(const z of [-1.29,1.29])K.box('metal',-.251,.251,.45,.86,z-.02,z+.02,'#141414');
    K.box('gloss',-.12,.12,.84,.974,-1.29,1.29,'#17161a');
  });
  at(ix(Wf,-35)+3,-35,-.4,()=>{
    K.lathe('metal',[[.27,-.05],[.27,.16],[.245,.2],[.245,1.29],[.29,1.31],[.29,1.37],[.252,1.41],[0,1.44]],0,0,0,'#ba1722',24);
    K.box('metal',-.145,.145,1.04,1.124,.207,.253,'#161315');
    K.box('paint',-.089,.089,.7,.93,.23,.25,'#ebddcc');
  });
  at(ix(Ef,-35)-2.35,-35,-.38,()=>{
    K.box('gloss',-.51,.51,-.1,2.31,-.18,.18,'#171c24');
    K.box('basic',-.439,.439,.5,2.13,.181,.185,[.08,.24,.53]);
    K.box('basic',-.387,.387,.66,1.46,.186,.189,[.12,.54,.89]);
    sign(K,S,'LEEDS',0,1.86,.16,.194,HDR('#fff',2),SAN,5,'sign',.73);
    sign(K,S,'2027',0,1.09,.24,.194,HDR('#fff',3),SAN,3,'sign',.7);
  });
  // Terrace screens flank the scanned tables.
  for(let k=0;k<3;k++){const n=75+k*1.75,e=ix(Wf,n)+3.1;at(e,n,.09,()=>{K.box('paint',-.02,.02,.15,.95,-.8,.8,'#15171a');for(const z of[-.82,.82])K.box('metal',-.03,.03,-.05,1.02,z-.02,z+.02,'#777c80')})}
}
// Keep a separate random stream so moving a shop doesn't rearrange the lights.
function randomSource(seed){return ()=> (seed=seed*16807%2147483647)/2147483647}
const firRadius=(h,a)=>(1-h)*(2.46+.15*Math.cos(76*h)+.09*Math.sin(7*a+21*h)+.085*Math.sin(13*a))+.06;
export function xmas(scene){
  const rand=randomSource(412),bulbs=[],wires=[],warm=[1,.62,.27],ice=[.58,.8,1];
  function add(p,c,I,s=1){
    if(rand()>.026)bulbs.push({p,c,I:I*(.71+.49*rand()),s});
  }
  // A net bay hangs between two transverse cables. Adjacent bays share
  // the same suspension line, but the deep drape runs along Briggate.
  const anchors=new Map();
  function cross(n){
    if(anchors.has(n))return anchors.get(n);
    const x0=ix(Wf,n),x1=ix(Ef,n),y=groundY(n)+11.56+rand()*.5;
    const at=t=>new T.Vector3(T.MathUtils.lerp(x0,x1,t),y-4*t*(1-t)*1.37,-n);
    wires.push(Array.from({length:13},(_,j)=>at(j/12).toArray()));
    anchors.set(n,at);return at;
  }
  for(const row of [[-47,-37,-26],[-12,0,10],[24,34,46,55,64],[77,88,98]]){
    const strands=12+Math.floor(rand()*3);
    for(let j=1;j<row.length;j++){
      const a=cross(row[j-1]),b=cross(row[j]),sag=2.19+rand()*.55;
      for(let k=0;k<strands;k++){
        const u=.267+.466*k/(strands-1),p=a(u),q=b(u),depth=sag+.14*rand(),line=[];
        const steps=Math.ceil((q.distanceTo(p)+1.3)/.18);
        for(let i=0;i<=steps;i++){
          const t=i/steps,v=p.clone().lerp(q,t);v.y-=depth*4*t*(1-t);
          if(i%6===0||i===steps)line.push(v.toArray());
          if(i<steps)add(v,rand()<.028?warm:rand()<.72?[.44,.67,1]:[.72,.88,1],1.9+rand()**4*26,.42+rand()*.22);
        }
        wires.push(line);
      }
    }
  }
  // LED ropes are dense runs of the same physical diodes as the canopy.
  // A second fine outline follows the curl of the flame.
  posts((e,n,side,i)=>{
    if(i%6===2)return;
    const frame=new T.Matrix4().makeRotationY(-.09).setPosition(e,groundY(n),-n);
    const point=(u,t,z=0)=>new T.Vector3(side*u,2.12+2.51*t,z).applyMatrix4(frame);
    const edge=(t,f)=>.15+.17*Math.sin(Math.PI*t)*Math.sin(5.1*t+.5)+Math.sin(Math.PI*t)**.93*(.1+f*.46);
    for(const f of [0,.48,.90,1]){
      const line=[];
      for(let j=0;j<=120;j++){
        const t=j/120,p=point(edge(t,f===.48?.45+.37*Math.sin(6.28*t):f),t);
        if(j%10===0)line.push(p.toArray());
        bulbs.push({p,c:f===.48?[.095,.39,1]:[.29,.55,1],I:f===.48?8:5.7,s:f===.48?.43:.48});
      }
      wires.push(line);
    }
    for(let j=0;j<97;j++){
      const t=.04+.92*rand(),u=edge(t,rand());
      add(point(u,t,.008),rand()<.38?[1,.27,.24]:warm,6+rand()*7,.47);
    }
  });
  const tn=112.5,te=-36.4,ty=groundY(tn);
  for(let i=0;i<1050;i++){
    const h=rand()**1.42,a=rand()*6.283,r=firRadius(h,a)+rand()*.19;
    add(new T.Vector3(te+Math.cos(a)*r,ty+1.3+h*8.6,-tn+Math.sin(a)*r),i%8===0?[1,.16,.05]:i%9===0?ice:warm,5,.81+rand()*.4);
  }
  // Round, camera-facing emitters. Keep physical radii on the instances for the bake.
  const m=new T.MeshBasicMaterial(),I=new T.InstancedMesh(new T.CircleGeometry(.028,LOW?4:7),m,bulbs.length);
  const M=new T.Matrix4(),c=new T.Color(),viewport=new T.Vector4();
  bulbs.forEach(({p,c:rgb,I:gain,s},i)=>{
    I.setMatrixAt(i,M.makeScale(s,s,s).setPosition(p));
    I.setColorAt(i,c.fromArray(rgb).multiplyScalar(gain));
  });
  I.onBeforeRender=r=>r.getCurrentViewport(viewport);
  m.onBeforeCompile=s=>{
    s.uniforms.bulbViewport={value:viewport};
    s.vertexShader='uniform vec4 bulbViewport;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
      float radius=.028*instanceMatrix[0].x;
      float wide=max(radius,-2.65*mvPosition.z/(projectionMatrix[1][1]*bulbViewport.w));
      mvPosition.xy+=position.xy*(wide/.028);
      vColor.rgb*=pow(radius/wide,2.);
      gl_Position=projectionMatrix*mvPosition;`);
  };
  I.frustumCulled=false;I.name='bulbs';scene.add(I);
  // Sparse diffraction spikes, added in HDR only. Do not emit into the bake.
  const glints=bulbs.filter(b=>b.I>23);
  const shine=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{viewport:{value:viewport}},
    vertexShader:`uniform vec4 viewport;varying vec2 q;varying float gain;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix[3];q=position.xy;
        float px=projectionMatrix[1][1]*viewport.w/max(1.,-v.z);
        gain=smoothstep(36.,125.,px);
        v.xy+=q*min(.103,16./px);v.z+=.024;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 q;varying float gain;
      void main(){vec2 p=abs(mat2(.92,.392,-.392,.92)*q);
        float f=exp(-22.*min(p.x,p.y))*pow(max(0.,1.-length(p)),2.);
        gl_FragColor=vec4(.56,.8,1.,gain*f);}`
  }),glints.length);
  glints.forEach(({p},i)=>shine.setMatrixAt(i,M.makeTranslation(p.x,p.y,p.z)));
  shine.name='LED glints';scene.add(shine);
  return{te,tn,ty,wires};
}
export function tree(K,o){
  for(const wire of o.wires)K.tube('metal',wire,.006,'#25282b',wire.length*2,4);
  const rand=randomSource(501);
  K.at(new T.Matrix4().makeTranslation(o.te,o.ty,-o.tn),()=>{
    K.lathe('wood',[[.21,-.1],[.17,1.6],[.03,9.8]],0,0,0,'#3b2a1c',8);
    for(let i=0;i<4;i++)K.at(new T.Matrix4().makeRotationY(i*Math.PI/2),()=>{
      for(let j=-5;j<5;j++)K.box('wood',j*.23,j*.23+.222,-.16,.87,1.11,1.15,'#672b26');
      K.box('metal',-1.16,1.16,.85,.94,1.09,1.16,'#b39962');
      for(let j=-8;j<8;j++)K.box('metal',j*.33,j*.33+.028,-.16,.89,2.63,2.66,'#22272a');
      for(const y of [.14,.82])K.box('metal',-2.66,2.66,y,y+.052,2.61,2.67,'#393934');
    });
    const profile=[[0,1.04]];
    for(let j=0;j<=12;j++)profile.push([2.32*(1-j/12)+.04,1.1+j*.727]);
    K.lathe('leaf',profile,0,0,0,'#10241d',19);
    const g=new T.ConeGeometry(1,1,5),m=new T.Matrix4();
    for(let j=0;j<3150;j++){
      const h=rand()**1.36,a=rand()*6.283,r=firRadius(h,a)-.16*(1-h),w=(1-h)*.22+.065;
      m.makeRotationY(-a).multiply(new T.Matrix4().makeRotationZ(-1.27-rand()*.85));
      m.scale(new T.Vector3(w,w*3.2,w)).setPosition(Math.cos(a)*r,1.21+h*8.6,Math.sin(a)*r);
      K.add(g,'leaf',['#163123','#234434','#11291d','#29422b'][j%4],m);
    }
    K.sphere('basic',.17,0,10,0,HDR('#ffe3a0',10),10);
  });
}
