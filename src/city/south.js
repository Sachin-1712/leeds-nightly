// The Headrow south frontage and the outside of the driving loop.
// Endpoints run left to right as seen from the pavement. Roof levels are absolute.
import * as T from 'three';
import {frame,arch,band,LOW,rnd,rr,pick} from '../kit.js';
import {shop,win,voussoirs,CORN,STR,SAN,SER,THIN,HDR,downpipe} from '../parts.js';
import {sign,decal,tile} from '../tex.js';
import {groundAt} from './terrain.js';

const stone='#c9baa2',iron='#22282b',brick='#ad9490';
const world=(K,u,v,w)=>new T.Vector3(u,v,w).applyMatrix4(K.M);
const level=(K,x,z=0)=>{const p=world(K,x,0,z);return groundAt(p.x,-p.z).y-p.y};
const box=(K,m,a,b,c,d,z,w,t,skip='b')=>K.box(m,a,b,c,d,z,w,t,skip,0);

// A deep reveal cut in the masonry with a room from the shared parallax atlas.
function sash(K,X,x,y,w,h,c,wide=false){
 const a=x-w/2,b=x+w/2,Y=y+h,lit=rnd()<.245,cell=Math.floor(rnd()*4),u=cell*.25+.003,v=lit?.004:.504;
 X.push([[a,y],[b,y],[b,Y],[a,Y]]);
 const l=lit?rr(.38,.94):rr(.58,1.1);
 K.quad('win',[a,y,-.19],[b,y,-.19],[b,Y,-.19],[a,Y,-.19],[[u,v],[u+.244,v],[u+.244,v+.492],[u,v+.492]],[l,l,l],(Math.floor(rnd()*8)+.5)/8);
 const bar=(a,b,y,Y)=>box(K,'paint',a,b,y,Y,-.19,-.14,c,LOW?'btdlr':'b');
 for(const t of [a,b-.055])bar(t,t+.055,y,Y);
 bar(a,b,y+h*.66,y+h*.66+.05);
 if(!LOW){bar(a,b,y,y+.055);bar(a,b,Y-.055,Y)}
 for(const q of wide?[.25,.75]:[.5])bar(a+w*q-.019,a+w*q+.019,y,Y);
 box(K,'stone',a-.085,b+.085,y-.125,y,-.2,.1,stone);
}

export function buildSouth(K,S,E,LP){
 LP.solid??=[];
 function front(A,B,roof,fl,shops=[],style='row',depth=10){
  const y=groundAt((A[0]+B[0])/2,(A[1]+B[1])/2).y,{m,L}=frame(A,B,y,'W'),H=roof-y;
  const core=style==='core',minor=style==='lane',ash=style==='ash',pub=style==='pub',main=!minor&&!core;
  const mat=ash?'ash':core?'brickp':'brickv',t=ash?'#eee9dd':core?'#a58478':brick;
  K.at(m,()=>{
   const pt=(x,z)=>{const p=world(K,x,0,z);return [p.x,-p.z]};
   LP.solid.push({poly:[A,B,pt(L,-depth),pt(0,-depth)]});
   const G=4.15,X=[],base=Math.min(-1,level(K,0)-.4,level(K,L)-.4);
   K.facade(L,H+.8,()=>{
    box(K,mat,0,L,base,H-.25,-depth,-.28,t,'fd');
    for(const a of [0,L-.025])box(K,mat,a,a+.025,base,H-.12,-.31,-.001,t,'bd');
    box(K,'slate',0,L,H-.27,H-.19,-depth,-.01,'#717477','d');
    if(style==='nero')return nero(K,S,E,LP,L,H);
    if(style==='theatre')return theatre(K,S,LP,L,H);
    if(style==='atrium')return atrium(K,S,LP,L,H);
    if(pub)return publicHouse(K,S,E,LP,L,H);
    const count=Math.max(1,Math.round(L/(core?5:ash?4.1:2.85))),pitch=L/count,step=(H-G-.7)/fl;
    for(let i=0;i<count;i++){
     const x=(i+.5)*pitch;
     for(let j=0;j<fl;j++){
      const v=G+step*j+.53,w=Math.min(pitch*.65,ash?2.6:core?3.6:1.65),h=step-.99;
      sash(K,X,x,v,w,h,core?iron:ash?'#c1b493':'#c3bbb0',ash||core);
      if(!core)box(K,'stone',x-w/2-.1,x+w/2+.1,v+h,v+h+.18,0,.068,stone);
     }
     if(ash&&fl===2){
      // Square stone pilasters, inset spandrels and the open roof balustrade.
      box(K,'ash',x-pitch*.326,x+pitch*.326,G+step-.22,G+step+.22,0,.095,'#d0c6af');
      for(const j of [-1,1])box(K,'stone',x+j*pitch*.345-.06,x+j*pitch*.345+.06,G,H-.68,0,.14,stone);
      box(K,'stone',x-pitch*.5,x+pitch*.5,H+.69,H+.82,-.31,.11,stone);
      box(K,'ash',x-pitch*.5,x-pitch*.5+.31,H,H+.99,-.36,.14,stone);
      if(!LOW){
       const cx=x-pitch*.5+.13,cy=H-2.15;
       const ring=new T.TorusGeometry(.31,.045,4,16);
       ring.scale(1,1.41,1);
       K.add(ring,'metal','#867e6c',new T.Matrix4().makeTranslation(cx,cy,.25));
       box(K,'stone',cx-.22,cx+.22,cy+.44,cy+.54,.14,.32,stone);
      }
      if(!LOW)for(let j=1;j<12;j++)K.lathe('stone',[[.087,0],[.047,.24],[.081,.43],[.073,.65]],x+pitch*(j/12-.5),H+.08,-.1,stone,5);
     }
     if(core||ash)box(K,core?mat:'stone',i*pitch,i*pitch+(core?.56:.21),G,H-.4,0,.18,core?t:stone);
    }
    K.wall(mat,[[0,G-.12],[L,G-.12],[L,H],[0,H]],X,0,.21,t);
    K.mould('stone',0,L,H-.72,0,CORN,stone);
    K.mould('stone',0,L,G,.02,STR,stone);
    box(K,'stone',0,L,G-.14,G,-.26,.19,stone);
    box(K,'stone',0,L,H-.07,H+.1,-.48,.17,stone);
    if(style==='seam')streetPlaque(K,S,A[0]<-30?1.48:L-1.48,'THE HEADROW');
    if(!LOW&&A[0]===134.3)streetPlaque(K,S,L-1.34,'VICAR LANE');
    if(!LOW&&main&&L>11)for(let j=1;j<fl;j++)K.mould('stone',0,L,G+j*step+.18,.024,STR,stone);
    if(core||ash||L>18&&main)for(let i=0;i<count;i+=core?2:3)uplight(K,LP,i*pitch+.27,G+.45);
    if(main&&!LOW&&L>6)downpipe(K,.145,H-.75,level(K,.145)-.1);
    if(!shops.length){
     box(K,mat,0,L,base,G,-.3,0,t);
     if(L>5)service(K,S,LP,L,G);
     return;
    }
    let a=0;
    for(const [name,bg,ty='gift',weight=1] of shops){
     const b=a+L*weight/shops.reduce((n,s)=>n+(s[3]||1),0),v=level(K,(a+b)/2);
     K.at(new T.Matrix4().makeTranslation(0,v,0),()=>{
      if(!LOW&&/^(CAFF? NERO|GREGGS|CRASH RECORDS|WENDY'S|THE CORE|HOWL|THE OLD RED BUS STATION|HIND|B? NOODLES|EAST END)$/.test(name))blade(K,S,b-.23,name,bg);
      if(minor||core||A[0]>31||style==='seam'){
       const scale=Math.min(1,depth/1.56);
       K.at(new T.Matrix4().makeScale(1,1,scale),()=>K.lamp((x,y,z,nx,ny,nz)=>.28+.33*Math.max(0,ny),()=>display(K,S,E,a,b,G-v-.1,name,bg,ty)));
       if(ty==='cafe')garland(K,a+.18,b-.18,G-v-.94,.23);
       return;
      }
      shop(K,S,E,{u0:a,u1:b,top:G-v-.1,name:name==='CRASH RECORDS'?'':name,bg,pil:bg,ty,cafe:ty==='cafe',font:ty==='cafe'?SER:SAN,
       lo:LOW,depth:Math.min(depth-.2,3.7),L:rr(.7,1.2),fg:'#fff4dd',glow:2.8});
      if(ty==='cafe')garland(K,a+.18,b-.18,G-v-.86,.19);
      if(name==='CRASH RECORDS'){
       box(K,'basic',a+.35,b-.35,G-v-.788,G-v-.16,.046,.05,[.84,.535,.009],'btdlr');
       sign(K,S,name,(a+b)/2,G-v-.46,.355,.069,[.013,.012,.008],SAN,3,'sign',b-a-.85);
       decal(K,'gig',a+.93,1.35,.81,-.111);
       decal(K,'flyers',b-.83,1.27,.76,-.108);
      }
     });
     a=b;
    }
   },{gnd:0,s:LOW?(minor?9:15):(minor?12:core?14:22)});
  });
 }
 // 1306030744, 747 and 746. Leave the service alley clear.
 front([-78.9,120.4],[-112.6,126.8],19.2,3,[["DANIEL'S VAPES",'#232434','phone',6],['GREGGS','#174377','cafe',7],['TEAPRESSO','#354735','cafe',5],['AZ NAILS','#7c4d51','beauty',4.6],['HIND','#383435','barber',5],['CAFFÈ NERO','#175060','cafe',6.7]]);
 front([-112.6,126.8],[-116.1,124.3],19.2,3,[],'nero',3);
 front([-116.1,124.3],[-117.6,109.2],19.2,3,[],'lane',5);
 front([-64.1,117.9],[-74.4,119.8],15.7,2,[['THE HORSE & TRUMPET','#432621','cafe']],'pub',15);
 front([-43.7,114.1],[-64.1,117.9],15.2,3,[['TESCO EXPRESS','#5d4e4a','grocer'],['CITY NEWS','#252e38','gift']],'seam',1.04);
 front([-43.79,113],[-43.7,114.1],15.2,3,[],'lane',1);
 // The Briggate corner is already built almost to its parapet. A short
 // chamfer closes the remaining 50 cm without a second shop behind it.
 front([-28.2,110.5],[-28.25,110],15.6,3,[],'lane',.44);
 // 205650046. Stop at the existing Wendy's and turn the return down Vicar Lane.
 front([-15.4,109.6],[-28.2,110.5],15.6,3,[['YEAR DOT','#4b3330','gift',4],["WENDY'S",'#a51d27','cafe',9]],'seam',.42);
 front([.7,107.2],[-15.4,109.6],14.8,2,[['CRASH RECORDS','#c99619','books'],['DIAMOND VAPES','#272333','phone'],['STITCHES','#2c4a47','barber'],['PROHIBITION HAIR','#292929','barber']],'ash');
 front([16.4,104.1],[.7,107.2],14.8,2,[['THE CHICKEN SHOP','#993633','cafe',6],['CUP + LID','#304045','gift',5],['BÒ NOODLES','#513733','cafe',5]],'ash');
 front([30.9,100.9],[16.4,104.1],14.8,2,[['ZAN ASIAN','#421f1d','cafe']],'ash');
 front([56.9,95.5],[30.9,100.9],14.2,3,[['EASTGATE BOOKS','#2e4546','books'],['HEADROW HOUSE','#423339','gift'],['THE PANTRY','#434938','cafe']]);
 front([78.2,92.7],[56.9,95.5],12.6,3,[['HILLS','#39454d','gift'],['OPTICIANS','#244851','bank']]);
 front([97.2,89.8],[78.2,92.7],12.6,3,[['KIRKGATE','#343b3e','gift'],['EAST END','#602c28','cafe']]);
 front([100,86.3],[97.2,89.8],12.6,3,[],'lane',4);
 front([94,57],[100,86.3],12.6,3,[['TAILORS',iron],['COFFEE',iron]],'lane');
 // Close the service yards and side streets behind the retail frontage.
 front([-68,105],[-87,108],14.6,3,[],'lane',5);
 front([-116,108],[-141,112],19.9,3,[],'lane',7);
 front([-240,148.4],[-266,153],23.5,3,[],'lane',14);
 front([-265,177],[-232,171.5],24.2,4,[],'lane',13);
 front([148,153],[145,123],13.4,3,[],'lane',9);
 front([111,225.7],[114,247],16.8,3,[],'lane',12);
 front([147,218],[146,197],13.9,3,[],'lane',7);
 front([-52,196],[-25.6,193],17.4,2,[],'lane',6);
 // Former Schofields. Approximate survey gap west of Lands Lane.
 front([-132,121],[-136,130],23,3,[],'atrium',6);
 front([-136,130],[-171,136.3],23,3,[['THE CORE',iron,'bank'],['SPORTS DIRECT',iron,'bank']],'core',19);
 front([-171,136.3],[-194,140.4],23,3,[['HEADROW CENTRE',iron,'bank']],'core',19);
 front([-194,140.4],[-240,148.4],23.5,3,[['CAFÉ',iron,'cafe'],['MARKET HALL',iron,'bank'],['OUTLET',iron,'bank']],'core',16);
 // East side of Vicar Lane and the two returns at Lady Lane.
 const lane=(a,b,h,f=3,s=[])=>front(a,b,h,f,s,'lane');
 lane([126,107],[120,83],12,4,[['VICAR LANE',iron],['PHARMACY','#224533']]);
 lane([120,83],[114,53],12,4,[['MARKET STORES',iron],['NEWS',iron]]);
 front([127.4,127.2],[125,111.9],17.9,4,[['EASTGATE',iron]],'ash');
 front([125,111.9],[127.1,109.2],17.9,4,[],'ash',4);
 lane([127.1,109.2],[159.9,104.5],17.9,4,[['EASTGATE',iron],['TAILORS',iron]]);
 lane([134.3,204.5],[129,147.5],11.7,3,[['HOWL',iron],['MOMMY THAI','#763f36','cafe'],['NUAD THAI',iron],['THE OLD RED BUS STATION','#682b28','cafe',2],['NAILS USA',iron]]);
 lane([137.1,233.8],[136.1,214.6],14.7);


 lane([48,186.2],[73,179.2],16.2);
 lane([73,179.2],[83.6,177],16.2);
 lane([22,193],[48,186.2],18.2);
 lane([10,197],[22,193],19.4,3);
 front([4.2,198.6],[10,197],20.4,3,[],'theatre',6);
 front([1.5,203.8],[4.2,198.6],20.4,3,[],'theatre',6);
 lane([15.8,231],[1.5,203.8],20.4,3);
 churchyard(K,LP);
 closure(K,S,LP,-233,159.6,-23,4,11,31);
 closure(K,S,LP,106.8,65.4,-5.4,-22,9.6,3.4);
 closure(K,S,LP,124.05,218.6,3.5,26,9.6,23.4);
 closure(K,S,LP,1.1,219,6.3,17.5,7,24);
 lane([-18.5,198.4],[3.1,242.3],19.6,3,[['NEWS',iron],['RED DOOR','#792323','barber'],['iSALON',iron,'barber'],['NEW BRIGGATE',iron]]);
}

// Recessed secondary shops, with a raised stall riser and a separate door bay.
function uplightBar(K,x,v){
 box(K,'iron',x-.42,x+.42,v-.1,v,0,.43,iron,'');
 box(K,'basic',x-.4,x+.4,v-.11,v-.1,.07,.39,[4.5,1.3,.22],'');
}
function display(K,S,E,a,b,h,name,bg,ty){
 const n=Math.max(2,Math.ceil((b-a)/1.9)),p=(b-a)/n,d=Math.floor(n/2),v=h-.82;
 const bar=name==='THE OLD RED BUS STATION'||name==='HOWL';
 const warm=bar?'#ffba81':pick(['#ffe6bc','#ffca89','#d7e7ff']),lit=rnd()>.19;
 if(bar){
  for(const t of [a+.28,b-.28])box(K,'brickv',t-.21,t+.21,-1.1,v,-.55,.15,brick);
  for(let j=0;j<3;j++)uplightBar(K,a+(j+.5)*(b-a)/3,v);
 }
 box(K,'paint',a,b,v,h,-.5,.11,bg);
 box(K,'iron',a,b,h-.08,h,-.16,.23,iron);
 sign(K,S,name,(a+b)/2,h-.42,.39,.12,HDR('#fff1db',lit?1.68:.46),THIN,7,'sign',b-a-.43);
 box(K,'int',a,b,-1.2,v,-1.55,-1.45,'#726052','btdlr');
 box(K,'int',a,b,v-.05,v,-1.5,0,iron);
 for(let i=0;i<n;i++){
  const x=a+p*i,z=i===d?-.38:-.1,base=i===d?.04:.42;
  box(K,'granite',x,x+p,-1.7,base,-1.5,0,iron);
  box(K,'paint',x,x+.07,base,v,-.46,.03,bg);
  box(K,'paint',x,x+p,v-.48,v-.42,z-.03,z+.05,bg);
  K.quad('glass',[x,base,z],[x+p,base,z],[x+p,v,z],[x,v,z],[[0,0],[1,0],[1,1],[0,1]]);
  if(i===d){
   // a framed glass door, a mat, and the lit shop behind it
   for(const [p0,p1,y0,y1] of [[x+.07,x+.15,base,v-.48],[x+p-.09,x+p-.01,base,v-.48],[x+.15,x+p-.09,base,base+.2],[x+.15,x+p-.09,v-.58,v-.48]])box(K,'paint',p0,p1,y0,y1,z-.03,z+.035,bg);
   box(K,'chrome',x+.17,x+.2,.86,1.51,z+.03,z+.09,'#ac9e89');
   K.quad('goods',[x+.02,.06,-1.42],[x+p-.02,.06,-1.42],[x+p-.02,v-.12,-1.42],[x+.02,v-.12,-1.42],tile(ty==='cafe'?13:ty==='grocer'?39:35),HDR(warm,lit?.5:.1));
   box(K,'fab',x+.12,x+p-.12,.04,.052,-1.3,z-.05,'#2a2724');
   if(!LOW)decal(K,'hours',x+p*.6,1.65,.33,z+.01);
  }else{
   const c=lit?rr(.045,.22):.025;
   box(K,'basic',x+.06,x+p-.06,.37,v-.18,-1.42,-1.4,HDR(warm,c),'btdlr');
   const cafe=ty==='cafe'||/COFFEE|HOWL|CAF?/.test(name);
   const art=cafe?[4,42,5,13,43]:ty==='grocer'?[46,47,9,39,44]:[37,36,38,35,9,44,45];
   const q=art[(i+name.length)%art.length];
   if(bar){
    box(K,'wood',x,x+p,.41,1.02,-1.16,-.61,'#5d3521');
    box(K,'wood',x,x+p,1.02,1.1,-1.26,-.46,'#ab8957');
    box(K,'iron',x+p/2-.018,x+p/2+.018,.39,v,-.19,-.05,iron);
    box(K,'iron',x,x+p,1.92,1.965,-.17,-.053,iron);
    if(!LOW){
     for(let j=0;j<8;j++){
      const u=x+.1+p*j/9;
      box(K,'gloss',u-.036,u+.036,1.11,1.33,-.86,-.75,['#355331','#6d3d25','#6e4829'][j%3]);
      box(K,'gloss',u-.016,u+.016,1.33,1.41,-.84,-.78,'#504329');
     }
     decal(K,i%2?'gig':'jazz',x+p*.26,1.55,.51,z+.011);
    }
   }else if(cafe||i%3===1){
    K.quad('goods',[x+.09,.71,-1.25],[x+p-.09,.71,-1.25],[x+p-.09,2.49,-1.25],[x+.09,2.49,-1.25],tile(q),HDR(warm,lit?.78:.18));
    box(K,'wood',x,x+p,.43,.87,-1.28,-.53,'#483022');
    box(K,'stone',x,x+p,.86,.925,-1.3,-.51,stone);
    if(cafe){
     K.rod('iron',[x+p/2,v,-.71],[x+p/2,v-.85,-.71],.009,iron,4);
     K.lathe('metal',[[.19,0],[.07,.16],[.035,.22]],x+p/2,v-.9,-.71,'#8f6342',8);
     K.sphere('basic',.058,x+p/2,v-.93,-.71,[6,3.9,1.2],6);
    }
   }else for(let j=0;j<3;j++){
    const y=.51+j*.49;
    box(K,'int',x+.09,x+p-.09,y,y+.04,-1.35,-.62,'#392e29');
    if(!LOW)for(let k=0;k<5;k++)box(K,'int',x+p*(k+.6)/6,x+p*(k+1.4)/6,y+.04,y+rr(.14,.38),-1.1,-.72,pick(['#94603b','#5e6549','#d7cabb','#6b3632']));
   }
  }
  if(!LOW&&i!==d&&i%5===0)decal(K,i%2?'market':'carol',x+p*.27,1.41,.45,z+.006);
  if(lit){
   K.add(new T.CircleGeometry(.044,8),'basic',HDR(warm,27),new T.Matrix4().makeRotationX(Math.PI/2).setPosition(x+p/2,v-.06,-.56));
   const l=world(K,x+p/2,1.9,0),q=new T.Vector3(0,0,1).transformDirection(K.M),[r,g,b]=HDR(warm,1);
   E.push({x:l.x,y:l.y,z:l.z,nx:q.x,nz:q.z,r,g,b,I:.58});
  }
 }
 for(const x of [a,b-.14])box(K,'metal',x,x+.14,-1.7,v,-1.55,.09,bg,'');
}

// Drooping evergreen festoons punctuated by gold lamps and red berries.
function garland(K,a,b,v,z){
 const loops=Math.max(1,Math.round((b-a)/2.35)),n=loops*(LOW?8:18);
 let prev;
 for(let i=0;i<=n;i++){
  const t=i/n,y=v-.26*Math.abs(Math.sin(t*Math.PI*loops)),x=a+(b-a)*t;
  if(prev)K.rod('leaf',prev,[x,y,z],.051,'#193c2a',4);
  prev=[x,y,z];
  if(!LOW)K.rod('leaf',[x,y,z],[x+rr(-.08,.08),y+rr(-.12,.13),z+.105],.032,pick(['#294b2b','#365733','#172f24']),3);
  if(i%3===1&&!LOW)K.sphere('gloss',.055,x,y-.055,z+.06,'#9f1517',5);
  else K.sphere('basic',.022,x,y-.036,z+.083,[15,8.6,2.5],4);
 }
}

function publicHouse(K,S,E,LP,L,H){
 const m=L/2,X=[],Y=[],cream='#d6c5a3',oak='#3d1915',brass='#aa8547',g=4.09;
 const xs=[1.32,2.89,m,L-2.89,L-1.32];
 for(const x of xs){
  const door=x===m,w=door?2.12:1.29,a=x-w/2,b=x+w/2,f=door?level(K,m)-.04:.61,h=3.27-f;
  Y.push(arch(x,f,w,h,'round',18));
  voussoirs(K,x,f,w,h,'round',.145,[stone,cream],{z:.127,bw:.23,key:1,m:'stone'});
  K.extr('wood',band(x,f,w-.07,h-.035,'round',.07,16),0,-.22,-.11,oak,.004);
  for(const k of [a,b-.08])K.box('wood',k,k+.08,f,3.27-w/2,-.24,-.11,oak);
  if(!door){
   box(K,'wood',a,b,.6,.7,-.33,.035,oak);
   box(K,'wood',a,b,2.23,2.3,-.27,-.13,oak);
   box(K,'chrome',a,b,2.26,2.275,-.13,-.12,brass);
   box(K,'pane',a+.08,b-.08,.7,1.63,-.165,-.16,[.26,.22,.13],'btdlr');
   for(const y of [.78,.82,1.51,1.56])box(K,'chrome',a+.08,b-.08,y,y+.016,-.154,-.147,'#e6d8b9');
   sign(K,S,'H & T',x,1.18,.2,-.14,'#fff4d8',SER,4,'gilt',.79);
   if(!LOW)for(let i=-2;i<=2;i++){
    const u=x+i*.18;
    K.rod('chrome',[u-.09,1.39,-.142],[u,1.48,-.142],.006,cream,4);
    K.rod('chrome',[u,1.48,-.142],[u+.09,1.39,-.142],.006,cream,4);
   }
  }else{
   box(K,'granite',a,b,-1.1,.035,-.85,.06,'#807669');
   box(K,'wood',a,b,2.18,2.31,-.34,-.1,oak);
   for(const side of [-1,1]){
    const u=x+side*.49;
    K.box('wood',u-.49,u+.49,.03,.84,-.36,-.25,oak);
    K.box('wood',u-.4,u+.4,.22,.74,-.25,-.207,'#52251b');
    for(const j of [-1,1])K.box('wood',u+j*.439-.051,u+j*.439+.051,.06,2.19,-.36,-.21,oak);
    box(K,'chrome',u-.406,u+.406,.09,.18,-.25,-.199,brass);
    box(K,'wood',u-.45,u+.45,1.84,1.906,-.32,-.21,oak);
    K.rod('chrome',[u-side*.32,.94,-.174],[u-side*.32,1.41,-.174],.022,brass,8);
    for(const h of [.94,1.41])K.rod('chrome',[u-side*.32,h,-.174],[u-side*.32,h,-.33],.016,brass,6);
    K.quad('glass',[u-.42,.84,-.29],[u+.42,.84,-.29],[u+.42,2.18,-.29],[u-.42,2.18,-.29],[[0,0],[1,0],[1,1],[0,1]]);
    sign(K,S,'H & T',u,1.57,.18,-.226,'#f3e5c8',SER,4,'gilt',.67);
   }
   sign(K,S,'PUBLIC BAR',m,2.52,.176,-.07,[1.4,.91,.41],SER,4,'sign',1.42);
  }
  const u=door ? .63 : .56;
  win(K,X,x,4.83,2*u-.13,2.24,{nv:0,mid:.61,frame:cream,lit:x===2.89||x===m});
  win(K,X,x,8.72,2*u-.13,1.94,{type:'round',nv:0,mid:.53,frame:cream,lit:x===L-1.32});
  for(const j of [-1,1]){
   const U=x+j*(u+.008);
   K.box('stone',U-.073,U+.073,4.68,7.15,-.01,.09,stone);
   K.box('stone',U-.073,U+.073,8.59,10.66-u,-.01,.09,stone);
   K.mould('stone',U-.12,U+.12,10.53-u,.04,STR,stone);
  }
  K.extr('stone',band(x,8.72,2*u-.13,1.94,'round',.17,14),0,0,.12,cream);
  K.extr('stone',band(x,4.83,2*u-.07,2.42,'seg',.11,12,.18),0,0,.13,cream);
 }
 K.wall('brickv',[[0,g],[L,g],[L,H],[0,H]],X,0,.22,'#bf978d');
 K.wall('ash',[[0,-1],[L,-1],[L,g],[0,g]],Y,0,.32,'#b9a886');
 shop(K,S,E,{u0:.07,u1:L-.07,top:3.99,fh:.58,base:.55,pane:1.91,w:-.38,bg:oak,pil:oak,cafe:true,ty:'cafe',name:'',warm:'#ffb35a',L:1.23});
 for(const x of [.22,2.105,3.78,L-3.78,L-2.105,L-.22]){
  const r=x===2.105||x===L-2.105?.123:.181;
  K.lathe('stone',[[r*1.25,-.6],[r*1.25,.5],[r,.64],[r,.73],[r*.77,.8],[r*.77,2.29],[r,2.35],[r,2.43],[r*1.42,2.58],[r*1.44,2.65]],x,0,.044,stone,10);
 }
 for(const y of [4.03,4.52,7.54,8.43,H-1.11])K.mould('stone',0,L,y,.02,STR,stone);
 K.mould('stone',0,L,H-.71,0,CORN,cream);
 for(let i=0;i<12;i++)K.box('stone',.22+i*(L-.56)/11,.34+i*(L-.56)/11,H-1.02,H-.42,0,.18,cream);
 K.extr('stone',band(m,0,3.52,4.73,'seg',.14,18,.56),0,0,.27,stone);
 sign(K,S,'HOTEL',m,3.76,.31,.08,'#f3d998',SER,6,'gilt',2.2);
 const title='THE HORSE  &  TRUMPET';
 sign(K,S,title,m,8.02,.57,.038,'#ffca6a',SER,8,'gilt',L-.7);
 sign(K,S,title,m,8.02,.57,.045,[1.76,1.12,.39],SER,8,'sign',L-.7);
 for(const x of [3.72,L-3.72]){
  K.tube('iron',[[x,6.21,.03],[x,7,.37],[x,7,1.08],[x,6.38,1.33],[x,5.87,1.33]],.029,iron,16,6);
  K.lathe('iron',[[.025,4.77],[.086,4.89],[.21,5],[.22,5.07],[.33,5.65],[.39,5.68],[.39,5.75],[.28,5.77],[.06,5.95],[.04,6.1]],x,0,1.33,iron,6);
  K.lathe('basic',[[.227,5.08],[.34,5.65]],x,0,1.33,[5,3.31,1.32],6);
  for(let j=0;j<6;j++){
   const t=Math.PI*j/3,s=Math.sin(t),c=Math.cos(t);
   K.rod('iron',[x+.23*s,5.06,1.33+.23*c],[x+.35*s,5.68,1.33+.35*c],.022,iron,6);
  }
  LP.push({p:world(K,x,5.25,1.33),c:[1,.66,.29],I:6});
 }
 K.rod('iron',[L-.35,6,.02],[L-.35,6,1.33],.035,iron);
 for(const q of [-1,1])K.at(new T.Matrix4().makeRotationY(q*Math.PI/2).setPosition(L-.35,5.32,.76),()=>{
  K.box('wood',-.49,.49,-.6,.6,0,.05,'#1c312c');
  for(const y of [-.55,.54])box(K,'chrome',-.44,.44,y,y+.016,.05,.065,brass);
  sign(K,S,'HORSE',0,.29,.16,.057,'#fadd8f',SER,3,'gilt',.8);
  sign(K,S,'&',0,0,.27,.057,'#fadd8f',SER,3,'gilt',.8);
  sign(K,S,'TRUMPET',0,-.31,.14,.057,'#fadd8f',SER,3,'gilt',.8);
 });
 garland(K,.1,L-.1,4.09,.35);
 for(const x of [.3,L-.3])K.box('brickv',x-.28,x+.28,H-.57,H+1.48,-4,-3,'#b19189');
}

// The work zone sits just inside the driving limit. Continue the sightline through
// the fence to stepped terraces, then turn the street behind an offset block.
function closure(K,S,LP,x,n,dx,dn,width,start){
 const len=Math.hypot(dx,dn),u=dn/len,v=-dx/len;
 const {m}=frame([x,n],[x+u,n+v],groundAt(x,n).y,'W');
 K.at(m,()=>{
  const pt=(a,z)=>{const p=world(K,a,0,z);return [p.x,-p.z]};
  // checkpoint: traffic passes through a 3.2 m opening in each lane; the visitor's car and walkers stop here
  const half=width/2+.24,lc=width>8?width/4:0,ISL=lc?[[-half,-lc-1.6],[1.6-lc,lc-1.6],[lc+1.6,half]]:[[-half,-1.6],[1.6,half]],N=ISL.length;
  LP.solid.push({poly:[pt(-half,.34),pt(half,.34),pt(half,-.34),pt(-half,-.34)]});
  const red='#b93922',white=[.93,.91,.83];
  for(let i=0;i<N;i++){
   const [a,b]=ISL[i],w=b-a,c=(a+b)/2,y=level(K,c);
   K.at(new T.Matrix4().makeTranslation(0,y,0),()=>{
    for(const j of [a+.11,b-.11]){
     box(K,'iron',j-.088,j+.088,-.09,.086,-.36,.36,'#20201e','');
     box(K,'gloss',j-.041,j+.041,.07,.99,-.072,.072,red,'');
    }
    for(const h of [.16,.74,.99])K.box('gloss',a,b,h,h+.087,-.057,.057,red,'',.009);
    for(let k=1;k<12;k++){
     const j=a+.07+(b-a-.14)*k/12;
     box(K,'gloss',j-.025,j+.025,.24,.75,-.023,.023,red,'');
    }
    box(K,'paint',a+.08,b-.08,.82,.996,-.05,.05,'#cd2816','');
    for(let j=0;j<3;j++){
     const t=a+.11+j*(w-.22)/3;
     box(K,'basic',t,t+(w-.22)/6,.83,.986,.05,.055,white,'btdlr');
    }
    {
     box(K,'gloss',c-.081,c+.081,1.06,1.21,-.08,.08,'#e9b131','');
     K.sphere('basic',.078,c,1.246,0,[14,3.4,.09],9);
     LP.push({p:world(K,c,1.27,.09),c:[1,.29,.033],I:.68});
    }
   });
  }
  const sc=lc?0:(ISL[1][0]+ISL[1][1])/2,sw=Math.min(1,(lc?lc-1.6:(half-1.6)/2)-.06),sy=level(K,sc);
  box(K,'paint',sc-sw,sc+sw,sy+.23,sy+.74,.067,.115,'#a11912','');
  sign(K,S,'ACCESS ONLY',sc,sy+.48,.21*sw,.12,[1.23,1.22,1.08],SAN,2,'sign',1.86*sw);
  // A skirt just below the last triangles of the district ground.
  const zEnd=start+45;
  for(let j=-5;j<5;j++)for(let k=start-4;k<zEnd;k+=3){
   const a=j*4,b=a+4,p=(t,z)=>[t,level(K,t,-z)-.15,-z];
   K.quad('iron',p(a,k),p(b,k),p(b,k+3),p(a,k+3),[[0,0],[4,0],[4,3],[0,3]],'#3a3b40');
  }
  for(const side of [-1,1]){
   for(let j=0;j<2;j++){
    const z=-start-6-j*21,r=side*(half+1.17),y=level(K,r,z);
    K.rod('metal',[r,y-.38,z],[r,y+7.2,z],.085,'#3a4146');
    K.rod('metal',[r,y+7.2,z],[r-side*1.83,y+7.4,z],.047,'#474f55');
    const c=r-side*1.83;
    box(K,'metal',c-.49,c+.49,y+7.28,y+7.52,z-.19,z+.19,iron,'');
    box(K,'basic',c-.42,c+.42,y+7.24,y+7.28,z-.16,z+.16,[11,8.3,5.3],'');
    LP.push({p:world(K,c,y+7.13,z),c:[1,.71,.42],I:32});
   }
  }
  function terrace(mx,w,h){
   K.at(mx,()=>{
    box(K,'brickp',0,w,-6,h,-14,0,'#9b8176','');
    box(K,'stone',0,w,h-.41,h,-.2,.32,stone);
    box(K,'metal',0,w,3.2,3.75,0,.22,iron);
    for(let i=1.5;i<w;i+=3){
     for(let j=0;j<h-2.75;j+=3.4){
      const y=j+.58,lit=rnd()<(j?.29:.68),s=rr(.03,.32);
      box(K,lit?'basic':'paint',i-1.02,i+1.02,y,y+2.08,0,.024,lit?[s,s*.7,s*.44]:iron,'btdlr');
      box(K,'paint',i-.046,i+.046,y,y+2.08,.024,.11,iron,'btdlr');
      box(K,'stone',i-1.07,i+1.07,y-.12,y,.02,.19,stone);
     }
    }
   });
  }
  const matrix=(x,z,a=0)=>new T.Matrix4().makeRotationY(a).setPosition(x,level(K,x,z),z);
  terrace(matrix(-half-5,-start,Math.PI/2),42,16);
  terrace(matrix(half+5,-start-42,-Math.PI/2),42,21);
  terrace(matrix(-21,-start-39),26,19);
  terrace(matrix(-46,-start-26),26,17);
  terrace(matrix(18,-start-28),24,16);
  terrace(matrix(3,-start-48),29,25);
 });
}

// Grey stone entrance beneath the Grand's red-brick tower, with a fan of
// recessed arches and tall paired lights around the upper gallery.
function theatre(K,S,LP,L,H){
 const X=[],m=L/2,slate='#5e6270',buff='#af9f8d',w=Math.min(3.7,L-.96);
 for(const x of [m-L*.22,m,m+L*.22]){
  const a=Math.min(.98,L*.142);
  win(K,X,x,6.9,a,4.95,{type:'round',frame:iron,lit:rnd()<.55,mid:.46,nv:0,sc:buff});
  voussoirs(K,x,6.9,a,4.95,'round',.21,['#8e4938','#a96148'],{m:'terra',bw:.21,z:.085});
  for(const side of [-1,1])box(K,'terra',x+side*(a/2+.088)-.065,x+side*(a/2+.088)+.065,6.7,11.85-a/2,0,.13,'#914d36');
 }
 K.wall('brickv',[[0,6],[L,6],[L,H],[0,H]],X,0,.22,'#ae897c');
 K.wall('ash',[[0,-1],[L,-1],[L,6],[0,6]],[arch(m,-.4,w,4.76,'round',20)],0,.43,buff);
 for(let j=0;j<4;j++)K.extr('stone',band(m,-.4,w+j*.26,4.76+j*.13,'round',.111,20),0,-.21,.21-j*.04,buff);
 for(const j of [-1,1]){
  const x=m+j*w/4;
  K.box('wood',x-w/4,x+w/4,-1,4.41,-.51,-.42,'#482e26');
  box(K,'pane',x-w*.2,x+w*.2,.61,2.45,-.42,-.4,[.14,.07,.031],'btdlr');
  box(K,'wood',x-w*.21,x+w*.21,1.95,2,-.38,-.33,'#45231d');
  box(K,'wood',x-.032,x+.032,.61,2.45,-.4,-.32,'#45231d');
  K.rod('chrome',[x-j*.43,.9,-.36],[x-j*.43,1.62,-.36],.023,'#b59966');
  for(let k=0;k<10;k++)box(K,'stone',j<0?0:m+w/2,j<0?m-w/2:L,k*.41,k*.41+.396,-.03,.125,buff);
 }
 sign(K,S,'GRAND THEATRE',m,5.42,.35,.1,[1.5,1,.53],SER,6,'sign',L-.6);
 for(const y of [5.92,6.51,12.62,H-.65])K.mould('stone',0,L,y,.05,y>H-1?CORN:STR,buff);
 for(let j=0;j<L-.18;j+=.32)box(K,'stone',j,j+.145,H-.88,H-.51,0,.24,buff);
 const peak=H+3.8;
 K.quad('slate',[0,H,-.08],[L,H,-.08],[L-.9,peak,-1.6],[.9,peak,-1.6],[[0,0],[L,0],[L,4],[0,4]],slate);
 box(K,'slate',.85,L-.85,H-.2,peak,-5,-1.6,slate,'');
 uplight(K,LP,.43,5.06);
}

function uplight(K,LP,x,y){
 box(K,'metal',x-.22,x+.22,y-.11,y+.04,0,.42,iron,'');
 box(K,'basic',x-.17,x+.17,y+.04,y+.061,.15,.38,[9.6,6.22,3.8],'');
 LP.push({p:world(K,x,y+.55,.69),I:4,c:[1,.66,.42]});
}

function churchyard(K,LP){
 const A=[-35,186],B=[-23.4,188.7],C=[-15.1,198.1];
 for(const [a,b] of [[A,B],[B,C]]){
  const {m,L}=frame(a,b,groundAt(...a).y,'W');
  // Inside the bend the churchyard is on the left travelling north.
  K.at(m,()=>{
   const v=world(K,L,0,-.48),u=world(K,0,0,-.48);
   LP.solid.push({poly:[a,b,[v.x,-v.z],[u.x,-u.z]]});
   const N=Math.ceil(L/2.5),w=L/N;
   for(let j=0;j<N;j++){
    const x=j*w,y=level(K,x+w/2);
    box(K,'ash',x,x+w,y-.65,y+.42,-.47,.03,'#998a78','');
    box(K,'stone',x,x+w,y+.42,y+.5,-.5,.08,stone,'');
    for(const t of [.63,1.62])box(K,'iron',x,x+w,y+t,y+t+.043,-.23,-.15,iron,'');
    for(let k=0;k<14;k++){
     const q=x+w*k/14;
     box(K,'iron',q-.014,q+.014,y+.47,y+1.81,-.21,-.18,iron,'');
     if(!LOW)K.lathe('iron',[[.018,0],[.047,.05],[0,.17]],q,y+1.76,-.195,iron,4);
    }
    if(j%2===0){
     K.box('ash',x-.23,x+.23,y-.35,y+1.92,-.51,.11,stone);
     K.box('stone',x-.29,x+.29,y+1.92,y+2.03,-.56,.16,stone);
     K.sphere('stone',.17,x,y+2.16,-.19,stone,8);
    }
   }
   if(a===B){
    K.lathe('iron',[[.15,-.35],[.15,.41],[.08,.56],[.057,3.21],[.21,3.28]],L*.46,level(K,L*.46,-.66),-.66,iron,8);
    const y=level(K,L*.46,-.66);
    K.lathe('basic',[[.14,3.28],[.23,3.76]],L*.46,y,-.66,[4,2.7,1.4],6);
    K.lathe('iron',[[.29,3.76],[.28,3.82],[.05,3.98],[0,4.12]],L*.46,y,-.66,iron,6);
    LP.push({p:world(K,L*.46,y+3.49,-.66),c:[1,.69,.45],I:7});
   }
   for(const x of [2.7,L-2]){
    const y=level(K,x,-2.4),bark='#3c332e';
    function limb(a,angle,h,r,d){
     const b=[a[0]+Math.cos(angle)*h*.76,a[1]+h*rr(.62,1.18),a[2]+Math.sin(angle)*h*.76];
     K.rod('wood',a,b,r,bark,d>1?5:3);
     if(d)for(let t=0;t<3;t++)limb(b,angle+rr(-.35,.35)+(t-1)*1.63,h*rr(.52,.86),r*.54,d-1);
    }
    K.lathe('wood',[[.38,-.22],[.24,.64],[.175,3.36]],x,y,-2.4,bark,8);
    for(let i=0;i<5;i++)limb([x,y+2.4+i*.21,-2.4],i*2.4,rr(1.64,2.3),.107,LOW?2:3);
   }
  });
 }
}

function atrium(K,S,LP,L,H){
 const m=L/2,X=[],p=L/4;
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const x=p*(i+.5),y=j*(H/4)+.05;
  sash(K,X,x,y,p-.13,H/4-.16,iron);
 }
 K.wall('metal',[[0,-1],[L,-1],[L,H],[0,H]],X,0,.22,iron);
 for(let j=0;j<=4;j++)box(K,'metal',0,L,j*H/4-.08,j*H/4+.05,-.25,.16,iron);
 for(let j=0;j<=4;j++)box(K,'chrome',p*j-.048,p*j+.048,-.5,H,-.12,.2,'#748797');
 K.extr('metal',[[0,H],[L,H],[m,H+2.22]],0,-1,.02,iron);
 for(let j=0;j<2;j++)K.rod('metal',[j*L,H,.08],[m,H+2.22,.08],.08,'#7d8488');
 K.box('metal',-.15,L+.15,4.18,4.93,-.04,.65,'#202832');
 sign(K,S,'THE CORE',m,4.54,.56,.67,[1.98,2.4,2.6],THIN,12,'sign',L-.58);
 for(const x of [.26,L-.26])uplight(K,LP,x,5);
 for(const r of [.62,.68])K.at(new T.Matrix4().makeRotationX(Math.PI/2).setPosition(m,H+.67,.07),()=>K.lathe('chrome',[[r,0],[r,.09]],0,0,0,'#8e939e',24));
 K.add(new T.CircleGeometry(.62,24),'basic',[.52,.59,.65],new T.Matrix4().makeTranslation(m,H+.67,.09));
 for(const d of [[-.32,.15],[.07,.46]])K.rod('metal',[m,H+.67,.11],[m+d[0],H+.67+d[1],.11],.032,iron,5);
}

// Panelled service doors and the light wells along Harrison Street.
function service(K,S,LP,L,G){
 const n=Math.max(1,Math.floor(L/6));
 for(let i=0;i<n;i++){
  const x=L*(i+.5)/n,y=level(K,x),w=Math.min(L/n-.42,i%3===0?3.44:1.47);
  box(K,'stone',x-w/2-.2,x+w/2+.2,y-.34,y+3.22,0,.16,stone);
  box(K,'metal',x-w/2,x+w/2,y-.14,y+3.07,.16,.19,iron);
  if(i%3===0){
   for(let k=0;k<24;k++)box(K,'metal',x-w/2+.04,x+w/2-.04,y+.12*k,y+.12*k+.097,.19,.23,'#454c4f');
   if(!LOW)decal(K,'flyers',x-.55,y+1.5,1.02,.24);
  }else{
   for(let k=-1;k<=1;k++)box(K,'basic',x+k*.37-.15,x+k*.37+.15,y+1.36,y+2.58,.19,.206,i%2?[.17,.104,.065]:[.045,.058,.068]);
   box(K,'chrome',x-.55,x-.5,y+.81,y+1.24,.19,.29,stone);
  }
  if(i%2===0){
   box(K,'iron',x-.48,x+.48,G-.43,G-.29,0,.55,iron,'');
   box(K,'basic',x-.4,x+.4,G-.46,G-.43,.18,.49,[4.2,3.9,3.2],'');
   LP.push({p:world(K,x,G-.63,.57),c:[1,.84,.67],I:3.1});
  }
 }
}

// Faceted oriel over the coffee shop at Lands Lane. The rear half of the
// copper cap is set into the parapet. Three sashes wrap each storey.
function nero(K,S,E,LP,L,H){
 const x=L/2,z=-.45,R=1.53,bronze='#677572',buff='#b39a74',G=4.2;
 box(K,'brickp',0,L,G,H,-.25,0,'#afa195');
 K.at(new T.Matrix4().makeTranslation(0,0,.23),()=>{
  K.at(new T.Matrix4().makeScale(1,1,.28),()=>display(K,S,E,0,L,G,'CAFFÈ NERO','#1c4551','cafe'));
 });
 for(const u of [.12,L-.12]){
  K.box('ash',u-.135,u+.135,-.6,G,-.1,.35,buff);
  K.box('brickv',u-.22,u+.22,H-.5,H+1.6,-1.1,-.09,brick);
  K.box('stone',u-.26,u+.26,H+1.54,H+1.71,-1.14,-.035,buff);
 }
 K.mould('stone',0,L,G,.16,CORN,buff);
 const base=7.43;
 K.lathe('stone',[[.09,base-.87],[.54,base-.69],[.59,base-.57],[1.23,base-.43],[1.47,base-.23],[1.58,base-.17],[1.58,base]],x,0,z,buff,12);
 const p=(H-base-.78)/2;
 for(let j=-1;j<=1;j++){
  const a=j*Math.PI/3,w=R/Math.sqrt(3);
  K.at(new T.Matrix4().makeRotationY(a).setPosition(x+Math.sin(a)*R,base,z+Math.cos(a)*R),()=>{
   const X=[];
   for(let k=0;k<2;k++){
    const y=k*p+.42;
    win(K,X,0,y,1.03,p-.87,{frame:'#745445',mid:.66,nv:0,lit:k===0&&j===0,sc:buff});
    box(K,'stone',-w,w,k*p+.04,k*p+.27,0,.093,buff);
    box(K,'stone',-w,w,(k+1)*p-.46,(k+1)*p-.25,0,.086,buff);
   }
   K.wall('brickv',[[-w,0],[w,0],[w,2*p],[-w,2*p]],X,0,.21,brick);
   box(K,'orn',-w,w,2*p,2*p+.68,-.3,.04,'#937e57');
  });
 }
 K.lathe('metal',[[1.84,H-.22],[1.84,H-.12],[1.71,H],[1.6,H+.41],[1.28,H+.86],[.74,H+1.18],[.18,H+1.31],[.05,H+1.39],[.04,H+2.02]],x,0,z,bronze,12);
 K.sphere('chrome',.14,x,H+2.08,z,'#b29b72',9);
 uplight(K,LP,x,G+.63);
}

function blade(K,S,x,name,bg){
 const y=3.46;
 box(K,'iron',x-.026,x+.026,y+.42,y+.48,0,1.17,iron,'');
 for(const side of [-1,1])K.at(new T.Matrix4().makeRotationY(side*Math.PI/2).setPosition(x,y,.69),()=>{
  K.box('paint',-.45,.45,-.34,.34,0,.046,bg);
  for(const v of [-.29,.28])box(K,'chrome',-.41,.41,v,v+.012,.046,.053,stone);
  sign(K,S,name,0,0,.185,.055,[1.4,1.28,1.04],SAN,2,'sign',.81);
 });
}

function streetPlaque(K,S,x,name){
 K.box('paint',x-.77,x+.77,4.38,4.69,0,.042,'#202838');
 sign(K,S,name,x,4.54,.143,.052,[.83,.85,.76],SAN,2,'sign',1.42);
}
