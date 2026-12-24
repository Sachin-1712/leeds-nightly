// OWN=src/city/drive.js,src/city/carsound.js,tools/car/drive- sh tools/turn.sh node tools/car/drive-browser.mjs
import {CHROME,ANGLE} from '../chrome.mjs';
import {build} from 'esbuild';
import puppeteer from 'puppeteer-core';
import {execFileSync} from 'node:child_process';
import {relative} from 'node:path';
import {mkdirSync} from 'node:fs';
const bundle=await build({bundle:true,write:false,plugins:[{name:'committed-neighbours',setup(b){
 b.onLoad({filter:/[\\/](src|assets)[\\/].*\.(js|json)$/},({path})=>{
  const file=relative('.',path).replaceAll('\\','/');
  if(!file.startsWith('src/')&&!file.startsWith('assets/')||file.match(/^src\/city\/(drive|carsound)\.js$/))return;
  return {contents:execFileSync('git',['show','HEAD:./'+file],{maxBuffer:16e6}),loader:file.endsWith('json')?'json':'js'};
 });
}}],stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import * as terrain from './src/city/terrain.js';
import {loadPorsche} from './src/city/porsche.js';
import {makeDrive,beamUniforms,beamGLSL} from './src/city/drive.js';
import {makeCarSound} from './src/city/carsound.js';
Object.assign(window,{T,terrain,loadPorsche,makeDrive,beamUniforms,beamGLSL,makeCarSound});
`}});
const browser=await puppeteer.launch({executablePath:CHROME,args:[ANGLE,'--enable-gpu']});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.setViewport({width:800,height:450});
 await page.setContent('<style>body{background:#10141c;margin:0;color:#f3ece0;--warm:#ffc877;font:15px Candara,sans-serif}#map{position:fixed;left:18px;bottom:16px}</style><canvas width="144" height="144" id="map"></canvas><div id="ui"></div>');
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 console.log(await page.evaluate(async()=>{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,800/450,.06,400),R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  R.setSize(800,450);document.body.append(R.domElement);
  const car=await loadPorsche({applySH:m=>m,T,scene});
  scene.add(car.root,new T.HemisphereLight(0xe4ebff,0x566477,2));
  car.root.position.set(-90,0,-137);car.root.rotation.y=1.397;
  const plane=new T.Mesh(new T.PlaneGeometry(300,300),new T.ShaderMaterial({uniforms:beamUniforms,
  vertexShader:'varying vec3 pt;void main(){pt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}',
  fragmentShader:beamGLSL+' varying vec3 pt;void main(){gl_FragColor=vec4(vec3(.16,.17,.19)+carBeam(pt,vec3(0.,1.,0.)),1.);}'}));
  plane.rotation.x=-Math.PI/2;scene.add(plane);
  const d=makeDrive({T,scene,cam,terrain,car,ui:document.querySelector('#ui'),solids:[]});d.enter();
  for(let i=0;i<120;i++){d.update(i/60,1/60,{throttle:.6});d.camera(1/60)}
  plane.position.copy(car.root.position);d.minimap(document.querySelector('#map'),new T.Vector3(-32,0,-123));
  for(let i=0;i<4;i++){d.camera(1/60);R.render(scene,cam);if(!cam.matrixWorld.elements.every(Number.isFinite))throw Error('camera');d.nextView()}
  d.camera(1/60);R.render(scene,cam);
  const a=new OfflineAudioContext(1,48000*10,48000),sound=makeCarSound(a.destination);
  sound.door(true,0);
  for(let i=0;i<540;i++){
   const t=i/60;
   sound.update({rpm:t<1?850:850+(t-1)%2*3310,speed:t*4,gear:1+Math.floor(t/2),load:t<1||t>7?0:1,slip:t>6&&t<7?.8:0,impact:i===166?1:0,horn:t>4&&t<5,tick:t>2&&t<2.4},t);
  }
  sound.stop(0,9);
  const data=(await a.startRendering()).getChannelData(0);
  let peak=0,sum=0;for(const x of data){peak=Math.max(peak,Math.abs(x));sum+=x*x}
  const rms=Math.sqrt(sum/data.length);
  if(!(peak<.95&&rms>.01&&data.slice(-4800).every(x=>!x)))throw Error('audio '+peak+' '+rms);
  const mph=d.state.mph;
  // Follow a test circuit (including a contraflow leg) with a simple look-ahead test driver.
  const [head,nb,hs,,vicar]=terrain.ROADS.map(r=>r.pts);
  const pts=[...head.slice(9),...vicar.slice(3,6),...hs.slice().reverse(),...nb.slice().reverse(),...head.slice(8,10)];
  const route=terrain.along(pts),first=route.at(0);
  d.reset(new T.Vector3(first.x,0,-first.n),Math.atan2(first.tx,-first.tn));
  let travelled=0,worst=0;
  for(let i=0;i<7200&&travelled<route.len-1;i++){
   const {p,yaw,speed}=d.state;
   let best=Infinity,at=travelled;
   for(let j=0;j<25;j++){
    const point=route.at(travelled+j*.1),dist=Math.hypot(point.x-p.x,-point.n-p.z);
    if(dist<best){best=dist;at=travelled+j*.1}
   }
   travelled=at;worst=Math.max(best,worst);
   const point=route.at(at+3.8),err=Math.atan2(point.x-p.x,-point.n-p.z)-yaw;
   d.update(i/60,1/60,{throttle:speed<4?.22:0,brake:speed>4.5?.1:0,steer:Math.sin(err)*3.5});
  }
  if(travelled<route.len-1||worst>4)throw Error('route '+travelled+' max deviation '+worst);
  return {peak,rms,mph,travelled,worst,length:route.len};
 }));
 mkdirSync('shots/drive',{recursive:true});await page.screenshot({path:'shots/drive/browser.png'});
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
