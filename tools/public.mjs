import {CHROME,ANGLE} from './chrome.mjs';
import p from 'puppeteer-core';
const [,,url,out]=process.argv;
const b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--force_high_performance_gpu']});
try{for(const [name,vp] of [['desktop',{width:1600,height:900}],['phone',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2}]]){
 const c=await b.createBrowserContext(),g=await c.newPage(),bad=[];let bytes=0;await g.setViewport(vp);
 const s=await g.createCDPSession();await s.send('Network.enable');s.on('Network.loadingFinished',e=>bytes+=e.encodedDataLength);
 g.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});g.on('pageerror',e=>bad.push(e.message));
 const t=Date.now();await g.goto(url);await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:45000});
 const load=((Date.now()-t)/1000).toFixed(1);await new Promise(r=>setTimeout(r,3000));
 console.log(name,await g.evaluate('window.LEEDS_ERR||"ready, baked="+LEEDS.light.baked'),load+'s',(bytes/1e6).toFixed(1)+'MB','url',g.url(),'problems',bad);
 await g.screenshot({path:`${out}/public-${name}.jpg`,type:'jpeg',quality:85});await c.close()}}finally{await b.close()}
