// What the hands feel: gamepad rumble, and a short buzz on phones for a real knock. OWNER: juice
const {min,max,abs}=Math,clamp=(x,a=0,b=1)=>max(a,min(x,b));
export function makeRumble(coarse){
 let strong=0,weak=0,wait=0,used=9,buzz=0,rest=0;const no=()=>{};
 const pad=()=>{const g=globalThis.navigator?.getGamepads?.();if(g)for(let i=0;i<g.length;i++)if(g[i]?.vibrationActuator)return g[i];return null};
 return {update(s,dt){
  let hit=0;
  for(const e of s.events||[]){
   if(e.type==='hit'){const k=clamp((e.speed||0)/9);strong=max(strong,.25+.75*k);weak=max(weak,.5*k);hit=max(hit,k)}
   else if(e.type==='scrape')weak=max(weak,.45);
   else if(e.type==='kerb')strong=max(strong,.22+.4*(e.k??.5));
   else if(e.type==='land')strong=max(strong,.6);
   else if(e.type==='shift')weak=max(weak,.12+.2*(s.throttle||0));
  }
  buzz-=dt;if(coarse&&hit>.12&&buzz<=0){buzz=.4;try{navigator.vibrate?.(Math.round(20+60*hit))}catch{}}
  strong*=Math.exp(-dt*9);weak*=Math.exp(-dt*9);
  wait-=dt;used+=dt;if(wait>0)return;wait=.08;
  const g=pad();if(!g)return;
  // only for someone who is really holding the controller
  for(let i=0;i<g.axes.length;i++)if(abs(g.axes[i])>.25)used=0;for(let i=0;i<g.buttons.length;i++)if(g.buttons[i].value>.15)used=0;
  if(used>4)return;
  let slip=0,rough=0;if(s.wheels)for(const w of s.wheels){slip=max(slip,w.slip||0,w.spin||0,w.lock||0);if(w.road===false)rough+=.25}
  const go=clamp((s.speed||0)/12),a=clamp(strong+.12*rough*go),b=clamp(weak+.3*clamp(slip-.25)*go+.05*clamp((s.rpm-5200)/2300)+(s.limiter?.18:0)+.1*rough*go);
  if(a<.025&&b<.025){if(rest)return;rest=1}else rest=0;
  try{g.vibrationActuator.playEffect('dual-rumble',{startDelay:0,duration:110,strongMagnitude:a,weakMagnitude:b})?.catch?.(no)}catch{}
 }};
}
