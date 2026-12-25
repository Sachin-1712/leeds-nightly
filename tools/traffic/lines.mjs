// Independent stop-line detector. Read the white stripes from the actual paint mesh
// so that a change to the stop distance or to the road can never move the test.
import assert from 'node:assert/strict';
export function paintedLines(m){
 const {p}=m.paint([]),lines=[];
 for(let i=0;i<p.length;i+=18){
  const dx=p[i+3]-p[i],dn=p[i+2]-p[i+5],w=Math.hypot(p[i+15]-p[i],p[i+17]-p[i+2]);
  if(w<4||Math.abs(Math.hypot(dx,dn)-.30)>.001)continue;
  lines.push({x:(p[i]+p[i+6])/2,n:-(p[i+2]+p[i+8])/2,tx:dx/.3,tn:dn/.3});
 }
 const byLane={};
 // Pick each approach by its location and direction, skipping the outbound paint.
 for(const [lane,j,x,n,dir] of [
  ['hE1','lands',-131,144,1],['hW1','lands',-125,138,-1],
  ['hE1','briggate',-55,131,1],['hW2','briggate',-16,119,-1],
  ['hE2','vicar',96,105,1],['vN1','vicar',108,81,1],['vS2','vicar',118,117,-1]]){
  const line=lines.find(a=>Math.hypot(x-a.x,n-a.n)<2);
  assert.ok(line,'missing painted line '+j+' '+lane);
  (byLane[lane]??=[]).push({...line,j,dir});
 }
 return byLane
}
export function detector(m,lines){
 let red=0,passed=0;
 const prev=[];
 function visit(v,b,t){
  const lane=v.R.marks[v.look].id,L=lines[lane];
  if(!L)return;
  if(prev[v.i]?.trip!==v.trip)prev[v.i]={trip:v.trip};
  const old=prev[v.i];
  for(const p of L){
   const x=b.x+b.hl*b.ux,n=b.n+b.hl*b.un;
   const d=((x-p.x)*p.tx+(n-p.n)*p.tn)*p.dir;
   if(old[p.j]<0&&d>=0){
    passed++;
    const colour=m.signal(p.j,lane,t);
    if(colour==='red'||colour==='redamber'){
     if(++red<=4)console.error('Crossed on '+colour,t.toFixed(2),v.type,v.i,lane,p.j,v.v.toFixed(2));
    }
   }
   old[p.j]=d;
  }
 }
 return {visit,get red(){return red},get passed(){return passed}}
}
