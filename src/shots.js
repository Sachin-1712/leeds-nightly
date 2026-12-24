// Trailer: separate slow camera moves with hard cuts. OWNER: lead
// each shot: [seconds, fov, posFrom, posTo, lookFrom, lookTo]
import * as T from 'three';
const OFF=[12,147,18,25.5,0,34.5,130.5,57,15,0,21,0,21];
export function makeCine({GP,AP,PP,cam}){const S=[
  [5.4,38,GP(-49.6,-40,.42),GP(-48.9,-35.5,.5),GP(-45,10,2.6),GP(-44.4,12,2.9)],      // puddle level, looking north
  [4.2,43,GP(-49.4,7.8,1.6),GP(-48.8,5.5,1.75),GP(-37.7,1.1,5.6),GP(-37.7,1.3,6.6)],          // Harvey Nichols, from north of the lamp post
  [4.2,24,GP(-47.2,14,1.5),GP(-46.9,15.2,1.52),GP(-43.6,44,1.55),GP(-43.2,45,1.6)],     // faces in the crowd, long lens
  [3.8,23,GP(-47,28.8,.2),GP(-46.5,29.4,.24),GP(-42.6,36,.75),GP(-42.2,36,.95)],       // pigeons
  [4.2,44,GP(-45.4,12,1.5),GP(-44.6,14.6,1.6),GP(-32,24,7.4),GP(-32,25.5,8.6)],        // Victoria Quarter glass
  [4.6,46,GP(-39.6,42.2,1.45),GP(-36.8,43.6,1.55),PP(0,16,0,3.6),PP(0,20,0,3.4)],      // up to County Arcade
  [4.6,44,PP(0,6.4,-.9,1.35),PP(0,10.4,-.8,1.5),PP(0,26,.4,4.4),PP(0,30,.3,4.7)],       // its nave
  [4.8,50,PP(0,20.8,-1.2,1.5),PP(0,23.4,-.9,1.6),PP(0,28,.6,8.2),PP(0,28,.4,10.6)],     // under the dome
  [4.4,62,GP(-32.1,69.6,1.6),GP(-32.4,67.6,1.62),GP(-38.2,42,8.4),GP(-38.6,41,7.4)],       // where the user's own photo was taken
  [4.2,42,PP(1,14.2,-.5,1.3),PP(1,17.6,-.4,1.42),PP(1,31,.3,3.4),PP(1,34,.2,3.6)],      // Queens Arcade
  [4.6,50,GP(-35.4,70.2,1.5),GP(-35.9,70.6,1.6),GP(-47.4,71.4,3.4),GP(-47.4,71.6,10)], // tilt up Thornton's
  [4.4,40,AP(19.5,-.35,.5),AP(24.0,-.1,.62),AP(41,0,2.7),AP(47,0,3.3)],                   // its arcade, low
  [7.0,34,GP(-37.4,101,3.4),GP(-37.9,97.5,3),GP(-43.5,45,5.6),GP(-43.6,44,5.2)]];      // down the street, title
  const D=S.reduce((a,s)=>a+s[0],0),p=new T.Vector3(),l=new T.Vector3();
  const at=t=>{let i=0,a=0;while(i<S.length-1&&t>=a+S[i][0])a+=S[i++][0];const s=S[i],k=Math.min(1,Math.max(0,(t-a)/s[0]));return{i,k,s,start:a}};
  const cine=t=>{const{k,s,i}=at(Math.min(D-1e-4,Math.max(0,t))),j=x=>Math.sin(t*x+i*2.1);p.lerpVectors(s[2],s[3],k);l.lerpVectors(s[4],s[5],k);p.x+=j(.9)*.006;p.y+=j(1.37)*.005;l.y+=j(.71)*.012;l.x+=j(.53)*.012;cam.position.copy(p);if(cam.fov!==s[1]){cam.fov=s[1];cam.updateProjectionMatrix()}cam.lookAt(l);return i};
  // each shot can start at its own moment of the crowd's movement, so nobody walks into the lens
  cine.world=t=>{const{i}=at(Math.min(D-1e-4,Math.max(0,t)));return t+(OFF[i]||0)};
  return{cine,D,at,S,OFF}}
