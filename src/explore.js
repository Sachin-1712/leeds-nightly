// Walking, map, places to find, photo mode, settings and sound. OWNER: lead
import * as T from 'three';
import {cfg,choose,set as setTier,auto as startAuto,gpu,start as startTier,TIERS,LITE} from './quality.js';
import {makeAudio} from './audio.js';
const $=i=>document.getElementById(i),mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}},ses={get:k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},set:(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,JSON.stringify(v))}catch{}}};
export function startExplore(o){
 const{G,cam,R,F,ALEN,AW,ix,Wf,Ef,groundY,GP,AP,C,size,fit,draw,gov,applyTier,passages,solids,coarse,scene}=o,life=G.life,hook=G.hook;
 const V=T.Vector3,Fi=F.clone().invert(),arcs=passages.map(p=>({...p,inv:p.F.clone().invert(),y:p.F.elements[13]})),tmp=new V();
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 // ---- where you can walk, and how high the floor is there
 const zone=p=>{const l=tmp.copy(p).applyMatrix4(Fi);if(l.z<.9&&l.z>-ALEN+1.2&&Math.abs(l.x)<AW/2-(l.z<0?.42:.15))return l.z<0?{k:'thornton',y:F.elements[13],d:-l.z}:{k:'street'};
   for(const a of arcs){l.copy(p).applyMatrix4(a.inv);if(l.z<=.6&&a.inside(l.setY(0)))return l.z<0?{k:a.key,y:a.y,d:-l.z}:{k:'street'}}
   const n=-p.z,c=hook.zone(p);if(c)return c;return n>-54&&n<108.5&&p.x>ix(Wf,n)+.75&&p.x<ix(Ef,n)-.75?{k:'street'}:null};
 const floorY=(p,z)=>z&&z.y!==undefined?z.y:groundY(-p.z);
 const still=[...solids,...life.solid];
 const bump=p=>{ // slide round posts, benches and people
   const push=(x,z,r)=>{const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d<r&&d>1e-4){p.x=x+dx/d*r;p.z=z+dz/d*r}};
   for(const s of still)if(Math.abs(s.x-p.x)<2&&Math.abs(s.z-p.z)<2)push(s.x,s.z,s.r+.24);for(const q of life.people)if(q.walk&&q.dist<2.2)push(q.p.x,q.p.z,.52);hook.bump(push,p,clock())};
 // the nearest place to stand, at most 40 m away: rings of 24 points, each 40 cm wider
 const nearest=p=>{const q=p.clone();if(!zone(q))for(let r=.4,ok=false;!ok;r+=.4){if(r>40)return null;for(let a=0;a<24&&!ok;a++){q.set(p.x+Math.cos(a*Math.PI/12)*r,p.y,p.z+Math.sin(a*Math.PI/12)*r);ok=!!zone(q)}}q.y=floorY(q,zone(q))+1.68;return q};
 // ---- places
 const P=(id,name,at,look,spot,r,text)=>({id,name,at,look,spot:spot||at,r:Math.max(r,Math.hypot(at.x-(spot||at).x,at.z-(spot||at).z)+.6),text}),S=(k,i)=>{const a=arcs.find(q=>q.key===k),s=a?.stops[i];if(!s)return null;const m=(d,u,y)=>new V(u,y,-d).applyMatrix4(a.F);return[m(s.d,s.u,s.y??1.65),m(...s.look)]};
 const cs=S('county',0),cd=S('county',1),qs=S('queens',1)||S('queens',0);
 const PL=[
  P('briggate','South end of Briggate',GP(-49.5,-40,1.68),GP(-44,10,5),null,9,'The name joins the Old English for bridge and the Old Norse for street: the road up from the river crossing. In 1207 it became the main street of the new borough, with thirty plots laid out along it.'),
  P('harvey','Harvey Nichols',GP(-46,4,1.68),GP(-36.5,8,5),GP(-39.5,6,0),7,'The first Harvey Nichols outside London. The glass front fills the gap where Frank Matcham\u2019s Empire Theatre stood until 1961.'),
  P('vq','Victoria Quarter roof',GP(-42.5,22.5,1.68),GP(-30,24.5,9),GP(-36.5,23.5,0),6,'Brian Clarke\u2019s stained glass covers 749 square metres and runs 125 metres along Queen Victoria Street.'),
  P('queens','Queens Arcade clock',GP(-44,33,1.68),GP(-52,28.6,6),GP(-49.5,29.6,0),5.5,'Opened in 1889 on the site of the Rose and Crown Yard.'),
  qs&&P('queensin','Inside Queens Arcade',qs[0],qs[1],null,5,'Longer and plainer than its neighbours. The far doors lead to Lands Lane.'),
  P('county','County Arcade entrance',GP(-39.5,41.5,1.68),GP(-32,44.5,6),GP(-35,44.4,0),5,'Built between 1898 and 1904 by Frank Matcham, better known for his theatres, in pink and buff terracotta.'),
  cd&&P('dome','County Arcade dome',cd[0],cd[1],null,6,'Marble, mosaic and glazed Burmantofts faience, made about a mile away.'),
  P('thornton','Thornton\u2019s Arcade front',GP(-38.5,69,1.68),GP(-47.4,71.8,6.5),GP(-43.5,71,0),6,'The first of the Leeds arcades, finished in 1878 for Charles Thornton.'),
  P('ivanhoe','The Ivanhoe clock',AP(46,0,1.68),AP(66,0,6.6),AP(54,0,0),9,'Made by Potts of Leeds, with figures carved by John Wormald Appleyard: Richard the Lionheart, Friar Tuck, Robin Hood and Gurth the swineherd, from Scott\u2019s Ivanhoe.'),
  P('tree','Christmas tree, The Headrow',GP(-37.5,98,1.68),GP(-36,117,5),GP(-37,103,0),9,'The top of the street. Turn round here for the longest view down Briggate.')].filter(Boolean);
 // The Headrow is a separate download; its places are measured once it is here
 const CP=[
  {id:'headrow',name:'The Headrow',en:[-60,133.4],eye:[-60,133.4,1.68],to:[-120,134,4],r:7,city:1,text:'Leeds\u2019s grand street of the 1920s and 30s. Sir Reginald Blomfield set out its brick and Portland stone look in 1924.'},
  {id:'tkmaxx',name:'TK Maxx, Broad Gate',en:[-92,139],eye:[-97,131.8,1.68],to:[-84,142,7],r:7,city:1,text:'Built as Lewis\u2019s department store, which opened on 17 September 1932.'},
  {id:'drayman',name:'The Dortmund Drayman',en:[-164,160],eye:[-158,150,1.68],to:[-165,163,2.2],r:9,city:1,text:'A bronze by Artur Schulze-Engels, given by Dortmund, Leeds\u2019s twin city, in 1980.'},
  {id:'grand',name:'New Briggate and the Grand Theatre',en:[-22,183],eye:[-28.8,168,1.68],to:[-8,205,6],r:9,city:1,text:'The Grand opened on 18 November 1878 with Much Ado About Nothing, after thirteen months of building.'}];
 const place=()=>{for(const p of CP)if(!p.at){p.at=hook.P(...p.eye);p.look=hook.P(...p.to);p.spot=hook.P(p.en[0],p.en[1],0)}};
 for(const p of CP)PL.push(p);
 const found=new Set((mem.get('briggate-found')||'').split(',').filter(k=>PL.some(p=>p.id===k)));
 // ---- state
 let mode='tour',t0=performance.now(),yaw=0,pit=0,roll=0,drag=null,stick=null,lock=false,fov0=()=>innerWidth<innerHeight?72:60,zoom=0,ex=0,frozen=null,bob=0,stride=0,panel=null,noteT=0,walked=false;
 const keys={},vel=new V(),exp0=R.toneMappingExposure,sound=makeAudio(),sens=()=>+(mem.get('briggate-look')||1);
 const sync=()=>{const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ');yaw=e.y;pit=e.x};
 const hint=s=>{const h=$('hint');h.innerHTML=s||'';h.hidden=!s};
 // Walking and driving go by where a key is (e.code, named by its letter on a QWERTY board), menus by what is printed on it. face: what is printed, as far as known
 const face={},cap=c=>`<b>${(face[c]||c).toUpperCase()}</b>`,move=()=>`<b>${[...'wasd'].map(c=>(face[c]||c).toUpperCase()).join(' ')}</b>`,menu=c=>'wasd'.includes(Object.keys(face).find(k=>face[k]===c)||'?')?cap(c):`<b>${c.toUpperCase()}</b>`;
 const walkHint=()=>coarse?'Left pad walks. Drag the picture to look around.':`Click the picture, then look with the mouse and walk with ${move()}. <b>Shift</b> hurries, ${menu('m')} opens the map, ${menu('p')} takes photos, <b>Esc</b> frees the mouse.`;
 const driveHint=()=>coarse?'Steer on the left, brake and accelerate on the right.':`${move()} drives, <b>Space</b> is the handbrake, ${cap('c')} changes the view, ${cap('g')} sounds the horn, ${cap('l')} switches the lights, ${cap('r')} puts the car back, ${menu('e')} gets out.`;
 let said='';const relabel=()=>{const h=$('hint');if(!h.hidden&&h.innerHTML===said)hint(modeHint());if(mode!=='drive')$('use').innerHTML=getIn()},modeHint=()=>said=mode==='walk'?walkHint():mode==='drive'?driveHint():'',getIn=()=>(coarse?'':menu('e'))+'Get in';
 if(!coarse)navigator.keyboard?.getLayoutMap?.().then(m=>{for(const[c,k]of m)if(/^Key[A-Z]$/.test(c))face[c[3].toLowerCase()]=k;relabel()}).catch(()=>{});
 const lens=()=>{cam.fov=mode==='photo'?zoom||fov0():fov0();cam.updateProjectionMatrix()};
 function set(m){const was=mode;if(m!=='tour'&&was==='tour'){sync();roll=0;base=cam.position.y;if(!zone(cam.position)||Math.abs(cam.position.y-1.68-floorY(cam.position,zone(cam.position)))>1.2){G.look(GP(-44,20,1.68),GP(-41,60,4));sync();base=cam.position.y}}
   mode=m;document.body.dataset.mode=m;$('bt').textContent=m==='tour'?'Walk around':'Play the trailer';$('pad').hidden=!(coarse&&m!=='tour');$('photobar').hidden=m!=='photo';$('ui').hidden=m==='photo';$('dot').hidden=!(lock&&m==='walk');
   $('driveui').hidden=m!=='drive';$('use').hidden=m!=='drive'||!coarse;$('use').innerHTML=m==='drive'?'Get out':getIn();$('pad').hidden=!(coarse&&m!=='tour'&&m!=='drive');$('bt').hidden=m==='drive';$('bp').hidden=m==='drive';
   if(m!=='photo'){frozen=null;roll=0;ex=0;R.toneMappingExposure=exp0;zoom=0}
   lens();hint(modeHint());said=$('hint').innerHTML;if(m==='tour'||m==='photo')document.exitPointerLock?.()}
 const go=(p,l)=>{const f=$('fade');f.classList.add('on');setTimeout(()=>{G.look(p,l);sync();base=p.y;vel.set(0,0,0);if(mode!=='walk'){mode='x';set('walk')}open(null);setTimeout(()=>f.classList.remove('on'),120)},calm?0:260)};
 // ---- The Headrow and the car
 let mod=null,dl={dx:0,dy:0};const toast=s=>{$('dl').hidden=!s;$('dlt').textContent=s||''};
 const city=async()=>{if(hook.city)return true;try{await hook.load((p,s)=>{$('dlb').style.width=p*100+'%';toast(s||'The Headrow is on its way')});toast('');place();buildMap();if(panel==='map')drawMap();gov.reset(gov.scale);return true}catch(e){toast('The Headrow could not be loaded. Check your connection and try again.');setTimeout(()=>toast(''),6000);return false}};
 const goP=async p=>{if(p.city){open(null);if(!await city())return}if(mode==='drive')leave(true);go(p.at,p.look)};
 const toCar=async()=>{if(mode==='tour')set('walk');open(null);if(!await city()||!hook.drive)return;const c=hook.city.car.root,s=new V(2.15,1.68,2.55).applyAxisAngle(new V(0,1,0),c.rotation.y).add(c.position);s.y=hook.P(s.x,-s.z,1.68).y;go(s,c.position.clone().add(new V(0,.8,0)))};
 const enter=()=>{const d=hook.drive;if(!d||mode!=='walk'||!d.near(cam.position))return false;snd(true);d.enter();set('drive');gov.reset(gov.scale);return true};
 const leave=force=>{const d=hook.drive;if(!d?.active)return;if(d.state.speed>.8&&!force){hint('Stop the car first.');return}const q=d.exit();if(!q){hint('There is no room to open the door here.');return}cam.position.copy(q.p);cam.position.y+=1.68;yaw=q.yaw;pit=-.08;base=cam.position.y;vel.set(0,0,0);mode='x';set('walk')};
 $('use').onclick=()=>mode==='drive'?leave():enter();
 // ---- panels
 function open(id){for(const k of['map','settings'])$(k).hidden=k!==id;panel=id;for(const[b,k]of[['bm','map'],['bs','settings']])$(b).setAttribute('aria-expanded',k===id);if(id){document.exitPointerLock?.();if(id==='map')drawMap();$(id).querySelector('button')?.focus({preventScroll:true})}}
 $('bt').onclick=()=>{if(mode==='tour')set('walk');else{t0=performance.now();set('tour')}};
 $('bm').onclick=()=>open(panel==='map'?null:'map');$('bs').onclick=()=>open(panel==='settings'?null:'settings');for(const b of document.querySelectorAll('.x'))b.onclick=()=>open(null);
 $('bp').onclick=()=>photo(true);$('hide').onclick=()=>document.body.classList.toggle('clean');
 // ---- map: north is up, drawn from the same survey lines as the street
 const E0=-246,E1=142,N0=-60,N1=236,X=e=>(e-E0)*4,Y=n=>(N1-n)*4,RD=[[11,[-236,160.1],[-191,151.9],[-155,145.7],[-43,125.9],[4,117.9],[57.8,108.6],[114,99.4]],[7,[-33.8,124.3],[-29.4,140],[-20.6,173],[-6,194.8],[6,192],[47,180.8],[74.2,172.4],[117.8,169.2]],[7,[-6,194.8],[2.7,223.5]],[10,[106,62],[114,99.4],[117.8,169.2],[122,205]]];let arrow,dots;
 function buildMap(){const pt=L=>L.map(([e,n])=>X(e)+','+Y(n)).join(' '),line=(L)=>L.filter(p=>p[1]>-61&&p[1]<123),W=line(Wf),EE=line(Ef),box=(M,w,len,k)=>{const q=(d,u)=>{const v=new V(u,0,-d).applyMatrix4(M);return X(v.x)+','+Y(-v.z)};return`<polygon class="arc" points="${q(-1,-w/2)} ${q(-1,w/2)} ${q(len,w/2)} ${q(len,-w/2)}"/>`};
   const at=p=>p.spot?[p.spot.x,-p.spot.z]:p.en,pins=PL.map((p,i)=>`<g class="pin" data-i="${i}" tabindex="0" role="button" aria-label="Go to ${p.name}"><circle cx="${X(at(p)[0])}" cy="${Y(at(p)[1])}" r="25"/><text x="${X(at(p)[0])}" y="${Y(at(p)[1])+9}">${i+1}</text></g>`).join('');
   $('mapsvg').innerHTML=`<svg viewBox="0 0 ${X(E1)} ${Y(N0)}" aria-label="Map of Briggate, north at the top"><rect width="100%" height="100%" class="blk"/>${RD.map(([w,...p])=>`<polyline class="rd" stroke-width="${w*4}" points="${p.map(q=>X(q[0])+','+Y(q[1])).join(' ')}"/>`).join('')}<text class="rn" x="${X(-150)}" y="${Y(142.8)}" transform="rotate(10 ${X(-150)} ${Y(142.8)})">THE HEADROW</text><polygon class="st" points="${pt(W)} ${pt(EE.slice().reverse())}"/>${box(F,AW,ALEN)}${arcs.map(a=>box(a.F,a.w,a.len)).join('')}<polygon class="vq" points="${X(-35.4)},${Y(19)} ${X(-34.4)},${Y(28)} ${X(12)},${Y(28.5)} ${X(12)},${Y(18.5)}"/><g id="mdots"></g><g id="mcar" hidden><rect x="-9" y="-19" width="18" height="38" rx="6"/></g>${pins}<path id="marrow" d="M0-24L15 15L0 7L-15 15Z"/></svg>`;
   $('places').innerHTML=PL.map((p,i)=>`<li><button data-i="${i}"><i>${i+1}</i><span>${p.name}</span></button></li>`).join('');
   for(const b of $('map').querySelectorAll('[data-i]')){const f=()=>goP(PL[b.dataset.i]);b.onclick=f;if(b.tagName==='g')b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}}
   arrow=$('marrow');dots=$('mdots')}
 const drawMap=()=>{const p=cam.position,d=cam.getWorldDirection(new V());if(hook.city?.car){const c=hook.city.car.root;$('mcar').toggleAttribute('hidden',mode!=='drive');$('mcar').setAttribute('transform',`translate(${X(c.position.x)} ${Y(-c.position.z)}) rotate(${180-c.rotation.y*180/Math.PI})`)}arrow.setAttribute('transform',`translate(${X(p.x)} ${Y(-p.z)}) rotate(${Math.atan2(d.x,-d.z)*180/Math.PI})`);dots.innerHTML=life.people.map(q=>`<circle cx="${X(q.p.x).toFixed(0)}" cy="${Y(-q.p.z).toFixed(0)}" r="2.6"/>`).join('');for(const b of $('map').querySelectorAll('[data-i]'))b.classList.toggle('got',found.has(PL[b.dataset.i].id));$('count').textContent=`${found.size} of ${PL.length} places found`};
 buildMap();
 const note=p=>{$('nt').textContent=p.name;$('nx').textContent=p.text;$('note').classList.add('on');noteT=performance.now()+1000*Math.max(8,p.text.length/14);if(!found.has(p.id)){found.add(p.id);mem.set('briggate-found',[...found].join());$('nc').textContent=found.size===PL.length?'You have found every place':`${found.size} of ${PL.length} found`}};
 let here=null;const discover=()=>{let b=null,bd=1e9;for(const p of PL){if(!p.spot)continue;const d=Math.hypot(cam.position.x-p.spot.x,cam.position.z-p.spot.z);if(d<p.r&&d<bd){b=p;bd=d}}if(b!==here){here=b;if(b)note(b);else noteT=Math.min(noteT,performance.now()+2500)}if(noteT&&performance.now()>noteT){noteT=0;$('note').classList.remove('on')}};
 // ---- photo mode
 // A share sheet needs a fresh tap, and a slow phone may use that up while the picture is made. Then the finished picture waits behind a button of its own
 let ready=null;const saveAs=f=>{const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5000)},share=f=>navigator.share({files:[f]}).then(()=>'Shared',e=>e.name==='AbortError'?'Not shared':'');
 function photo(v){if(v){if(mode==='tour')set('walk');open(null);zoom=fov0();mode='walk';set('photo');for(const[k,x]of[['pz',zoom],['pr',0],['pe',0]])$(k).value=x;$('pf').checked=false;$('note').classList.remove('on')}else set('walk');ready=null;$('pg').hidden=true}
 $('pz').oninput=e=>{zoom=+e.target.value;lens()};$('pr').oninput=e=>roll=e.target.value*Math.PI/180;$('pe').oninput=e=>{ex=+e.target.value;R.toneMappingExposure=exp0*2**ex};$('pf').onchange=e=>frozen=e.target.checked?clock():null;$('pd').onclick=()=>photo(false);
 $('ps').onclick=async()=>{const b=$('ps');b.disabled=true;ready=null;$('pg').hidden=true;b.textContent='Developing\u2026';await new Promise(r=>setTimeout(r,40));
   try{let f;try{const long=cfg.name==='low'?1600:cfg.name==='medium'?2560:3200,a=innerWidth/innerHeight,w=Math.round(a>1?long:long*a),h=Math.round(w/a),z=cam.fov;size(w,h,1);cam.fov=z;cam.updateProjectionMatrix();G.frame(null,cfg.name==='low'?6:14,0,null,clock());if(G.ctx.lost)throw Error('the graphics stopped');
     const bl=await new Promise((r,j)=>R.domElement.toBlob(x=>x?r(x):j(Error('the browser could not save the picture')),'image/jpeg',.94));f=new File([bl],'briggate-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.jpg',{type:'image/jpeg'});G.lastPhoto={w,h,bytes:bl.size}}finally{fit();lens();gov.reset(gov.scale)}
     if(coarse&&navigator.canShare?.({files:[f]})){ready=f;const s=await share(f);b.textContent=s||'Picture ready';$('pg').hidden=s==='Shared'}else{saveAs(f);b.textContent='Download started'}}
   catch(e){console.error(e);b.textContent='Could not save'}
   setTimeout(()=>{b.textContent='Take picture';b.disabled=false},1300)};
 $('pg').onclick=async()=>{const f=ready,g=$('pg');if(!f)return;g.disabled=true;const s=await share(f);if(!s)saveAs(f);g.textContent=s||'Download started';setTimeout(()=>{g.textContent='Share picture';g.disabled=false;if(s!=='Not shared'&&ready===f){ready=null;g.hidden=true}},1300)};
 // ---- settings
 // remember this spot for a page that is about to start again; a driver is put on foot where the car was
 const keep=()=>{const d=mode==='drive'&&hook.drive?.state;ses.set('briggate-at',{p:d?[d.p.x,d.p.y+1.68,d.p.z]:cam.position.toArray(),yaw:d?d.yaw+Math.PI:yaw,pit:d?0:pit,tour:mode==='tour'})};
 const label=()=>{const n=cfg.name[0].toUpperCase()+cfg.name.slice(1);$('qn').textContent=(LITE?'This is the light version, because the full street did not fit in the memory of this device. Choose a quality to try the full one again. ':isAuto?`Automatic is using ${n}. `:'')+`Drawing at ${R.domElement.width} \u00d7 ${R.domElement.height}.`};let isAuto=startAuto;
 for(const r of document.querySelectorAll('[name=q]')){r.checked=r.value===(isAuto?'auto':cfg.name);r.onchange=()=>{choose(r.value);isAuto=r.value==='auto';const want=isAuto?null:r.value;
   // geometry and texture detail are chosen at load, so those changes need a restart at the same spot
   if(LITE||isAuto||TIERS[want].geo!==cfg.geo||TIERS[want].tex>cfg.tex){keep();const u=new URL(location.href);u.searchParams.delete('q');u.searchParams.delete('low');location.replace(u);return}
   setTier(want);gov.reset();applyTier();label()}}
 $('sl').value=sens();$('sl').oninput=e=>mem.set('briggate-look',e.target.value);
 const snd=async v=>{const s=await sound.toggle(v);$('sn').checked=s};$('sn').onchange=e=>snd(e.target.checked);
 // ---- mouse, touch, keys, controller
 const el=R.domElement,turn=(dx,dy)=>{if(mode==='drive'){dl.dx+=dx;dl.dy+=dy;return}const z=cam.fov/60;yaw+=dx*z;pit=Math.max(-1.35,Math.min(1.45,pit+dy*z))};
 el.addEventListener('pointerdown',e=>{if(panel)open(null);document.body.classList.remove('clean');if(mode==='tour'){set('walk');return}if(e.pointerType==='mouse'&&(mode==='walk'||mode==='drive')&&!lock&&el.requestPointerLock){const p=el.requestPointerLock();p?.catch?.(()=>{})}try{el.setPointerCapture(e.pointerId)}catch{}drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
 el.addEventListener('pointermove',e=>{if(lock){turn(-e.movementX*.0021*sens(),-e.movementY*.0021*sens());return}if(!drag||drag.id!==e.pointerId)return;const k=.0042*sens();turn((e.clientX-drag.x)*k,(e.clientY-drag.y)*k);drag.x=e.clientX;drag.y=e.clientY});
 const up=()=>drag=null;el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 document.addEventListener('pointerlockchange',()=>{lock=document.pointerLockElement===el;$('dot').hidden=!(lock&&mode==='walk');document.body.classList.toggle('locked',lock)});
 el.addEventListener('wheel',e=>{if(mode!=='photo')return;e.preventDefault();zoom=Math.max(18,Math.min(80,zoom+e.deltaY*.02));$('pz').value=zoom;lens()},{passive:false});
 const codeOf=e=>e.code?/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():({Space:' ',BracketLeft:'[',BracketRight:']'})[e.code]||e.code.toLowerCase():e.key.toLowerCase(),letGo=()=>{for(const k in keys)keys[k]=0};
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/^(input)$/i.test(e.target.tagName)&&e.target.type==='range')return;const c=codeOf(e),low=e.key.toLowerCase(),k=e.code&&/^[wasd]$/.test(c)?'':/^[hmpe]$/.test(low)?low:/^[hmpe]$/.test(c)?c:low;
   if(/^[a-z]$/.test(c)&&e.code&&!e.shiftKey&&low.length===1&&(face[c]||c)!==low){face[c]=low;relabel()}
   if(k==='h'){document.body.classList.toggle('clean');return}if(k==='m'){open(panel==='map'?null:'map');return}if(k==='p'&&mode!=='drive'){photo(mode!=='photo');return}if(k==='e'&&!e.repeat){if(mode==='drive')leave();else enter();return}if(k==='escape'){if(panel)open(null);else if(mode==='photo')photo(false);return}
   if(/^(w|a|s|d|arrow.*| )$/.test(c)&&!panel&&!(c===' '&&/^(button|input)$/i.test(e.target.tagName)&&mode!=='drive')){e.preventDefault();if(mode==='tour')set('walk')}keys[c]=1;keys.shift=e.shiftKey});
 // a Mac says nothing of keys that come up while Command is down
 addEventListener('keyup',e=>{if(e.key==='Meta')letGo();keys[codeOf(e)]=0;keys.shift=e.shiftKey});addEventListener('blur',letGo);
 const pad=$('pad'),nub=$('nub');const mv=e=>{const b=pad.getBoundingClientRect();let x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1;const l=Math.max(1,Math.hypot(x,y));stick=[x/l,y/l];nub.style.transform=`translate(${stick[0]*34}px,${stick[1]*34}px)`};
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);mv(e)};pad.onpointermove=e=>{if(stick)mv(e)};pad.onpointerup=pad.onpointercancel=()=>{stick=null;nub.style.transform=''};
 let pb=[];const dz=v=>Math.abs(v)<.14?0:(v-Math.sign(v)*.14)/.86;
 const padState=dt=>{const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!g)return null;const b=g.buttons.map(x=>x.pressed),hit=i=>b[i]&&!pb[i],m=[dz(g.axes[0]||0),dz(g.axes[1]||0)],l=[dz(g.axes[2]||0),dz(g.axes[3]||0)];if(mode==='tour'&&(m[0]||m[1]||hit(0)))set('walk');turn(-l[0]*Math.abs(l[0])*2.6*dt*sens(),-l[1]*Math.abs(l[1])*2*dt*sens());if(hit(9)||hit(8))open(panel==='map'?null:'map');if(hit(2)){if(mode==='drive')leave();else enter()}if(hit(3)&&mode!=='drive')photo(mode!=='photo');if(hit(1)){if(panel)open(null);else if(mode==='photo')photo(false)}pb=b;return{g,m,run:b[7]||b[10]}};
 // ---- clock and loop
 let base=cam.position.y,ls=0,wt=20;const clock=()=>frozen??wt;
 // the checkpoints at the ends of the district
 let edgeOn=false;const edge=p=>{const n=-p.z,e=!!hook.city&&(p.x<-226||n<73&&p.x>95||n>211.5&&p.x>-40);if(e!==edgeOn){edgeOn=e;if(e)hint('The streets beyond this checkpoint are not built yet. Turn round here.');else if(/checkpoint/.test($('hint').textContent))hint('')}};
 const back=ses.get('briggate-at');ses.set('briggate-at',null);if(back&&!back.tour){const at=new V().fromArray(back.p),n=-at.z,stand=()=>{const p=nearest(at);if(!p){set('tour');return}cam.position.copy(p);yaw=back.yaw;pit=back.pit;cam.rotation.set(pit,yaw,0,"YXZ");base=p.y;mode="x";set("walk")};
   // a place on The Headrow exists only once that is loaded: until then the page is still loading
   if(n>108||at.x>-20&&n>60){set('tour');const w=$('load').classList;w.remove('gone');$('st').textContent='Going back to The Headrow';city().then(()=>stand()).finally(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>w.add('gone'))))}else stand()}else set('tour');
 let last=performance.now(),ct=0,tick=0,driveT=0;
 // a tab nobody looks at is silent; phones may keep the sound stopped until the next touch
 document.addEventListener('visibilitychange',()=>sound.rest(document.hidden));addEventListener('pointerdown',()=>sound.rest(document.hidden));
 const loop=now=>{requestAnimationFrame(loop);if(document.hidden||G.ctx.lost){last=now;return}const raw=now-last,dt=Math.max(0,Math.min(.25,raw/1000));last=now;if(frozen===null)wt+=dt;const gp=padState(Math.min(.05,dt));
   // after a long frame the car and the walker catch up in a few steps of 50 ms at most; the rest of the street only needs to know the time. late = what is still to come
   let late=0;const steps=f=>{const k=Math.max(1,Math.ceil(dt/.05-1e-9));for(let i=1;i<=k;i++){late=dt*(1-i/k);f(dt/k)}};
   if(mode==='tour'){ct=(now-t0)/1000%C.D;C.cine(ct);G.me=null;draw(C.cine.world(ct))}
   else if(mode==='drive'){const d=hook.drive,t=clock();const i=hook.input(panel?{}:{keys,gamepad:gp?.g,touch:d.touch});
     // nobody drives with the map open: the car rolls out under a light foot on the brake (which is the other pedal in reverse)
     if(panel&&d.state.speed>.5)i[d.state.gear<0?'throttle':'brake']=.22;
     steps(h=>{d.update(t-late,h,i);d.camera(h,dl,cam);dl.dx=dl.dy=0});G.me=d.state.p;if(d.state.speed>4&&!$('hint').hidden&&(driveT+=dt)>7)hint('');if(++tick%(cfg.name==='low'?6:3)===0)d.minimap($('mini'));if(tick%12===0){discover();edge(d.state.p);if(panel==='map')drawMap()}draw(t);if(sound.on&&tick%6===0)sound.update({inside:0,near:0,stride:ls,speed:0})}
   else{const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-(stick?stick[1]:0)-(gp?gp.m[1]:0),s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+(stick?stick[0]:0)+(gp?gp.m[0]:0),v=(keys.shift||gp?.run||stick&&Math.hypot(...stick)>.97?4.6:1.9)*(mode==='photo'?.6:1),w=new V(-Math.sin(yaw)*f+Math.cos(yaw)*s,0,-Math.cos(yaw)*f-Math.sin(yaw)*s);if(w.length()>1)w.normalize();w.multiplyScalar(v);
     const p=cam.position.clone(),q0=p.clone();steps(h=>{vel.lerp(w,1-Math.exp(-h*9));const q=p.clone();p.x+=vel.x*h;p.z+=vel.z*h;bump(p);if(!zone(p)){const a=q.clone();a.x=p.x;const b=q.clone();b.z=p.z;if(zone(a))p.copy(a);else if(zone(b))p.copy(b);else p.copy(zone(q)?q:nearest(q)||q)}});
     const sp=Math.hypot(p.x-q0.x,p.z-q0.z)/Math.max(dt,.001),z=zone(p),fl=floorY(p,z);bob+=sp*dt/.74;const nb=calm?0:Math.sin(bob*2*Math.PI)*.011*Math.min(1,sp/1.8);if(Math.floor(bob)!==stride)stride=Math.floor(bob);
     walked||=sp>.5;if(walked&&!$('hint').hidden&&bob>9)hint('');base+=(fl+1.68-base)*(1-Math.exp(-dt*10));p.y=base+nb;cam.position.copy(p);cam.rotation.set(pit,yaw,roll,'YXZ');G.me=p;G.at=z;
     if(mode==='walk'&&++tick%12===0){discover();edge(cam.position);const n=-cam.position.z;if(n>66&&!hook.city&&!hook.loading&&!z?.d){if(!LITE)city();else if(n>104)hint('Open the map to go on to The Headrow.')}$('use').hidden=!(hook.drive?.near(cam.position));if(panel==='map')drawMap()}draw(clock());
     if(sound.on&&tick%6===0||sound.on&&stride!==ls){ls=stride;let near=0;for(const a of life.people)if(a.dist<11)near+=1-a.dist/11;sound.update({inside:z?.d?Math.min(1,z.d/5):0,near,stride,speed:sp})}}
   if(mode==='tour'&&panel==='map'&&++tick%12===0)drawMap();
   const r=gov.tick(raw);if(r==='down'&&isAuto&&cfg.name!=='low'){setTier(cfg.name==='high'?'medium':'low');gov.reset(.9);applyTier();label()}else if(r?.scale){fit();lens();label()}};
 // turning a phone, or its address bar sliding away, sends a whole row of these; each would build every picture buffer again
 {let rt=0;const now=()=>{fit();lens();label()};addEventListener('resize',coarse?()=>{clearTimeout(rt);rt=setTimeout(now,150)}:now)}label();
 Object.assign(G,{explore:{keep,go,set,photo,open,places:PL,zone,toCar,enter,leave,city,hook,found,sound,get mode(){return mode},get yaw(){return yaw},turn,label}});
 requestAnimationFrame(loop);
}
