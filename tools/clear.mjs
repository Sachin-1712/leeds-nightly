// finds, per trailer shot, crowd-time offsets that keep people out of the lens
import {CHROME,ANGLE} from './chrome.mjs';
import p from 'puppeteer-core';import {serve} from './serve.mjs';
const s=await serve(),b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try{const g=await b.newPage();await g.setViewport({width:1280,height:720});await g.goto(s.url+'?cap');await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:60000});
console.log(await g.evaluate(()=>{const L=LEEDS,C=L.C,out=[],P=L.life.people,V=L.cam.position.constructor;L.size(1280,720,1);let a=0;
for(let i=0;i<C.S.length;i++){const len=C.S[i][0],best=[];for(let off=0;off<=150;off+=1.5){let m=99,cnt=0;for(let k=0;k<=6;k++){const t=a+len*Math.min(.999,k/6);C.cine(t);L.cam.updateMatrixWorld();const f=L.cam.getWorldDirection(new V()),h=Math.cos(L.cam.fov*L.cam.aspect*.5*Math.PI/180);for(const o of P){o.locate(t+off,L.cam);const v=o.p.clone();v.y+=1.3;v.sub(L.cam.position);const d=v.length();if(v.normalize().dot(f)>h){m=Math.min(m,d);if(d<22)cnt++}}}best.push([off,+m.toFixed(1),Math.round(cnt/7)])}
const ok=best.filter(x=>x[1]>=3.4).sort((x,y)=>y[2]-x[2]||x[0]-y[0]);out.push('shot '+i+' now '+JSON.stringify(best[0])+' best '+JSON.stringify((ok.length?ok:best.sort((x,y)=>y[1]-x[1])).slice(0,4)));a+=len}return P.length+' people, '+a.toFixed(1)+' s\n'+out.join('\n')}))}finally{await b.close();s.close()}
