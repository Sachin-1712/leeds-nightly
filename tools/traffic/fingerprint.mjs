// node tools/traffic/fingerprint.mjs [write] : with nobody interfering, traffic must stay exactly what the trailer was cut to.
// Compares ten minutes of every tier, and a car parked at the kerb, with tools/traffic/fingerprint.json. `write` only when the undisturbed street is changed on purpose.
import fs from 'fs';import {load} from './load.mjs';
const F='tools/traffic/fingerprint.json',m=await load("export {makeSim} from './src/city/trafficsim.js'"),o={};
for(const tier of['high','medium','low'])for(const park of[0,1]){const S=m.makeSim({tier}),y=Math.PI/2-Math.atan(.1741);if(park){S.park({x:-105,n:141.3,ux:Math.sin(y),un:-Math.cos(y),hl:2.28,hw:.93,v:0});S.clean()}
 const L=[];for(let t=10;t<=600;t+=10){S.update(t,null);let h=0;for(const v of S.V)h+=(v.on?v.s:0)*(v.i+1)+(v.on?v.lat:0)*7;L.push(+h.toFixed(3))}o[tier+(park?' parked':'')]=L}
if(process.argv[2]==='write'){fs.writeFileSync(F,JSON.stringify(o));console.log('written')}
else{const w=JSON.parse(fs.readFileSync(F));let bad=0;for(const k in w){const i=w[k].findIndex((x,i)=>Math.abs(x-o[k][i])>.002);if(i>=0){bad++;console.log(k,'differs from second',(i+1)*10)}}console.log(bad?'FAIL':'untouched street as before: PASS');process.exitCode=bad?1:0}
