// sh tools/turn.sh node tools/cost.mjs [high|medium|low] [weak] [view] : what each part of a frame costs. Draws the same view with one thing switched off at a time.
import {CHROME,ANGLE} from './chrome.mjs';
import p from 'puppeteer-core';import {serve} from './serve.mjs';
const [,,q='high',weak='',view='road']=process.argv,s=await serve(),b=await p.launch({executablePath:CHROME,headless:true,args:[ANGLE,'--enable-gpu','--ignore-gpu-blocklist',weak==='weak'?'--force_low_power_gpu':'--force_high_performance_gpu']});
const V={road:[-70,127.6,1.5,-10,121,1.6],pub:[-63,123,1.68,-10,130,3],chase:[-103.5,136.4,2.4,-88,131.5,.8],brig:[-46,20,1.68,-41,60,3]};
try{const g=await b.newPage();g.on('pageerror',e=>console.log('PAGEERR',e.message));await g.setViewport({width:1600,height:900});await g.goto(s.url+'?cap&city&q='+q);await g.waitForFunction('window.LEEDS?.ready||window.LEEDS_ERR',{timeout:170000});
 console.log(await g.evaluate(async(v,q)=>{const L=LEEDS,gl=L.R.getContext(),px=new Uint8Array(4),P=v[1]<100?L.GP:L.hook.P;const [w,h]=q==='low'?[1000,562]:q==='medium'?[1400,788]:[1600,900];L.size(w,h,1);L.look(P(v[0],v[1],v[2]),P(v[3],v[4],v[5]));
  const run=n=>{for(let i=0;i<4;i++)L.draw(20+i/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();let c=0;for(let i=0;i<n;i++){const a=performance.now();L.draw(20.1+i/60);c+=performance.now()-a}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return[(performance.now()-t)/n,c/n]};
  const o=[],best=()=>{let r=[1e9,0];for(let k=0;k<3;k++){const a=run(12);if(a[0]<r[0])r=a}return r},base=best(),say=(n,r)=>o.push(n.padEnd(26)+r[0].toFixed(1)+' ms  ('+(r[0]-base[0]>=0?'+':'')+(r[0]-base[0]).toFixed(1)+')  script '+r[1].toFixed(1)+'  '+L.info.render.calls+' calls '+(L.info.render.triangles/1e6).toFixed(2)+'M');say('everything '+w+'x'+h,base);
  const off=(n,a,z)=>{a();say(n,best());z()},C=L.cfg,tier=()=>L.applyTier();const re=()=>{tier();L.size(w,h,1)};
  const G0=L.hook,gr=L.post;{const e=C.every;off('mirror every frame',()=>C.every=1,()=>C.every=e);off('no mirror',()=>C.every=1e9,()=>C.every=e)}{const o=L.city.static.filter(m=>m.visible);off('no Headrow buildings',()=>o.forEach(m=>m.layers.disableAll()),()=>o.forEach(m=>{m.layers.set(/^(decal|gilt|chrome|photo|leaf|fab|floor|floorfix|gloss|mann|metal|wood)$/.test(m.name)?1:0)}))}off('no tarmac and paving',()=>L.city.ground.meshes.forEach(m=>m.layers.disableAll()),()=>L.city.ground.meshes.forEach(m=>m.layers.set(0)));off('no bloom',()=>L.post.bloom.enabled=false,()=>L.post.bloom.enabled=true);
  {const e=C.every,r=L.city.plane;const old=C.refl;off('mirror 64 px',()=>{C.refl=64;re()},()=>{C.refl=old;re()})}
  {const old=C.ssr;if(old)off('no ssr',()=>{C.ssr=0;re()},()=>{C.ssr=old;re()})}
  {const old=C.msaa;off('no msaa',()=>{C.msaa=0;re()},()=>{C.msaa=old;re()})}{const old=C.ao;if(old)off('no ao',()=>{C.ao=0;re()},()=>{C.ao=old;re()})}
  off('no people',()=>{L.life.people.forEach(a=>0);L._h=L.life.meshes.filter(m=>m.visible);L._h.forEach(m=>m.visible=false)},()=>L._h.forEach(m=>m.visible=true));
  off('no traffic',()=>L.city.traffic.root.visible=false,()=>L.city.traffic.root.visible=true);off('no car',()=>{L.scene.remove(L.city.car.root)},()=>L.scene.add(L.city.car.root));
  off('half the pixels',()=>L.size(Math.round(w*.707),Math.round(h*.707),1),()=>L.size(w,h,1));off('tiny (vertices+script)',()=>L.size(64,36,1),()=>L.size(w,h,1));return L.gpu+' '+C.name+'\n'+o.join('\n')},V[view],q))
}finally{await b.close();s.close()}
