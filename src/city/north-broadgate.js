// Broad Gate, the former Lewis's store of 1931 (Blomfield): Portland stone base and bays, brick between them,
// balustrades, set-back attic and the glazed office floor on top. OWNER: north. Levels are world metres.
import * as T from 'three';
import {LOW,rnd,rr,pick} from '../kit.js';
import {CORN,STR,HOOD,SAN,BLK,THIN,SER,cam,alarm} from '../parts.js';
import {sign,decal,tile} from '../tex.js';
import {FP} from './north-plan.js';
import {downpipe,HDR,frame,mv,PI,world,gy,box,Q,UV,STONE,STONE2,BRICK,DARK,lamp,spill,cap,inset,mitre,win,banded,mould,BCORN,mutules,balus,uplight,bulbs,curtain,garland,tree,gondola,room,glassWall,doors,letters,blade} from './north-kit.js';
const BC=12.3,HEAD=11.35,R1=13.55,S1=16.35,R2=17.6,R3=21.4,WC=24.35,R4=25.75,WT=28.7,CC=28.35,R5=30.1,CT=33.3; // cornices, sills, tops
const FR='#5b6164',RED='#d3141c',PW=1.3;
// shops by opening. name, room type, sign
export const TENANT={
  sains:{type:'grocer',warm:'#fff3e0',word:"Sainsbury's",wall:'#d9d4c8',L:1.1,accent:'#ff8a1e'},
  tk:{type:'tk',warm:'#ffc98a',wall:'#d6c4a4',lum:7,L:1.2,accent:'#ff2a24',near:true},
  core:{type:'office',warm:'#ffe2b8',wall:'#8d7c66',back:'#4b3a2c',floor:'#8a857b',L:.9,show:0,word:'BROAD GATE'},
  argos:{type:'argos',warm:'#f4f6ff',wall:'#d4d3cf',L:1.05,word:'Collection point',accent:'#ff3a2a',show:0},
  xmas:{type:'xmas',warm:'#ffd9a0',wall:'#6e2a24',back:'#3c1512',floor:'#8a6a48',L:1.05,show:0,accent:'#ffd27a',ak:2},
  empty:{type:'empty',warm:'#dfe8ff',L:.25,show:0,wall:'#a8a59d'}};
// ---- one opening of the tall base
function opening(K,S,E,a,b,t,o={}){
  const g0=gy(K,a),g1=gy(K,b),lo=Math.min(g0,g1),hi=Math.max(g0,g1),f=(o.door?gy(K,(a+b)/2,.1):hi)+.02,H=HEAD-f,tall=H>5.6,T0=TENANT[t],D=o.D||7.2,up=tall?f+4.15:0,z=-.42,w=b-a;
  box(K,'granite',a,b,lo-.5,f+(o.door?0:.16),-.7,-.2,'#4c4a47','b',.012);
  for(const s of[0,1])box(K,'ash',s?b-.02:a-.02,s?b+.02:a+.02,lo-.4,HEAD,-.75,-.02,STONE2,'fbtd');
  room(K,S,a,b,f,HEAD-.02,D,{...T0,...o.room,up,gap:o.door?1.6:0});spill(K,E,a,b,f+1.9,-.2,T0.warm,.95*T0.L);
  if(o.door){ // steel portal: revolving glass in the middle, lit canopy over it
    const dw=Math.min(3.6,w-.9),x=(a+b)/2,dh=2.75;
    glassWall(K,a,x-dw/2,f+.02,f+dh+.14,z,{nx:1});glassWall(K,x+dw/2,b,f+.02,f+dh+.14,z,{nx:1});doors(K,x-dw/2,x+dw/2,f,dh,z,dw>3?4:2);glassWall(K,a,b,f+dh+.14,HEAD,z,{nx:4,vs:tall?[f+4.2,f+5.9].filter(v=>v<HEAD-.8):[]});
    box(K,'granite',x-dw/2-.1,x+dw/2+.1,lo-.4,f+.015,-.6,.35,'#5a5856','b');box(K,'fab',x-dw/2,x+dw/2,f,f+.02,-2.6,-.5,'#17181a','bd');
  }else{glassWall(K,a,b,f+.16,HEAD,z,{nx:3,vs:tall?[f+2.75,f+3.62,f+5.4].filter(v=>v<HEAD-.8):[f+2.75].filter(v=>v<HEAD-.5),frost:tall?[f+3.4,f+4.5]:null,fc:'#a8e0d8',fk:.2});if(t==='sains'&&H>3.6){const v=HEAD-.5;Q(K,'basic',a+.02,b-.02,v-.36,v+.42,z-.03,HDR('#ff6a0c',.8));sign(K,S,"Sainsbury's",(a+b)/2,v+.02,.5,z-.022,HDR('#fff6ee',2.4),SER,0,'sign',w*.7)}if(t==='tk'){const v=HEAD-.72;Q(K,'basic',a+.02,b-.02,v-.55,v+.6,z-.03,HDR(RED,.62));sign(K,S,'TK MAXX',(a+b)/2,v+.02,.74,z-.022,HDR('#fff6ee',2.7),BLK,0,'sign',w*.72)}}
  if(!LOW&&!o.door&&T0.type!=='empty'){if(rnd()<.55)decal(K,'xmas',(a+b)/2,f+.95,Math.min(3.4,w*.8),z+.012,'#dfe6ea');else if(rnd()<.4)decal(K,'sale',(a+b)/2,f+1.9,1.7,z+.012)}
  if(o.portal){const c='#121415';for(const[p,q]of[[a,a+.34],[b-.34,b]])box(K,'metal',p,q,lo-.4,HEAD,-.45,.1,c,'bd',.02);box(K,'metal',a,b,HEAD-.4,HEAD,-.45,.1,c,'b',.02)}
  return{f,tall,up}}
// groups: [{a,b,k:'b' brick | 's' stone, n windows, tall centre, wide}], P: pier centres, shops: one tenant per opening
function elev(K,S,E,A,B,o){const F=frame(A,B),L=F.L,s=o.s||20;const far=LOW||s<15,W=(K,X,u,v,w,h,q)=>win(K,X,u,v,w,h,{...q,far:far||v>27});K.at(F.m,()=>K.facade(L,(o.top||34)-1,()=>{
  const g=o.g,ea=o.ea||0,eb=o.eb||0,lo=Math.min(gy(K,0),gy(K,L)),dep=o.dep||.22;
  // --- base
  if(o.P){const P=o.P;for(let i=0;i<P.length;i++){const u=P[i],p0=Math.max(0,u-PW/2),p1=Math.min(L,u+PW/2),y=Math.min(gy(K,p0),gy(K,p1));box(K,'granite',p0-.02,p1+.02,y-.5,Math.max(gy(K,p0),gy(K,p1))+.42,-.7,.07,'#6d6a64','b',.016);banded(K,p0,p1,Math.max(gy(K,p0),gy(K,p1))+.42,HEAD,.0)}
    for(let i=0;i<P.length-1;i++){const a=P[i]+PW/2,b=P[i+1]-PW/2,c=(o.shops||[])[i];if(b-a<.4){banded(K,a,b,lo,HEAD,0);continue}opening(K,S,E,a,b,c?.[0]||'empty',c?.[1]||{})}
    box(K,'ash',0,L,HEAD,BC,-.75,-.0,STONE,'bt',.01);    mould(K,0,L,HEAD+.0,0,[[0,0],[.03,0],[.03,.05],[.05,.07],[.05,.12],[0,.14]],STONE,'stone',ea,eb)}
  else o.base?.(K,L,lo);
  // guilloche rosettes in the frieze, then the main cornice
  if(!LOW&&s>16)for(let u=.5;u<L-.3;u+=.9)K.at(new T.Matrix4().makeRotationX(PI/2).setPosition(u,HEAD+.56,.001),()=>K.lathe('stone',[[.17,0],[.14,.035],[0,.012]],0,0,0,STONE2,8));
  mould(K,0,L,BC,0,BCORN,STONE,'stone',ea,eb);if(!o.plain)mutules(K,0,L,BC+.29,.05);box(K,'metal',0,L,BC+.79,BC+.81,-.02,.6,'#7b8286','b');
  // --- first storey, all stone
  const X=[];for(const q of g){const n=q.n,p=(q.b-q.a)/n;for(let i=0;i<n;i++){const w=q.wide||(q.k==='s'?1.15:1.25);W(K,X,q.a+p*(i+.5),R1,w,1.95,{frame:FR,fm:'metal',nx:q.wide?3:2,ny:1,p:.3,d:.24})}}
  K.wall('ash',[[0,BC+.7],[L,BC+.7],[L,S1],[0,S1]],X,0,.24,STONE);mould(K,0,L,S1,0,STR,STONE,'stone',ea,eb,1.5);
  // --- upper storeys
  for(const q of g){const st=q.k==='s',top=q.tall?CC:WC,z=st?.16:-.06,rows=q.tall?[R2,R3,R4-.3]:[R2,R3],Y=[],n=q.n,p=(q.b-q.a)/n,w=q.wide||(st?1.2:1.3);
    for(const v of rows){for(let i=0;i<n;i++){const u=q.a+p*(i+.5);K.at(mv(0,0,z),()=>W(K,Y,u,v,w,2.3,{frame:FR,fm:'metal',nx:q.wide?3:2,ny:q.wide?3:2,p:.27,d:dep,sill:1}));if(!st&&!LOW)box(K,'brick',u-w/2-.14,u+w/2+.14,v+2.3,v+2.62,z,z+.012,'#a5877a','b')}}
    K.at(mv(0,0,z),()=>K.wall(st?'ash':'brick',[[q.a,S1+.1],[q.b,S1+.1],[q.b,top+.2],[q.a,top+.2]],Y,0,dep,st?STONE:BRICK,st?'ash':'brick',st?STONE:BRICK));
    if(st){box(K,'ash',q.a,q.a+.02,S1,top,-.1,z,STONE,'bftd');box(K,'ash',q.b-.02,q.b,S1,top,-.1,z,STONE,'bftd');
      // shallow pilasters between and beside the windows, with a plain cap and base
      for(let i=0;i<=n;i++){const x=Math.min(q.b-.32,Math.max(q.a+.32,q.a+p*i)),h=q.wide?.55:.3;if(q.wide&&i>0&&i<n)continue;box(K,'ash',x-h,x+h,S1+.3,top-.42,z,z+.09,HDR(STONE,1.04),'b',.014);box(K,'stone',x-h-.05,x+h+.05,S1+.27,S1+.62,z,z+.13,STONE,'b',.012);box(K,'stone',x-h-.05,x+h+.05,top-.55,top-.36,z,z+.14,STONE,'b',.012)}
      if(!LOW)for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){const u=q.a+p*(i+.5);box(K,'stone',u-w/2,u+w/2,rows[r]+2.62,rows[r+1]-.3,z,z+.035,STONE2,'b',.01)}}
    else if(!LOW)for(let i=1;i<n;i++)if(q.tall){const x=q.a+p*i;box(K,'brick',x-.3,x+.3,S1+.3,top-.3,z,z+.1,BRICK,'bd',.006)}
    // cornice, then balustrade in front of brick and solid parapet on stone
    const e0=q===g[0]?ea:0,e1=q===g.at(-1)?eb:0,zz=z+.0;mould(K,q.a,q.b,top,zz,CORN,STONE,'stone',e0,e1,1.05);if(!far)K.dentils('stone',q.a,q.b,top+.17,zz+.09,.17,.14,.09,STONE);
    box(K,'metal',q.a,q.b,top+.72,top+.74,-2.4,.3,'#6d7478','bd');const pt=top+.72;
    if(st){box(K,'ash',q.a,q.b,pt,pt+1.02,-.3,z,STONE,'bd',.012);box(K,'stone',q.a-.05,q.b+.05,pt+1.02,pt+1.18,-.36,z+.07,STONE,'',.014)}
    else{const m=Math.max(1,Math.round((q.b-q.a)/5.6)),pp=(q.b-q.a)/m;for(let i=0;i<m;i++){balus(K,q.a+pp*i+.35,q.a+pp*(i+1)-.35,pt,-.12,STONE,LOW||s<15);}for(let i=0;i<=m;i++){const x=q.a+pp*i;box(K,'ash',Math.max(q.a,x-.38),Math.min(q.b,x+.38),pt,pt+1.05,-.34,.05,STONE,'d',.012)}}
    // attic
    const at=q.tall?CT:WT,az=q.k==='s'&&q.tall?.02:-1.5,av=q.tall?R5:R4,Z=[],zp=q.k==='s'&&q.tall?z:az;for(let i=0;i<n;i++)K.at(mv(0,0,zp),()=>W(K,Z,q.a+p*(i+.5),av,Math.min(w,1.6),q.tall?1.85:1.75,{frame:FR,fm:'metal',nx:2,ny:1,p:.34,d:.2}));
    const am=q.k==='s'||q.mid?'ash':'brick';K.at(mv(0,0,zp),()=>K.wall(am,[[q.a,pt-.1],[q.b,pt-.1],[q.b,at],[q.a,at]],Z,0,.2,am==='ash'?STONE:BRICK,am,am==='ash'?STONE:BRICK));
    if(q.tall&&q.k==='s'){for(const s of[0,1])box(K,'ash',s?q.b-.02:q.a,s?q.b:q.a+.02,pt,at,-9,zp,STONE,'bftd')}
    mould(K,q.a,q.b,at-.35,zp,CORN,STONE,'stone',q.tall?0:e0,q.tall?0:e1,.8);box(K,'ash',q.a,q.b,at+.18,at+.75,zp-.5,zp,STONE,'d',.012)}
  o.extra?.(K,L)},{v0:lo0(o),gnd:lo0(o)+.6,s}))}
const lo0=o=>o.lo??2.4;
// ---- the glass floor on top of the wings, and the plant room
function pavilion(K,poly,y0,y1){const p=inset(poly,4.6);for(let i=0;i<p.length;i++){const F=frame(p[i],p[(i+1)%p.length]),L=F.L,n=Math.max(1,Math.round(L/3));K.at(F.m,()=>{for(let j=0;j<n;j++){const a=L*j/n,b=L*(j+1)/n;win(K,null,(a+b)/2,y0,b-a-.06,y1-y0,{far:1,sill:0,d:0,nx:2,ny:1,frame:'#2b2f31',fm:'metal',p:.62,glow:1.25,dress:0})}
    box(K,'metal',-.3,L+.3,y1,y1+.42,-.5,1.5,'#c9ccc9','',.02);for(let j=0;j<n;j++)if(j%2===0)K.quad('basic',[L*(j+.5)/n-.12,y1-.004,.9],[L*(j+.5)/n+.12,y1-.004,.9],[L*(j+.5)/n+.12,y1-.004,.66],[L*(j+.5)/n-.12,y1-.004,.66],UV,HDR('#fff0d8',9));
    K.at(mv(0,0,3.2),()=>{Q(K,'pane',-1,L+1,y0,y0+1.05,0,HDR('#9fb6b8',.1));K.rod('chrome',[-1,y0+1.08,0],[L+1,y0+1.08,0],.025,'#a9b0b2',5)})})}
  cap(K,inset(poly,3.4),y1+.43,'slate','#4a4d50');cap(K,inset(poly,.6),y0-.02,'slate','#4a4d50')}
export function broadgate(K,S,E,LP){const P=FP.broadgate.p,N=P.length,m=i=>mitre(P[(i+N-1)%N],P[i],P[(i+1)%N]),ed=(i,o)=>elev(K,S,E,P[i],P[(i+1)%N],{ea:m(i),eb:m((i+1)%N),...o});
  const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n),L=Math.hypot(105.5,20.4);
  // The Headrow. Piers, tenants and wall groups run west to east
  const W=[...seq(PW/2,28.65,5),...seq(35.35,72.15,6),...seq(78.85,L-PW/2,5)];
  ed(1,{lo:2.4,s:21,P:W,shops:[['tk'],['tk'],['tk'],['tk'],['tk'],['tk',{door:1,portal:1,room:{word:'TK MAXX'}}],['tk'],['tk'],['core'],['core',{door:1}],['argos'],['argos'],['argos',{door:1,portal:1}],['argos'],['argos'],['xmas'],['xmas'],['xmas']],
    g:[{a:0,b:1.6,k:'s',n:1,wide:.5},{a:1.6,b:28,k:'b',n:9},{a:28,b:36,k:'s',n:3,tall:1},{a:36,b:49.3,k:'b',n:4,tall:1},{a:49.3,b:58.2,k:'b',n:3,tall:1,mid:1},{a:58.2,b:71.5,k:'b',n:4,tall:1},{a:71.5,b:79.5,k:'s',n:3,tall:1},{a:79.5,b:L-1.6,k:'b',n:9},{a:L-1.6,b:L,k:'s',n:1,wide:.5}],extra:(K,L)=>headrow(K,S,E,LP,L)});
  ed(2,{lo:2.4,P:[PW/2,7.57-PW/2],shops:[['xmas',{door:1,portal:1,D:5.5}]],g:[{a:0,b:7.57,k:'s',n:1,wide:2.5}],extra:K=>{for(const u of[.7,6.9])uplight(K,u,BC+.82,.25,[1,.74,.42],11);const y=gy(K,3.8)+3.6;letters(K,S,'CHRISTMAS SHOP',3.8,y,.46,-.36,'#ffe2a0',3.6,{max:4.2,font:SER,ls:3});lamp(K,[3.8,y,1],[0,-.3,-1],[1,.75,.4],4);for(const q of[.55,7])tree(K,q,gy(K,q,.6),.6,2.2,['#ffd08a','#ff5a3a','#7fc0ff'])}});
  ed(3,{lo:2.6,P:seq(PW/2,32.23-PW/2,6),shops:[['xmas'],['empty'],['core'],['empty'],['empty'],['empty']],g:[{a:0,b:11,k:'b',n:3},{a:11,b:19.4,k:'s',n:3},{a:19.4,b:29.8,k:'b',n:3},{a:29.8,b:32.23,k:'s',n:1,wide:.7}],extra:(K,L)=>{for(const u of[11.4,19])uplight(K,u,BC+.82,.25,[1,.74,.42],10)}});
  ed(4,{lo:4,s:12,P:[PW/2,9.5-PW/2],shops:[['empty',{D:5}]],g:[{a:0,b:9.5,k:'s',n:1,wide:2.5}]});
  ed(5,{lo:4.6,s:12,plain:1,base:(K,L)=>back(K,S,E,L),g:[{a:0,b:99.3,k:'b',n:22}]});
  ed(6,{lo:8,s:12,P:[PW/2,8.2,16.4-PW/2],shops:[['sains',{D:5}],['sains',{D:5}]],g:[{a:0,b:16.4,k:'s',n:3}]});
  ed(7,{lo:6.4,s:16,P:seq(PW/2,28.23-PW/2,5),shops:[['sains',{D:6}],['sains',{D:6}],['sains',{D:6,door:1}],['sains',{D:6}],['sains',{D:6}]],g:[{a:0,b:2.2,k:'s',n:1,wide:.7},{a:2.2,b:10,k:'b',n:3},{a:10,b:18.2,k:'s',n:3},{a:18.2,b:26,k:'b',n:3},{a:26,b:28.23,k:'s',n:1,wide:.7}],extra:(K,L)=>{letters(K,S,"Sainsbury's",14.1,HEAD-.5,.62,.05,'#ff7a12',3.4,{max:4.6,font:SER});lamp(K,[14.1,HEAD-.4,.8],[0,-.2,-1],[1,.5,.12],3)}});
  ed(0,{lo:6,s:16,P:[PW/2,7.55-PW/2],shops:[['sains',{D:5.5,door:1,portal:1}]],g:[{a:0,b:7.55,k:'s',n:3}],extra:K=>{for(const u of[.7,6.9])uplight(K,u,BC+.82,.25,[1,.74,.42],11);const y=gy(K,3.8)+3.55;letters(K,S,"Sainsbury's",3.8,y,.86,-.36,'#ff5a12',3.6,{max:4.3,font:SER});lamp(K,[3.8,y,1],[0,-.3,-1],[1,.42,.12],6)}});
  // roofs: glass floor over the whole block, the centre block and plant stand through it
  pavilion(K,P,WT+.75,WT+3.95);K.at(frame(P[1],P[2]).m,()=>{box(K,'ash',28,79.5,CT-6,CT+.2,-9,-1.45,STONE,'df');box(K,'slate',28,79.5,CT+.2,CT+.24,-9,-.4,'#4a4d50','');box(K,'metal',34,74,CT,36.9,-24,-7,'#4b5256','d',.02);for(let i=0;i<20;i++)box(K,'metal',35+i*1.95,36.2+i*1.95,CT+.8,36.2,-7,-6.93,'#2a2e31','b');for(const x of[31,76.5]){box(K,'metal',x-1.6,x+1.6,CT+.2,CT+2,-8,-5,'#5a6064','d',.02)}
    for(const x of[32,75.5]){K.rod('metal',[x,CT+2,-6],[x,CT+6.4,-6],.05,'#6a7074',6);K.sphere('basic',.09,x,CT+6.5,-6,HDR('#ff2a1a',9),8)}})}
// signs, canopies and Christmas dressing of the Headrow front
function headrow(K,S,E,LP,L){const warm=[1,.74,.42];
  { // TK MAXX: a red lit box across the stone bay, blade signs, canopy with a glowing edge
    const a=28.65+PW/2,b=35.35-PW/2,x=(a+b)/2,y=gy(K,x),v=y+4.55;
    box(K,'metal',a-.02,b+.02,v-.78,v+.82,-.4,.2,'#1b1c1e','b',.02);Q(K,'basic',a+.06,b-.06,v-.7,v+.74,.206,HDR(RED,1.05));letters(K,S,'TK MAXX',x,v+.02,1.0,.21,'#fff4ec',4.6,{max:b-a-.7,ls:0});lamp(K,[x,v-.3,1.6],[0,-.35,-1],[1,.1,.08],9);lamp(K,[x,v-.9,.7],[0,-1,.2],[1,.12,.08],8);
    box(K,'metal',a-.5,b+.5,y+3.28,y+3.46,-.35,1.55,'#2b2e30','',.02);box(K,'basic',a-.46,b+.46,y+3.33,y+3.4,1.55,1.556,HDR('#ff2018',3.4),'btdlr');for(let i=0;i<5;i++)K.add(new T.CircleGeometry(.07,12),'basic',HDR('#fff0dc',26),new T.Matrix4().makeRotationX(PI/2).setPosition(a+(b-a)*(i+.5)/5,y+3.275,.75));for(const q of[a-.2,b+.2])K.rod('chrome',[q,y+3.46,1.4],[q,y+5.3,.0],.022,'#aeb4b6',6);
    for(const q of[a-1.02,b+1.02])blade(K,S,q,y+5.6,.22,1.0,2.6,'TK MAXX',RED,1.1,'#fff4ec',{vert:1,fk:4,I:1.6});
    for(const q of[a-.95,b+.95])tree(K,q+(q<x?-.15:.15),gy(K,q,.75)+.0,.72,2.3,['#ffd08a','#ffd08a','#ff5a3a']);garland(K,a-.4,b+.4,y+3.2,1.6,.0,{});
    curtain(K,a+.1,b-.1,HEAD-.1,-.1,'#fff0d0',2.2,.36);LP.solid.push({x:0,z:0,r:0});LP.solid.pop();for(const q of[a-1.1,b+1.1]){const p=world(K,q,0,.72);LP.solid.push({x:p.x,z:p.z,r:.32})}
    star(K,x,18.9,.42,1.5)}
  { // offices: dark steel portal through two bays with fins, name in small letters
    const p=36.8/6,a=35.35+p*2+PW/2,b=35.35+p*4-PW/2,y=gy(K,(a+b)/2);box(K,'metal',a-.12,b+.12,HEAD-1.25,HEAD-.35,-.38,.3,'#202325','b',.02);sign(K,S,'BROAD GATE',(a+b)/2,HEAD-.8,.42,.312,HDR('#fff3e0',3),THIN,14);for(let i=0;i<4;i++)box(K,'metal',a+.1,b-.1,HEAD-2-.45*i,HEAD-1.88-.45*i,.05,.32,'#2b2e30','b',.01)}
  { // ARGOS in the east stone bay
    const a=72.15+PW/2,b=78.85-PW/2,x=(a+b)/2,y=gy(K,x),v=y+4.2;box(K,'chrome',a,b,v-.86,v-.8,-.38,-.2,'#8d9496','b');letters(K,S,'Argos',x,v,1.05,-.36,'#ff2a1e',4.2,{max:4.6,font:'900 98px "Arial Rounded MT Bold","Arial Black",Arial,sans-serif'});lamp(K,[x,v,1],[0,-.3,-1],[1,.16,.1],6);
    for(const q of[a-1,b+1])blade(K,S,q,y+4.9,.2,1.1,.9,'Argos','#c4141b',1,'#fff',{I:1,font:'900 98px "Arial Rounded MT Bold","Arial Black",Arial,sans-serif'})}
  blade(K,S,PW/2,gy(K,.6)+4.4,.18,.8,1.9,'TK MAXX',RED,1.1,'#fff4ec',{vert:1,fk:4});
  // garlands of light from pier to pier under the cornice, stars on the stone bays
  for(let i=0;i<18;i++){const a=L*i/18,b=L*(i+1)/18;bulbs(K,t=>[a+(b-a)*t,BC-.02-.9*4*t*(1-t)*.55,.68],LOW?14:26,'#dfeaff',10,.021)}
  star(K,75.5,18.9,.42,1.5);
  for(const u of[28.5,35.5,72,79])uplight(K,u,BC+.82,.25,warm,14);for(const u of[7,14,21,42,53.7,65,86,93,100])uplight(K,u,BC+.82,.25,warm,7,u!==14&&u!==93);
  for(const u of[27.2,80.3])downpipe(K,u,WC-.1,BC+.8,-.06,'#3b3f41');cam(K,29.2,HEAD-.6,.02,.5);cam(K,78,HEAD-.6,.02,-.5);alarm(K,50,HEAD+.1,.01,'#c9b13a')}
function star(K,u,v,w,r,c='#fff2d0'){const n=8,P=(i,q)=>{const a=PI/2+i*PI/n,k=i%4===0?1:i%2===0?.62:.2;return[u+Math.cos(a)*r*k,v+Math.sin(a)*r*k*(i%8===0?1.25:1),w+q]};for(let i=0;i<2*n;i++){const a=P(i,0),b=P(i+1,0),m=LOW?4:11;K.rod('metal',a,b,.014,'#8f8a78',4);bulbs(K,t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,w+.02],m,c,12,.02)}K.rod('metal',[u,v+r*1.25,w],[u,v+r*1.25,.1],.016,'#3a3a36',4);K.rod('metal',[u,v-r*1.2,w],[u,v-r*1.2,.1],.016,'#3a3a36',4)}
// Mark Lane: loading docks, shutters and fire doors under a blind stone wall
function back(K,S,E,L){const X=[],D=[[12,4.6,'shutter'],[18.4,4.6,'shutter'],[27,1.1,'door'],[44,2.2,'door'],[60,4.2,'shutter'],[74,1.1,'door']];
  for(const[u,w,t]of D){const y=gy(K,u),h=t==='door'?2.2:3.1,a=u-w/2,b=u+w/2;X.push([[a,y+.02],[b,y+.02],[b,y+h],[a,y+h]]);
    if(t==='shutter'){for(let v=y;v<y+h-.05;v+=.1)K.loft('metal',[1,0].map(s=>[[a+(b-a)*s,v,-.34],[a+(b-a)*s,v+.03,-.31],[a+(b-a)*s,v+.07,-.31],[a+(b-a)*s,v+.1,-.34]]),'#6b7073',{close:false});for(const q of[a-.18,b+.18]){box(K,'metal',q-.09,q+.09,y-.3,y+1,.0,.2,'#c49a1c','b',.02)}decal(K,'keep',u,y+1.6,.8,-.3)}
    else{for(let i=0;i<Math.round(w/1.1);i++)box(K,'metal',a+i*1.1+.02,a+(i+1)*1.1-.02,y,y+h,-.3,-.24,'#39424a','b',.01);K.rod('chrome',[u+.3,y+1,-.2],[u+.3,y+1.2,-.2],.015,'#aaa',5)}
    box(K,'metal',u-.2,u+.2,y+h+.35,y+h+.52,0,.2,'#2a2d2f','b');K.quad('basic',[u-.17,y+h+.345,.19],[u-.17,y+h+.345,.02],[u+.17,y+h+.345,.02],[u+.17,y+h+.345,.19],UV,HDR('#ffdca0',12));lamp(K,[u,y+h+.3,.35],[0,-1,.25],[1,.8,.5],10)}
  K.wall('ash',[[0,gy(K,0)-.5],[L,gy(K,L)-.5],[L,BC],[0,BC]],X,0,.36,STONE2);box(K,'metal',30,42,gy(K,36)+3.1,gy(K,36)+3.7,.02,.5,'#6b7276','b',.02);downpipe(K,35,BC-.1,gy(K,35),0);downpipe(K,67,BC-.1,gy(K,67),0);decal(K,'cctv',29.4,gy(K,29.4)+2,.4,.01);
  for(const u of[23,52,84]){box(K,'metal',u-.5,u+.5,gy(K,u,.8)-.1,gy(K,u,.8)+1.15,.1,.95,pick(['#23422f','#20344f','#3b3f41']),'b',.03);box(K,'gloss',u-.53,u+.53,gy(K,u,.8)+1.13,gy(K,u,.8)+1.22,.06,1,'#17191b','',.02)}}
