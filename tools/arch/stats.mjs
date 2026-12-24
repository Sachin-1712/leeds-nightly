// node tools/arch/stats.mjs : triangles per zone and material, atlas fill, console warnings. Honours OWN (see build.mjs)
import {CHROME,ANGLE} from '../chrome.mjs';
import p from 'puppeteer-core';import {serve} from '../serve.mjs';
const s=await serve(),b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist']});
try{const g=await b.newPage();g.on('console',m=>{if(m.type()==='warn'&&!/WebGLProgram|out of date/.test(m.text()))console.log(m.text().slice(0,300))});await g.goto(s.url+'?cap&'+(process.argv[2]||''));await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:80000});
console.log(await g.evaluate(()=>{if(window.LEEDS_ERR)return window.LEEDS_ERR;const o={};for(const m of LEEDS.static){const k=(m.userData.zone||'?')+(m.userData.arc?'/'+m.userData.arc:''),n=m.geometry.attributes.position.count/3;(o[k]??={total:0})[m.name]=n;o[k].total+=n}
 const t=LEEDS.static.find(m=>m.name==='gilt').material.map.image,d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let y=t.height-1;const row=y=>{for(let x=0;x<t.width;x+=2)if(d[(y*t.width+x)*4+3])return 1};while(y>0&&!row(y))y--;
 const gr=LEEDS.U.uGr.value.image,q=gr.getContext('2d').getImageData(0,0,gr.width,gr.height).data;let h=gr.height-1;while(h>0){let a=0;for(let x=0;x<gr.width;x+=8){const i=(h*gr.width+x)*4;a+=q[i]+q[i+1]+q[i+2]}if(a)break;h--}
 for(const k in o)o[k]=Object.fromEntries(Object.entries(o[k]).sort((a,b)=>b[1]-a[1]).slice(0,k.startsWith('pass')?14:1));return JSON.stringify({signs:`${y} of ${t.height}`,grime:`${h} of ${gr.height}`,tris:o},null,1)}))}finally{await b.close();s.close()}
