// How wet the ground is, 0 = drying and matte, about .45 = a thin film, 1 = standing water. The road shader (WET) and the car's tyres (wetAt)
// read the same pattern, so the puddle you see is the puddle you slide on. OWNER: lead
import {fbm} from '../noise.js';import {kerb} from './terrain.js';
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// g = metres along and across The Headrow, d = metres from the kerb (negative on the road). Water lies in long shallow dips and along the gutters.
export const WET=`
float wetField(vec2 g,float d){
 float lo=fbm(g*.11+3.),el=fbm(g*vec2(.13,.42)+21.),w=(el*.62+lo*.38-.5)*3.3+.40;
 return w+(d<0.?.36*smoothstep(-1.5,-.1,d):-.03-.5*(1.-smoothstep(.0,.35,d)));
}`;
export const wetField=(x,n,d=kerb(x,n))=>{const u=x*.985-n*.171,v=n*.985+x*.171,lo=fbm(u*.11+3,v*.11+3),el=fbm(u*.13+21,v*.42+21);
 return(el*.62+lo*.38-.5)*3.3+.40+(d<0?.36*ss(-1.5,-.1,d):-.03-.5*(1-ss(0,.35,d)))};
// what the shader makes of it: pool from .70 to .78, film from .10 to .55
export const wetAt=(x,n)=>{const w=wetField(x,n);return ss(.10,.55,w)*.45+ss(.70,.78,w)*.55};
