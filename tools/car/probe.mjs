// node tools/car/probe.mjs "<js returning json>" : opens the district page and runs code there
import {CHROME,ANGLE} from '../chrome.mjs';
import p from 'puppeteer-core';import {serve} from '../serve.mjs';import fs from 'fs';
const b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']}),s=await serve();
try{const g=await b.newPage();const seen=new Set();g.on('console',m=>{const t=m.text().slice(0,700);if(['error','warn'].includes(m.type())&&!seen.has(t.slice(0,80))){seen.add(t.slice(0,80));console.log('['+m.type()+']',t)}});g.on('pageerror',e=>console.log('PAGEERR',e.stack?.slice(0,900)));await g.setViewport({width:1600,height:900});await g.goto(s.url+'dev.html?cap&'+(process.argv[3]||''));await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:90000});await g.evaluate(()=>LEEDS.size(1600,900,1));
const r=await g.evaluate(process.argv[2]);if(typeof r==='string'&&r.startsWith('data:')){fs.writeFileSync(process.argv[4]||'shots/car/probe.jpg',Buffer.from(r.split(',')[1],'base64'))}else console.log(JSON.stringify(r,null,1))}finally{await b.close();s.close()}
