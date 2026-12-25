// The v5 trailer, filmed from the real page.
//   sh tools/turn.sh node tools/trailer/film.mjs look id[,id] [every=20]   small stills of every nth frame -> shots/v5t/<id>.jpg
//   sh tools/turn.sh node tools/trailer/film.mjs dry id [from to step]     the drive without pictures at many moments of the traffic
//   sh tools/turn.sh node tools/trailer/film.mjs film id[,id]              1920x1080 -> shots/v5t/seg/<id>.mp4 and the log the sound is made from
import {CHROME,ANGLE} from '../chrome.mjs';
import p from 'puppeteer-core';import ff from 'ffmpeg-static';import fs from 'fs';import {spawn} from 'child_process';import {build} from 'esbuild';import {serve} from '../serve.mjs';
const [,,mode,ids,a1,a2,a3]=process.argv,O='shots/v5t';for(const d of['seg','log'])fs.mkdirSync(`${O}/${d}`,{recursive:true});
const js=(await build({entryPoints:['tools/trailer/takes.js'],bundle:true,format:'iife',write:false,logLevel:'error'})).outputFiles[0].text;
const s=await serve(),b=await p.launch({executablePath:CHROME,headless:true,protocolTimeout:300000,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try{const g=await b.newPage(),big=mode==='film',W=big?1920:960,H=big?1080:540;g.on('pageerror',e=>console.log('PAGEERR',e.stack?.slice(0,600)));await g.setViewport({width:W,height:H});await g.goto(s.url+'?cap&city');await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:120000});const er=await g.evaluate('window.LEEDS_ERR');if(er)throw Error(er);
 await g.evaluate((w,h)=>LEEDS.size(w,h,1),W,H);await g.addScriptTag({content:js});const edit=await g.evaluate(()=>FILM.EDIT),HOLD=18/30;
 // one after the other; a breath of black before the title
 let t=0,black;for(const e of edit){if(e.title){black=+t.toFixed(4);t+=HOLD}e.start=+t.toFixed(4);t+=e.dur}const at=k=>edit.find(e=>e[k])?.start;fs.writeFileSync(`${O}/edit.json`,JSON.stringify({fps:30,shots:edit,dropAt:at('drop'),blackAt:black,titleAt:at('title'),total:+t.toFixed(4)},null,1));
 for(const id of ids==='all'?edit.map(e=>e.id):ids.split(',')){const dur=edit.find(e=>e.id===id)?.dur??await g.evaluate(id=>FILM.TAKES[id].d,id),n=Math.round(dur*30),t0=Date.now();
  if(mode==='dry'){for(let T=+(a1||0);T<=+(a2||a1||0);T+=+(a3||5)){const r=await g.evaluate((id,T)=>FILM.dry(id,T||undefined),id,T);console.log(JSON.stringify(a2?{...r,pts:undefined}:r))}continue}
  await g.evaluate(id=>{FILM.begin(id)},id);let f;if(big)f=spawn(ff,['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',`${O}/seg/${id}.mp4`],{stdio:['pipe','inherit','inherit']});
  const L=[],ev=+(a1||20);for(let i=0;i<n;i++){const keep=big||i%ev===0||i===n-1,d=await g.evaluate((i,k,n)=>{FILM.frame(i,n);return k&&document.querySelector('#v canvas').toDataURL('image/jpeg',1)},i,keep,big?+a1||undefined:6);if(big){if(!f.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(r=>f.stdin.once('drain',r))}else if(keep)L.push(d)}
  const log=await g.evaluate(()=>FILM.log);if(log.length)fs.writeFileSync(`${O}/log/${id}.json`,JSON.stringify({id,dt:1/30,frames:log}));
  if(big){f.stdin.end();await new Promise(r=>f.on('close',r))}else{const c=await b.newPage(),cols=3;await c.setViewport({width:1620,height:400});await c.setContent(`<body style="margin:0;display:grid;gap:2px;grid-template-columns:repeat(${cols},1fr)">`+L.map(x=>`<img style="width:100%" src="${x}">`).join(''));await c.screenshot({path:`${O}/${id}.jpg`,fullPage:true,type:'jpeg',quality:86});await c.close()}
  console.log(id,n,'frames',((Date.now()-t0)/1000).toFixed(1)+'s')}
}finally{await b.close();s.close()}
