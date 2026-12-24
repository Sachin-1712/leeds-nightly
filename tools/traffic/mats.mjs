// surface table. c = colour (sRGB hex), r rough, m metal, g group (what the shader does with it, see traffic.js), glass = second pass
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,H=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const A=2048,cell=(x,y,w,h)=>(u,v)=>[(x+4+u*(w-8))/A,1-(y+h-3-v*(h-6))/A]; // atlas cell, v up
export const CELL={blind:[0,0,512,112],num:[512,0,128,112],plateF:[640,0,256,56],plateR:[896,0,256,56],ad:[1152,0,896,128],fleet:[0,896,896,168],rearad:[0,1072,512,368],taxi:[512,1072,256,64],taxiR:[768,1072,256,64],badge:[1024,1072,160,160],grille:[1200,1072,256,128],bag:[1472,1072,256,256]};
const C=k=>cell(...CELL[k]);
export const G={plain:0,paint:1,paint2:2,atlas:3,blind:4,plate:5,head:6,drl:7,tail:8,brake:9,indL:10,indR:11,rev:12,inside:13,taxi:14,glow:15,ad:16,paint3:17,tube:18,headM:19};
const m=(c,r,me=0,g=0,x={})=>({c:H(c),r,m:me,g:G[g]||0,...x});
export const MATS={
 paint:m('#ffffff',.32,.0,'paint'),paint2:m('#ffffff',.32,0,'paint2'),paint3:m('#ffffff',.32,0,'paint3'),face:m('#b9bcc2',.34,.15),line:m('#060708',.8),frit:m('#08090a',.12),dark:m('#101214',.62),trim:m('#0b0c0d',.7),blackg:m('#07080a',.2),well:m('#050505',.95),grey:m('#3c3f43',.5),white:m('#cfd0cc',.4),black:m('#0a0b0d',.24),
 chrome:m('#c9ccd0',.18,.95),steel:m('#6d7072',.5,.55),alloy:m('#a9adb1',.32,.75),alloyL:m('#5d6063',.42,.6),alloyD:m('#34373a',.35,.7),alloyDL:m('#1f2123',.42,.6),rimd:m('#141517',.7,.3),disc:m('#5b5550',.42,.8),tyre:m('#111213',.86),redback:m('#3a0605',.35,.2),yellow:m('#b8900f',.6),
 // lamps
 head:m('#ffffff',.3,0,'head',{noao:1}),headM:m('#ffffff',.3,0,'headM',{noao:1}),drl:m('#ffffff',.3,0,'drl',{noao:1}),tail:m('#ff2010',.3,0,'tail',{noao:1}),brakeH:m('#ff2010',.25,0,'brake',{noao:1}),indL:m('#ff8a10',.3,0,'indL',{noao:1}),indR:m('#ff8a10',.3,0,'indR',{noao:1}),rev:m('#d8d8d8',.3,0,'rev',{noao:1}),
 // drawn surfaces
 blindF:m('#ffffff',.3,0,'blind',{noao:1,uv:(p,n)=>C('blind')((p[0]+.86)/1.72*1,n==='decker'?(p[1]-2.66)/.4:(p[1]-2.55)/.34)}),blindN:m('#ffffff',.3,0,'blind',{noao:1,uv:p=>C('num')(.5-p[0]/.44,(p[1]-2.34)/.28)}),
 blindS:m('#ffffff',.3,0,'blind',{noao:1,uv:(p,n)=>n==='decker'?C('blind')(1-(p[2]-2.75)/1.2,(p[1]-2.52)/.2):C('blind')(1-(p[2]-1.45)/1.1,(p[1]-2.16)/.28)}),
 ad:m('#ffffff',.35,0,'ad',{uv:p=>C('ad')((p[2]+3.3)/5.2,(p[1]-2.52)/.58)}),adR:m('#ffffff',.35,0,'ad',{uv:p=>C('ad')(1-(p[2]+3.1)/2.8,(p[1]-2.56)/.5)}),rearad:m('#ffffff',.35,0,'atlas',{uv:p=>C('rearad')(.5-p[0]/1.9,(p[1]-2.42)/.68)}),
 fleet:m('#ffffff',.35,0,'paint',{fl:1,uv:(p,n)=>C('fleet')(1-(p[2]-FZ[n])/2.1,(p[1]-.62)/.4)}),fleetM:m('#ffffff',.35,0,'paint',{fl:1,uv:(p,n)=>C('fleet')((p[2]-FZ[n])/2.1,(p[1]-.62)/.4)}),
 plateF:m('#ffffff',.4,0,'plate',{pl:'plateF'}),plateR:m('#ffffff',.4,0,'plate',{pl:'plateR'}),taxi:m('#ffffff',.4,0,'taxi',{noao:1,pl:'taxi'}),taxiR:m('#ffffff',.4,0,'taxi',{noao:1,pl:'taxiR'}),badge:m('#ffffff',.4,0,'atlas',{pl:'badge'}),grille:m('#ffffff',.4,.3,'atlas',{pl:'grille'}),bag:m('#ffffff',.7,0,'atlas',{pl:'bag'}),
 // lit saloon of a bus
 floorL:m('#4a4d55',.6,0,'inside'),ceilL:m('#dcdcd4',.6,0,'inside'),wallL:m('#a9a8a6',.6,0,'inside'),tubeL:m('#fffaf0',.4,0,'tube',{noao:1}),seatL:m('#33245c',.8,0,'inside'),yellowL:m('#d8b024',.5,0,'inside'),pole:m('#d8b024',.35,0,'inside'),
 cA:m('#23262d',.85,0,'inside'),cB:m('#2b3650',.85,0,'inside'),cC:m('#7a2b2e',.85,0,'inside'),cD:m('#7f7460',.85,0,'inside'),cE:m('#3f4b3a',.85,0,'inside'),cF:m('#77777a',.85,0,'inside'),skA:m('#c99a7c',.6,0,'inside'),skB:m('#8d5b3c',.6,0,'inside'),skC:m('#5a3825',.6,0,'inside'),hA:m('#1a1512',.8,0,'inside'),hB:m('#4a3222',.8,0,'inside'),hC:m('#8a6c42',.8,0,'inside'),
 // dark interiors of cars, and cabs
 seatD:m('#15161a',.85),dash:m('#0e0f11',.7),dashglow:m('#9fd0ff',.4,0,'glow',{noao:1}),cloth:m('#1b1d22',.85),
 // glass pass. c = tint, r = how much it hides
 win:m('#0a0d10',.30,0,0,{glass:1}),winD:m('#050607',.62,0,0,{glass:1}),screen:m('#0a0d10',.20,0,0,{glass:1}),lens:m('#c8ced6',.06,0,0,{glass:1}),lensR:m('#6a0503',.30,0,0,{glass:1})};
for(const k of Object.keys(MATS))if(/^(c[A-F]|sk.|h[ABC])$/.test(k))MATS[k+'X']={...MATS[k],g:0};MATS.steelL=MATS.rimd;MATS.blackL=MATS.black;
const FZ={decker:-1.25,single:-1.35};
for(const k in MATS){const M=MATS[k];if(M.pl){const c=C(M.pl);M.uv=null;M.cell=c}}
