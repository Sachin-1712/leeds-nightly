// Speedometer, moments of good driving, touch pedals, minimap. OWNER: juice
import {shared,makeFeel,NAMES} from './feel.js';import {makeRumble} from './feelpad.js';
const {min,max,hypot,PI,round,exp}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b));
const CSS=`:root{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--pb:max(30px,calc(env(safe-area-inset-bottom,0px) + 10px))}.dial{position:fixed;right:max(20px,var(--sr));width:128px;height:116px;color:var(--ink,#f3ece0);pointer-events:none;text-align:center;font-variant-numeric:tabular-nums}
.dial svg{position:absolute;inset:0;overflow:visible}.dial .rd{position:relative;padding-top:20px;line-height:1}.dial b{display:inline-block;color:var(--warm,#ffc877);will-change:transform}.dial .sp{font-size:38px;margin-top:4px}
.dial small{letter-spacing:.13em}.dial i{position:absolute;top:-7px;left:50%;width:46px;height:3px;margin-left:-23px;border-radius:2px;background:var(--warm,#ffc877);opacity:0}
.joy{position:fixed;right:max(22px,var(--sr));width:190px;color:var(--ink,#f3ece0);pointer-events:none;text-align:right;line-height:1.15;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #080a10,0 0 14px #080a10;opacity:0;transform:translateY(6px);transition:opacity .22s,transform .22s}
.joy.on{opacity:1;transform:none}.joy .k{font-size:15px}.joy .n{font-size:27px;color:var(--warm,#ffc877)}.joy .n s{text-decoration:none;font-size:15px;color:var(--dim,#d5cbbb);margin-left:7px}.joy .t{height:2px;margin-top:5px;background:#f3ece026}.joy .t u{display:block;height:2px;background:var(--warm,#ffc877);transform-origin:right}
.joy.lost .n{color:var(--dim,#d5cbbb)}.said{position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tb{position:fixed;height:72px;bottom:var(--pb);padding:0;touch-action:none;pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;border-radius:14px}.tb.on{background:#2a3142;border-color:var(--warm,#ffc877)}
.t-steer{left:max(4%,var(--sl));width:40%}.t-brake{right:calc(max(3%,var(--sr)) + 23%);width:21%}.t-throttle{right:max(3%,var(--sr));width:21%}
.t-handbrake,.t-view,.t-horn{height:48px;bottom:calc(var(--pb) + 80px)}.t-view{left:max(4%,var(--sl));width:min(19%,104px)}.t-horn{left:calc(max(4%,var(--sl)) + min(21%,114px));width:min(19%,104px)}@media(hover:none){.tb:not(.on):hover{background:#171c27d9}}.t-handbrake{right:calc(max(3%,var(--sr)) + 23%);width:21%}
body:has(.pn:not([hidden])) :is(.dial,.joy){visibility:hidden}
@media(max-width:640px) and (orientation:portrait){.t-handbrake{right:max(3%,var(--sr));width:44%}.dial.touch{bottom:calc(var(--pb) + 138px)!important}.joy{right:auto;left:18px;width:150px;text-align:left;bottom:calc(var(--pb) + 138px)!important}.joy .t u{transform-origin:left}}
@media(prefers-reduced-motion:reduce){.joy{transition:none;transform:none}}`;
export function instruments(ui,touch,ctx={}){
 const el=document.createElement('div'),coarse=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,base=coarse?120:28;
 const J=shared(ctx),rumble=makeRumble(coarse),KEY='briggate-drive-best';let best=0;const free=[];try{best=+localStorage.getItem(KEY)||0}catch{}
 const feel=makeFeel({best,save:n=>{try{localStorage.setItem(KEY,n)}catch{}}}),F=feel.F;J.feel=feel;
 el.hidden=true;ui.append(el);
 el.innerHTML=`<style>${CSS}</style><div class="dial${coarse?' touch':''}" aria-hidden="true" style="bottom:${base}px">
 <svg viewBox="0 0 128 116"><path fill="#10141cd9" d="M19 106A60 60 0 1 1 109 106Z"/>
 <g fill="none" stroke-width="3" transform="rotate(140 64 64)"><circle cx="64" cy="64" r="54" stroke="#f3ece040" stroke-dasharray="245 340"/>
 <circle cx="64" cy="64" r="54" stroke="#ea7565" stroke-dasharray="0 220 25 340"/>
 <circle cx="64" cy="64" r="54" stroke="var(--warm,#ffc877)" stroke-width="4.5"/></g></svg><i></i>
 <div class="rd"><b></b><div class="sp"></div><small>MPH</small></div></div>
 <div class="joy" aria-hidden="true" style="bottom:${base+128}px"><div class="k"></div><div class="n"></div><div class="t"><u></u></div></div><div class="said" role="status"></div>`;
 const $=q=>el.querySelector(q),arc=$('circle:last-child'),speed=$('.sp'),gear=$('b'),light=$('i'),joy=$('.joy'),word=$('.k'),num=$('.n'),bar=$('.t u'),said=$('.said');
 if(coarse)for(const [k,title,label] of [['steer','‹　　 ›','Steer'],['brake','Brake'],['throttle','Drive'],['handbrake','Handbrake'],['view','View','Change the view'],['horn','Horn']]){
  const b=document.createElement('button'),on=new Set();el.append(b);b.textContent=title;b.className='tb t-'+k;if(label)b.setAttribute('aria-label',label);
  // a button belongs to the fingers that went down on it until they lift, wherever they slide
  const set=()=>{touch[k]=!on.size?0:k==='steer'?touch[k]||0:1;b.classList.toggle('on',!!on.size)};free.push(()=>{on.clear();set()});
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);on.add(e.pointerId);set();b.onpointermove(e)};
  b.onpointermove=e=>{if(k==='steer'&&on.has(e.pointerId)){const r=b.getBoundingClientRect();touch.steer=clamp(1-2*(e.clientX-r.left)/r.width,-1,1)}};
  // a tap shorter than a frame still counts: let go after the next frame has read it
  b.onlostpointercapture=e=>{if(on.delete(e.pointerId))requestAnimationFrame(()=>requestAnimationFrame(set))};b.oncontextmenu=e=>e.preventDefault();
 }
 let mph=-1,g0=0,dash=-1,lit=-1,red=null,time=0,stay=0,shown='',spoke=-9,scale=-1;
 const say=(k,n)=>{const c=k+'|'+n;if(c===shown)return;shown=c;word.textContent=k;num.innerHTML=n};
 const pop=(o,k)=>calm||o.animate?.([{transform:`scale(${k})`},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});
 const fmt=n=>n.toLocaleString('en-GB');
 return {feel,show(v){el.hidden=!v;feel.reset();joy.className='joy';stay=0;for(const f of free)f();for(const k in touch)touch[k]=0},remove(){el.remove()},
 update(s,dt=1/60){
  time+=dt;
  // ---- the dial. The page is only touched when something changed
  const m=round(s.mph);if(m!==mph)speed.textContent=mph=m;
  if(s.gear!==g0){gear.textContent=s.gear<0?'R':'D'+s.gear;if(g0)pop(gear,s.gear>g0?1.55:1.3);g0=s.gear}
  const d=round(245*clamp(s.rpm/8000));if(d!==dash)arc.setAttribute('stroke-dasharray',(dash=d)+' 340');
  const hot=s.rpm>6875;if(hot!==red){red=hot;arc.setAttribute('stroke',hot?'#ff8a6b':'var(--warm,#ffc877)')}
  // shift light: grows from the middle over the last thousand revs, blinks on the limiter
  let l=clamp((s.rpm-6000)/1200)*(s.throttle??s.load)>.02?clamp((s.rpm-6000)/1200):0;if(s.limiter&&!calm&&time*9%1<.45)l=.15;l=round(l*20)/20;
  if(l!==lit){lit=l;light.style.opacity=l?.35+.65*l:0;light.style.transform=`scaleX(${l})`;light.style.background=l>.95?'#ff8a6b':''}
  // ---- moments
  feel.update(s,dt,ctx.traffic?.cars?.(),ctx.people||globalThis.LEEDS?.life?.people);rumble.update(s,dt);
  if(F.event==='earn'){pop(num,1.3);stay=0}
  if(F.event==='bank'){joy.className='joy on';stay=2.1;say(F.first?'Well driven':F.record?'New best':'Best '+fmt(F.best),fmt(F.total));if(time-spoke>6){spoke=time;said.textContent=(F.record?'New best, ':'Good driving, ')+fmt(F.total)+' points'}}
  else if(F.event==='lost'){joy.className='joy on lost';stay=1.1;say('Contact','Run lost')}
  else if(F.live||F.pot){
   stay=0;if(joy.className!=='joy on')joy.className='joy on';
   if(F.live)say(NAMES.drift+' '+F.liveAngle+'°',fmt(F.pot+F.livePoints)+(F.links?`<s>×${min(6,F.links+1)}</s>`:''));
   else say(F.kind==='drift'?NAMES.drift+' '+F.angle+'°':F.kind==='air'?`${NAMES.air} ${F.angle.toFixed(1)} s`:NAMES[F.kind],fmt(F.pot)+(F.links>1?`<s>×${F.links}</s>`:''));
  }else if(stay>0)stay-=dt;else if(joy.className!=='joy')joy.className='joy';
  const q=F.live?1:F.pot?round(F.hold/F.span*100)/100:0;if(q!==scale)bar.style.transform=`scaleX(${scale=q})`;
 }};
}
export function drawMap(canvas,terrain,solids,cars,{p,yaw},target){
 const c=canvas.getContext('2d'),r=min(canvas.width,canvas.height)*.49,k=r/65;
 c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate(canvas.width/2,canvas.height/2);
 c.beginPath();c.arc(0,0,r,0,2*PI);c.clip();c.fillStyle='#10141ceb';c.fill();c.save();
 c.scale(k,k);c.rotate(yaw+PI);c.translate(-p.x,-p.z);
 const path=pts=>{c.beginPath();for(const [x,n] of pts)c.lineTo(x,-n)};
 c.fillStyle='#353b44';for(const o of solids)if(o.poly){path(o.poly);c.fill()}
 c.strokeStyle='#777c80';c.lineCap=c.lineJoin='round';
 for(const road of terrain.ROADS){path(road.pts);c.lineWidth=road.w;c.stroke()}
 c.fillStyle='#efe6d9';for(const a of cars){c.save();c.translate(a.x,a.z);c.rotate(-a.yaw);c.fillRect(-1,-2,2,4);c.restore()}
 if(target){const x=target.x-p.x,z=target.z-p.z,s=min(1,59/hypot(x,z));c.beginPath();c.arc(p.x+s*x,p.z+s*z,3.7,0,2*PI);c.fillStyle='#89cfc3';c.fill()}
 c.restore();c.scale(r/80,r/80);pathArrow(c);c.restore();
}
function pathArrow(c){c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(0,4);c.lineTo(-6,7);c.closePath();c.fillStyle='#ffc877';c.fill();c.lineWidth=1.5;c.strokeStyle='#10141c';c.stroke()}
