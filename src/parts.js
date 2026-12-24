import * as T from 'three'; import {arch,band,rnd,rr,pick,LOW} from './kit.js'; import {sign,decal,tile} from './tex.js';
export const SER='600 96px Georgia,"Times New Roman",serif',SAN='600 96px Arial,Helvetica,sans-serif',THIN='400 92px "Gill Sans","Gill Sans MT",Optima,Arial,sans-serif',BLK='900 98px "Arial Black",Arial,sans-serif';
export const HDR=(c,k)=>{const x=new T.Color(c);return[x.r*k,x.g*k,x.b*k]};
const mv=(x,y,z,ry=0)=>new T.Matrix4().makeRotationY(ry).setPosition(x,y,z),PI=Math.PI;
// ---- profiles, metres [out, up]
export const CORN=[[0,0],[.045,0],[.045,.045],[.06,.055],[.085,.075],[.1,.11],[.1,.14],[.16,.15],[.16,.29],[.18,.3],[.21,.32],[.23,.345],[.40,.35],[.40,.46],[.415,.465],[.415,.485],[.435,.5],[.465,.53],[.48,.575],[.5,.59],[.5,.625],[.02,.7]];
export const STR=[[0,0],[.03,0],[.03,.022],[.045,.03],[.06,.05],[.066,.08],[.085,.085],[.085,.125],[0,.18]];
export const HOOD=[[0,0],[.025,0],[.025,.03],[.05,.04],[.075,.07],[.09,.105],[.14,.11],[.14,.15],[.155,.16],[.17,.185],[.02,.235]];
export const URN=[[.0,0],[.2,0],[.2,.06],[.17,.075],[.1,.12],[.075,.17],[.08,.2],[.14,.27],[.2,.36],[.25,.47],[.27,.56],[.255,.63],[.25,.66],[.31,.7],[.315,.73],[.3,.75],[.12,.78],[.07,.83],[.075,.88],[.04,.93],[0,.95]];
export const BAL=[[.075,0],[.075,.055],[.05,.07],[.042,.1],[.065,.16],[.085,.24],[.08,.31],[.055,.39],[.036,.46],[.036,.49],[.052,.51],[.052,.53],[.075,.56],[.075,.62]];
// ---- sash window: putty lines, meeting rail, room behind, dressing in front of it
export function win(K,H,u,v,w,h,o={}){
  const ty=o.type||'rect',rect=ty==='rect',d=o.d??.2,t=o.t??.055,hole=arch(u,v,w,h,ty,rect?1:14,o.rise),fc=o.frame||'#d6d2c6';H.push(hole);
  const inn=arch(u,v+t,w-2*t,h-2*t,ty,rect?1:14,o.rise?o.rise-t*.5:undefined),mid=o.mid===0?0:(o.mid||.5),my=v+mid*h;
  K.extr('paint',hole,[inn],-d-.05,-d+.02,fc,.007);
  const lit=o.lit??(rnd()<.22),room=(lit?4:0)+Math.floor(rnd()*4),fr=o.dress??pick(lit?[0,2,2,4,5,6]:[0,0,2,3,3,4,4,5,5,7]),b=(lit?rr(.35,.95):rr(.7,1.4))*(o.glow??1),E=(fr+.5)/8;
  const pane=(pts,z)=>{const g=new T.ShapeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])))),U=g.attributes.uv,x0=(room%4)/4+.003,y0=(room<4?.5:0)+.004;for(let i=0;i<U.count;i++)U.setXY(i,x0+(U.getX(i)-(u-w/2))/w*.244,y0+(U.getY(i)-v)/h*.492);K.add(g,'win',lit?[b,b*.96,b*.9]:[b,b,b],new T.Matrix4().makeTranslation(0,0,z),E)};
  if(rect&&mid&&h<4){pane([[u-w/2,my],[u+w/2,my],[u+w/2,v+h],[u-w/2,v+h]],-d-.005);pane([[u-w/2,v],[u+w/2,v],[u+w/2,my],[u-w/2,my]],-d-.042)}else pane(hole,-d-.02);
  const nv=o.nv??1,sp=rect?h:h-(ty==='seg'?(o.rise||w*.16):ty==='round'?w/2:(o.rise||w*.72)*.75),bar=(a,b,c,e,z)=>{K.box('paint',a,b,c,e,z-.02,z+.016,fc,'b',.007)};
  for(let i=1;i<=nv;i++){const x=u-w/2+w*i/(nv+1),top=v+(nv===1?h:sp)-t;if(rect&&mid){bar(x-.012,x+.012,my,top,-d);bar(x-.012,x+.012,v+t,my,-d-.036)}else bar(x-.013,x+.013,v+t,top,-d)}
  if(mid){K.box('paint',u-w/2+t*.6,u+w/2-t*.6,my-.022,my+.022,-d-.03,-d+.03,fc,'b',.008);if(rect)for(const q of[-1,1])K.box('paint',u+q*(w/2-t*.8)-.018,u+q*(w/2-t*.8)+.018,my-.075,my-.02,-d-.02,-d+.018,fc,'bt',.006)}
  if(rect)K.box('paint',u-w/2+t*.5,u+w/2-t*.5,v+t*.6,v+t*.6+.055,-d-.05,-d-.012,fc,'b',.008);
  if(o.sill!==false){const m=o.sm||'stone',c=o.sc||'#cfc5b2';K.box(m,u-w/2-.09,u+w/2+.09,v-.115,v-.012,-d,.085,c,'b',.014);K.box(m,u-w/2-.05,u+w/2+.05,v-.15,v-.115,-.02,.04,c,'bt',.004)}
  if(o.spikes)spikes(K,u-w/2,u+w/2,v-.01,.04)}
export function spikes(K,a,b,v,w){if(LOW)return;for(let x=a;x<b;x+=.07)for(const s of[-1,1])K.rod('chrome',[x,v,w],[x+s*.03,v+.11,w+s*.022],.0014,'#a9adb0',3)}
// wedge-shaped bricks round an arch head, alternating colours; flat arches when type is 'rect'
export function voussoirs(K,u,v,w,h,type,t,cs,{rise,z=.012,bw=.085,m='terra',key,back='#3d352d'}={}){
  const o=band(u,v,w,h,type,t,48,rise),n=o.length/2,O=o.slice(0,n),I=o.slice(n).reverse(),at=(A,s)=>{let L=[0];for(let i=1;i<n;i++)L.push(L[i-1]+Math.hypot(A[i][0]-A[i-1][0],A[i][1]-A[i-1][1]));s*=L[n-1];let i=1;while(i<n-1&&L[i]<s)i++;const f=(s-L[i-1])/(L[i]-L[i-1]||1);return[A[i-1][0]+(A[i][0]-A[i-1][0])*f,A[i-1][1]+(A[i][1]-A[i-1][1])*f]};
  if(type==='rect')return; let len=0;for(let i=1;i<n;i++)len+=Math.hypot(O[i][0]-O[i-1][0],O[i][1]-O[i-1][1]);K.extr(m,o,0,-.03,z-.008,back,0);const N=Math.max(5,Math.round(len/bw)|1),e=.0045/len*N*.5;
  for(let i=0;i<N;i++){const a=(i+.05)/N,b=(i+.95)/N,p=[at(I,b),at(I,a),at(O,a),at(O,b)],c=cs[i%cs.length],s=rr(.86,1.08),C=HDR(c,s),k=key&&i===(N>>1)?.05:0,f=(q,Z)=>[q[0],q[1],Z],q=.006,mid=[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2],P=p.map(r=>[r[0]+(mid[0]-r[0])*q/(t*.5),r[1]+(mid[1]-r[1])*q/(bw*.5)]),Z=z+k,uv=[[0,0],[t,0],[t,bw],[0,bw]].map(r=>[r[0]+i*.37,r[1]+i*.21]);
    K.quad(m,f(P[1],Z),f(P[2],Z),f(P[3],Z),f(P[0],Z),uv,C);for(let j=0;j<4;j++){const l=(j+1)%4;K.quad(m,f(P[l],Z),f(P[j],Z),f(p[j],Z-.012-k),f(p[l],Z-.012-k),uv,C,1)}}}
export function flatArch(K,u,v,w,t,c,{z=.012,splay=.14,m='terra',bw=.078}={}){const N=Math.round(w/bw)|1;K.quad(m,[u-w/2,v,z-.008],[u+w/2,v,z-.008],[u+w/2+splay,v+t,z-.008],[u-w/2-splay,v+t,z-.008],[[0,0],[1,0],[1,1],[0,1]],'#4a4038');for(let i=0;i<N;i++){const a=u-w/2+w*(i+.05)/N,b=u-w/2+w*(i+.95)/N,k=q=>(q-u)/(w/2)*splay,C=HDR(c,rr(.84,1.1));K.quad(m,[a,v,z],[b,v,z],[b+k(b),v+t,z],[a+k(a),v+t,z],[[i*.31,0],[i*.31+bw,0],[i*.31+bw,t],[i*.31,t]],C)}}
export function balustrade(K,m,u0,u1,v,w,c){K.box(m,u0,u1,v,v+.16,w-.14,w+.14,c);K.box(m,u0,u1,v+.78,v+.86,w-.12,w+.12,c);K.box(m,u0-.02,u1+.02,v+.86,v+.95,w-.16,w+.16,c);const n=Math.floor((u1-u0)/.24);for(let i=0;i<n;i++)K.lathe(m,BAL,u0+(u1-u0)*(i+.5)/n,v+.16,w,c,6)}
const POT=[[[.13,0],[.135,.08],[.115,.12],[.105,.5],[.13,.53],[.14,.58],[.12,.61],[.085,.6],[.085,.4]],[[.15,0],[.15,.1],[.12,.14],[.1,.72],[.12,.75],[.12,.8],[.09,.8],[.09,.5]],[[.12,0],[.12,.05],[.1,.08],[.1,.34],[.125,.36],[.125,.4],[.09,.4],[.09,.2]]];
export function chimney(K,u,v,w,h,c='#fff',m='brickv'){const n=2+Math.floor(rnd()*4),W=.24*n+.12,D=.3;K.box(m,u-W,u+W,v,v+h,w-D,w+D,c,'d',.004);
  for(const[y,o,t]of[[h-.62,.035,.075],[h-.3,.035,.075],[h-.225,.07,.075],[h-.15,.1,.15]])K.box(m,u-W-o,u+W+o,v+y,v+y+t,w-D-o,w+D+o,c,'',.004);K.box('stone',u-W-.03,u+W+.03,v+h,v+h+.07,w-D-.03,w+D+.03,'#8f877a');
  for(let i=0;i<n;i++){const x=u+(i-(n-1)/2)*.46,p=pick(POT);if(rnd()<.1)continue;K.lathe('terra',p,x,v+h+.07,w,pick(['#a5573a','#b98a5c','#8a4a34','#c29a6c']),10);if(rnd()<.25)K.lathe('metal',[[.09,.0],[.09,.12],[.15,.16],[.15,.18],[0,.27]],x,v+h+.07+p[p.length-3][1],w,'#6d7072',8)}
  K.box('metal',u-W-.02,u+W+.02,v+.55,v+.75,w+D-.01,w+D+.008,'#7d8488','b');
  if(rnd()<.55){const x=u+W*.6,y=v+h;K.rod('metal',[x,y-.6,w+D+.04],[x,y+1.9,w+D+.04],.016,'#777b7e',5);const a=rr(-.5,.5);K.at(mv(x,y+1.7,w+D+.04,a),()=>{K.rod('metal',[-.7,0,0],[.6,0,0],.009,'#8b8f92',4);for(let i=0;i<9;i++)K.rod('metal',[-.62+i*.14,0,-.17+i*.012],[-.62+i*.14,0,.17-i*.012],.004,'#8b8f92',3)})}}
// ---- things screwed to walls
export function downpipe(K,u,top,bot,w=.0,c='#23272a'){const z=w+.075;K.rod('metal',[u,bot+.12,z],[u,top-.28,z],.042,c,10);for(let y=bot+.7;y<top-.4;y+=1.83){K.lathe('metal',[[.05,0],[.056,.01],[.056,.075],[.05,.085]],u,y,z,c,10);for(const q of[-1,1])K.box('metal',u+q*.075-.025,u+q*.075+.025,y+.02,y+.06,w,w+.02,c,'b',.003)}
  K.extr('metal',[[u-.07,top-.3],[u+.07,top-.3],[u+.15,top-.12],[u+.16,top],[u-.16,top],[u-.15,top-.12]],0,w+.005,w+.2,c,.008);K.box('metal',u-.175,u+.175,top,top+.03,w,w+.22,c,'b',.006);K.box('metal',u-.05,u+.05,top-.1,top-.03,w+.2,w+.212,c,'b',.004);K.tube('metal',[[u,bot+.13,z],[u,bot+.05,z+.01],[u,bot,z+.09]],.043,c,6,8);
  decal(K,'rust',u,(top-.7),.26,w+.006,'#b9a',undefined,1.1)}
export const alarm=(K,u,v,w,c='#c9b13a')=>{K.extr('gloss',[[u-.13,v],[u+.13,v],[u+.15,v+.1],[u+.09,v+.3],[u-.09,v+.3],[u-.15,v+.1]],0,w,w+.085,c,.012);K.box('gloss',u-.05,u+.05,v-.035,v,w+.01,w+.06,'#7b1512','b',.006)};
export const vent=(K,u,v,w,c='#8b5a42',s=.22)=>{K.box('terra',u-s/2,u+s/2,v,v+.15,w-.01,w+.008,c,'b',.004);for(let i=0;i<6;i++)for(let j=0;j<3;j++)K.box('basic',u-s/2+.025+i*s/6.6,u-s/2+.043+i*s/6.6,v+.022+j*.042,v+.046+j*.042,w,w+.009,[.004,.004,.004],'blrtd',0)};
export const cam=(K,u,v,w,a=.5)=>{K.box('metal',u-.05,u+.05,v,v+.12,w,w+.03,'#c8cac6','b',.006);K.rod('metal',[u,v+.06,w+.02],[u,v+.03,w+.2],.018,'#c8cac6',6);K.at(new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationX(.28)).setPosition(u,v,w+.22),()=>{K.box('metal',-.045,.045,-.045,.045,-.1,.2,'#cfd1cd','',.01);K.box('gloss',-.034,.034,-.034,.034,.2,.206,'#050608','b',0)})};
export function cable(K,pts,r=.008,c='#1d1e1f'){for(let i=0;i<pts.length-1;i++)K.rod('metal',pts[i],pts[i+1],r,c,5)}
export const lead=(K,a,b,v,d,w=0)=>K.box('metal',a,b,v,v+.012,w-.02,w+d,'#6f777c','b',.005);
// the clutter an old frontage collects. L length, G top of shops, H eaves
export function fittings(K,L,G,H,o={}){const c=o.c||'#23272a';for(const u of o.pipes||[.16])downpipe(K,u,H-1.15,-.1,0,c);if(rnd()<.8)alarm(K,rr(.2,.8)*L,G+.28,.02,pick(['#c9b13a','#d8d8d2','#25508a','#b8392c']));if(rnd()<.6)cam(K,pick([.5,L-.5]),G+.42,.0,rr(-.7,.7));
  const y=G+rr(.2,.34),x0=rr(.02,.2)*L,x1=rr(.6,.97)*L;cable(K,[[x0,y,.02],[x1,y+.015,.02],[x1,y+rr(1.2,H-G-2),.02]]);cable(K,[[x0,y+.03,.02],[x1*.8,y+.03,.02]],.006,'#6a6a66');K.box('metal',x1-.07,x1+.07,y-.06,y+.06,0,.05,'#55585a','b',.006);for(let i=0;i<3;i++)vent(K,rr(.06,.94)*L,G+rr(.4,.55),.0,o.v)}
// ---- cloth and people-shaped things
const ell=(cy,rx,rz,n,cx=0,cz=0,am=0,fr=5,ph=0)=>Array.from({length:n},(_,i)=>{const a=2*PI*i/n,f=1+am*(Math.sin(a*fr+ph)+.5*Math.sin(a*fr*1.7+ph*2.3+cy*2));return[cx+Math.cos(a)*rx*f,cy,cz-Math.sin(a)*rz*f]});
export const CLO=['#36191c','#6b5540','#17191c','#232a34','#8f887b','#2b322b','#4e4e50','#54382a','#131416','#7d766a','#38262b','#a79f8f','#2b3539'];
// Modelled figures and garments (tools/arch/figures.py, garments.py). name -> [detailed, light], each a list of six part geometries:
// 0 outer cloth, 1 trousers, 2 plaster skin, 3 shoes, 4 shirt or lining, 5 belt. Loaded before anything is built.
const FIG=await(async()=>{const r=await fetch('assets/tex/arch-fig.bin');if(!r.ok)throw Error('missing texture arch-fig.bin');const b=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(),n=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,F={};
  for(const k in J)F[k]=J[k].map(e=>{if(!e)return null;const p=new Int16Array(b,o+e.p,e.k*3),u=new Uint16Array(b,o+e.u,e.k*2),q=new Int8Array(b,o+e.q,e.k*4),I=new Uint16Array(b,o+e.i,e.g.reduce((x,y)=>x+y,0));let at=0;return e.g.map(c=>{if(!c)return null;const P=new Float32Array(c*3),N=new Float32Array(c*3),U=new Float32Array(c*2),C=new Float32Array(c*3);
    for(let i=0;i<c;i++){const v=I[at+i];for(let j=0;j<3;j++){P[i*3+j]=p[v*3+j]/1e4;N[i*3+j]=q[v*4+j]/127;C[i*3+j]=Math.pow(q[v*4+3]/127,1.35)}U[i*2]=u[v*2]/65535;U[i*2+1]=u[v*2+1]/65535}at+=c;const g=new T.BufferGeometry();for(const[n,a,k]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(n,new T.BufferAttribute(a,k));return g})});return F})();
const FM=['mann','mann','int','gloss','mann','gloss'];
export const figure=(K,name,lod,cols,mx)=>{const L=FIG[name],G=L[LOW?L.length-1:lod]||L[1]||L[0];G.forEach((g,i)=>{if(g)K.add(g,FM[i],cols[i]||'#888',mx)})};
const WOMEN=['F07b','F14a','F09a','F07a','F14b','F07c'],MEN=['M03a','M07a','M12a','M03b'];let wi=0,mi=0;export const resetFigures=()=>{wi=mi=0};
// muted cloth: outer, trousers, shirt
const LOOK=[['#8a6a45','#1d2229','#cfc7b6'],['#2c3540','#4b4a47','#b9b4a8'],['#5a2329','#17181b','#c9c0ae'],['#6e6c66','#22262c','#d2ccc0'],['#33402f','#2f2a26','#b7a98c'],['#b3a68c','#3a3d42','#8c8a84'],['#17181b','#5b5247','#a9a49a'],['#4a3a2c','#262b33','#c4b79c'],['#7b4a33','#20242a','#ddd6c8'],['#3b4a5a','#6a5f4e','#cdc8bd']];
// one garment on a hanger; local frame: hook at origin, faces +z
const GAR=['coat','blazer','shirt','dress','knit','jacket'];
export function garment(K,c,{kind,lo=0,c2='#14110f',s=1}={}){kind=kind||pick(GAR);const m=new T.Matrix4().makeScale(rnd()<.5?-s:s,s*rr(.94,1.05),s*rr(.8,1.1));m.setPosition(0,-.0,0);figure(K,'g_'+kind,lo?1:0,[c,0,0,0,c2],m);const w='#8a8d90';
  if(lo){K.rod('chrome',[0,.012,0],[0,-.095,0],.0028,w,3);return}
  K.tube('chrome',[[0,-.1,0],[0,-.03,0],[.014,-.008,0],[.018,.014,0],[0,.03,0],[-.017,.018,0]],.0021,w,14,4);for(const q of[-1,1])K.rod('wood',[0,-.088,0],[q*.17,-.128,0],.0075,'#9a7448',5)}
export function rail(K,x0,x1,y,z,{pal,lo,side=1,gap=.075,kinds}={}){pal=pal||[pick(CLO),pick(CLO),pick(CLO)];K.rod('chrome',[x0,y,z],[x1,y,z],.012,'#b5b8ba',lo?5:8);let x=x0+.08,c=pick(pal),k=0,g;const hang=y-.12;while(x<x1-.06){if(k--<=0){c=pick(pal);k=1+rnd()*5;do g=pick(kinds||GAR);while((g==='coat'||g==='dress')&&hang<1.15&&!kinds)}K.at(mv(x,y-.018,z+rr(-.012,.012),side*PI/2+rr(-.2,.2)),()=>garment(K,HDR(c,rr(.8,1.2)),{kind:g,lo}));x+=gap*rr(.75,1.4)*(g==='coat'||g==='jacket'?1.5:1);if(rnd()<.07)x+=rr(.06,.16)}}
export function stack(K,x,y,z,n,c,w=.27,d=.2){for(let i=0;i<n;i++){const h=rr(.028,.045),q=rr(-.012,.012);K.box('fab',x-w/2+q,x+w/2+q,y,y+h,z-d/2,z+d/2+rr(-.01,.01),HDR(Array.isArray(c)?pick(c):c,rr(.8,1.15)),'bd',.012);y+=h}}
function shoe(K,c,{boot=0,heel=.025,lo=0}={}){let S=[[-.125,.028,.06,.045+heel],[-.1,.034,.078,.02+heel],[-.05,.033,.075,.012+heel*.8],[0,.034,.062,.008+heel*.5],[.05,.042,.05,.004],[.09,.045,.042,.004],[.125,.036,.034,.006],[.145,.016,.02,.008]];if(lo)S=S.filter((_,i)=>i%2===0||i===7);const N=lo?6:8;
  K.loft('gloss',S.map(([z,w,h,y])=>Array.from({length:N},(_,i)=>{const a=2*PI*i/N,s=Math.sin(a);return[Math.cos(a)*w*(s<0?.95:1-.25*s),y+(s<0?s*.004:s*h),z]})),c,{caps:!lo});if(lo){if(boot)K.loft('gloss',[[.05,.032,.045,-.075],[boot,.05,.055,-.085]].map(([y,a,b,z])=>ell(y+heel,a,b,6,0,z)),c);return}K.loft('gloss',S.map(([z,w,h,y])=>[[w*1.08,y+.004,z],[-w*1.08,y+.004,z],[-w*1.04,y-.012,z],[w*1.04,y-.012,z]]),'#17130f',{caps:true});if(heel>.01)K.box('gloss',-.026,.026,0,heel+.012,-.125,-.07,'#17130f','t',.003);
  if(boot)K.loft('gloss',[[.05,.032,.045,-.075],[.12,.034,.043,-.082],[.2,.043,.047,-.085],[boot,.05,.055,-.085]].map(([y,a,b,z])=>ell(y+heel,a,b,10,0,z,.03,3,y*20)),c);else K.loft('gloss',[ell(.075+heel,.024,.045,8,0,-.07),ell(.055+heel,.02,.04,8,0,-.07)],'#0b0908')}
export function shoes(K,x,y,z,c,o={}){const a=o.a??rr(-.5,.5);for(const s of[-1,1])K.at(mv(x+s*.05,y,z+s*.012,a),()=>shoe(K,c,o))}
export function bag(K,x,y,z,c,s=1){K.at(mv(x,y,z,rr(-.35,.35)),()=>{const w=.16*s,h=.2*s,d=.07*s;K.loft('gloss',[[0,1,1],[.12,1.04,1.1],[.6,.98,.8],[1,.9,.42],[1.02,.86,.3]].map(([t,a,b])=>{const X=w*a,Z=d*b,r=.018;return[[X,t*h,-Z+r],[X-r,t*h,-Z],[-X+r,t*h,-Z],[-X,t*h,-Z+r],[-X,t*h,Z-r],[-X+r,t*h,Z],[X-r,t*h,Z],[X,t*h,Z-r]]}),c,{caps:true});for(const q of[-.02,.02])K.tube('gloss',[[-w*.5,h*.98,q],[-w*.42,h*1.35,q],[0,h*1.55,q],[w*.42,h*1.35,q],[w*.5,h*.98,q]],.006*s,c,8,5);K.box('chrome',-.018,.018,h*.62,h*.74,d*.72,d*.85,'#b99a55','b',.003)})}
export function mannequin(K,u,y,w,L=1,o={}){const men=o.men??(rnd()<.36),nm=o.fig||(men?MEN[mi++%MEN.length]:WOMEN[wi++%WOMEN.length]),lk=o.look||pick(LOOK),s=o.s||rr(.97,1.03),a=o.a??rr(-.5,.5),sk=o.skin||pick(['#a9a398','#8f897e','#77726a','#2a2a2b']),f=o.flip??rnd()<.5,sh=o.shoe||pick(['#120f0e','#2b1810','#17181b']);
  const c=o.c||lk[0];K.at(mv(u,y,w,a),()=>{K.lathe('chrome',[[.17,0],[.17,.008],[0,.01]],0,0,0,'#8d9092',18);figure(K,nm,o.hi?0:o.lo?2:1,[c,o.c1||lk[1],sk,sh,o.c2||lk[2],o.belt||'#24150d'],new T.Matrix4().makeScale(f?-s:s,s,s).setPosition(0,.009,0));K.rod('chrome',[.0,.01,-.11],[0,.4,-.085],.006,'#8d9092',5);
    if(o.scarf){K.loft('mann',[[1.405,.105,.088],[1.44,.108,.095],[1.475,.092,.085],[1.5,.072,.068]].map(([Y,x,z])=>ell(Y*s,x,z,16,0,.012,.1,4,1.3)),o.scarf);K.loft('mann',[[1.02,.036,.128],[1.2,.036,.142],[1.36,.032,.12],[1.45,.026,.095]].map(([Y,x,z])=>ell(Y*s,x,.012,8,.045,z,.12,3,2)),HDR(o.scarf,.88))}
    if(o.bag)K.at(mv(o.bag[1]*(f?-1:1),o.bag[2],o.bag[3],PI/2),()=>bag(K,0,0,0,o.bag[0],.95))})}
const vase=(K,x,y,z,c,s=1,sg=8)=>K.lathe('gloss',pick([[[0,0],[.05,0],[.075,.05],[.08,.1],[.05,.17],[.028,.2],[.035,.23]],[[0,0],[.04,0],[.045,.02],[.045,.14],[.02,.16],[.02,.2],[.026,.2]],[[0,0],[.06,0],[.065,.1],[.06,.11],[.062,.13],[0,.135]]]),x,y,z,c,sg,s);
const TOY=(K,x,y,z,c,s,n=s<.6?7:10)=>K.at(mv(x,y,z,rr(-.5,.5)).multiply(new T.Matrix4().makeScale(s,s,s)),()=>{K.loft('gloss',[[0,.07,.06],[.02,.09,.075],[.09,.095,.08],[.16,.075,.065],[.2,.045,.045]].map(([Y,x,z])=>ell(Y,x,z,n)),c,{caps:true});K.loft('gloss',[[.17,.05,.045],[.2,.115,.095],[.27,.145,.12],[.35,.14,.118],[.42,.1,.085],[.45,.03,.03]].map(([Y,x,z])=>ell(Y,x,z,n)),c,{caps:true});K.loft('gloss',[[.205,.07],[.25,.105],[.31,.108],[.36,.075]].map(([Y,x])=>ell(Y,x,.02,n,0,.105)),'#e2cbb8',{caps:true});for(const q of[-1,1]){K.sphere('gloss',.019,q*.045,.275,.122,'#0b0a0a',n>8?9:5);K.loft('gloss',[[.38,.034,.02],[.45,.03,.018],[.54,.034,.018],[.6,.014,.01]].map(([Y,x,z])=>ell(Y,x,z,n>8?9:6,q*(.07+(Y-.38)*.14),0)),c,{caps:true});K.sphere('gloss',.032,q*.1,.12,.03,c,n>8?8:5);K.sphere('gloss',.036,q*.045,.02,.035,c,n>8?8:5)}});
// Harvey Nichols, northern bay: windows dressed by hand, camera about three metres away
const HEROW={2:(K,x,y,bw)=>{const m=x;mannequin(K,m+.58,y,-.62,1,{hi:1,fig:'F07a',flip:false,a:-.12,s:1,c:'#8d6c48',c1:'#17181b',c2:'#d8d0c0',belt:'#2a160c',skin:'#aaa499',shoe:'#1a100b'});mannequin(K,m-.08,y,-.86,1,{hi:1,fig:'M03a',flip:false,a:.2,s:1,c:'#66625a',c1:'#1b1f27',c2:'#c9c3b6',skin:'#aaa499',shoe:'#2b1810'});mannequin(K,m-.7,y,-.56,1,{hi:1,fig:'F14a',flip:true,a:.34,s:.99,c:'#b8ab92',c1:'#2a3340',c2:'#2a2320',skin:'#aaa499',shoe:'#15100e'});
    K.box('int',m+.86,m+1.0,y,y+.0,-.4,-.3,'#888','d',0)},
  0:(K,x,y,bw)=>{mannequin(K,x-.46,y,-.6,1,{hi:1,fig:'F07c',flip:false,a:.1,s:1,c:'#5b2a30',c1:'#1c1d20',c2:'#cfc7b8',belt:'#17100d',skin:'#aaa499',shoe:'#120f0e'});mannequin(K,x+.3,y,-.82,1,{hi:1,fig:'F09a',flip:true,a:-.3,s:1,c:'#3c4a44',c1:'#8a8172',c2:'#d9d3c6',skin:'#aaa499',shoe:'#3a2114'});
    K.box('int',x+.62,x+.98,y,y+.46,-.66,-.32,'#b3ab9d','d',.006);bag(K,x+.8,y+.46,-.49,'#6b3a1c',1.2);K.box('int',x-1.0,x-.74,y,y+.2,-.52,-.26,'#8f887b','d',.006);shoes(K,x-.87,y+.2,-.38,'#1b1210',{a:.5,heel:.055});
    K.tube('mann',[[x+.66,y+.0,-.24],[x+.75,y+.02,-.25],[x+.86,y+.015,-.23],[x+.96,y+.01,-.27]],.018,'#5a2329',12,6)}};
// ---- interiors. a..b along the front, floor y=f, ceiling c, depth D
const TYPE={'HARVEY NICHOLS':'lux','MODA IN PELLE':'shoes','BOODLES':'jewel','MULBERRY':'bags','LOUIS VUITTON':'bags','L\u2019OCCITANE':'beauty','MISSOMA':'jewel','LLOYDS BANK':'bank','SANTANDER':'bank','VIRGIN MONEY':'bank','EE':'phone','HAYS TRAVEL':'bank','THE BODY SHOP':'beauty','GREGGS':'cafe','DR. MARTENS':'shoes','OLLIE QUINN':'jewel','OFFICE':'shoes','THE NORTH FACE':'outdoor','MOSS':'mens','schuh':'shoes','POP MART':'toys','FABRICATION':'gift','TESCO EXPRESS':'grocer','FLANNELS':'lux','H.SAMUEL':'jewel','TO LET':'empty','HOTEL CHOCOLAT':'gift','VISION EXPRESS':'bank','SIZE?':'shoes','ACE & TATE':'jewel','KURT GEIGER':'shoes','LE LABO':'beauty','JOSEPH':'fashion','REISS':'mens','LINKS':'jewel','OMNES':'fashion','PENHALIGON\u2019S':'beauty','MASATO JONES':'barber','PRESTIGIOUS':'gift','SNAKE & TIGER':'gift','AZENDI':'jewel','NORTH SOUTH':'fashion','STUDIO TWELVE':'barber','CGARS':'gift','WELCOME':'books','WESTROW':'barber','BAGEL NASH':'cafe','ROHAN':'outdoor','BOLONGARO TREVOR':'fashion','ARGENT':'jewel',"THORNTON'S BARBERS":'barber','CHARLES CLINKARD':'shoes','TAYLOR & CO':'books','THE VILLAGE':'gift','STARBUCKS COFFEE':'cafe'};
const CARD={
  shoes:[2,16,10,17,18,19,1],bags:[0,1,20,21,22,23],lux:[48,50,12,11,49,20,21],
  jewel:[24,25,26,27],beauty:[28,31,29,30,15],books:[7,8,32,33,34,35],
  gift:[37,36,38,35,9,44,45],cafe:[4,42,5,13,43],grocer:[46,47,9,39,44],
  fashion:[48,50,12,11,49,51],mens:[49,11,19,50,23],outdoor:[52,53,54,17,62],
  toys:[55,56],barber:[58,23,19],bank:[62,54,53,52],phone:[57,55,52,53],empty:[]
};
const ART=[60,61,62,63,54,53,52,38,36,51,15,37];
const THEMES={
  shoes:['suspension','stairs','ladder','rings'],bags:['ladder','arches','suspension'],
  jewel:['rings','drops','arches','stars'],beauty:['arches','ladder','drops','parcels'],
  fashion:['stars','arches','forest','rings'],mens:['arches','stars','drops'],
  lux:['drops','rings','stars','forest'],outdoor:['forest','stars','arches'],
  books:['table','ladder'],gift:['parcels','stars','ladder'],grocer:['crates','stairs'],
  toys:['stars','parcels'],barber:['stripes','rings','drops'],
  cafe:['patisserie','tea','baskets','stars'],bank:['counter','screens','rings','drops'],
  phone:['screens','counter'],empty:['vacant']
};
// The shared sign atlas lives for one build. Remember world positions because the opposite pavement
// and the return frontages are emitted much later than their neighbours.
const schemes=new WeakMap();
function scheme(K,S,o,a,b,ty){
  if(!schemes.has(S))schemes.set(S,{shops:[],last:[],clock:0});
  const state=schemes.get(S),pos=new T.Vector3((a+b)/2,0,0).applyMatrix4(K.M);
  const near=state.shops.filter(q=>q.pos.distanceTo(pos)<26),ids=[];
  const blocked=new Set(near.flatMap(q=>q.ids));
  // Two pairs of crops in the original atlas come from the same negatives.
  const source=i=>({3:0,2:1,13:4}[i]??i);
  const featured={
    'LLOYDS BANK':'drops','VIRGIN MONEY':'screens','HAYS TRAVEL':'counter',
    'GREGGS':'baskets','HEYTEA':'tea','BLACK SHEEP COFFEE':'tea',
    "WENDY'S":'takeaway','JOLLIBEE':'takeaway','STARBUCKS COFFEE':'stars',
    'LOUIS VUITTON':'arches','schuh':'stairs','MODA IN PELLE':'arches',
    'BOODLES':'drops','MISSOMA':'rings','FABRICATION':'ladder',
    'THE NORTH FACE':'forest','HARVEY NICHOLS':'stars'
  };
  const signature=featured[o.name]||(ty==='shoes'&&!o.name&&b-a<4?'ladder':null);
  const choices=[signature,...(THEMES[ty]||[])].filter(Boolean);
  const options=[...choices,'stars','drops','arches','rings','forest','parcels'];
  const theme=choices.find(t=>!near.some(q=>q.theme===t))||
    choices.find(t=>!near.some(q=>q.theme===t&&q.pos.distanceTo(pos)<15))||
    options.find(t=>!near.some(q=>q.theme===t))||
    options.find(t=>!near.some(q=>q.theme===t&&q.pos.distanceTo(pos)<12))||options[0];
  const index=state.shops.length;
  state.shops.push({pos,theme,ids});
  const stock=/CHOCOLAT/.test(o.name)?[44,45]:/VISION|TATE|QUINN/.test(o.name)?[59,27,24]:CARD[ty]||[];
  function take(pool=stock){
    for(const choices of [pool,ty==='grocer'?[40,41,43,45]:ART]){
      const i=choices.filter(i=>!blocked.has(source(i))).sort((u,v)=>(state.last[source(u)]||0)-(state.last[source(v)]||0))[0];
      if(i===undefined)continue;
      ids.push(source(i));blocked.add(source(i));state.last[source(i)]=++state.clock;
      return i;
    }
    return null; // leave breathing room when all appropriate pictures are nearby
  }
  return {theme,index,take,stock};
}

// Shop-local coordinates. The sill ends at -.21, glazing at -.12.
function dressBay(K,theme,i,x,y,w,c,lo,L,index){
  const gold='#c79a54',ivory='#e6d6b7',ink=['#163934','#602433','#243447','#87452f','#324c52'][(index+i)%5];
  const light=HDR('#ffda91',3.8*L),top=Math.min(c-.32,y+2.14),z=-.33;
  const line=(a,b,r=.006,m='chrome',cl=gold)=>K.rod(m,a,b,r,cl,4);
  const box=(X,Y,Z,W,H,D,col,m='int')=>K.box(m,X-W/2,X+W/2,Y,Y+H,Z-D/2,Z+D/2,col,'',0);
  const hang=(X,Y,Z)=>line([X,c,Z],[X,Y,Z],.0025);
  const star=(X,Y,Z,r)=>{
    const pts=Array.from({length:10},(_,j)=>{const a=j*PI/5,R=j%2?r*.44:r;return [X+Math.sin(a)*R,Y+Math.cos(a)*R,Z]});
    hang(X,Y+r,Z);
    for(let j=0;j<10;j++)K.tri(j%2?'basic':'int',[X,Y,Z+.055],pts[(j+1)%10],pts[j],[[0,0],[1,0],[0,1]],j%2?light:gold);
  };
  if(theme==='stars'||theme==='tea'||theme==='table'){
    for(let j=-1;j<=1;j++)star(x+j*w*.3,top-.18-.21*((j+i+3)%3),z-.06*(j+1),w*(j?.082:.135));
  }else if(theme==='drops'||theme==='screens'){
    const n=lo?4:9;
    for(let j=0;j<n;j++){
      const X=x+w*((j+.5)/n-.5),Y=top-.1-.68*(.5+.5*Math.sin(j*1.47+i));
      hang(X,Y,z);line([X,Y,z],[X,Y-.15,z],.009,'basic',light);
      if(!lo)K.sphere('gloss',.039,X,Y-.18,z,j%2?ink:gold,6);
    }
  }else if(theme==='rings'||theme==='counter'&&i%3===0){
    const R=Math.min(.48,w*.31),Y=top-R-.07,X=x+(i%2?1:-1)*w*.08;
    hang(X,Y+R,-.89);
    const pt=t=>[X+R*Math.sin(t),Y+R*Math.cos(t),-.89];
    for(let j=0;j<20;j++)line(pt(j*PI/10),pt((j+1)*PI/10),.014,'basic',light);
  }else if(theme==='arches'){
    const r=w*.39,h=top-r;
    box(x,y,-.975,2*r,h-y,.04,ink);
    for(let j=0;j<16;j++){
      const pt=t=>[x+r*Math.cos(t),h+r*Math.sin(t),-.955];
      const A=pt(j*PI/16),B=pt((j+1)*PI/16);
      K.tri('int',[x,h,-.955],A,B,[[0,0],[1,0],[0,1]],ink);line(A,B,.012);
    }
    for(const s of [-1,1])line([x+s*r,y,-.955],[x+s*r,h,-.955],.012);
  }else if(theme==='forest'){
    for(let j=-1;j<=1;j++){
      const X=x+w*j*.29,h=1.12+.36*((i+j+4)%3),Z=-.94+j*.025;
      box(X,y,Z,.045,.4,.04,gold);
      for(let k=0;k<4;k++){
        const r=w*(.23-.035*k),v=y+h*(.13+k*.17);
        K.tri('int',[X-r,v,Z+.005*k],[X+r,v,Z+.005*k],[X,v+h*.36,Z+.005*k],[[0,0],[1,0],[0,1]],j?ink:ivory);
      }
      star(X,y+h,Z,.078);
    }
  }else if(theme==='crates'){
    for(let j=-1;j<=1;j++){
      const X=x+j*w*.3,W=w*.27,H=y+.12*(j+1);
      box(X,y,-.59,W,H-y+.12,.44,'#594027','wood');
      for(let k=0;k<3;k++)box(X,H+.062*k,-.35,W,.05,.025,'#b08a51','wood');
      for(let k=0;k<(lo?3:8);k++)K.sphere('int',.049,X+(k%3-1)*W*.3,H+.166,-.45-.095*(k/3|0),['#94251d','#e3902a','#709338'][j+1],5);
    }
  }else if(theme==='parcels'){
    for(let j=0;j<4;j++){
      const W=Math.min(.25,w*.19),X=x+(i%2?1:-1)*(w*.45-W*(j%2+.5)),Y=y+Math.floor(j/2)*.18;
      box(X,Y,-.35,W,.18,.21,j%3?ink:ivory);
      box(X,Y,-.35,.029,.182,.216,gold);box(X,Y+.12,-.35,W+.004,.024,.218,gold);
    }
  }else if(theme==='stripes'){
    for(let j=0;j<12;j++)box(x-w*.35,y+j*.135,-.85,.14,.135,.14,['#94312a',ivory,'#263d5a',ivory][j%4]);
  }else if(theme==='ladder'||theme==='suspension'){
    const ladder=theme==='ladder',Z=-.76;
    for(const sign of [-1,1]){
      const X=x+sign*w*.31;
      line([X,ladder?y:y+.88,Z],[X,ladder?top:c,Z],ladder?.024:.004,ladder?'wood':'chrome',ladder?'#946a41':gold);
    }
    for(let k=0;k<2;k++)box(x,y+.86+k*.48,Z,w*.72,.032,.31,ladder?'#986947':ivory);
  }
}
const WALLC={lux:'#5b544b',shoes:'#8d8478',bags:'#6e6253',jewel:'#3a3f45',beauty:'#94897a',books:'#4a3a2a',gift:'#5d5648',cafe:'#4a3c30',grocer:'#a8a69e',fashion:'#7d766b',mens:'#3b4038',outdoor:'#55595a',toys:'#6f6058',barber:'#3f4a4a',bank:'#9a9a96',phone:'#a2a6a6',empty:'#8b877e'};
function interior(K,S,o,a,b,f,c,D,L,base,n,p,dr){
  const ty=o.name==='HAYS TRAVEL'?'bank':o.ty||(o.cafe?'cafe':TYPE[o.name])||['fashion','shoes','gift','beauty'][o.kind??0],w=b-a,lo=o.lo||LOW,closed=L<.4,warm=o.warm||'#ffd9a6',wc=o.wallc||WALLC[ty]||'#7d766b',flat=D<1.6;
  const {theme,index,take,stock}=scheme(K,S,o,a,b,ty);
  // track spotlights; the same positions drive the stand-in light
  const sp=[],row=(z,k,I)=>{const m=Math.max(1,Math.round(w/k));for(let i=0;i<m;i++)sp.push([a+w*(i+.5)/m+rr(-.12,.12),c-.16,z,I*rr(.6,1.25)])};if(closed)sp.push([a+w*rr(.3,.7),c-.1,-D+.7,1.6]);else{row(-.55,1.3,1.35);if(D>2.2)row(-D*.62,1.9,1.15)}
  const ws=sp.map(s=>{const v=new T.Vector3(s[0],s[1],s[2]).applyMatrix4(K.M);return[v.x,v.y,v.z,s[3]*L]}),amb=.13*L;
  const li=(x,y,z,nx,ny,nz)=>{let r=amb*(1.1+ny*.3);for(const s of ws){const X=s[0]-x,Y=s[1]-y,Z=s[2]-z,q=X*X+Y*Y+Z*Z+.12,l=Math.sqrt(q),d=(X*nx+Y*ny+Z*nz)/l;if(d>0)r+=s[3]*d*Math.min(1,Math.max(0,Y/l*1.6-.35))*1.9/q}return r};
  K.lamp(li,()=>K.bare(()=>{
    const q=(m,p0,p1,p2,p3,cl,W,H)=>K.quad(m,p0,p1,p2,p3,[[0,0],[W,0],[W,H],[0,H]],cl),fm=o.floorm||(['cafe','shoes','fashion','mens','books','gift','barber','lux','bags'].includes(ty)?'floor':'int'),fc=fm==='floor'?pick(['#fff','#b9a48c','#8d7f70','#d8c9b4']):pick(['#6f6a62','#8a8882','#3b3a38']);
    q(fm,[a,f,-.2],[b,f,-.2],[b,f,-D],[a,f,-D],fc,w,D);const dk=['lux','cafe','barber','mens','jewel','bags'].includes(ty)?'#1a1918':'#6f6c66';q('int',[a,c,-D],[b,c,-D],[b,c,-.2],[a,c,-.2],dk,w,D);
    const seg=(m,x0,x1,z0,z1,cl)=>K.box(m,x0,x1,f,c,z0,z1,cl,'tdb',0);q('int',[a,f,-.2],[a,f,-D],[a,c,-D],[a,c,-.2],wc,D,c);q('int',[b,f,-D],[b,f,-.2],[b,c,-.2],[b,c,-D],wc,D,c);
    const bm=ty==='cafe'&&(o.bw??1)?'brickp':'int';q(bm,[a,f,-D],[b,f,-D],[b,c,-D],[a,c,-D],bm==='brickp'?'#b9a090':wc,w,c-f);
    // light fittings
    for(const s of sp){if(closed){K.lathe('int',[[.07,.03],[.07,0],[.05,0]],s[0],c-.035,s[2],'#8a8a86',12);K.add(new T.CircleGeometry(.05,10),'basic',HDR('#e9efff',14),new T.Matrix4().makeRotationX(PI/2).setPosition(s[0],c-.034,s[2]));continue}
      const x=s[0],z=s[2];K.rod('int',[x,c-.03,z],[x,c-.1,z],.009,'#0d0d0d',4);const t=z>-1?.35:-.25;K.at(new T.Matrix4().makeRotationX(t).setPosition(x,c-.15,z),()=>{K.lathe('int',[[.0,.08],[.036,.08],[.038,-.06],[.03,-.02]],0,0,0,'#0c0c0c',8);K.add(new T.CircleGeometry(.031,10),'basic',HDR(warm,34*L),new T.Matrix4().makeRotationX(PI/2).setPosition(0,-.03,0))})}
    if(!closed)for(const z of[-.55,-D*.62])if(D>2.2||z>-1)K.box('int',a+.1,b-.1,c-.035,c-.012,z-.017,z+.017,'#0e0e0e','t',0);
    if(ty==='empty'){K.box('wood',a+w*.6,a+w*.6+1.6,f,f+.05,-D+.5,-D+1.1,'#8a7350');for(let i=0;i<5;i++){const x=a+rr(.4,w*.5);K.box('int',x,x+.4,f,f+.3,-D+.4,-D+.7,'#6b4f30')}K.rod('int',[a+w*.4,c,-D*.5],[a+w*.4,c-.5,-D*.5],.004,'#ddd',3);return}
    // back wall: photographs of real stock, lit from their own shelves
    const cards=stock,E=(closed?.05:.36)*L,sg=Math.max(1,Math.round(w/2.3)),ch=Math.min(c-f-.35,2.55);
    if(!flat&&cards.length&&!['bank','phone','toys','fashion','mens','outdoor'].includes(ty))for(let i=0;i<sg;i++){const x0=a+w*i/sg+.06,x1=a+w*(i+1)/sg-.06;if(ty==='cafe'&&i!==sg-1)continue;const image=take();if(image===null){
        if(ty==='grocer')for(let k=0;k<5;k++){
          const Y=f+.22+.4*k;
          K.box('int',x0,x1,Y-.035,Y,-D,-D+.31,'#b9b2a1','',0);
          for(let j=0;j<10;j++){
            const X=x0+(x1-x0)*j/10;
            K.box('int',X,X+(x1-x0)*.096,Y,Y+.26,-D+.08,-D+.27,['#b89055','#832616','#375239','#e2cda5'][(j+k)%4],'',0);
          }
        }
        continue;
      }K.quad('goods',[x0,f+.12,-D+.035],[x1,f+.12,-D+.035],[x1,f+.12+ch,-D+.035],[x0,f+.12+ch,-D+.035],tile(image),HDR(warm,E*rr(.75,1.15)));for(const x of[x0-.05,x1])K.box(ty==='books'?'wood':'int',x,x+.05,f,f+ch+.2,-D,-D+.3,ty==='books'?'#3b2414':HDR(wc,.55),'b',.006);K.box(ty==='books'?'wood':'int',x0-.05,x1+.05,f+ch+.12,f+ch+.26,-D,-D+.33,HDR(wc,.5),'b',.006)}
    if(o.mini){
      // Distant arcade units only need the silhouette of the stock and a sill.
      for(let i=0;i<n;i++)if(i!==dr){
        const x=a+p*(i+.5),y=base+.045;
        dressBay(K,theme,i,x,y,p-.1,c,true,L,index);
        K.box('wood',x-p*.44,x+p*.44,f,y,-.99,-.22,'#564239','bd',0);
        for(let j=-1;j<=1;j++){
          const X=x+j*p*.24,h=y+.15+.1*((i+j+3)%3);
          K.box('int',X-.14,X+.14,y,h,-.71,-.38,'#b4a691','d',0);
          for(let k=0;k<3;k++)K.box('fab',X-.12,X+.12,h+k*.048,h+k*.048+.047,-.65,-.44,LOOK[(index+i+j+3)%LOOK.length][k],'d',0);
        }
        if(theme==='suspension')for(let k=0;k<2;k++){
          const h=y+.892+.48*k;
          K.box('int',x-.16,x+.16,h,h+.105,-.84,-.68,k?'#ad8555':'#552916','d',0);
        }
      }
      return;
    }
    // clothing shops: timber bays of folded knitwear on the back wall
    if(!flat&&!closed&&['fashion','mens','outdoor'].includes(ty))for(let i=0;i<sg;i++){const x0=a+w*i/sg+.12,x1=a+w*(i+1)/sg-.12,wd=pick(['#5b3f27','#2a2522','#8a8073']);K.box('int',x0,x1,f+.1,f+2.3,-D+.01,-D+.03,HDR(wc,.75),'b',0);for(const x of[x0-.04,x1])K.box('wood',x,x+.04,f,f+2.36,-D,-D+.34,wd,'b',.006);for(let r=0;r<5;r++){const y=f+.3+r*.42;K.box('wood',x0,x1,y-.028,y,-D+.02,-D+.34,wd,'b',.005);if(r<4||!lo)for(let x=x0+.2;x<x1-.12;x+=.33)if(rnd()<.86)stack(K,x,y,-D+.19,2+Math.floor(rnd()*(lo?3:5)),pick(ty==='outdoor'?['#1b1c1e','#6e1d1a','#1f3a4d','#8a6f2f','#3d4a3a']:CLO),.26,.24)}K.box('basic',x0+.05,x1-.05,f+2.32,f+2.33,-D+.06,-D+.08,HDR(warm,5*L),'b',0)}
    if(['fashion','mens','outdoor','lux'].includes(ty)&&D>2){ // rails and shelves down both sides, table in the middle
      const pal=ty==='outdoor'?['#1b1c1e','#53211d','#263743','#6b5a34','#3a4437']:ty==='mens'?['#15171b','#1c2737','#3a3a3d','#2b2622','#55585c']:undefined;
      for(const s of[0,1]){const x=s?b-.3:a+.3;for(let z=-1.5;z>-D+1;z-=1.35){if(rnd()<.62||lo){K.at(new T.Matrix4().makeRotationY(PI/2).setPosition(x,0,z),()=>{rail(K,-.55,.55,f+1.62,0,{pal,lo:1,gap:lo?.12:.085})})}else for(let r=0;r<5;r++){const y=f+.35+r*.42;K.box('int',x-.2,x+.2,y-.03,y,z-.55,z+.55,HDR(wc,.7),'',.004);for(let j=0;j<3;j++)K.at(mv(x,0,z-.36+j*.36,PI/2),()=>stack(K,0,y,0,2+Math.floor(rnd()*5),pick(pal||CLO)))}}}
      if(w>2.6){const x=a+w*.5,z=-D*.55;K.box('wood',x-.75,x+.75,f+.74,f+.79,z-.42,z+.42,pick(['#6b4a2d','#8f8a80','#2b2622']),'',.008);for(const i of[-.68,.68])for(const j of[-.36,.36])K.box('chrome',x+i-.02,x+i+.02,f,f+.74,z+j-.02,z+j+.02,'#777','td',.003);for(let i=0;i<4;i++)for(let j=0;j<2;j++)stack(K,x-.52+i*.35,f+.79,z-.2+j*.4,3+Math.floor(rnd()*5),pick(pal||CLO))}
      if(D>3.4&&w>4)rail(K,a+w*.2,a+w*.8,f+1.45,-D+1.1,{pal,lo:1,gap:.09})}
    if(ty==='toys'&&!flat){const pc=['#a86f78','#a8832f','#4f7f7a','#b3ada0','#77658f','#7d3733','#3b5a78'];for(let r=0;r<5;r++){const y=f+.35+r*.44;K.box('int',a+.25,b-.25,y-.025,y,-D+.02,-D+.34,'#b8b2a6','b',.005);K.box('basic',a+.3,b-.3,y+.385,y+.392,-D+.03,-D+.045,HDR(warm,2.2*L),'b',0);for(let x=a+.4;x<b-.4;){if(rnd()<.35){TOY(K,x+.08,y,-D+.2,pick(pc),.42);x+=.2}else{const w=rr(.1,.15),c=pick(pc);for(let k=0;k<(lo?1:2);k++)K.box('gloss',x,x+w,y,y+rr(.17,.26),-D+.1+k*.1,-D+.19+k*.1,HDR(c,rr(.7,1.1)),'bd',.003);x+=w+.012}}}}
    // framed pictures on side walls that would otherwise be bare
    if(['cafe','bank','barber','jewel','phone','toys'].includes(ty))for(const s of[0,1])for(const z of [D>2.5?-1.75:-.7]){const x=s?b-.02:a+.02,g=s?1:-1,im=take(ART),W=rr(.26,.36),H=W*1.3,y=f+1.62;if(im===null)continue;K.box('wood',Math.min(x,x-g*.03),Math.max(x,x-g*.03),y-H-.03,y+H+.03,z-W-.03,z+W+.03,'#17120e','',.006);const X=x-g*.032,P=[[X,y-H,z+W],[X,y-H,z-W],[X,y+H,z-W],[X,y+H,z+W]];K.quad('photo',...(s?[P[1],P[0],P[3],P[2]]:P),tile(im,.12,.88),'#fff')}
    if((ty==='shoes'||ty==='bags')&&D>2)for(const s of[0,1])for(let r=0;r<5;r++){const x=s?b-.16:a+.16,y=f+.4+r*.42;K.box('int',x-.16,x+.16,y-.025,y,-D+.6,-1.1,'#b8b2a6','',.004);if(lo&&r%2)continue;for(let z=-1.3;z>-D+.7;z-=ty==='bags'?.46:.34)ty==='bags'?bag(K,x,y,z,pick(['#4a2414','#111','#7a5a36','#5a1a1c','#8d8477','#2a3327']),.9):K.at(mv(x,y,z,s?-1.3:1.3),()=>shoes(K,0,0,0,pick(['#2c1509','#0e0e10','#6b3f1c','#8d8a83','#3b0f12','#5b5a56']),{a:0,lo:1,boot:rnd()<.25?.22:0}))}
    if(['gift','beauty','toys','grocer','books'].includes(ty)&&D>2)for(const s of[0,1])for(let r=0;r<(lo?4:5);r++){const x=s?b-.15:a+.15,y=f+.3+r*.36;K.box(ty==='books'?'wood':'int',x-.15,x+.15,y-.022,y,-D+.5,-1,ty==='books'?'#4a2f1b':'#8f8574','',.004);for(let z=-1.1;z>-D+.6;){const cc=pick(ty==='beauty'?['#c9b06a','#d8d2c0','#4f3a22','#2f4a3a','#b98f5a']:ty==='grocer'?['#a32020','#d8d2c0','#1f4f7a','#c98f1e','#3f6b2f']:['#6b3a2a','#c9b48a','#2f4350','#8a8d6a','#d8cdb8','#7a2424']),W=ty==='books'?rr(.03,.05):rr(.07,.13),h=rr(.14,.27);if(ty==='books'||rnd()<.86)K.box(ty==='books'?'int':'gloss',x-.09,x+.09,y,y+h,z-W,z-.004,HDR(cc,rr(.6,1.1)),'bd',.004);else vase(K,x+(s?-.04:.04),y,z-W/2,cc,h/.22,6);z-=W}}
    if(ty==='cafe'){const cz=-D+1.15,x0=a+.3,x1=b-.3;K.box('wood',x0,x1,f,f+1.02,cz-.3,cz+.05,'#33261b','b');for(let x=x0+.06;x<x1-.05;x+=.11)K.box('wood',x,x+.07,f+.1,f+.98,cz+.05,cz+.07,'#7a5a38','b',.005);K.box('granite',x0-.04,x1+.04,f+1.02,f+1.06,cz-.34,cz+.12,'#d8d4cc','',.006);
      const g0=x0+.2,g1=Math.min(x1-.3,x0+1.02),pastry=take([6,39,40,41,44,45,43]);if(pastry!==null)K.quad('goods',[g0,f+1.07,cz+.06],[g1,f+1.07,cz+.06],[g1,f+1.55,cz+.02],[g0,f+1.55,cz+.02],tile(pastry,0,1,.16,.84),HDR('#ffe9cc',E*1.8));K.box('chrome',g0-.02,g1+.02,f+1.55,f+1.58,cz-.3,cz+.05,'#999','',.004);if(x1-g1>.9){K.box('chrome',g1+.3,g1+.95,f+1.06,f+1.45,cz-.3,cz+.05,'#8d9092','',.02);K.box('int',g1+.32,g1+.93,f+1.22,f+1.3,cz+.05,cz+.055,'#0b0b0b','b',0)}
      for(let i=0;i<Math.min(3,w/1.3);i++){const x=a+w*.5+(i-1)*.95;K.box('int',x-.44,x+.44,c-1.05,c-.45,-D+.08,-D+.1,'#0f1210','b',.006);for(let r=0;r<6;r++)K.box('int',x-.36,x+rr(.0,.3),c-.6-r*.07,c-.585-r*.07,-D+.1,-D+.101,'#b9b5a6','bltrd',0)}
      const set=(x,z)=>{K.lathe('metal',[[.21,0],[.21,.015],[.03,.04],[.025,.7],[.06,.72]],x,f,z,'#141414',14);K.lathe('wood',[[0,.72],[.34,.72],[.345,.735],[.34,.75],[0,.75]],x,f,z,pick(['#6b4527','#4a2f1b','#8a6238']),20);for(const s of[-1,1]){const X=x+s*.55,W=pick(['#1b1512','#5b3a20','#2d3a36']);K.lathe('wood',[[0,.43],[.19,.43],[.2,.445],[.19,.46],[0,.46]],X,f,z,W,12);for(const i of[-1,1])for(const j of[-1,1])K.rod('wood',[X+i*.17,f,z+j*.17],[X+i*.13,f+.44,z+j*.13],.013,W,5);K.tube('wood',[[X+s*.14,f+.45,z-.16],[X+s*.2,f+.8,z-.14],[X+s*.21,f+.88,z],[X+s*.2,f+.8,z+.14],[X+s*.14,f+.45,z+.16]],.012,W,10,5);K.tube('wood',[[X+s*.17,f+.6,z-.15],[X+s*.215,f+.66,z],[X+s*.17,f+.6,z+.15]],.01,W,6,4)}if(rnd()<.7){K.lathe('gloss',[[0,0],[.07,.004],[.075,.012],[.04,.014],[.03,.015],[.042,.07],[.038,.07],[.0,.055]],x+rr(-.12,.12),f+.75,z+rr(-.1,.1),'#cfcac0',12)}};
      for(let i=0;i<Math.floor(w/1.75);i++){if(i===dr&&n>2)continue;set(a+.95+i*1.75,-.95);if(D>3.6)set(a+.95+i*1.75+.3,-2.05)}
      for(let i=0;i<w/1.6-.4;i++){const x=a+.8+i*1.6,z=-1.1;K.rod('int',[x,c,z],[x,c-.85,z],.004,'#0a0a0a',3);K.lathe('int',[[.03,.2],[.035,.12],[.06,.1],[.15,.015],[.155,0],[.15,.005]],x,c-1.05,z,'#121211',16);K.sphere('basic',.034,x,c-1.02,z,HDR('#ffb765',30*L),8)}}
    if(ty==='bank'||ty==='phone'){K.box('int',a+.2,b-.2,f+.5,c-.35,-D+.02,-D+.06,ty==='bank'?(o.bg||'#444'):'#cfd2d0','b',0);for(let i=0;i<w/2.2-.3;i++){const x=a+1.1+i*2.2,screen=take();if(screen!==null)K.quad('goods',[x-.55,f+1.25,-D+.09],[x+.55,f+1.25,-D+.09],[x+.55,f+1.95,-D+.09],[x-.55,f+1.95,-D+.09],tile(screen,0,1,.18,.82),HDR('#e6f0ff',E*1.3));if(screen!==null)K.box('int',x-.6,x+.6,f+1.2,f+2,-D+.06,-D+.085,'#0a0a0a','b',.005);
        if(D<2.9)continue;
        for(const dx of [-.14,.14])for(const dz of [2,2.29])K.box('metal',x+dx-.014,x+dx+.014,f,f+.43,-D+dz,-D+dz+.025,'#393939','td',0);
        K.box('wood',x-.75,x+.75,f+.72,f+.76,-D+1,-D+1.7,'#a08a6a','',.006);K.box('int',x-.72,x-.66,f,f+.72,-D+1.05,-D+1.65,'#777');K.box('int',x+.66,x+.72,f,f+.72,-D+1.05,-D+1.65,'#777');K.box('int',x-.2,x+.25,f+.86,f+1.16,-D+1.2,-D+1.22,'#0a0a0a','',.004);K.box('int',x-.02,x+.06,f+.76,f+.88,-D+1.2,-D+1.22,'#222');K.loft('fab',[[.42,.22,.22],[.5,.24,.23]].map(([y,r,s])=>ell(f+y,r,s,12,x,-D+2.15)),'#33424d',{caps:true});K.loft('fab',[[.55,.2,.03],[.8,.22,.035],[1,.17,.03]].map(([y,r,s])=>ell(f+y,r,s,12,x,-D+2.36)),'#33424d',{caps:true})}
      if(ty==='phone')for(let i=0;i<w/1.8-.3;i++){const x=a+.9+i*1.8;K.box('int',x-.6,x+.6,f,f+.88,-1.5,-1,'#c8cac6','',.01);for(let j=0;j<5;j++){K.rod('chrome',[x-.45+j*.22,f+.88,-1.2],[x-.45+j*.22,f+.98,-1.23],.006,'#888',4);K.at(new T.Matrix4().makeRotationX(-.5).setPosition(x-.45+j*.22,f+1.02,-1.22),()=>K.box('gloss',-.038,.038,-.075,.075,-.004,.004,'#0a0b0d','',.003))}}}
    if(ty==='barber')for(const s of[0,1])for(let z=-1.2;z>-D+.6;z-=1.35){const x=s?b-.02:a+.02,m=s?-1:1;K.at(new T.Matrix4().makeRotationY(m*PI/2).setPosition(x,0,z),()=>{K.box('wood',-.42,.42,f+.95,f+2.1,0,.04,'#3b2616','b',.01);K.box('chrome',-.36,.36,f+1.0,f+2.04,.04,.043,'#c9d2d4','b',0);K.box('wood',-.5,.5,f+.8,f+.84,0,.32,'#3b2616','b',.006);for(let i=0;i<5;i++)vase(K,-.35+i*.16,f+.84,.12,pick(['#23424a','#7a5a26','#d5d0c4','#5a1a1c']),.7,6);
        K.lathe('chrome',[[.26,0],[.26,.02],[.06,.05],[.05,.35],[.1,.4]],0,f,.85,'#999',16);K.box('gloss',-.27,.27,f+.42,f+.55,.6,1.1,'#2b0f0f','',.03);K.box('gloss',-.26,.26,f+.55,f+1.15,1.05,1.16,'#2b0f0f','',.03);for(const q of[-.31,.31]){K.box('gloss',q-.035,q+.035,f+.68,f+.73,.62,1.1,'#2b0f0f','',.015);K.rod('chrome',[q,f+.45,.75],[q,f+.68,.75],.012,'#999',6)}})}
    if(ty==='jewel'&&D>2)for(let i=0;i<w/1.7-.4;i++){const x=a+.85+i*1.7;K.box('wood',x-.6,x+.6,f,f+.82,-D+1,-D+1.6,'#241d19','',.008);K.box('fab',x-.56,x+.56,f+.82,f+.85,-D+1.04,-D+1.56,'#101a26','',.004);for(let j=0;j<7;j++)K.lathe('chrome',[[.02,0],[.028,.006],[.022,.012],[.02,.006]],x-.45+j*.15,f+.86,-D+1.3+rr(-.12,.12),'#d9b566',10)}
    if(D>3&&ty!=='cafe'&&ty!=='bank'){const x=a+w*(rnd()<.5?.24:.76);K.box('int',x-.6,x+.6,f,f+1,-D+.75,-D+1.25,HDR(wc,.45),'',.01);K.box('granite',x-.64,x+.64,f+1,f+1.035,-D+.72,-D+1.29,'#cfcac0','',.005);K.box('int',x-.13,x+.17,f+1.12,f+1.34,-D+.95,-D+.965,'#0a0a0a','',.004);K.rod('int',[x,f+1.03,-D+.95],[x,f+1.15,-D+.95],.02,'#111',6)}
    // ---- window display
    const zb=-1.02;
    const service=['cafe','phone','bank'].includes(ty);
    for(let i=0;i<n;i++){
      if(i===dr||o.hero&&HEROW[i])continue;
      const x=a+p*(i+.5),y=base+.045,bw=p-.1;
      if(!(theme==='forest'&&i%2===0))dressBay(K,theme,i,x,y,bw,c,lo,L,index);
      if(service){
        if(ty==='cafe'&&i!==0&&i!==n-1)continue;
        const cake=ty==='cafe',W=Math.min(bw*.82,1.17),h=Math.max(y+.14,.91);
        K.box('wood',x-W/2,x+W/2,f,h,-.59,-.25,cake?'#553822':'#444c55','d',0);
        K.box('int',x-W/2-.02,x+W/2+.02,h,h+.04,-.61,-.23,'#d3cbb7','',0);
        K.box('basic',x-W/2,x+W/2,h-.022,h-.012,-.25,-.247,HDR(warm,L*2),'',0);
        if(cake){
          for(const j of [-1,1]){
            const X=x+j*W*.23,H=h+.04,Z=-.42;
            if(theme==='takeaway'){
              K.lathe('int',[[.052,0],[.069,.18],[0,.18]],X,H,Z,'#ba3125',10);
              K.lathe('int',[[.074,.18],[.07,.195],[0,.195]],X,H,Z,'#e5dcca',10);
              K.rod('int',[X,H+.19,Z],[X+.025,H+.31,Z],.006,'#e5dcca',5);
              K.box('int',X-.078,X+.078,H,H+.085,Z+.075,Z+.177,'#c49861','',0);
            }else if(theme==='baskets'||theme==='tea'&&j===1){
              K.lathe('wood',[[.1,0],[.155,.12],[.14,.13],[.115,.07],[0,.07]],X,H,Z,'#b88143',10);
              for(let k=-1;k<=1;k++)K.lathe('int',[[.036,.07],[.036,.24+.035*k],[.025,.26+.035*k],[0,.27+.035*k]],X+.071*k,H,Z,'#d89d50',6);
            }else{
              K.lathe('gloss',[[.095,0],[.022,.035],[.022,.14],[.15,.16],[0,.17]],X,H,Z,'#ebe2cc',12);
              K.lathe('int',[[.12,.17],[.12,.26],[0,.26]],X,H,Z,j===1?'#6c3927':'#d2a368',12);
              K.lathe('gloss',[[.125,.25],[.125,.272],[0,.272]],X,H,Z,'#f7e5c9',12);
              if(!lo)for(let k=0;k<6;k++)K.sphere('gloss',.017,X+.086*Math.cos(k*PI/3),H+.28,Z+.086*Math.sin(k*PI/3),'#a51b22',5);
            }
          }
        }else{
          for(const j of (ty==='phone'?[-1,0,1]:[0])){
            const X=x+j*W*.29,r=ty==='phone'?.046:.19;
            K.box('chrome',X-.016,X+.016,h+.04,h+.22,-.46,-.43,'#999','',0);
            K.box('int',X-r,X+r,h+.11,h+.32,-.43,-.405,'#151619','',0);
            K.box('basic',X-r+.008,X+r-.008,h+.127,h+.31,-.405,-.404,HDR(i%2?'#70b3ce':'#a9c4db',L),'',0);
          }
        }
      }
    }
    if(ty!=='cafe'&&ty!=='bank'&&ty!=='phone')for(let i=0;i<n;i++){if(i===dr)continue;const x0=a+p*i+.05,x1=a+p*(i+1)-.05,x=(x0+x1)/2,bw=x1-x0,y=base+.045,pc=o.plinth||pick(['#6f675b','#3b3733','#8f8a80']);K.box('int',x0,x1,f,y-.02,zb,-.21,pc,'bd',.004);K.box(['toys','lux','bags'].includes(ty)?'int':'floor',x0,x1,y-.02,y,zb,-.21,pc,'bd',.004);
      if(theme==='crates')continue;
      const bk=o.back??rnd();if((bk<.55||ty==='outdoor'||ty==='toys')&&!flat&&!o.hero&&!['arches','ladder','suspension'].includes(theme)&& (theme!=='forest'||i%2===0)){const im=take();if(im!==null){const pw=Math.min(.95,bw*.62),px=x+rr(-.1,.1)*bw;K.box('int',px-pw/2-.012,px+pw/2+.012,y+.32,y+.344+pw*1.38,zb-.02,zb-.004,'#d8d4ca','',.003);K.quad('photo',[px-pw/2,y+.332,zb],[px+pw/2,y+.332,zb],[px+pw/2,y+.332+pw*1.38,zb],[px-pw/2,y+.332+pw*1.38,zb],tile(im,.14,.86,0,1),'#fff');for(const q of[-.4,.4])K.rod('chrome',[px+q*pw,y+.34+pw*1.38,zb-.01],[px+q*pw,c-.03,zb-.01],.0015,'#777',3)}
      }
      if(theme==='ladder'||theme==='suspension')for(let k=0;k<2;k++){
        const H=y+.892+.48*k,X=x+(k?1:-1)*bw*.095;
        if(ty==='shoes')shoes(K,X,H,-.76,k?'#9d6937':'#3f2620',{lo:1,a:k?.8:-.8});
        else if(ty==='bags')bag(K,X,H,-.76,k?'#842f28':'#42281a',.9);
        else vase(K,X,H,-.76,k?'#d0ad72':'#33544b',1.2,8);
      }
      if(theme==='table'){
        for(const q of [-.38,.38])K.box('wood',x+q*bw-.025,x+q*bw+.025,y,y+.4,-.84,-.38,'#644326','',0);
        K.box('wood',x-bw*.47,x+bw*.47,y+.4,y+.445,-.86,-.35,'#946941','',0);
      }
      const plin=(X,Z,W,h,dd=W)=>{
        if(theme==='table')return y+.445;
        if(theme==='stairs')h=.16+.155*Math.floor((X-x0)/bw*5);
        if(theme==='ladder'||theme==='suspension')h=Math.min(.34,h);

        K.box('int',X-W/2,X+W/2,y,y+h,Z-dd/2,Z+dd/2,pick(['#a8a297','#3a3632','#c4beb2']),'d',.006);return y+h};
      if(o.hero&&HEROW[i])HEROW[i](K,x,y,bw);else if(['fashion','mens','outdoor','lux'].includes(ty)){const m=bw>1.9?3:bw>1.15?2:1;for(let j=0;j<m;j++)mannequin(K,x+(m>1?(j-(m-1)/2)*Math.min(.72,bw/m):0),y,-.58-rr(0,.2),1,{look:LOOK[(index+i*3+j)%LOOK.length],a:(j%2?1:-1)*(.18+.13*(i%3)),flip:(i+j)%2===0,lo:o.name!=='HARVEY NICHOLS'&&!o.near,men:ty==='mens'?true:undefined,c:ty==='outdoor'?pick(['#6e1d1a','#1f3a4d','#8a6f2f','#1b1c1e']):undefined});if(rnd()<.6){const X=x0+rr(.2,.35),h=plin(X,-.42,.3,rr(.16,.4));rnd()<.5?bag(K,X,h,-.42,pick(['#4a2414','#111','#7a5a36','#5a1a1c'])):shoes(K,X,h,-.42,pick(['#2c1509','#0e0e10','#6b3f1c']))}}
      else if(ty==='shoes'){const m=Math.max(2,Math.round(bw/.36));for(let j=0;j<m;j++){const X=x0+bw*(j+.5)/m;if(j%2===0||!lo)shoes(K,X,y,-.38+rr(-.05,.05),pick(['#3a1c0c','#0e0e10','#6b3f1c','#8d8a83','#3b0f12']),{lo:j%2,boot:rnd()<.2?.2:0});const h=plin(X,-.72,Math.min(.3,bw/m*.86),.16+.17*((j*7)%3));shoes(K,X,h,-.72,pick(['#3a1c0c','#0e0e10','#6b3f1c','#8d8a83','#4a4f3a','#3b0f12']),{lo:1,boot:rnd()<.35?.24:0,heel:rnd()<.3?.055:.02})}}
      else if(ty==='bags'){const m=Math.max(1,Math.round(bw/.62));for(let j=0;j<m;j++){const X=x0+bw*(j+.5)/m,h=plin(X,-.55-(j%2)*.16,.42,rr(.25,.95),.36);bag(K,X,h,-.55-(j%2)*.16,pick(['#4a2414','#111','#7a5a36','#5a1a1c','#8d8477','#2a3327']),1.15)}}
      else if(ty==='toys'){if(i===0)TOY(K,x,y,-.62,'#a9857c',2.5);else{const m=Math.max(3,Math.round(bw/.3));for(let j=0;j<m;j++){const X=x0+bw*(j+.5)/m,h=plin(X,-.66,bw/m*.94,.1+.2*((j*5)%3));TOY(K,X,h,-.66,pick(['#c98f97','#b98a35','#5f918c','#c9c4ba','#8d79a5','#8f3f3a']),rr(.72,.95));if(j%2===0)TOY(K,X+rr(-.03,.03),y,-.38,pick(['#c98f97','#b98a35','#5f918c','#c9c4ba','#8d79a5']),.5);else K.box('int',X-.07,X+.07,y,y+.2,-.42,-.32,pick(['#c98f97','#d8c89a','#7fa8a4']),'d',.003)}}}
      else{const m=Math.max(2,Math.round(bw/(lo?.5:.4)));for(let j=0;j<m;j++){const X=x0+bw*(j+.5)/m,h=plin(X,-.6,.28,rr(.08,.62));if(ty==='jewel'){K.loft('fab',[[0,.07,.05],[.06,.085,.055],[.14,.055,.045],[.2,.03,.03],[.25,.028,.028]].map(([Y,q,z])=>ell(h+Y,q,z,12,X,-.6)),pick(['#17202b','#a49a88','#2b1c1c']));K.tube('chrome',[[X-.045,h+.17,-.57],[X-.03,h+.1,-.545],[X,h+.07,-.54],[X+.03,h+.1,-.545],[X+.045,h+.17,-.57]],.004,'#d9b566',10,5)}else if(ty==='books'){for(let k=0;k<4;k++)K.box('int',X-.1+rr(-.01,.01),X+.1+rr(-.01,.01),h+k*.032,h+k*.032+.03,-.7,-.55,pick(['#6b3a2a','#c9b48a','#2f4350','#7a2424','#d8cdb8']),'d',.003);K.at(new T.Matrix4().makeRotationX(-.25).setPosition(X,h+.13,-.6),()=>K.box('int',-.085,.085,0,.25,-.012,.012,pick(['#c9b48a','#8fa3ad','#b0564a']),'',.003))}else{vase(K,X-.06,h,-.6,pick(['#c9b06a','#2f4a3a','#6b2a20','#d5cdbb','#23424a']),1.3);vase(K,X+.07,h,-.55,pick(['#c9b06a','#7a4a2a','#d5cdbb','#5d6b5a']),.9,6);if(j%2&&theme!=='parcels')K.box('gloss',X-.1,X+.08,y,y+.12,-.42,-.3,pick(['#5a1a1c','#1f3a2c','#c9b48a']),'d',.004)}}}
    }}))}
// carved console bracket: an S-scroll with side volutes and an acanthus-ish front
export function consoleB(K,m,u,v,h,w,z,c,lo=LOW||h<.4){const pr=[],Q=lo?6:9;for(let i=0;i<=Q;i++){const t=i/Q;pr.push([z+.035+.17*Math.pow(t,1.7)+.028*Math.sin(t*PI*2.1),v+h*t])}K.loft(m,pr.map(([Z,Y])=>[[u+w/2,Y,z-.02],[u-w/2,Y,z-.02],[u-w/2,Y,Z-.01],[u-w/2+.018,Y,Z],[u-w*.12,Y,Z],[u-w*.08,Y,Z-.014],[u+w*.08,Y,Z-.014],[u+w*.12,Y,Z],[u+w/2-.018,Y,Z],[u+w/2,Y,Z-.01]]),c,{});
  if(!lo)for(const s of[-1,1])for(const[y,r,q]of[[v+h*.86,h*.115,z+.13],[v+h*.12,h*.075,z+.05]])K.at(new T.Matrix4().makeRotationZ(-s*PI/2).setPosition(u+s*w/2,y,q),()=>K.lathe(m,[[r,0],[r,.012],[r*.8,.018],[r*.72,.008],[r*.42,.02],[0,.026]],0,0,0,c,12));K.box(m,u-w/2-.03,u+w/2+.03,v+h,v+h+.045,z-.02,z+.27,c,'b');K.box(m,u-w/2-.012,u+w/2+.012,v-.04,v,z-.02,z+.06,c,'b')}
const SHC=[[0,0],[.03,0],[.03,.02],[.05,.03],[.08,.055],[.095,.09],[.17,.095],[.17,.13],[.185,.135],[.205,.155],[.215,.185],[.215,.2],[.02,.24]];
export function shop(K,S,E,o){
  const {u0,u1}=o,top=o.top,fh=o.fh??.72,fb=top-fh,D=o.depth??4.2,pc=o.pil||'#17181a',pm=o.pm||'wood',pw=o.pw??.34,L=o.L??pick([.8,.95,1,1.1]),warm=o.warm||'#ffd9a6',base=o.base??.5,W=o.w??0,fm=o.framem||pm;
  K.push(new T.Matrix4().makeTranslation(0,0,W));const pan=(m,a,b,c,d,z,cl)=>{if(o.lo)return;for(const[i,j,k,l]of[[a,b,d-.022,d],[a,b,c,c+.022],[a,a+.022,c+.022,d-.022],[b-.022,b,c+.022,d-.022]])K.box(m,i,j,k,l,z-.005,z+.014,cl,'b',.006)};
  for(const u of o.noPil?[]:[u0,u1-pw]){K.box(pm,u,u+pw,-1.7,top-.01,-.32,.09,pc,'bd');K.box(pm,u-.025,u+pw+.025,-1.7,.3,-.3,.135,pc,'bd');K.mould(pm,u-.02,u+pw+.02,.3,.09,[[.045,0],[.045,.015],[.03,.03],[.012,.06],[0,.065]],pc);
    if(o.flute){const n=5,fw=(pw-.12)/n;for(let i=0;i<n;i++){const x=u+.06+fw*(i+.5);K.loft(pm,[.55,fb-.42].map(Y=>Array.from({length:6},(_,j)=>{const t=PI*j/5;return[x-Math.cos(t)*fw*.36,Y,.09+Math.sin(t)*.014]})),pc,{close:false})}}else pan(pm,u+.05,u+pw-.05,.46,fb-.32,.09,pc);
    K.mould(pm,u-.015,u+pw+.015,fb-.16,.09,[[0,0],[.02,0],[.02,.02],[.035,.03],[.055,.06],[.06,.09],[.06,.105],[0,.12]],pc);consoleB(K,pm,u+pw/2,fb-.01,fh-.05,pw*.8,.09,pc,o.lo||LOW)}
  const a=o.noPil?u0:u0+pw,b=o.noPil?u1:u1-pw,w=b-a;
  K.box(o.fam||pm,a,b,fb,top,-.3,.045,o.bg||pc,'b',.004);pan(pm,a+.05,b-.05,fb+.05,top-.05,.045,o.bg||pc);K.mould(pm,u0-.02,u1+.02,top-.06,.05,SHC,pc);K.mould(pm,a,b,fb-.045,.045,[[0,0],[.018,0],[.018,.018],[.03,.025],[.038,.05],[.0,.065]],pc);lead(K,u0-.02,u1+.02,top+.18,.24,.05);
  if(o.name&&o.name!=='TO LET')sign(K,S,o.name,(a+b)/2,fb+fh*.5,fh*(o.ts??.44),.052,o.gilt?HDR(o.fg||'#d9a441',1):HDR(o.fg||'#f1e3c0',(o.glow??1)*.62),o.font||SAN,o.ls??3,o.gilt?'gilt':'sign',w*.86);
  const n=Math.max(2,Math.round(w/(o.pane||1.55))),p=w/n,dr=o.door??Math.floor(n/2),gt=fb-.045,mc=o.mull||pc,ms=.026;
  for(let i=0;i<=n;i++){const x=a+p*i;K.box(fm,x-ms,x+ms,i===dr||i===dr+1?-.6:base+.04,fb,-.17,-.065,mc,'btd',.008)}
  for(let i=0;i<n;i++){const x=a+p*i,y0=i===dr?.03:base,trh=o.tr===0||o.tr===.01?0:(o.tr||.5);if(i!==dr){K.box(pm,x,x+p,-1.7,base,-.22,-.04,o.stall||pc,'bd');K.box(pm,x-.001,x+p+.001,-1.7,.14,-.2,-.012,o.stall||pc,'bdlr');K.box(pm,x,x+p,base,base+.045,-.24,.015,pc,'b',.012);if(base>.3)pan(pm,x+.12,x+p-.12,.2,base-.07,-.04,o.stall||pc)}
    else{K.box('granite',x,x+p,-1.7,.03,-1.4,.02,'#8f8a80','bd');for(const q of[x+ms,x+p-ms-.075])K.box(fm,q,q+.075,.04,gt-trh,-.15,-.09,mc,'b',.008);K.box(fm,x+ms,x+p-ms,.04,.26,-.15,-.09,mc,'b',.008);K.box('chrome',x+ms+.09,x+p-ms-.09,.07,.23,-.09,-.086,'#a08a55','b',.002);K.box(fm,x+ms,x+p-ms,gt-trh-.09,gt-trh,-.15,-.09,mc,'b',.008);K.rod('chrome',[x+.17,.85,-.045],[x+.17,1.35,-.045],.013,'#b0a27a',8);for(const y of[.9,1.3])K.rod('chrome',[x+.17,y,-.045],[x+.17,y,-.1],.01,'#b0a27a',6);
      if(!o.lo){decal(K,'hours',x+p*.62,1.5,Math.min(.3,p*.3),-.116,'#fff');if(rnd()<.5)decal(K,'cctv',x+p*.3,1.75,.11,-.116)}}
    K.quad('glass',[x,y0,-.12],[x+p,y0,-.12],[x+p,gt,-.12],[x,gt,-.12],[[0,0],[1,0],[1,1],[0,1]]);
    if(i!==dr&&o.name!=='TO LET'&&!o.cafe&&!o.noVinyl&&!o.hero&&!o.lo&&!/LLOYDS|HAYS|SANTANDER|OFFICE/.test(o.name||'OFFICE')){const r=rnd();if(r<.08&&i===0)decal(K,'sale',x+p/2,base+1.3,Math.min(.95,p*.7),-.117);else if(r<.19)decal(K,'xmas',x+p/2,base+.32,p*.96,-.117,'#ccd');else if(r<.34)decal(K,pick(['jazz','carol','stk']),x+p*.2,base+.45,.26,-.118)}
    if(trh)K.box(fm,x,x+p,gt-trh-.022,gt-trh+.022,-.17,-.065,mc,'b',.008)}
  if(o.closed==='shutter'){for(let y=.02;y<gt-.05;y+=.075)K.loft('metal',[1,0].map(t=>[[a+(b-a)*t,y,-.045],[a+(b-a)*t,y+.02,-.028],[a+(b-a)*t,y+.05,-.028],[a+(b-a)*t,y+.075,-.045]]),'#6f7375',{close:false});K.box('metal',a,b,gt-.3,gt,-.06,.03,'#585c5e','b');decal(K,'flyers',a+w*.3,1.2,1.5,-.024);decal(K,'stk',a+w*.72,1.4,.7,-.024)}
  if(o.name==='TO LET'){decal(K,'tolet',a+w*.3,1.9,1.2,-.115);decal(K,'flyers',a+w*.7,1.25,1.7,-.115)}
  interior(K,S,o,a,b,.03,fb-.02,D,L,base,n,p,dr);
  K.pop();
  const v=new T.Vector3(),g=new T.Color(o.spill||warm),m=Math.max(1,Math.round(w/1.2));for(let i=0;i<m;i++){v.set(a+w*(i+.5)/m,1.9,W).applyMatrix4(K.M);const nn=new T.Vector3(0,0,1).transformDirection(K.M);E.push({x:v.x,y:v.y,z:v.z,nx:nn.x,nz:nn.z,r:g.r,g:g.g,b:g.b,I:(o.spillI??1)*L*.7*w/m})}
}
// body behind the frontage: side walls, slate roof
export function body(K,L,H,D,m,c,roof=2.6,rs=1.2,open=''){if(!/L/.test(open))K.box(m,0,.04,4.1,H-.1,-.36,-.006,c,'',0);if(!/R/.test(open))K.box(m,L-.04,L,4.1,H-.1,-.36,-.006,c,'',0);K.box(m,0,L,-1,4.3,-D,-.32,c,'fdt'+open.toLowerCase(),0);K.box(m,0,L,4.3,H-.4,-D,-.32,c,'fd'+open.replace(/[a-z]/g,'').toLowerCase(),0);if(roof){const r=roof,z=-D*.5,h=H-.4,q=(a,b,d,e,uv)=>K.quad('slate',a,b,d,e,uv,'#9a9ea4'),l=Math.hypot(r,-z-rs);q([0,h,-rs],[L,h,-rs],[L,h+r,z],[0,h+r,z],[[0,0],[L,0],[L,l],[0,l]]);q([L,h,-D],[0,h,-D],[0,h+r,z],[L,h+r,z],[[0,0],[L,0],[L,l],[0,l]]);
  K.at(new T.Matrix4().makeRotationZ(PI/2).setPosition(L,h+r-.02,z),()=>K.loft('terra',[0,L].map(y=>ell(y,.11,.11,8)),'#6b4636'));
  for(const x of[0,L]){const g=new T.ShapeGeometry(new T.Shape([new T.Vector2(-rs,h),new T.Vector2(-D,h),new T.Vector2(z,h+r)]));K.add(g,m,c,new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(0,1,0),new T.Vector3(x?-1:1,0,0)).setPosition(x,0,0))}}}
// side-street elevation: windows plus a shopfront returning round the corner
export function flank(K,S,E,side,L,D,H,o={}){const m=side==='r'?new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),new T.Vector3(0,1,0),new T.Vector3(1,0,0)).setPosition(L,0,0):new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(0,1,0),new T.Vector3(-1,0,0)).setPosition(0,0,-D),tr=o.trim||'#d8cfbd',fl=Math.max(2,Math.round((H-5)/3.1)),n=Math.floor(D/2.7);
  K.at(m,()=>K.facade(D,H,()=>{const X=[];for(let j=0;j<fl;j++)for(let i=0;i<n;i++){const u=D*(i+.5)/n,v=5+j*(H-5.6)/fl;win(K,X,u,v,1.15,1.85,{d:-.05,sc:tr,type:o.ty||'rect'});K.box('stone',u-.76,u+.76,v+1.85,v+2.06,0,.12,tr,'b')}
    K.mould('stone',0,D,4.35,0,STR,tr);K.mould('stone',0,D,H-.95,0,CORN,tr);if(o.fit!==0)downpipe(K,side==='r'?D*.36:D*.6,H-1.1,-.1);const q=Math.min(3,Math.floor(D/6)),a=side==='r'?.05:D-6*q-.05;for(let i=0;i<q;i++)shop(K,S,E,{u0:a+i*6,u1:a+i*6+6,top:4.3,name:(o.names||[])[i],bg:o.bg||'#17181a',fg:'#f1e3c0',kind:[0,1,3][(i+(o.k||0))%3],lo:1,depth:i===(side==='r'?0:q-1)?1.25:2.6,font:THIN,ls:8,w:.12})},{gnd:-.3,s:14}))}
