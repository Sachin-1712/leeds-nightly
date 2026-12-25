// Procedural floor, marble and mosaic textures for the two side arcades. Everything is drawn here; no photographs.
import * as T from 'three';import {LOW} from './kit.js';import {paint} from './phone.js';import {PHONE} from './quality.js';
const PI=Math.PI,TAU=PI*2;
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]};
const tex=(c,rep=1,srgb=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/rep,1/rep);t.anisotropy=LOW?2:8;return paint(t)};
const pixels=(w,h,f)=>{const c=canvas(w,h),g=c.getContext('2d'),d=g.createImageData(w,h),o=[0,0,0];for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){f(x,y,o);d.data[i]=o[0];d.data[i+1]=o[1];d.data[i+2]=o[2];d.data[i+3]=255}g.putImageData(d,0,0);return c};
// value noise that repeats every `p` cells
function noise(p,seed){const r=rng(seed),g=Float32Array.from({length:p*p},r);return(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const m=k=>((k%p)+p)%p,a=m(i),b=m(i+1),c=m(j)*p,d=m(j+1)*p;return(g[c+a]*(1-u)+g[c+b]*u)*(1-v)+(g[d+a]*(1-u)+g[d+b]*u)*v}}
const lerp=(a,b,t)=>a+(b-a)*t,mix3=(o,c,t)=>{for(let k=0;k<3;k++)o[k]=lerp(o[k],c[k],t)},clamp=x=>Math.min(1,Math.max(0,x));

// Siena-type breccia: cream and buff clouds, rose-brown patches, broken violet-grey seams at several sizes
export function marble(){const N=LOW?256:640,a=noise(4,3),b=noise(8,11),c=noise(16,29),d=noise(32,41),e=noise(64,7),f=noise(128,53),cream=[205,184,154],buff=[184,150,112],rose=[150,104,86],plum=[84,66,68],white=[226,217,202];
  return tex(pixels(N,N,(x,y,o)=>{const u=x/N,v=y/N,wx=(b(u*8,v*8)-.5)*.16+(c(u*16,v*16)-.5)*.10+(d(u*32,v*32)-.5)*.05,wy=(b(u*8+3,v*8+6)-.5)*.16+(c(u*16+5,v*16+2)-.5)*.10+(d(u*32+9,v*32)-.5)*.05,X=u+wx,Y=v+wy,
    m=b(X*8,Y*8)*.4+c(X*16,Y*16)*.34+d(X*32,Y*32)*.26,big=a(X*4,Y*4),q=c(X*16+7,Y*16+4)*.55+d(X*32,Y*32+8)*.45,vein=Math.pow(clamp(1-Math.abs(q-.5)*7),2),fine=Math.pow(clamp(1-Math.abs(e(X*64,Y*64)*.6+d(X*32+4,Y*32)*.4-.5)*9),3),br=clamp((big-.3)*2.2);
    o[0]=cream[0];o[1]=cream[1];o[2]=cream[2];mix3(o,buff,clamp((m-.4)*4));mix3(o,rose,clamp((m-.56)*6)*.85);mix3(o,white,clamp((.38-m)*6)*.7);mix3(o,plum,vein*br*.62);mix3(o,plum,fine*(1-br*.5)*.3);const g=.9+.13*e(u*64,v*64)+.08*f(u*128,v*128);for(let k=0;k<3;k++)o[k]*=g}),.95)}

// poured terrazzo: chips of cream, ochre, rust and grey in a buff matrix
export function terrazzo(){const N=LOW?512:1024,c=canvas(N,N),g=c.getContext('2d'),r=rng(77),P=['#c2b6a0','#ab9474','#8e6a4a','#7c7871','#d2c9b6','#684a38','#a08c73','#504d4a','#b7a07a'];g.fillStyle='#93836d';g.fillRect(0,0,N,N);
  for(let i=0;i<(LOW?3600:12500);i++){const x=r()*N,y=r()*N,s=N/1024*(1.8+r()*r()*8),n=4+(r()*3|0),a=r()*TAU;g.fillStyle=P[r()*P.length|0];for(const X of x<9?[x,x+N]:x>N-9?[x,x-N]:[x])for(const Y of y<9?[y,y+N]:y>N-9?[y,y-N]:[y]){g.beginPath();for(let k=0;k<n;k++)g.lineTo(X+Math.cos(a+k*TAU/n)*s*(.75+.3*((k*37+i)%5)/5),Y+Math.sin(a+k*TAU/n)*s*.85);g.fill()}}
  return tex(c,1.5)}

// plain tesserae, near white, to be tinted by vertex colour. One repeat = 48 stones.
export function tesserae(){const n=48,k=LOW?6:10,N=n*k,r=rng(5),v=Float32Array.from({length:n*n},()=>.74+r()*.26),h=Float32Array.from({length:n*n},r);
  return tex(pixels(N,N,(x,y,o)=>{const i=x/k|0,j=y/k|0,q=j*n+i,g=x%k<1||y%k<1,l=g?92:255*v[q];o[0]=l*(g?1:.96+.04*h[q]);o[1]=l*.985;o[2]=l*(g?.94:1-.07*h[q])}),.72)}
export function tesseraeNormal(){const n=48,k=LOW?6:10,N=n*k,r=rng(9),a=Float32Array.from({length:n*n*2},()=>(r()-.5)*.34);
  return tex(pixels(N,N,(x,y,o)=>{const q=(y/k|0)*n+(x/k|0),fx=x%k,fy=y%k;let X=a[q*2],Y=a[q*2+1];if(fx<1)X-=.5;if(fx>k-2)X+=.5;if(fy<1)Y+=.5;if(fy>k-2)Y-=.5;const l=Math.hypot(X,Y,1);o[0]=127.5+127.5*X/l;o[1]=127.5+127.5*Y/l;o[2]=127.5+127.5/l}),.72,false)}

// the great roundel below the dome, laid in rings. Unit square = 5.2 m across
export function roundel(){const N=LOW?512:1024,R=2.6,C=Object.fromEntries(Object.entries({slate:'#4c545c',pale:'#d9d2c0',ink:'#23262b',rust:'#8e3f28',ochre:'#b98d42',rose:'#a5705f',grey:'#8b8f8e',leaf:'#4f6a4a',brass:'#a98a4a'}).map(([k,v])=>[k,hex(v)])),nz=noise(64,19);
  const med=[];for(let i=0;i<4;i++){const a=PI/4+i*PI/2;med.push([Math.cos(a)*1.98,Math.sin(a)*1.98,.27,i])}
  const fruit=[];for(let i=0;i<9;i++){const a=i*TAU/9;fruit.push([Math.cos(a)*.66,Math.sin(a)*.66,i])}
  const pick=(x,y)=>{const r=Math.hypot(x,y),a=Math.atan2(y,x),f=(n,o=0)=>{const q=a/TAU*n+o;return q-Math.floor(q)};
    if(r>2.58)return C.rust;if(r>2.5)return C.ink;
    if(r>2.24){const t=Math.abs(f(64)-.5)*2;return t<(r-2.24)/.26?C.pale:C.ink}
    if(r>2.2)return C.rust;
    for(const[X,Y,s,i]of med){const d=Math.hypot(x-X,y-Y),q=Math.atan2(y-Y,x-X);if(d<s){if(d>s-.035)return C.pale;if(d>s-.06)return C.ink;const p=.10+.08*Math.abs(Math.cos(q*(i%2?4:3)));return d<.035?C.ochre:d<p?(i%2?C.pale:C.rose):C.leaf}}
    if(r>1.62){const q=Math.abs(f(24)-.5),s=Math.abs(r-1.91);return s<.018&&q<.05||q<.008&&s<.06?C.pale:C.slate}
    if(r>1.42){const t=Math.abs(f(40)-.5)*2;return t<(r-1.42)/.2?C.ink:C.pale}
    if(r>1.38)return C.ink;if(r>1.24)return C.pale;if(r>1.2)return C.rust;
    if(r>.98){const q=f(12),s=Math.hypot((q-.5)*TAU*1.09/12,r-1.09);if(s<.075)return q<.5?C.ochre:C.rust;if(s<.092)return C.pale;const w=Math.abs(r-1.09-.055*Math.sin(q*TAU));return w<.014?C.pale:C.ink}
    if(r>.93)return[C.ochre,C.rust,C.slate][Math.floor(f(1)*54)%3];
    if(r>.90)return C.pale;
    for(const[X,Y,i]of fruit){const d=Math.hypot(x-X,y-Y),q=Math.atan2(y-Y,x-X)-Math.atan2(Y,X),s=i%3===0?.13*(.55+.45*Math.abs(Math.cos(q*4))):i%3===1?.115:.12*(1-.45*Math.abs(Math.sin(q)));if(d<s)return d<.03?C.ochre:[C.pale,C.rose,C.ochre][i%3];if(d<s+.014)return C.grey}
    if(r>.42)return C.ink;if(r>.39)return C.pale;if(r>.36)return C.rust;const q=Math.abs(Math.sin(a*6))*.08;return r<.1||r>.2+q&&r<.24+q?C.ink:C.brass};
  const st=.0145; // stones follow the rings
  return(()=>{const t=tex(pixels(N,N,(x,y,o)=>{const X=(x+.5)/N*2*R-R,Y=(y+.5)/N*2*R-R,r=Math.hypot(X,Y),i=Math.floor(r/st),rc=(i+.5)*st,n=Math.max(6,Math.round(TAU*rc/st)),A=(Math.atan2(Y,X)/TAU+1)*n,j=Math.floor(A),a=(j+.5)/n*TAU,c=pick(Math.cos(a)*rc,Math.sin(a)*rc),fr=r/st-i,fa=A-j,g=LOW?1:(fr<.14||fa<.14?.62:1),h=.8+.3*nz(i*7.31+.5,j*3.17+.5);o[0]=c[0]*g*h;o[1]=c[1]*g*h;o[2]=c[2]*g*h}),1);return t})()}

// four seated figures on gold for the pendentives: 2 x 2 cells, each 4.6 m wide and 3.25 m high, in 14 mm stones
export const PEND=[4.6,3.25];
export function pendentives(){const W=328,H=232,k=PHONE?1:LOW?2:3,names=['LIBERTY','COMMERCE','LABOUR','ART'],robe=[['#1f6a48','#8b2f22'],['#29506f','#b7772a'],['#7d3324','#3e6a3c'],['#5b3f6e','#2f7a6a']],small=canvas(W*2,H*2),g=small.getContext('2d'),r=rng(123);
  for(let i=0;i<4;i++){g.save();g.translate(i%2*W,(i>>1)*H);g.beginPath();g.rect(0,0,W,H);g.clip();g.fillStyle='#b98a2f';g.fillRect(0,0,W,H);const m=W/2,[c1,c2]=robe[i],ell=(x,y,a,b,c,t=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,TAU);g.fill()},line=(c,w,P)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(P[0],P[1]);if(P.length>4)for(let q=2;q<P.length-1;q+=4)g.quadraticCurveTo(P[q],P[q+1],P[q+2],P[q+3]);else g.lineTo(P[2],P[3]);g.stroke()};
    // curling foliage either side
    for(const s of[-1,1]){line('#2c5a34',4,[m+s*24,H-52,m+s*62,H-92,m+s*86,60]);line('#2c5a34',3,[m+s*86,60,m+s*128,40,m+s*132,74,m+s*122,92,m+s*106,76]);line('#2c5a34',3,[m+s*62,H-108,m+s*92,H-120,m+s*94,H-94]);for(let q=0;q<13;q++){const t=q/12,x=m+s*(28+66*t+34*t*t),y=H-60-118*t;ell(x+(q%2?7:-7),y+(q%3)*2,7,3.4,q%2?'#3f7a44':'#2f6a48',s*(q%2?.6:-.9))}for(const[x,y]of[[114,78],[92,104],[70,60]])for(let q=0;q<5;q++)ell(m+s*x+Math.cos(q*TAU/5)*5,y+Math.sin(q*TAU/5)*5,3.6,3.6,q%2?'#a8402c':'#d8c9a0')}
    // seat, robe with folds, body, head with halo
    g.fillStyle='#6d5a48';g.fillRect(m-30,H-86,60,34);g.fillStyle='#d9ceb0';g.fillRect(m-34,H-90,68,6);
    ell(m,62,25,25,'#d9b45c');ell(m,62,21,21,'#a86f26');
    g.fillStyle=c1;g.beginPath();g.moveTo(m-15,88);g.quadraticCurveTo(m-36,130,m-32,H-50);g.lineTo(m+34,H-46);g.quadraticCurveTo(m+42,128,m+15,88);g.fill();
    g.fillStyle=c2;g.beginPath();g.moveTo(m-15,90);g.quadraticCurveTo(m+30,118,m+37,H-62);g.lineTo(m+20,H-54);g.quadraticCurveTo(m+8,132,m-20,112);g.fill();
    for(let q=-3;q<4;q++)line('rgba(12,18,16,.55)',1.6,[m+q*4,112,m+q*9-4,150,m+q*9.5,H-52]);
    line('#d3a482',8,[m-14,98,m-40,112,m-42,i%2?132:84]);line('#d3a482',8,[m+14,98,m+38,116,m+26,136]);ell(m,96,10,8,'#d3a482');ell(m,66,10.5,13.5,'#d9ad8b');
    g.fillStyle=['#5a2f18','#2d1d14','#7a4a20','#3a2417'][i];g.beginPath();g.ellipse(m,58,13.5,11,0,PI*.95,PI*2.05);g.fill();ell(m-12,68,4,9,g.fillStyle);ell(m+12,68,4,9,g.fillStyle);ell(m-4,66,1.4,1.2,'#231712');ell(m+4,66,1.4,1.2,'#231712');line('#8a3a2c',1.4,[m-3,74,m+3,74]);
    // attribute held in the raised hand: torch, scales, hammer, palette
    if(i===0){line('#4a2c16',4,[m-42,96,m-42,62]);ell(m-42,54,6,11,'#d8562a');ell(m-42,57,3,6,'#f0d070')}else if(i===1){line('#d8c98a',2.4,[m-42,132,m-42,96]);line('#d8c98a',2.4,[m-60,100,m-24,100]);ell(m-60,112,7,3,'#d8c98a');ell(m-24,112,7,3,'#d8c98a')}else if(i===2){line('#5a3a1e',4,[m-42,98,m-42,60]);g.fillStyle='#4a4e54';g.fillRect(m-54,54,24,10)}else{ell(m-44,132,14,10,'#7a4c26');for(let q=0;q<4;q++)ell(m-52+q*5.4,129+q%2*5,2,2,['#c23a26','#2a62a0','#e0c050','#2f7a44'][q])}
    g.fillStyle='#f0e4bc';g.font='700 17px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='3px';g.lineWidth=4;g.strokeStyle='#3a2212';g.strokeText(names[i],m,22);g.fillText(names[i],m,22);
    g.fillStyle='#234f3a';g.fillRect(0,0,W,7);g.fillStyle='#e2d6b4';g.fillRect(0,7,W,2);g.restore()}
  const s=g.getImageData(0,0,W*2,H*2).data;
  const w=W*2,j=Float32Array.from({length:w*H*2},()=>.8+r()*.34),c=pixels(w*k,H*2*k,(x,y,o)=>{const q=(y/k|0)*w+(x/k|0),e=(x%k===0||y%k===0)&&!LOW?.7:1;for(let n=0;n<3;n++)o[n]=Math.min(255,s[q*4+n]*j[q]*e)});return tex(c,1)}
