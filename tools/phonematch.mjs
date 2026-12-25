// Which baked meshes does a phone still build unchanged? Opens the page as a phone with the whole bake, and writes tools/phonebake.json for tools/phoneassets.mjs.
// Run after a new bake:   node tools/phonematch.mjs && node tools/phoneassets.mjs bake
import {CHROME,ANGLE} from './chrome.mjs';import p from 'puppeteer-core';import fs from 'fs';import {serve} from './serve.mjs';
for(const d of['bake','bake-city']){fs.rmSync(`assets/${d}-m`,{recursive:true,force:true});fs.cpSync('assets/'+d,`assets/${d}-m`,{recursive:true})}
const s=await serve(),b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--force_high_performance_gpu']});
try{const g=await b.newPage();g.on('pageerror',e=>console.log('PAGEERR',e.stack));g.on('console',m=>{if(/error|warn/.test(m.type())&&!/X3595|X4000|X4008/.test(m.text()))console.log(m.text().slice(0,1500))});await g.setViewport({width:393,height:852,isMobile:true,hasTouch:true});await g.goto(s.url+'?match&city');await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:300000});
 const m=await g.evaluate('window.LEEDS_ERR||MATCH');if(typeof m==='string')throw Error(m);fs.writeFileSync('tools/phonebake.json',JSON.stringify(m));for(const k in m)console.log(k,m[k].length,'meshes')}finally{await b.close();s.close()}process.exit()
