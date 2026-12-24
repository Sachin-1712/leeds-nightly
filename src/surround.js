// Distant city from OpenStreetMap footprints + lidar heights. OWNER: architecture agent
import * as T from 'three';import {Kit,groundY} from './kit.js';import {ct,city} from './tex.js';
export function buildSurround({scene,mass,std}){const o=[];
  {const[ca,ce]=city();for(const t of[ca,ce])t.repeat.set(1/13,1/14);const cm=std({map:ca,emissiveMap:ce,emissive:0xffffff,emissiveIntensity:1.1,roughness:.85},{dirt:.4}),k=new Kit(),skip=new Set([205650046,...Array.from({length:14},(_,i)=>1306030734+i)]);let j=0;
   for(const b of mass){if(skip.has(b.id))continue;const y0=b.g-42.8-1.5,y1=b.h-40.8;if(y1-y0<3)continue;const P=b.P,ar2=P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0),pp=ar2>0?P:P.slice().reverse(),c=['#fff','#d9a58c','#e8dcc8','#c3b9ad','#b98a74'][j++%5];let u=0;
     for(let i=0;i<pp.length;i++){const a=pp[i],q=pp[(i+1)%pp.length],l=Math.hypot(q[0]-a[0],q[1]-a[1]);k.quad('c',[a[0],y0,-a[1]],[q[0],y0,-q[1]],[q[0],y1,-q[1]],[a[0],y1,-a[1]],[[u,0],[u+l,0],[u+l,y1-y0],[u,y1-y0]],c);u+=l}
     const g=new T.ShapeGeometry(new T.Shape(pp.map(p=>new T.Vector2(p[0],p[1]))));k.add(g,'r','#3c3f45',new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,y1,0))}
   o.push(...k.build({c:cm,r:std({roughness:.9},{dirt:.4})},scene))}
  const end=new Kit();
  end.lit.add('light');
  // The footprint tile ends here. Build returns along the cross streets and
  // stagger the next blocks so the gap continues into a second layer of haze.
  let seed=237;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(const [x,n,dir] of [[-36,119,1],[-53,-64,-1]]){
    end.at(new T.Matrix4().makeRotationY(dir>0?0:Math.PI).setPosition(x,groundY(n),-n),()=>{
      function block(x,z,w,floors,tint){
        const h=4.8+floors*3.48,l=x-w/2,r=x+w/2,b=dir*z*.0415-.5;
        const box=(a,c,y,Y,d,D,color)=>end.box('wall',a,c,y+b,Y+b,-z+d,-z+D,color);
        box(l,r,-3,h,-15,0,tint);
        box(l-.15,r+.15,h-.52,h,-15,.24,'#6d6865');
        box(l,r,4.1,4.4,0,.29,'#443f41');
        box(l,r,3.48,4.08,.07,.23,'#242527');
        box(l,r,.1,.67,0,.24,'#3c3835');
        for(const edge of [l+.21,r-.21])box(edge-.22,edge+.22,0,h-.53,0,.26,'#605651');
        if(dir>0)box(l+.58,r-.52,h,h+1.42,-12,-.6,'#303238');
        else{
          const bays=Math.ceil(w/8),span=w/bays,rise=span*.54;
          for(let i=0;i<bays;i++){
            const mid=l+(i+.5)*span;
            const gable=new T.Shape();
            gable.moveTo(-span/2,0);gable.lineTo(span/2,0);gable.lineTo(0,rise);gable.closePath();
            end.add(new T.ShapeGeometry(gable),'wall',tint,new T.Matrix4().makeTranslation(mid,b+h,-z));
            for(const side of [-1,1]){
              const m=new T.Matrix4().makeRotationZ(-side*Math.atan2(rise,span/2)).setPosition(mid+side*span*.25,b+h+rise*.5,-z);
              const length=Math.hypot(rise,span/2);
              end.at(m,()=>end.box('wall',-length/2-.18,length/2+.18,0,.21,-15,.36,'#161a21'));
              box(mid+side*.52-.3,mid+side*.52+.3,h+.32,h+1.52,0,.06,'#1c2026');
            }
          }
        }
        for(let i=l+1.2;i<r-.5;i+=2.75){
          if(rand()<.36)box(i-.34,i+.32,h,h+2.5,-4,-3,'#59403c');
          box(i-.98,i+.98,.33,3.83,0,.06,'#171c21');
          if(rand()<.72){
            const bright=.28+.13*Math.sin(i*31);
            end.box('light',i-.84,i+.84,b+.77,b+3.35,-z+.065,-z+.09,[bright,bright*.66,bright*.39]);
            for(const a of [-.76,.29])box(i+a,i+a+.4,.75,1.32+.53*Math.cos(i*5+a),.1,.14,'#312e2d');
          }
          for(const a of [-.86,0,.86])box(i+a-.037,i+a+.037,.66,3.49,.09,.18,'#1b1b1d');
          box(i-.92,i+.92,2.74,2.84,.09,.185,'#222228');
          box(i-1.35,i-1.13,.3,4.1,0,.32,'#565251');
          for(let j=0;j<floors;j++){
            const y=5.04+j*3.48;
            box(i-.76,i+.76,y,y+2.4,0,.07,'#181d26');
            if(rand()<.33){
              const v=(.16+rand()*.8)*Math.min(1,20/z);
              end.box('light',i-.59,i+.59,b+y+.09,b+y+2.22,-z+.072,-z+.09,[v,v*.65,v*.34]);
            }
            box(i-.82,i+.82,y-.14,y,.04,.22,'#80766c');
            box(i-.04,i+.04,y,y+2.3,.09,.13,tint);
            box(i-.72,i+.72,y+1.52,y+1.61,.09,.13,tint);
            if(j===floors-1)box(i-.89,i+.89,y+2.4,y+2.61,0,.27,'#827872');
          }
        }
      }
      block(-18,14,26,dir>0?4:3,'#745048');block(17,17,23,3,dir>0?'#776e62':'#865f46');
      block(-6,39,21,dir>0?6:3,'#624535');block(10,47,15,dir>0?8:3,'#47444a');
      block(dir>0?1:-8,65,dir>0?17:26,dir>0?13:3,'#41464b');
      for(const side of [-1,1]){
        const u=side*5.82;
        end.lathe('wall',[[.074,-.5],[.059,3.5]],u,0,0,'#191d22',8);
        end.box('wall',u-.21,u+.21,2.6,3.76,-.15,.13,'#11141a');
        for(let j=0;j<3;j++)end.sphere('light',.123,u,3.54-.36*j,.16,j===(side>0?0:2)?side>0?[14,.13,.04]:[.09,6,3]:[.015,.014,.013],8);
        for(const h of [0,1.46])end.sphere('light',.118,side*8.8+h,.76+dir*.32,-7,[13,10,6],9);
      }
    });
  }
  o.push(...end.build({wall:std({roughness:.76},{dirt:.55}),light:new T.MeshBasicMaterial({vertexColors:true})},scene));
  return o}
