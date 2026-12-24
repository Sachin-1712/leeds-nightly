// The Headrow half of the trailer: camera moves and a car that drives itself along the traffic lanes. OWNER: lead
// Pure numbers (no three.js), so tools/cinefind.mjs can look for moments when the road is clear.
import {PATHS,along,groundAt,heightAt} from './terrain.js';
const join=ids=>{const P=[];for(const id of ids)for(const q of PATHS[id].pts){const l=P.at(-1);if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>.05)P.push(q)}return P};
const LINES={east:join(['hE1','hE1>hE2','hE2','hE2>vN2','vN2']),bars:join(['hE1','hE1>nb','nb','nb>no'])},AL=Object.fromEntries(Object.entries(LINES).map(([k,p])=>[k,along(p)]));
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const PARK=(()=>{let b=0,d=9e9;for(let s=0;s<219;s+=.1){const q=AL.east.at(s),e=Math.hypot(q.x+105,q.n-141.3);if(e<d){d=e;b=s}}const q=AL.east.at(b);return{s:b,lat:(-105-q.x)*-q.tn+(141.3-q.n)*q.tx}})();
// smooth position and heading on a line, `lat` metres to the left
const point=(line,s,lat=0)=>{const A=AL[line];let x=0,n=0,k=0;for(let q=-3;q<=3;q++){const w=4-Math.abs(q),p=A.at(s+q*.7);x+=(p.x-p.tn*lat)*w;n+=(p.n+p.tx*lat)*w;k+=w}return[x/k,n/k]};
export function carAt(c,t){ // c = {line,s,v,a,from,lights}: starts at s with speed v, accelerating by a up to vm
 const T=Math.max(0,t-(c.from||0)),vm=c.vm||99,tm=c.a?Math.min(T,(vm-c.v)/c.a):0,v=c.v+(c.a||0)*tm,s=c.s+c.v*tm+(c.a||0)*tm*tm/2+v*(T-tm),L=x=>c.park?PARK.lat*(1-ss(1.5,15,x-PARK.s)):0;
 const f=point(c.line,s+1.225,L(s+1.225)),r=point(c.line,s-1.225,L(s-1.225)),f2=point(c.line,s+3.2,L(s+3.2)),yaw=Math.atan2(f[0]-r[0],-(f[1]-r[1])),y2=Math.atan2(f2[0]-f[0],-(f2[1]-f[1]));let st=Math.atan2(Math.sin(y2-yaw),Math.cos(y2-yaw))*1.1;
 const R=[3.99,4.89,3.17,2.15,1.56,1.18,.94],rev=g=>v*R[g]*3.39*60/(6.283*.36);let g=1;while(g<6&&rev(g)>(c.a?6200:3400))g++;
 return{x:(f[0]+r[0])/2,n:(f[1]+r[1])/2,yaw,v,a:T<=0?0:tm<T?0:c.a||0,steer:c.park&&T<=0?0:st,dist:s,lights:c.lights===undefined?true:t>c.lights,brake:c.brake&&t>c.brake?1:0,gear:g,rpm:Math.max(T>0||t>(c.start??-1)?900:0,rev(g)),ind:c.ind||0}}
// shot: d seconds, fov, T0 = moment of the street's own clock (found by tools/cinefind.mjs), car, cam(k,t,car) -> [x,y,z, lx,ly,lz]
const G=(x,n,h)=>[x,groundAt(x,n).y+h,-n],mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const mv=(a,b,c,d)=>k=>[...mix(G(...a),G(...b),k),...mix(G(...c),G(...d),k)];
// a point in the car's own frame: right, up, forward
const rel=(c,r,u,f)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw),x=c.x-k*r+s*f,z=-c.n+s*r+k*f;return[x,heightAt(c.x,c.n)-.11+u,z]};
export const SHOTS=[
 {id:'reveal',d:4.8,fov:52,T0:55,cam:mv([-39.6,107,1.7],[-41.5,120.2,3.3],[-46,132,3.2],[-92,136,4])},
 {id:'tk',d:4.2,fov:38,T0:45,park:1,cam:mv([-114,133.6,.55],[-109.5,132.8,.7],[-111,143,2.7],[-108.2,142.5,1.9])},
 {id:'lamp',d:3.2,fov:30,T0:36,car:{line:'east',s:PARK.s,v:0,park:1,from:99,lights:1.15,start:.5},cam:(k,t,c)=>[...rel(c,1.9-.25*k,.92,3.75-.2*k),...rel(c,.55,.68,1.7)]},
 {id:'away',d:3.6,fov:42,T0:53,car:{line:'east',s:PARK.s,v:0,a:3.4,vm:13,park:1,from:.7,ind:-1},cam:(k,t,c)=>{const p=carAt({line:'east',s:PARK.s,v:0,park:1,from:99},0);return[...rel(p,.9,.5,-6.1),...rel(c,0,.85,0)]}},
 {id:'chase',d:5.2,fov:58,T0:155,car:{line:'east',s:178,v:12.5},cam:(k,t,c)=>[...rel(c,-.5+k*.9,1.95-.25*k,-6.6+.5*k),...rel(c,.1,1.0,5)]},
 {id:'wheel',d:4.2,fov:50,T0:113,car:{line:'east',s:254,v:12.5},eye:1},
 {id:'pass',d:4.2,fov:34,T0:57,car:{line:'east',s:262,v:15.5},cam:(k,t,c)=>[...G(33.5,107.2,.5),...rel(c,0,.7,.3)]},
 {id:'side',d:3.8,fov:46,T0:285,car:{line:'east',s:292,v:12},cam:(k,t,c)=>[...rel(c,4.4,.75,.4+k*1.6),...rel(c,0,.72,-.1+k*.5)]},
 {id:'corner',d:4.2,fov:50,T0:318,car:{line:'east',s:352,v:7.2,ind:1},cam:(k,t,c)=>[...G(103.2,109.6,.85),...rel(c,0,.65,.4)]},
 {id:'bars',d:4.3,fov:36,T0:59,car:{line:'bars',s:236,v:7.6},cam:(k,t,c)=>[...mix(G(-21.6,170.2,.7),G(-22.2,169,.8),k),...rel(c,.4,.8,0)]},
 {id:'end',d:7.6,fov:40,T0:93,car:{line:'east',s:122,v:9.5},cam:(k,t,c)=>{const p=mix(G(-147,144.3,2.2),G(-150,144.8,8.5),ss(0,1,k)),q=rel(c,0,.9,6);return[...p,...mix(q,G(-60,128.8,5.5),ss(.1,.8,k))]}}];
