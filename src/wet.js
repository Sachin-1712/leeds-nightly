// Wet paving: ground mesh, puddles, planar reflection. OWNER: atmosphere agent
import * as T from 'three';import {groundY,SLOPE} from './kit.js';import {patch,U,CAPS} from './materials.js';import {cfg} from './quality.js';import {SSR_GLSL} from './ssr.js';
// soft shadows of people (capsules) for anything they stand on; wrap in #if CAPS>0
export const PEOPLE=`
      uniform vec4 uCapA[CAPS*3],uCapB[CAPS*3],uCapD[CAPS];uniform int uCapN;
      // soft shadow of a capsule for light arriving from direction d, blurring with distance
      float capsule(vec3 p,vec3 d,vec4 A,vec3 b){
        vec3 ba=b-A.xyz,oa=p-A.xyz;float bb=dot(ba,ba),bd=dot(ba,d),od=dot(oa,d);
        float s=clamp((dot(oa,ba)-bd*od)/max(bb-bd*bd,1e-4),0.,1.),t=max(0.,s*bd-od),w=.025+t*.30;
        return (1.-smoothstep(A.w-w,A.w+w,length(oa+t*d-s*ba)))*A.w/(A.w+w*.45);
      }
      float people(vec3 p){float k=1.;
        for(int i=0;i<CAPS;i++){if(i>=uCapN)break;vec4 D=uCapD[i];vec3 q=p-uCapA[i*3+2].xyz;if(dot(q.xz,q.xz)>14.)continue;
          float a=capsule(p,D.xyz,uCapA[i*3],uCapB[i*3].xyz),b=capsule(p,D.xyz,uCapA[i*3+1],uCapB[i*3+1].xyz),c=capsule(p,D.xyz,uCapA[i*3+2],uCapB[i*3+2].xyz);
          k*=1.-D.w*(1.-(1.-a)*(1.-b)*(1.-c));}
        return k;}
`;
export async function makeGround({R,scene,cam,load,low}){
  const[pd,pn,height,wear]=await Promise.all([load('pavement_04_d.jpg',1),load('pavement_04_n.jpg',0),load('atmos-pavement_04.jpg',0),load('atmos-concrete_floor_worn_001.jpg',0)]);
  const gm=patch(new T.MeshStandardMaterial({map:pd,normalMap:pn,normalScale:new T.Vector2(.8,.8),roughness:.95}),{ground:1,dirt:.4}),gg=new T.PlaneGeometry(320,420,1,1);{const P=gg.attributes.position,V=gg.attributes.uv,N=gg.attributes.normal,n=new T.Vector3(0,1,SLOPE).normalize();for(let i=0;i<4;i++){const e=P.getX(i)-50,o=P.getY(i)+60;P.setXYZ(i,e,groundY(o),-o);V.setXY(i,(e*.996+o*-.09)/2.1,(o*.996+e*.09)/2.1);N.setXYZ(i,n.x,n.y,n.z)}}
  const ground=new T.Mesh(gg,gm);scene.add(ground);
  // planar reflection of the street
  const rt=new T.WebGLRenderTarget(cfg.refl,cfg.refl,{depthTexture:low?null:new T.DepthTexture(cfg.refl,cfg.refl),type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.uRef.value=rt.texture;const vc=new T.PerspectiveCamera(),nrm=new T.Vector3(0,1,SLOPE).normalize(),org=new T.Vector3(0,groundY(0),0);
  finishPaving(gm,height,wear,rt,vc,low); const P0={n:nrm.clone(),o:org.clone()},mir=plane=>{nrm.copy((plane||P0).n);org.copy((plane||P0).o);const v=org.clone().sub(cam.position);if(v.dot(nrm)>0)return;v.reflect(nrm).negate().add(org);const la=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position),t=org.clone().sub(la).reflect(nrm).negate().add(org);vc.position.copy(v);vc.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(nrm);vc.lookAt(t);vc.far=cam.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);
    U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    const pl=new T.Plane().setFromNormalAndCoplanarPoint(nrm,org).applyMatrix4(vc.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=vc.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1-.003;e[14]=cp.w;vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const cut=[],eye=cam.position;if(cfg.mfar)for(const m of mir.statics){const s=m.geometry.boundingSphere;if(m.visible&&s&&s.center.distanceTo(eye)-s.radius>cfg.mfar){m.visible=false;cut.push(m)}}const gv=ground.visible,more=mir.hide||[],mv=more.map(m=>m.visible);ground.visible=false;for(const m of more)m.visible=false;U.uRefOn.value=0;const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);R.clear();R.render(scene,vc);R.setRenderTarget(null);R.toneMapping=tm;ground.visible=gv;more.forEach((m,i)=>m.visible=mv[i]);for(const m of cut)m.visible=true;U.uRefOn.value=1};mir.statics=[]; // what stands far off is left out of the mirror
  gm.defines??={};const tier=()=>{const d={TAPS:cfg.taps,CAPS:cfg.caps?CAPS:0,SSR:cfg.ssr||0};if(cfg.ripple)d.RIPPLE=1;if(JSON.stringify(d)!==JSON.stringify(gm.defines2||{})){gm.defines2=d;for(const k of['TAPS','CAPS','RIPPLE','SSR'])delete gm.defines[k];Object.assign(gm.defines,d);gm.needsUpdate=true}if(rt.width!==cfg.refl)rt.setSize(cfg.refl,cfg.refl)};tier();
  return{mesh:ground,material:gm,render:mir,tier,mirror:{rt,vc},relief:height,wear}}
// Preserve the street mask, lightmap hook and lamp lighting in patch(). Only
// replace its placeholder albedo, tangent normals and final reflection block.
function finishPaving(gm,height,wear,rt,vc,low){
  const base=gm.onBeforeCompile;
  gm.onBeforeCompile=(s,r)=>{
    base(s,r);
    Object.assign(s.uniforms,{relief:{value:height},wear:{value:wear},clockWet:U.uTime,
      mirrorZ:{value:rt.depthTexture},mirrorInv:{value:vc.projectionMatrixInverse}});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D relief,wear,mirrorZ;
      uniform mat4 mirrorInv;
      uniform float clockWet;
      float pool,polish,iron,asphalt,film;
      ${SSR_GLSL}
      #if CAPS>0
      ${PEOPLE}
      #endif
      vec2 tilt,street;
    `).replace(/vec2 g=vec2\(vWP\.x-[\s\S]*?float w=fbm\(vWP\.xz/, `
      street=vec2(vWP.x+45.9+vWP.z*.095,-vWP.z);
      vec2 g=street;
      float x=abs(g.x);
      float grit=texture2D(wear,g*.46).r;
      float chips=texture2D(wear,g*2.7+9.).r-.45;
      // 200 x 100 mm clay blocks, half bond. Integrate the mortar
      // coverage towards a constant beyond the Nyquist limit.
      float lane=g.y+g.x*.36;
      float crossing=floor(lane/12.);
      float cut=abs(mod(lane,12.)-6.+(h21(vec2(crossing,2.))-.5)*2.1+.021*chips);
      float stripe=1.-smoothstep(.41,.45,cut);
      vec2 tile=g/vec2(.2,.1);
      tile.x+=mod(floor(tile.y),2.)*.5;
      vec2 edge=(.5-abs(fract(tile)-.5))*vec2(.2,.1);
      vec2 aa=min(fwidth(g)*.52,vec2(.08))+.0001;
      vec2 joint2=1.-smoothstep(.0007-aa,.0021+aa,edge+chips*.005);
      float fade=smoothstep(.012,.061,max(aa.x,aa.y));
      float joint=mix(max(joint2.x,joint2.y),.043,fade);
      float h=texture2D(relief,vMapUv).r;
      float pits=(grit-.45)*1.45-joint*.28;
      float grime=fbm(g*.57+7.);
      float worn=1.-smoothstep(.25,1.7,abs(x-2.5+grime));
      float marker=mix(h21(floor(tile)),.5,fade);
      vec3 clay=mix(vec3(.347,.265,.211),vec3(.44,.361,.309),marker);
      float replaced=step(.973,marker);
      clay=mix(clay,vec3(.53,.492,.43),replaced);
      vec3 buff=mix(clay,vec3(.57,.52,.435),stripe);
      diffuseColor.rgb=buff*(.76+.33*grime+.49*(grit-.45)+.22*(h-.5))*(1.-.61*joint);
      vec2 r1=abs(g-vec2(-.72,-34.3))-vec2(.31,.69);
      vec2 r2=abs(g-vec2(1.72,-28.65))-vec2(.66,.31);
      vec2 r3=abs(g-vec2(-1.41,42.2))-vec2(.27,.86);
      float cutout=min(min(max(r1.x,r1.y),max(r2.x,r2.y)),max(r3.x,r3.y))+.17*chips+.14*(grit-.45);
      asphalt=1.-smoothstep(-.012,.014,cutout);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.192,.156,.137)*(.58+grit+chips),asphalt);
      diffuseColor.rgb*=.76+.24*smoothstep(.004,.044,abs(cutout));
      // Irregular flattened gum and tar.
      vec2 cell=floor(g*3.);
      float seed=h21(cell);
      float spot=length(fract(g*3.)-.24-vec2(seed,h21(cell+9.))*.5)+.29*(grit-.45);
      float gum=(1.-smoothstep(.022,.06,spot))*step(.76,seed)*(1.-smoothstep(5.,14.,length(cameraPosition-vWP)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(seed>.946?.34:.024),gum);
      // Slot drains along both kerbs and chequered cast-iron inspection lids.
      vec2 box=vec2(x-4.12,mod(g.y+sign(g.x)*3.,12.)-6.);
      vec2 lid=g-vec2(1.12,0.);lid.y=mod(lid.y+4.,31.)-15.5;
      float radius=length(lid);
      float drain=max(abs(box.x)-.165,abs(box.y)-.275);
      float sd=min(radius-.345,drain);
      iron=1.-smoothstep(-.002,.005,sd);
      float ridge=step(.68,fract(box.y*22.))+step(.112,abs(box.x))+step(abs(box.x),.015);
      float grid=step(.7,fract((lid.x+lid.y)*26.))+step(.7,fract((lid.x-lid.y)*26.));
      float metal=radius<.35?.032+.022*grid:.008+.052*min(ridge,1.);
      if(sd>-.03)metal=.08;
      if(abs(sd+.037)<.005)metal=.006;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.87,.77)*metal,iron);
      float dirt=1.-smoothstep(-.02,.46,sd+.6*(grit-.45)+chips*.22);
      diffuseColor.rgb*=1.-dirt*vec3(.46,.53,.6)*(1.-iron);
      float water=fbm(g*vec2(.47,.78)+16.)*.64+grime*.36-mix(pits,grit-.45,asphalt)*.27+worn*.04+.055*dirt+.046*chips;
      // drying and matte, a thin film with a soft sheen, or standing water that mirrors: broad patches first, then the old fine edges
      float broad=(fbm(g*vec2(.36,.21)+31.)*.6+fbm(g*vec2(.13,.09)+5.)*.4-.5)*2.6;
      water=(water-.5)*2.4+broad+.44+.30*(1.-smoothstep(.2,1.4,abs(x-3.9)));
      pool=smoothstep(.74,.82,water)*(1.-iron);
      film=max(smoothstep(.08,.56,water),iron);
      polish=clamp(.24+.34*worn+.6*(grime-.45)+.4*iron+.34*smoothstep(.45,.72,water),0.,1.)*film;
      diffuseColor.rgb*=mix(1.05,.70,film)*(1.-.34*pool)*(1.-.16*smoothstep(.62,.73,water)*(1.-pool));
      float reliefMM=grit*.004-joint*.0016+iron*metal*.04;
      reliefMM=mix(reliefMM,grit*.007-.002,asphalt);
      mat2 deriv=mat2(dFdx(g),dFdy(g));
      tilt=clamp(vec2(dFdx(reliefMM),dFdy(reliefMM))*inverse(deriv),-.36,.36);
      tilt*=1.-smoothstep(6.,24.,length(cameraPosition-vWP));
      #if CAPS>0
      diffuseColor.rgb*=people(vWP);
      #endif
      float w=fbm(vWP.xz`)
    .replace('#include <normal_fragment_maps>',`
      vec2 bumps=texture2D(normalMap,vNormalMapUv).xy*2.-1.;
      normal=normalize(tbn*vec3((bumps*(.125-.064*asphalt)-tilt)*(1.-pool*.87),1.));
    `)
    .replace(/vec2 q=vWP\.xz;float wt=[\s\S]*?\*uRefOn;\}/,`
      vec3 V=normalize(cameraPosition-vWP);
      float cs=clamp(dot(V,normalize(vec3(0.,1.,${SLOPE}))),0.,1.);
      float F=.022+.978*pow(1.-cs,5.);
      vec4 proj=uRM*vec4(vWP,1.);
      vec2 uv=proj.xy/proj.w;
      float spread=.68;
      ${low?'':`
      vec4 hit=mirrorInv*vec4(uv*2.-1.,texture2D(mirrorZ,uv).r*2.-1.,1.);
      spread=clamp(1.-proj.w*hit.w/max(.001,-hit.z),.0,1.);
      `}
      float rough=(1.-pool)*(.93-.38*polish);
      vec2 rip=vec2(0.);
      vec2 offset=inverseTransformDirection(normal,viewMatrix).xz*rough*.31;
      #ifdef RIPPLE
      vec2 cell=floor(street*1.85);
      float tick=clockWet*.84+h21(cell)*5.;
      vec2 ring=fract(street*1.85)-.28-.44*vec2(h21(cell+floor(tick)),h21(cell+floor(tick)+3.));
      float age=fract(tick),delta=length(ring)-age*.3;
      rip=pool*ring*sin(delta*135.)*exp(-1400.*delta*delta)*(1.-age);offset+=rip*.06;
      #endif
      uv+=offset*spread;
      float lod=log2(1.+spread*rough*9.);
      vec3 reflected=vec3(0.);
      const int taps=TAPS;
      for(int i=0;i<taps;i++){
        float k=(float(i)+.5)/float(taps)*2.-1.;
        vec2 o=vec2(.001*k,.113)*k*rough*spread;
        reflected+=min(textureLod(uRef,uv+o,lod).rgb,vec3(12.))/float(taps);
      }
      #if SSR>0
      if(pool>.04&&spread<.985){vec4 q=ssr(vWP,reflect(-V,normalize(normalize(vec3(0.,1.,${SLOPE}))+vec3(rip.x,0.,rip.y)*.22)),length(cameraPosition-vWP)*spread/(1.-spread));reflected=mix(reflected,q.rgb,q.a*smoothstep(.04,.6,pool));}
      #endif
      float reflectance=mix(mix(.012+.10*F,(.055+.40*F)*(.5+polish*.75),film),.035+.965*pow(1.-cs,4.2),pool);
      outgoingLight=mix(outgoingLight,reflected,reflectance*uRefOn);}
    `);
    if(!s.fragmentShader.includes('float water=')||!s.fragmentShader.includes('float reflectance=mix'))
      throw Error('Ground shader placeholders changed in patch()');
  };
}


