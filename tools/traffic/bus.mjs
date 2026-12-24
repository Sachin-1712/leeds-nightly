// Double and single deck city buses: a generic modern low-floor design, not a copy of any maker's or operator's.
import {cl,ss,mix,PI,rmax,smin,smax,curve,mesh,cut,drop,rect,round,circle,inset,chaikin,Out,T3,MX,both,grad} from './cad.mjs';
import {wheel,person,seat,lampUnit,surf,rnd,seedR,arch,plate} from './bits.mjs';
export function bus(o,{deck=2,L=10.9,H=4.3,wb=5.8,fo=2.6},lod){
 const hl=L/2,hw=1.275,zf=hl-fo,zr=zf-wb,Rw=.485,D=deck===2;
 // front face: how far it stands back at each height
 const top=H-.02,fr=D?curve([[.2,-.05],[.5,0],[1.05,0],[1.3,-.03],[2.5,-.17],[2.62,-.13],[3.1,-.17],[3.6,-.29],[4.3,-.62]]):curve([[.2,-.05],[.5,0],[1.05,0],[1.3,-.03],[2.4,-.16],[2.5,-.12],[2.8,-.17],[3.05,-.3]]);
 const f=(x,y,z)=>{const u=x/hw,ax=Math.abs(x),front=(z-hl-fr(y)+.17*u*u+.10*u**4)*.95,back=-z-hl+.05*u*u+.10*ss(H-.9,H,y)*.8,side=ax-hw+.028*ss(1.9,H,y)+.012*ss(.75,.3,y),roof=y-H+.045*u*u+.02*ss(hl-1.4,hl,z)*2;
  let d=rmax(side,front,.26);d=rmax(d,back,.13);d=rmax(d,roof,D?.17:.15);return rmax(d,.27-y,.05)};
 const M=mesh(f,[-1.4,.15,-hl-.12],[1.4,H+.1,hl+.12],lod?.085:.05),C=o=>cut(M,o),R=c=>c[0]>0,Lf=c=>c[0]<0,sideN=(c,n)=>Math.abs(n[0])>.5,fN=(c,n)=>n[2]>.12&&c[2]>hl-1,bN=(c,n)=>n[2]<-.5;
 const kp=m=>/^(blind|ad|fleet|rearad)/.test(m),S=(poly,mat,s=0,x={})=>C({view:'side',poly,mat,keep:kp(mat),ok:(c,n)=>Math.abs(n[0])>.35&&(s===0||c[0]*s>0),...x}),F=(poly,mat,x={})=>C({view:'front',poly,mat,keep:kp(mat),ok:fN,...x}),B=(poly,mat,x={})=>C({view:'front',poly,mat,keep:kp(mat),ok:bN,...x});
 // ---- livery: second colour sweeps up from the rear wheel to the tail, a pale face at the front
 const sw=[];for(let i=0;i<=(lod?6:14);i++){const t=i/(lod?6:14);sw.push([mix(zr+1.9,-hl+2.3+(D?0:.5),t)+1.1*Math.sin(t*PI)*.45,mix(.2,H+.1,t)])}
 const sweep=(a,m)=>S([...sw.map(p=>[p[0]+a,p[1]]),[-hl-.3,H+.1],[-hl-.3,.2]],m,0,{ok:()=>true});sweep(.62,'paint3');sweep(.40,'paint2');sweep(.16,'paint');sweep(0,'paint2');
 F(rect(-1.4,.1,1.4,D?3.12:2.5),'face',{ok:(c,n)=>n[2]>.12&&c[2]>hl-1.2||c[2]>hl-.42});F(round([[-.98,1.1],[0,.80],[.98,1.1],[1.05,1.2],[-1.05,1.2]],.03,2),'paint');
 F(rect(-1.4,.1,1.4,.40),'dark');
 S(rect(-hl-.2,.1,hl-.5,.335),'dark');
 // ---- glass bands
 const g=.055,band=(z0,z1,y0,y1,n,s,r=.07)=>{S(rect(z0,y0,z1,y1,r+.03),'frit',s);const w=(z1-z0)/n;for(let i=0;i<n;i++)S(rect(z0+i*w+g/2+(i?0:.03),y0+g,z0+(i+1)*w-g/2-(i===n-1?.03:0),y1-g,r,2),'win',s)};
 const l0=1.24,l1=D?2.36:2.52,dz0=zf+.60,dz1=hl-.46;
 band(D?-3.55:-4.7,zf-.02,l0,l1,D?5:6,1);band(D?-3.55:-4.7,dz0-.06,l0,l1,D?5:6,-1);
 S(round([[dz0+.06,l0-.18],[hl-.40,l0-.18],[hl-.33,l0+.3],[hl-.38,l1],[dz0+.06,l1]],.09),'frit',-1);S(round([[dz0+.13,l0-.11],[hl-.47,l0-.11],[hl-.41,l0+.3],[hl-.46,l1-.07],[dz0+.13,l1-.07]],.07),'win',-1); // driver's window
 if(D){band(-hl+.32,hl-.62,3.24,4.02,7,0)}
 // front screens
 const scr=(y0,y1,w0,w1,arc,m,mg=.06)=>{const P=[];const n=lod?5:10;for(let i=0;i<=n;i++){const t=i/n*2-1;P.push([t*w0,y0-arc*(1-t*t)])}for(let i=0;i<=n;i++){const t=1-i/n*2;P.push([t*w1,y1+arc*.35*(1-t*t)])}const Q=round(P,.07,2);F(Q,'frit');F(inset(Q,mg),m)};
 scr(1.27,D?2.52:2.42,1.15,1.17,.10,'screen');
 const by=D?2.86:2.72,bh=D?.20:.17;if(!D)F(round(rect(-1.12,2.50,1.12,2.93),.08),'frit');else F(round([[-1.17,2.60],[1.17,2.60],[1.17,3.14],[-1.17,3.14]],.05),'frit');
 if(D)scr(3.16,3.98,1.13,1.02,0,'screen',.05);
 F(rect(-.86,by-bh,.86,by+bh,.02),'blindF');
 // rear
 if(D){B(rect(-1.08,2.30,1.08,3.98,.12),'frit');B(rect(-.98,3.24,.98,3.90,.08),'win');B(rect(-.95,2.42,.95,3.1,.03),'rearad')}else{B(rect(-1.08,1.55,1.08,2.7,.12),'frit');B(rect(-1,1.62,1,2.26,.08),'win')}
 B(rect(-.86,D?3.12:2.32,-.5,D?3.22:2.62,.01),'frit');B(rect(-.22,D?3.93:2.34,.22,D?3.965:2.62),D?'frit':'blindN');
 if(!lod){const LN=(line,w=.008,x={})=>C({view:'side',line,w,mat:'line',on:['paint','paint2','paint3','face'],ok:(c,n)=>Math.abs(n[0])>.5,...x});
  // panel joints
  for(const y of D?[1.13,2.44,3.16]:[1.13,2.6])LN([[-hl-.1,y],[hl-.45,y]]);LN([[-hl-.1,.62],[zr-.75,.62]]);for(let z=zr+.95;z<zf-.8;z+=1.18)LN([[z,.33],[z,1.13]]);for(const z of[-hl+.12,zr-.8])LN([[z,.33],[z,D?3.16:2.6]]);
  for(const y of[.52,.70])C({view:'front',line:[[-1.3,y],[1.3,y]],w:.012,mat:'line',ok:fN,on:['face','paint']});C({view:'front',line:[[-1.22,1.14],[0,.83],[1.22,1.14]],w:.012,mat:'line',ok:fN,on:['face','paint']});
  C({view:'front',line:[[-1.2,1.35],[1.2,1.35]],w:.009,mat:'line',ok:bN,on:['paint','paint2']});C({view:'front',line:[[-1.2,.55],[1.2,.55]],w:.009,mat:'line',ok:bN,on:['paint','paint2']});
  // engine louvres, fuel flap, vents
  for(const s of[1,-1])for(let i=0;i<11;i++)S(rect(-hl+.24,.70+i*.055,-hl+1.0,.733+i*.055),'line',s);for(let i=0;i<9;i++)B(rect(-.75,.62+i*.06,.75,.655+i*.06),'line');
  LN([[zf-1.5,.72],[zf-1.15,.72],[zf-1.15,1.0],[zf-1.5,1.0],[zf-1.5,.72]],.008)}
 // side adverts, side blind, fleet name
 if(D){S(rect(-3.3,2.52,1.9,3.10),'ad',-1);S(rect(-3.1,2.56,-.3,3.06),'adR',1);S(rect(zf-.1,2.52,zf+1.1,2.72),'blindS',1)}else{S(rect(zf-1.3,2.16,zf-.2,2.44),'blindS',1)}
 S(rect(zf-4.1,.62,zf-2.0,1.02),'fleet',1);S(rect(zf-4.1,.62,zf-2.0,1.02),'fleetM',-1);
 // doors (kerb side): hole, then two leaves that slide apart
 S(rect(dz0,.33,dz1,l1+.02,.05),'hole',1);
 for(const[z]of[[zf],[zr]])for(const s of[1,-1])S(arch(z,Rw,.10,lod),'hole',s);
 F(rect(-.14,.5,.14,.6),'hole2');for(const m of['hole2'])M.T.forEach(t=>{if(t[3]===m)t[3]='face'});
 // lamps: outlines first, housings after
 const HL=s=>round([[s*.80,.80],[s*1.20,.92],[s*1.235,1.16],[s*1.10,1.13],[s*.84,.98]].map(p=>p),.035,2),TL=s=>rect(Math.min(s*1.05,s*1.19),.78,Math.max(s*1.05,s*1.19),1.5,.05,2);
 for(const s of[1,-1]){F(HL(s),'hole',{ok:(c,n)=>c[2]>hl-1.2});B(TL(s),'hole');if(D)B(rect(Math.min(s*1.07,s*1.18),3.3,Math.max(s*1.07,s*1.18),3.55,.03,2),'brakeH')}
 drop(M,t=>t==='hole');
 const st=o.body(M,f,lod?{err:.022,target:1200,nw:.12}:{err:.0035,target:4300,nw:.3});
 for(const s of[1,-1]){lampUnit(o,f,{view:'front',poly:HL(s),depth:.10,lens:'lens',back:'chrome',lod,units:[[s*.93,.93,.058,'head'],[s*1.075,.985,.05,'headM'],[s*1.17,1.06,.034,s>0?'indL':'indR']],bars:lod?[]:[[[[s*.85,.955],[s*1.0,1.05],[s*1.17,1.13]],.016,'drl']]});
  lampUnit(o,f,{view:'rear',poly:TL(s),depth:.05,lens:'lensR',back:'redback',lod,units:[[s*1.12,1.40,.048,'tail'],[s*1.12,1.24,.048,'tail'],[s*1.12,1.08,.045,s>0?'indL':'indR'],[s*1.12,.92,.045,'rev']]})}
 // wheel wells and wheels
 for(const z of[zf,zr])both(o,s=>{const n=lod?6:14,P=arch(z,Rw,.10,lod).slice(0,-2);for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],X=surf(f,'side',a,1)[0],Y=surf(f,'side',b,1)[0];o.quad([X,a[1],a[0]],[X-.62,a[1],a[0]],[X-.62,b[1],b[0]],[Y,b[1],b[0]],'well');o.quad([X-.64,a[1]+.03,a[0]],[X-.03,a[1]+.03,a[0]],[Y-.03,b[1]+.03,b[0]],[Y-.64,b[1]+.03,b[0]],'wallL');if(!lod)o.quad([X+.004,a[1],a[0]],[Y+.004,b[1],b[0]],[Y-.0,z+(0)-0?b[1]*1+(.025*(b[1]>.6?1:0)):b[1],b[0]+(b[0]>z?.02:-.02)],[X,a[1]+(.025*(a[1]>.6?1:0)),a[0]+(a[0]>z?.02:-.02)],'trim')}{const c=[.62,Rw,z];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];o.tri({p:c,n:[1,0,0]},{p:[.62,b[1],b[0]],n:[1,0,0]},{p:[.62,a[1],a[0]],n:[1,0,0]},'well');o.tri({p:[.6,c[1],c[2]],n:[-1,0,0]},{p:[.6,a[1]+.03,a[0]],n:[-1,0,0]},{p:[.6,b[1]+.03,b[0]],n:[-1,0,0]},'wallL')}}});
 for(const s of[1,-1]){const X=1.235;wheel(o,{x:s*X,z:zf,r:Rw,w:.29,kind:'bus',part:s>0?1:2,lod});wheel(o,{x:s*X,z:zr,r:Rw,w:.29,kind:'busr',part:s>0?3:4,lod})}
 // underside and front plate
 o.box(-1.0,1.0,.29,.34,-hl+.2,hl-.5,'well','fblrt');plate(o,f,'front',0,.605,'plateF');plate(o,f,'rear',0,.60,'plateR');
 // ---- doors
 {const X=hw-.012,y0=.36,y1=l1,m=(dz0+dz1)/2;for(const[a,b,p]of[[dz0+.01,m-.004,'5'],[m+.004,dz1-.01,'6']]){const fr=.055;o.quad([X,y0+.16,b-fr],[X,y0+.16,a+fr],[X,y1-fr,a+fr],[X,y1-fr,b-fr],'win:'+p);for(const[c,d,e,g2]of[[a,a+fr,y0,y1],[b-fr,b,y0,y1],[a+fr,b-fr,y0,y0+.16],[a+fr,b-fr,y1-fr,y1]])o.box(X-.03,X+.004,e,g2,c,d,'frit:'+p,'');if(!lod){o.tube([[X-.05,1.05,a+.12],[X-.05,1.75,a+.12]],.013,'pole:'+p,5)}}
  // step and jambs
  o.quad([hw-.03,.345,dz1],[.3,.345,dz1],[.3,.345,dz0],[hw-.03,.345,dz0],'floorL');for(const[z,q]of[[dz0,1],[dz1,-1]])o.quad([X,.3,z],[X-.12,.3,z],[X-.12,y1,z],[X,y1,z],'frit');o.quad([X,y1,dz0],[X-.12,y1,dz0],[X-.12,y1,dz1],[X,y1,dz1],'frit');o.box(hw-.05,hw+.006,.325,.35,dz0,dz1,'yellow','b')}
 // ---- saloon
 const n1=1.17,z0=-hl+.25,z1=hl-1.0;seedR(D?21:43);
 o.quad([-n1,.36,z1+.5],[n1,.36,z1+.5],[n1,.36,-1.2],[-n1,.36,-1.2],'floorL');o.box(-n1,n1,.36,.62,z0,-1.2,'floorL','bdlr');
 const ceil=(y,a,b)=>{o.quad([-n1,y,a],[n1,y,a],[n1,y,b],[-n1,y,b],'ceilL');both(o,()=>{const n=lod?1:Math.round((b-a)/1.25),q=(b-a)/n;for(let i=0;i<n;i++)o.quad([.52,y-.012,a+i*q+.1],[.64,y-.012,a+i*q+.1],[.64,y-.012,a+(i+1)*q-.1],[.52,y-.012,a+(i+1)*q-.1],'tubeL')})};
 ceil(D?2.42:H-.13,z0,hl-.75);both(o,()=>{o.quad([n1+.05,.36,z0],[n1+.05,.36,zf-.1],[n1+.05,l0+.02,zf-.1],[n1+.05,l0+.02,z0],'wallL');if(D)o.quad([n1+.05,2.44,z0],[n1+.05,2.44,hl-.9],[n1+.05,3.28,hl-.9],[n1+.05,3.28,z0],'wallL')});
 // bulkheads: rear wall, wheel boxes, driver's cab
 o.quad([-n1,.4,z0],[n1,.4,z0],[n1,D?2.42:1.6,z0],[-n1,D?2.42:1.6,z0],'wallL');
 const seats=(y,za,zb,rows,pr,big)=>{const p=(zb-za)/Math.max(1,rows-1);for(let r=0;r<rows;r++)for(const x of[-.93,-.5,.5,.93]){const z=zb-r*p,yy=typeof y==='function'?y(z):y;seat(o,x,yy,z,lod);if(rnd()<pr)person(o,x+(rnd()-.5)*.04,yy+.44,z+.04,lod)}};
 seats(z=>z<-1.2?.62:.36,-hl+.75,zf-1.25,lod?6:8,.42);if(D){o.box(-n1,n1,2.44,2.5,z0,hl-.5,'floorL','blrd');o.quad([-n1,2.43,hl-.5],[n1,2.43,hl-.5],[n1,3.2,hl-.42],[-n1,3.2,hl-.42],'wallL');o.quad([n1,2.43,hl-.51],[-n1,2.43,hl-.51],[-n1,3.2,hl-.43],[n1,3.2,hl-.43],'wallL');ceil(H-.15,z0,hl-.95);seats(2.5,-hl+.75,hl-1.35,lod?7:11,.40)}
 if(!lod){for(const z of[zf-1,zf-2.7,zf-4.4])for(const x of[-.28,.28])o.tube([[x,.4,z],[x,D?2.4:H-.2,z]],.017,'pole',5);if(D)for(const z of[2.6,0,-2.6])for(const x of[-.27,.27])o.tube([[x,2.5,z],[x,H-.2,z]],.016,'pole',5)}
 // driver, wheel, dash, assault screen
 person(o,-.62,.98,hl-1.42,lod,{driver:1});o.box(-1.0,-.35,.6,1.0,hl-1.72,hl-1.35,'seatD','d');o.box(-1.0,-.35,1.0,1.75,hl-1.75,hl-1.66,'seatD','d');o.box(-1.1,1.1,.75,1.16,hl-.82,hl-.42,'dash','d');o.box(-.95,-.25,1.12,1.24,hl-.95,hl-.7,'dash','d');o.quad([-.86,1.17,hl-.952],[-.38,1.17,hl-.952],[-.38,1.23,hl-.952],[-.86,1.23,hl-.952],'dashglow');
 if(!lod){const c=[-.62,1.2,hl-1.05],P=[];for(let i=0;i<=16;i++){const t=i/16*2*PI;P.push([c[0]+.21*Math.cos(t),c[1]+.10*Math.sin(t),c[2]+.17*Math.sin(t)])}o.tube(P,.014,'dash',5);o.quad([-.28,.4,hl-1.9],[-.28,.4,hl-.85],[-.28,2.1,hl-.85],[-.28,2.1,hl-1.9],'win');o.box(-.3,-.02,1.0,1.32,hl-1.06,hl-.9,'dash');o.quad([-.03,1.22,hl-1.061],[-.26,1.22,hl-1.061],[-.26,1.30,hl-1.061],[-.03,1.30,hl-1.061],'dashglow')}
 // ---- mirrors, wipers, roof kit
 for(const s of[1,-1]){const y=D?2.42:2.36;if(!lod)o.tube([[s*1.17,y+.1,hl-.42],[s*1.32,y+.12,hl-.2],[s*1.42,y,hl-.16]],.02,'dark',5);const r=(q,k)=>{const P=[];for(let i=0;i<8;i++){const t=i/8*2*PI+PI/8;P.push([s*1.42+s*Math.cos(t)*.12*k,y-.22+Math.sin(t)*.25*k,hl-.16+q])}return s>0?P:P.reverse()};o.loft([r(-.055,.92),r(-.05,1),r(.03,.95),r(.07,.6)],'dark')}
 if(!lod)for(const[a,b,y]of[[-.1,-1.0,1.38],[.12,1.0,1.38]]){const p=(x,h)=>{const q=surf(f,'front',[x,h],1);q[2]+=.02;return q};o.tube([p(a,1.24),p(mix(a,b,.55),1.30),p(b*.97,1.42)],.011,'dark',4);o.tube([p(a*2,1.30),p(b*.98,1.46)],.007,'dark',4)}
 if(!D){const y=H-.03;o.loft([-3.6,-3.4,1.4,1.7].map((z,i)=>{const h=i===0||i===3?.01:.17,w=i===0||i===3?.8:.86;return[[w,y-.05,z],[w-.03,y+h,z],[-w+.03,y+h,z],[-w,y-.05,z]]}),'paint2')}
 else if(!lod){o.loft([-hl+.6,-hl+.8,-hl+2.2,-hl+2.4].map((z,i)=>{const h=i===0||i===3?.0:.05;return[[.6,H-.04,z],[.57,H-.01+h,z],[-.57,H-.01+h,z],[-.6,H-.04,z]]}),'paint2')}
 return{hub:[zf,zr,Rw,1.235],info:st,mid:-hl}}
