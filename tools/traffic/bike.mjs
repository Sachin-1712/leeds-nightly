// courier on an electric bicycle with an insulated bag
import {PI,both,T3} from './cad.mjs';
export function bike(o,lod){const r=.345,zf=.53,zr=-.53,n=lod?10:24,m='alloyD';
 for(const[z,p]of[[zf,1],[zr,3]]){const P=[];for(let i=0;i<=n;i++){const t=i/n*2*PI;P.push([0,r+(r-.02)*Math.cos(t),z+(r-.02)*Math.sin(t)])}o.tube(P,.021,'tyre:'+p,lod?4:6);if(!lod){for(let i=0;i<14;i++){const t=i/14*2*PI;o.tube([[(i%2?.02:-.02),r,z],[0,r+(r-.04)*Math.cos(t),z+(r-.04)*Math.sin(t)]],.0018,'chrome:'+p,3)}o.at(T3(-.03,r,z),()=>o.lathe([[0,0],[.05,0],[.05,.06],[0,.06]],'black:'+p,8))}}
 const T=(a,b,q=.018,c='black')=>o.tube([a,b],q,c,lod?4:6),bb=[0,.29,-.06],st=[0,.80,-.24],hd=[0,.84,.34],ax=[0,r,zf];
 T(bb,st);T(bb,[0,.74,.36],.026);T([0,.72,-.21],[0,.80,.35]);for(const s of[1,-1]){T([s*.05,r,zr],[s*.03,bb[1],bb[2]],.011);T([s*.05,r,zr],[s*.02,.72,-.21],.010);T([s*.05,r,zf],[s*.035,.70,.38],.014)}T([0,.70,.38],[0,1.02,.29]);T([-.31,1.03,.24],[.31,1.03,.24],.014);T(st,[0,.93,-.29],.014,'chrome');o.box(-.07,.07,.92,.96,-.42,-.16,'black');
 // rider: lean forward, left foot down on the stroke
 const L=(R,c)=>o.tube(R[0],R[1],c,lod?5:8);const n2=lod?6:12,ring=(y,a,b,z)=>Array.from({length:n2},(_,i)=>{const q=-2*PI*i/n2;return[a*Math.cos(q),y+b*Math.sin(q)*.25,z+b*Math.sin(q)]});
 o.loft([ring(.95,.13,.12,-.27),ring(1.05,.165,.13,-.22),ring(1.22,.175,.13,-.10),ring(1.38,.20,.125,.0),ring(1.47,.14,.09,.05),ring(1.52,.06,.06,.08)],'paint2',{caps:false});
 both(o,s=>{o.tube([[.18,1.40,.02],[.25,1.2,.10],[.27,1.05,.24]],.05,'paint2',lod?4:7);o.at(T3(.27,1.045,.25),()=>o.lathe([[0,-.04],[.035,-.03],[.035,.03],[0,.04]],'black',6))});
 o.tube([[.09,.96,-.24],[.12,.86,.16],[.11,.62,.06],[.10,.44,-.10]],.066,'cloth',lod?4:8);o.tube([[-.09,.96,-.24],[-.13,.74,.18],[-.11,.40,.08],[-.10,.20,.04]],.066,'cloth',lod?4:8);o.box(.05,.15,.38,.46,-.14,.12,'black');o.box(-.15,-.05,.12,.20,-.02,.24,'black');
 const S=(y,z,a,b,c,m,u0=0,u1=1)=>{const k=lod?4:8,R=[];for(let j=0;j<=k;j++){const u=PI*(u0+(u1-u0)*j/k),q=Math.sin(u);R.push(Array.from({length:n2},(_,i)=>{const t=-2*PI*i/n2;return[a*q*Math.cos(t),y-b*Math.cos(u),z+c*q*Math.sin(t)]}))}o.loft(R,m,{caps:false})};S(1.62,.12,.076,.115,.094,'skBX',0,.66);S(1.655,.115,.098,.10,.125,'black',.42,1);
 // bag
 o.box(-.22,.22,1.02,1.47,-.62,-.24,'paint');o.quad([.18,1.06,-.622],[-.18,1.06,-.622],[-.18,1.42,-.622],[.18,1.42,-.622],'bag',[[0,0],[1,0],[1,1],[0,1]]);o.quad([.221,1.1,-.56],[.221,1.1,-.30],[.221,1.4,-.30],[.221,1.4,-.56].map(x=>x),'drl');
 // lights
 o.quad([-.03,.93,.42],[.03,.93,.42],[.03,.99,.42],[-.03,.99,.42],'headM');o.box(-.035,.035,.92,1.0,.36,.418,'black','f');o.quad([.028,.80,-.36],[-.028,.80,-.36],[-.028,.87,-.36],[.028,.87,-.36],'tail');o.box(-.032,.032,.79,.88,-.355,-.30,'black','b');
 return{hub:[zf,zr,r,0]}}
