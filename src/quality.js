// Low / Medium / High picture settings, automatic choice, and a governor that keeps the frame rate up. OWNER: lead
// geometry detail and texture size (geo, tex) are fixed when the page loads; everything else changes live.
export const TIERS={
 low:   {geo:0,tex:512, avatars:10,ratio:1.25,area:1.0e6,floor:.6, msaa:2,ao:0, bloom:1,taps:3,ripple:0,refl:384, near:0, caps:0, skin:22,mid:21,every:1,aniso:4, ssr:0,ssrScale:.5,detail:36,mfar:48,fps:42},
 medium:{geo:1,tex:512, avatars:20,ratio:1.25,area:2.1e6,floor:.65,msaa:2,ao:12,bloom:1,taps:5,ripple:0,refl:768, near:6, caps:6, skin:28,mid:28,every:1,aniso:8, ssr:5,ssrScale:.5,detail:85,mfar:110,fps:52},
 high:  {geo:1,tex:1024,avatars:20,ratio:1.75,area:5.2e6,floor:.75,msaa:4,ao:24,bloom:1,taps:7,ripple:1,refl:1024,near:14,caps:14,skin:43,mid:34,every:1,aniso:12,ssr:9,ssrScale:1, detail:140,mfar:220,fps:58}};
const Q=typeof location==='undefined'?new URLSearchParams():new URLSearchParams(location.search),coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
export function gpuName(){try{const c=document.createElement('canvas'),g=c.getContext('webgl2',{powerPreference:'high-performance'}),e=g?.getExtension('WEBGL_debug_renderer_info'),n=g?String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)):'none';g?.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return''}}
// first guess from the graphics chip; the governor corrects it within seconds
export function guess(n,mobile=coarse,cores=globalThis.navigator?.hardwareConcurrency||8){
 if(mobile)return'low';if(/swiftshader|llvmpipe|software|basic render|none/i.test(n))return'low';
 if(/RTX|GTX (1660|1070|1080)|TITAN|Quadro RTX|RX (5[67]|6[6-9]|7[6-9]|90)\d0|Radeon Pro W|Apple M\d+ (Pro|Max|Ultra)|Arc.*[AB](580|7[57]0)/i.test(n))return'high';
 if(/Apple M\d|GTX|MX\d{3}|RX \d|Radeon.*(6[89]0M|7[68]0M|8[0-9]0M)|Arc|Iris.*Xe|Apple GPU/i.test(n))return'medium';
 if(/Intel|UHD|HD Graphics|Vega|Radeon|Mali|Adreno|PowerVR/i.test(n))return'low';
 return cores>=8?'medium':'low'}
const asked=Q.has('low')?'low':TIERS[Q.get('q')]?Q.get('q'):Q.has('cap')?'high':null,saved=asked||(TIERS[store.get('briggate-q')]?store.get('briggate-q'):null);
export const gpu=saved&&Q.has('cap')?'':gpuName();
// Phones and tablets: the page has to live within a small share of the device's memory, whatever quality is chosen, so shapes and textures stay at their
// smallest (phone.js) and the higher settings only draw more pixels
if(coarse)for(const k of['medium','high'])TIERS[k]={...TIERS.low,area:k==='high'?2.6e6:1.7e6,ratio:k==='high'?2:1.6,taps:5,refl:512,detail:50,mfar:70,skin:28,aniso:4};
export const auto=!saved,start=saved||guess(gpu);
export const cfg={...TIERS[start],name:start,auto};
export const LOW=!cfg.geo;
export const PHONE=LOW&&coarse&&!Q.has('pc');// a touch screen first and foremost; a small laptop on Low stays a computer
// Did the system close the page last time? Nothing tells a page so. Therefore a mark that says 'load' while something big is loading and 'run' afterwards; it is
// taken away on leaving, in the background and after an error, so whoever still finds one was closed by force. Closed while loading, or twice within a day while
// running (a lost graphics context counts as well, but only in plain sight: iOS takes it from pages in the background as a matter of course): start in the light
// mode, which opens on anything. It ends after three days, or by choosing a quality
const MARK='briggate-mark',HURT='briggate-hurt',DAY=864e5,LOCK='briggate-here';let busy=0,over=false,seen=-1e9,unlock=null;
const hurt=()=>{try{const h=JSON.parse(store.get(HURT))||{};return{t:Array.isArray(h.t)?h.t:[],until:+h.until||0}}catch{return{t:[],until:0}}};
const blow=heavy=>{const now=Date.now(),h=hurt();h.t=[...h.t.filter(t=>now-t<DAY&&t<=now),now];if(heavy||h.t.length>1){h.until=now+3*DAY;h.t=[]}store.set(HURT,JSON.stringify(h))};
// the lock is there for a second window that is still open: its mark is no sign of a crash
const mark=on=>{store.set(MARK,on?(busy?'load':'run'):null);if(on&&!unlock&&globalThis.navigator?.locks){let free;const p=new Promise(r=>free=r);unlock=free;navigator.locks.request(LOCK,{mode:'shared'},()=>p).catch(()=>{})}else if(!on&&unlock){unlock();unlock=null}};
if(PHONE){for(const k of['briggate-boot','briggate-lite'])store.set(k,null);const m=store.get(MARK);if(m){let open=false;try{open=(await navigator.locks.query()).held.some(l=>l.name===LOCK)}catch{}if(!open)blow(m==='load')}}
export const LITE=PHONE&&(Q.has('lite')||(u=>u>Date.now()&&u<Date.now()+4*DAY)(hurt().until));
const here=()=>{if(!over)mark(!document.hidden)};
export const risky=()=>{if(PHONE){busy++;here()}},safe=(after=10000)=>{if(PHONE)setTimeout(()=>{busy=Math.max(0,busy-1);here()},after)};
// the page has shown an error and will do no more
export const failed=()=>{if(PHONE){over=true;busy=0;mark(false)}};
export const faint=()=>{if(PHONE&&!document.hidden&&performance.now()-seen>3000)blow(busy>0)};
if(PHONE){risky();addEventListener('pagehide',()=>mark(false));addEventListener('pageshow',e=>{if(e.persisted){seen=performance.now();here()}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)seen=performance.now();here()})}
if(PHONE){for(const t of[...Object.values(TIERS),cfg])Object.assign(t,{tex:256,avatars:LITE?4:8,refl:LITE?256:t.refl});document.body?.classList.add('phone')}
export const CROWD=LITE?12:1e9;
export const choose=v=>{store.set('briggate-q',v==='auto'?null:v);store.set(HURT,null)};
export const set=n=>{const g=cfg.geo,t=cfg.tex,a=cfg.avatars;Object.assign(cfg,TIERS[n],{name:n,geo:g,tex:t,avatars:a})};
// pixel ratio for a window: never more than the tier's pixel budget, scaled by the governor
export const ratio=(w,h,s=1)=>Math.max(.45,Math.min(devicePixelRatio||1,cfg.ratio,Math.sqrt(cfg.area/(w*h)))*s);
// Governor. Feed it frame times; it answers with a new resolution scale, or 'down' when resolution alone cannot help.
// It remembers where it settled, so the next visit starts there instead of stuttering its way down.
export function governor(){let s=Math.min(1,Math.max(.5,+store.get('briggate-s:'+cfg.name)||1)),buf=[],good=0,hold=0;return{get scale(){return s},reset(k=+store.get('briggate-s:'+cfg.name)||1){s=k;buf=[];good=0;hold=30},tick(ms){
 if(ms>400){buf=[];return null}if(hold>0){hold--;return null}buf.push(ms);if(buf.length<45)return null;const m=buf.slice().sort((a,b)=>a-b)[27];buf=[];const want=1000/cfg.fps;
 if(m>want*1.12){good=0;// one decided step: every change of size costs a visible hitch
  const n=Math.max(cfg.floor,s*Math.max(.62,Math.pow(want/m,.85)*.95));if(s-n>.04){s=n;hold=24;store.set('briggate-s:'+cfg.name,s.toFixed(3));return{scale:s}}if(m>want*1.35)return'down';return null}
 if(m<want*.6&&s<1){if(++good>=8){good=0;s=Math.min(1,s*1.2);hold=24;store.set('briggate-s:'+cfg.name,s.toFixed(3));return{scale:s}}}else good=0;return null}}}
// film response and exposure of the whole page. ACES Filmic keeps lamps and neon coloured while the sky stays dark
export const TONE={map:4,exposure:1.28}; // 4 = THREE.ACESFilmicToneMapping
// lit lettering is drawn this much brighter than it was baked, so that it glows
export const NEON=1.9;
// What this graphics chip can draw into. Call once with the page's own context, before the first picture. false = no half-float pictures, so nothing can
// be shown. Otherwise the smoothing of every tier is held to what works here (0 = none)
export function probe(g){const F=g.RGBA16F,RB=g.RENDERBUFFER,FB=g.FRAMEBUFFER;if(!['EXT_color_buffer_float','EXT_color_buffer_half_float'].map(n=>g.getExtension(n)).some(Boolean))return false;
 const whole=f=>{const b=g.createFramebuffer();g.bindFramebuffer(FB,b);const free=f(),r=g.checkFramebufferStatus(FB)===g.FRAMEBUFFER_COMPLETE;g.bindFramebuffer(FB,null);g.deleteFramebuffer(b);free();return r};
 if(!whole(()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,F,4,4);g.framebufferTexture2D(FB,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.bindTexture(g.TEXTURE_2D,null);return()=>g.deleteTexture(t)}))return false;
 const can=[...(g.getInternalformatParameter(RB,F,g.SAMPLES)||[])].sort((a,b)=>a-b),top=can.at(-1)||0,smooth=n=>whole(()=>{const q=[[F,g.COLOR_ATTACHMENT0],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]].map(([f,at])=>{const r=g.createRenderbuffer();g.bindRenderbuffer(RB,r);g.renderbufferStorageMultisample(RB,n,f,4,4);g.framebufferRenderbuffer(FB,at,RB,r);return r});g.bindRenderbuffer(RB,null);return()=>q.forEach(r=>g.deleteRenderbuffer(r))}),
  // a count between two supported ones is rounded up by the driver, so ask for the wanted one first
  best=want=>[want,...can].find(n=>n>1&&n<=top&&smooth(n))||0;for(const t of[...Object.values(TIERS),cfg])t.msaa=best(t.msaa);return true}
// small things in shop windows: not drawn beyond cfg.detail metres, and on phones not in the mirror either
export const markFine=m=>{if(/^(gloss|chrome|mann|fab|leaf|photo|decal|gilt)$/.test(m.name))m.userData.fine=1;if(/^(wood|metal)$/.test(m.name))m.userData.mid=1;if(LOW&&/^(gloss|mann|metal|wood)$/.test(m.name))m.layers.set(1)};
