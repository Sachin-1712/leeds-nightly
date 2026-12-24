// Low / Medium / High picture settings, automatic choice, and a governor that keeps the frame rate up. OWNER: lead
// geometry detail and texture size (geo, tex) are fixed when the page loads; everything else changes live.
export const TIERS={
 low:   {geo:0,tex:512, avatars:10,ratio:1.25,area:1.0e6,floor:.6, msaa:2,ao:0, bloom:0,taps:3,ripple:0,refl:512, near:0, caps:0, skin:22,mid:21,every:2,aniso:4, fps:30},
 medium:{geo:1,tex:512, avatars:20,ratio:1.25,area:2.1e6,floor:.65,msaa:2,ao:12,bloom:1,taps:5,ripple:0,refl:768, near:6, caps:6, skin:28,mid:28,every:1,aniso:8, fps:40},
 high:  {geo:1,tex:1024,avatars:20,ratio:1.75,area:5.2e6,floor:.75,msaa:4,ao:24,bloom:1,taps:7,ripple:1,refl:1024,near:14,caps:14,skin:43,mid:34,every:1,aniso:12,fps:50}};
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
export const auto=!saved,start=saved||guess(gpu);
export const cfg={...TIERS[start],name:start,auto};
export const LOW=!cfg.geo;
export const choose=v=>store.set('briggate-q',v==='auto'?null:v);
export const set=n=>{const g=cfg.geo,t=cfg.tex,a=cfg.avatars;Object.assign(cfg,TIERS[n],{name:n,geo:g,tex:t,avatars:a})};
// pixel ratio for a window: never more than the tier's pixel budget, scaled by the governor
export const ratio=(w,h,s=1)=>Math.max(.45,Math.min(devicePixelRatio||1,cfg.ratio,Math.sqrt(cfg.area/(w*h)))*s);
// Governor. Feed it frame times; it answers with a new resolution scale, or 'down' when resolution alone cannot help.
export function governor(){let s=1,buf=[],good=0,hold=0;return{get scale(){return s},reset(k=1){s=k;buf=[];good=0;hold=30},tick(ms){
 if(ms>400){buf=[];return null}if(hold>0){hold--;return null}buf.push(ms);if(buf.length<45)return null;const m=buf.slice().sort((a,b)=>a-b)[27];buf=[];const want=1000/cfg.fps;
 if(m>want*1.12){good=0;const n=Math.max(cfg.floor,s*Math.max(.72,Math.sqrt(want/m)*.98));if(s-n>.02){s=n;hold=20;return{scale:s}}if(m>want*1.35)return'down';return null}
 if(m<want*.62&&s<1){if(++good>=4){good=0;s=Math.min(1,s*1.12);hold=20;return{scale:s}}}else good=0;return null}}}
