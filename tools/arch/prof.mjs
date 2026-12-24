// where do the triangles and the load time go? node tools/arch/prof.mjs
import {CHROME,ANGLE} from '../chrome.mjs';
import p from 'puppeteer-core';import {serve} from '../serve.mjs';
const b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist']}),s=await serve();
try{const g=await b.newPage();await g.evaluateOnNewDocument(()=>{window.PROF={}});const c=await g.createCDPSession();await c.send('Profiler.enable');await c.send('Profiler.start');const t=Date.now();await g.goto(s.url+'?cap');await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:55000});console.log('load',Date.now()-t);
const{profile}=await c.send('Profiler.stop'),self={};const dt=profile.timeDeltas,id=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((x,i)=>{const n=id.get(x).callFrame,k=n.functionName+':'+n.lineNumber;self[k]=(self[k]||0)+dt[i]/1e3});console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,16).map(x=>x[0]+' '+x[1].toFixed(0)+'ms').join('\n'));
console.log(await g.evaluate(()=>LEEDS.static.map(m=>(m.userData.zone||'')+'/'+m.name+' '+(m.geometry.attributes.position.count/3/1000|0)+'k').join('  ')));
console.log(await g.evaluate(()=>Object.entries(PROF).sort((a,b)=>b[1]-a[1]).slice(0,45).map(x=>x[0]+' '+x[1]+'k').join('\n')))}finally{await b.close();s.close()}
