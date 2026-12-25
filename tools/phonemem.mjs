// What the page asks of a phone's memory: textures, buffers, canvases, decoded pictures.  node tools/phonemem.mjs [url] [--city]
// iOS ends a page that goes much beyond 1 GB (graphics memory counts); older phones allow far less.
import {CHROME,ANGLE} from './chrome.mjs';import p from 'puppeteer-core';import {serve} from './serve.mjs';
const own=!/^http/.test(process.argv[2]||''),s=own?await serve():null,url=own?s.url:process.argv[2];
const b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--force_high_performance_gpu','--enable-precise-memory-info']});
try{const g=await b.newPage(),bad=[];await g.setViewport({width:393,height:852,isMobile:true,hasTouch:true,deviceScaleFactor:3});g.on('pageerror',e=>bad.push(e.message));
 await g.evaluateOnNewDocument(()=>{const M=window.MEM={tex:new Map(),buf:new Map(),rb:new Map(),cv:new Set(),bmp:0,bmpPeak:0,js:0,peak:0,ab:0},P=WebGL2RenderingContext.prototype,B={};
  const bpp={0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x8051:3,0x8229:1,0x822B:2,0x8C3A:4,0x822D:2,0x822F:4,0x8230:8,0x81A6:3,0x81A5:2,0x88F0:4,0x8CAC:4,0x8815:12,0x881B:6,0x1908:4,0x1907:3};let act=0;const bound={};
  const wrap=(n,f)=>{const o=P[n];P[n]=function(...a){f.call(this,...a);return o.apply(this,a)}};
  wrap('activeTexture',u=>{act=u});wrap('bindTexture',(t,x)=>{bound[act+'.'+t]=x});const cur=t=>bound[act+'.'+(t>=0x8515&&t<=0x851A?0x8513:t)];
  const add=(x,k,v)=>{if(!x)return;let m=M.tex.get(x);if(!m)M.tex.set(x,m={});m[k]=v;tick()};
  wrap('texStorage2D',(t,l,f,w,h)=>add(cur(t),'s',(bpp[f]||4)*w*h*(l>1?4/3:1)*(t===0x8513?6:1)));wrap('texStorage3D',(t,l,f,w,h,d)=>add(cur(t),'s',(bpp[f]||4)*w*h*d*(l>1?4/3:1)));
  wrap('texImage2D',(t,l,f,...a)=>{let w,h;if(a.length>=5){w=a[0];h=a[1]}else{const i=a[2];w=i?.width||0;h=i?.height||0}add(cur(t),t+'.'+l,(bpp[f]||4)*w*h)});wrap('texImage3D',(t,l,f,w,h,d)=>add(cur(t),t+'.'+l,(bpp[f]||4)*w*h*d));
  wrap('generateMipmap',t=>{const x=cur(t),m=x&&M.tex.get(x);if(m&&!m.s)m.mip=Object.entries(m).filter(([k])=>k.endsWith('.0')).reduce((a,[,v])=>a+v,0)/3});wrap('deleteTexture',x=>M.tex.delete(x));
  const bb={};wrap('bindBuffer',(t,x)=>{bb[t]=x});wrap('bufferData',(t,d)=>{if(bb[t]||1)M.buf.set(bb[t]||t,typeof d==='number'?d:d?.byteLength||0);tick()});wrap('deleteBuffer',x=>M.buf.delete(x));
  let rb;wrap('bindRenderbuffer',(t,x)=>{rb=x});wrap('renderbufferStorage',(t,f,w,h)=>M.rb.set(rb,(bpp[f]||4)*w*h));wrap('renderbufferStorageMultisample',(t,s,f,w,h)=>M.rb.set(rb,(bpp[f]||4)*w*h*s));wrap('deleteRenderbuffer',x=>M.rb.delete(x));
  const ce=Document.prototype.createElement;Document.prototype.createElement=function(n,...a){const e=ce.call(this,n,...a);if(/^canvas$/i.test(n))M.cv.add(new WeakRef(e));return e};
  const sum=m=>{let t=0;for(const v of m.values())t+=v;return t};M.now=()=>{let t=0;for(const m of M.tex.values())for(const v of Object.values(m))t+=v;let c=0;for(const r of M.cv){const e=r.deref();if(e)c+=e.width*e.height*4;else M.cv.delete(r)}return{tex:t,buf:sum(M.buf),rb:sum(M.rb),canvas:c,js:performance.memory.usedJSHeapSize}};
  let last=0;const tick=()=>{const n=performance.now();if(n-last<30)return;last=n;const q=M.now(),t=q.tex+q.buf+q.rb+q.canvas+q.js;if(t>M.peak){M.peak=t;M.at=q}}});
 const c=await g.createCDPSession(),proc=async()=>{const{metrics}=await c.send('Performance.getMetrics');return Object.fromEntries(metrics.map(m=>[m.name,m.value]))};await c.send('Performance.enable');
 await g.goto(url);await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:180000});await new Promise(r=>setTimeout(r,5000));if(process.argv.includes('--city')){await g.evaluate(()=>LEEDS.explore.city());await new Promise(r=>setTimeout(r,6000))}
 const r=await g.evaluate(()=>{const f=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Math.round(v/1e6)])),M=MEM,L=[];const names=new Map();const vis=t=>{const p=LEEDS.R.properties.get(t);if(p?.__webglTexture)names.set(p.__webglTexture,t)};LEEDS.scene.traverse(o=>{for(const m of[].concat(o.material||[]))for(const v of Object.values(m))if(v?.isTexture)vis(v)});for(const u of Object.values(LEEDS.U))if(u.value?.isTexture)vis(u.value);
  for(const[x,m]of M.tex){const n=names.get(x),v=Object.values(m).reduce((a,b)=>a+b,0);L.push([Math.round(v/1e6),n?(n.name||(n.image?.src||'').split('/').pop()||n.constructor.name)+' '+(n.image?.width||'')+'x'+(n.image?.height||''):'?'])}L.sort((a,b)=>b[0]-a[0]);let ab=0;LEEDS.scene.traverse(o=>{if(o.geometry)for(const a of[...Object.values(o.geometry.attributes),o.geometry.index].filter(Boolean))ab+=a.array?.byteLength||a.data?.array.byteLength||0});
  return{now:f(M.now()),peak:Math.round(M.peak/1e6),at:f(M.at),arrays:Math.round(ab/1e6),tier:LEEDS.cfg.name,err:window.LEEDS_ERR,big:L.slice(0,26),n:L.length}});
 console.log(JSON.stringify({...r,big:undefined}));for(const x of r.big)console.log('  ',x[0]+' MB',x[1]);console.log('errors',bad)}finally{await b.close();s?.close()}process.exit();
