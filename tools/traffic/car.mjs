// Ordinary cars, a hackney cab and a panel van from one parametric body. Generic designs in the current idiom, no maker's shapes or badges.
import {cl,ss,mix,PI,rmax,smin,smax,curve,mesh,cut,drop,rect,round,circle,inset,both,grad} from './cad.mjs';
import {wheel,person,lampUnit,surf,fit,seedR,arch,plate} from './bits.mjs';
// d: L W H wb fo r tyre radius; hood/deck = heights along z; A windscreen foot & head, D rear screen head & foot
export function car(o,d,lod){
 const hl=d.L/2,hw=d.W/2,zf=hl-d.fo,zr=zf-d.wb,R=d.r,top=curve(d.top),roof=curve(d.roof),nose=curve(d.nose),tail=curve(d.tail),[wz,wy]=d.A[0],[hz,hy]=d.A[1],[rz,ry]=d.D[0],[qz,qy]=d.D[1];
 const wl=Math.hypot(wz-hz,hy-wy),wn=[(hy-wy)/wl,(wz-hz)/wl],ql=Math.hypot(rz-qz,ry-qy),qn=[-(ry-qy)/ql,(rz-qz)/ql],belt=d.belt,wr=d.wr,wb2=hw-.075,fl=(z,y,c,q)=>{const r=Math.hypot(z-c,y-R)-R-.045;return q*Math.exp(-((r/.11)**2))*(y>R*.4?1:.4)};
 const low=(x,y,z)=>{const ax=Math.abs(x),u=x/hw,pf=ss(zf-.3,hl,z),pr=ss(zr+.3,-hl,z);let W=hw-.012-.13*pf*pf-.085*pr*pr-.055*(cl(.60-y,0,.5)/.4)**2-.06*(cl(y-.62,0,1)/.4)**2+.012*Math.exp(-(((y-(belt-.17))/.045)**2))+.006*ss(.42,.36,y)*ss(zr+.4,zr+.7,z)*ss(zf-.4,zf-.7,z);W+=fl(z,y,zf,d.flare??.022)+fl(z,y,zr,d.flare??.024);
  const side=ax-W,F=(z-hl-nose(y)+d.bow*u*u+.05*u**4)*.93,B=(-z-hl-tail(y)+d.bowr*u*u+.03*u**4)*.95,sl=(top(z+.01)-top(z-.01))/.02,Tp=(y-top(z)+.045*u*u)/Math.hypot(1,sl);
  let q=rmax(side,Tp,.075);q=rmax(q,smax(F,-3,.01),.13);q=rmax(q,B,.12);return rmax(q,d.clear-y,.05)};
 const cab=(x,y,z)=>{const ax=Math.abs(x),u=x/wr,W=mix(wb2,wr,cl((y-belt)/(d.H-.12-belt),0,1.15))-.03*((z-(hz+rz)/2)/(hz-rz))**2-Math.max(belt-.02-y,0)*.45,side=(ax-W)*.95,wind=(z-wz+.13*u*u)*wn[0]+(Math.max(y-wy,0)+Math.max(wy-y,0)*.6)*wn[1],back=(z-qz-.09*u*u)*qn[0]+(Math.max(y-qy,0)+Math.max(qy-y,0)*.6)*qn[1],Rf=y-roof(z)+.05*u*u;return Math.max(rmax(rmax(rmax(Rf,wind,.09),back,d.rr??.07),side,.07),belt-.22-y)};
 const f=(x,y,z)=>smin(low(x,y,z),cab(x,y,z),d.k??.045);
 const M=mesh(f,[-hw-.09,.08,-hl-.12],[hw+.09,d.H+.08,hl+.12],lod?.05:.027);
 const LF=s=>fit(f,'front',round(d.lamp.map(p=>[p[0]*s,p[1]]),.025,2)),LR=s=>fit(f,'rear',round(d.tl.map(p=>[p[0]*s,p[1]]),.025,2),.34),S=(poly,mat,s=0,x={})=>cut(M,{view:'side',poly,mat,ok:(c,n)=>Math.abs(n[0])>.3&&(s===0||c[0]*s>0),...x}),F=(poly,mat,x={})=>cut(M,{view:'front',poly,mat,ok:(c,n)=>n[2]>.0&&c[2]>hl-.5,...x}),B=(poly,mat,x={})=>cut(M,{view:'front',poly,mat,ok:(c,n)=>n[2]<.0&&c[2]<-hl+(d.van?.22:.42),...x}),LN=(line,x={})=>cut(M,{view:'side',line,w:.0085,mat:'line',on:['paint','paint2'],ok:(c,n)=>Math.abs(n[0])>.3,...x});
 if(d.cab){const b=d.bonnet;cut(M,{view:'top',poly:[...b,...b.slice(1).reverse().map(p=>[-p[0],p[1]])],mat:'paint2',ok:(c,n)=>n[1]>0&&c[1]>.7});B(round(rect(-.62,.70,.62,1.3),.05,3),'paint2');cut(M,{view:'top',poly:rect(-.62,-hl+.05,.62,qz+.03),mat:'paint2',ok:(c,n)=>n[1]>.2&&c[1]>.95&&c[1]<1.2})}
 // ---- glass. Side windows follow the belt and the roof line
 const wins=d.win,P=wins.outer(roof);S(round(P,.05,lod?2:4),'frit');for(const w of wins.panes(roof))S(round(w,.035,lod?1:3),w.dark?'winD':'win');
 {const y0=wy+.035,y1=hy-.035,w0=wb2-.10,w1=wr-.075,ok=(c,n)=>n[2]>.25&&c[2]>hz-.16&&c[2]<wz+.06&&c[1]>wy-.03;F(round([[-w0,y0],[0,y0-.02],[w0,y0],[w1,y1],[0,y1+.012],[-w1,y1]],.06,3),'frit',{ok});F(round([[-w0+.05,y0+.045],[0,y0+.025],[w0-.05,y0+.045],[w1-.035,y1-.03],[0,y1-.02],[-w1+.035,y1-.03]],.05,3),'screen',{ok})}
 if(!d.blind){const y0=qy+(d.rs0??.05),y1=ry-.04,w0=wb2-.13,w1=wr-.10,ok=(c,n)=>n[2]<-.12&&c[2]<rz+.12;B(round([[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]],.07,3),'frit',{ok});B(round([[-w0+.04,y0+.035],[w0-.04,y0+.035],[w1-.03,y1-.03],[-w1+.03,y1-.03]],.05,3),'winD',{ok})}
 // ---- lower cladding, grilles, seams
 S(rect(-hl-.2,0,hl+.2,d.sill??.26),'dark',0,{ok:()=>true});if(d.clad){for(const z of[zf,zr])S(circle(z,R,R+.115,lod?12:26),'dark')}
 for(const g of d.grille||[])F(round(g.p,g.r??.03,3),g.m||'blackg');for(const g of d.rear||[])B(round(g.p,g.r??.03,3),g.m||'dark');
 if(!lod){for(const L of d.seams)LN(L);
  both({at:(m,f)=>f()},()=>{});for(const s of[1,-1]){cut(M,{view:'top',line:d.bonnet.map(p=>[p[0]*s,p[1]]),w:.0085,mat:'line',on:['paint','paint2'],ok:(c,n)=>n[1]>.4&&c[2]>wz-.1})}
  for(const L of d.back||[])cut(M,{view:'front',line:L,w:.0085,mat:'line',on:['paint','paint2'],ok:(c,n)=>n[2]<-.12&&c[2]<zr});
  for(const z of d.handles)S(round(rect(z,belt-.105,z+.19,belt-.08),.012,2),d.cab||d.van?'dark':'line');if(d.van)for(const y of[1.05])LN([[-hl+.1,y],[wz-1.0,y]],{w:.03,mat:'line'})}
 for(const z of[zf,zr])for(const s of[1,-1])S(arch(z,R,.045,lod),'hole',s);
 for(const s of[1,-1]){const m=p=>s>0?p:p.map(q=>[-q[0],q[1]]);F(LF(s),'hole');B(LR(s),'hole')}
 drop(M,(t)=>t==='hole');const st=o.body(M,f,lod?{err:.014,target:950,nw:.12}:{err:.0022,target:d.tris||5200,nw:.3});
 for(const s of[1,-1]){const m=p=>s>0?p:p.map(q=>[-q[0],q[1]]);
  lampUnit(o,f,{view:'front',poly:LF(s),depth:.07,lens:'lens',back:'black',lod,units:d.lu.map(([x,y,r,k])=>[...fit(f,'front',[[s*x,y],[0,y]],.40)[0],r,k==='ind'?(s>0?'indL':'indR'):k]),bars:lod?[]:(d.lb||[]).map(([L,w,k])=>[fit(f,'front',m(L),.40),w,k])});
  lampUnit(o,f,{view:'rear',poly:LR(s),depth:.035,lens:'lensR',back:'redback',lod,units:d.tu.map(([x,y,r,k])=>[...fit(f,'rear',[[s*x,y],[0,y]],.3)[0],r,k==='ind'?(s>0?'indL':'indR'):k]),bars:(d.tb||[]).map(([L,w,k])=>[fit(f,'rear',m(L),.3),w,k==='ind'?(s>0?'indL':'indR'):k])})}
 for(const z of[zf,zr])both(o,s=>{const P=arch(z,R,.045,lod).slice(0,-2);for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],X=surf(f,'side',a,1)[0],Y=surf(f,'side',b,1)[0];o.quad([X,a[1],a[0]],[.45,a[1],a[0]],[.45,b[1],b[0]],[Y,b[1],b[0]],'well');o.tri({p:[.46,R,z],n:[1,0,0]},{p:[.46,b[1],b[0]],n:[1,0,0]},{p:[.46,a[1],a[0]],n:[1,0,0]},'well')}});
 for(const s of[1,-1]){const X=hw-.028;wheel(o,{x:s*X,z:zf,r:R,w:d.tw||.215,...d.wh,part:s>0?1:2,lod});wheel(o,{x:s*X,z:zr,r:R,w:d.tw||.215,...d.wh,part:s>0?3:4,lod})}
 o.quad([-hw+.12,d.clear+.02,hl-.3],[-hw+.12,d.clear+.02,-hl+.2],[hw-.12,d.clear+.02,-hl+.2],[hw-.12,d.clear+.02,hl-.3],'well');
 plate(o,f,'front',0,d.pf,'plateF');plate(o,f,'rear',0,d.pr,'plateR');
 // ---- cabin: floor pan, dash, seats, driver on the right
 seedR(d.seed||5);const y0=d.clear+.12,sy=d.sy??d.H-1.045,se=(x,z)=>{o.loft([[-.02,.0,1],[.45,-.10,1],[.60,-.13,.8],[.62,-.135,.45],[.80,-.165,.42],[.82,-.17,.3]].slice(0,lod?3:6).map(([h,q,k])=>[[x-.24*k,sy+h,z-.16+q],[x+.24*k,sy+h,z-.16+q],[x+.21*k,sy+h,z-.27+q],[x-.21*k,sy+h,z-.27+q]].reverse()),'seatD');if(!lod)o.box(x-.24,x+.24,sy-.12,sy+.05,z-.2,z+.33,'seatD','d')};
 const cw=wb2-.05;o.quad([-cw,y0,wz],[cw,y0,wz],[cw,y0,d.van?hz-1.1:qz],[-cw,y0,d.van?hz-1.1:qz],'seatD');both(o,()=>o.quad([cw,y0,d.van?hz-1.1:qz+.1],[cw,y0,wz-.1],[cw,belt-.03,wz-.1],[cw,belt-.03,d.van?hz-1.1:qz+.1],'dash'));
 o.loft([[wz-.05,wy-.10],[wz-.35,wy-.03],[wz-.52,wy-.06],[wz-.56,wy-.3]].map(([z,y])=>[[cw,y,z],[cw*.5,y+.01,z],[-cw*.5,y+.01,z],[-cw,y,z]]),'dash',{close:false,caps:false});
 const fz=d.fz,g=d.gz??.72;se(-.37,fz);se(.37,fz);if(!d.van){se(-.40,fz-g);se(.40,fz-g);o.quad([-cw,belt-.02,fz-g-.38],[cw,belt-.02,fz-g-.38],[cw,belt-.02,qz],[-cw,belt-.02,qz],'cloth')}else o.quad([-cw,y0,hz-1.12],[cw,y0,hz-1.12],[cw,d.H-.15,hz-1.12],[-cw,d.H-.15,hz-1.12],'dash');
 const D={at:(m,h)=>o.at(m,h)};person(o,-.37,sy+.06,fz+.02,lod,{driver:1,dark:1});if(d.pas)for(const[x,z]of d.pas)person(o,x,sy+.06,z,lod,{dark:1});
 if(!lod){const c=[-.37,wy-.10,wz-.66],Q=[];for(let i=0;i<=14;i++){const t=i/14*2*PI;Q.push([c[0]+.18*Math.cos(t),c[1]+.165*Math.sin(t),c[2]+.07*Math.sin(t)])}o.tube(Q,.013,'dash',4);o.quad([-.52,wy-.09,wz-.565],[-.22,wy-.09,wz-.565],[-.22,wy-.16,wz-.565],[-.52,wy-.16,wz-.565].map(x=>x),'dashglow');o.quad([-.10,wy-.03,wz-.57],[-.10,wy-.18,wz-.57],[.16,wy-.18,wz-.57],[.16,wy-.03,wz-.57],'dashglow')}
 // ---- mirrors, wipers, aerial
 both(o,()=>{const z=d.mz,X=surf(f,'side',[z,belt+.03],1)[0],r=(x,k)=>Array.from({length:lod?5:9},(_,i)=>{const t=2*PI*i/(lod?5:9);return[x,belt+.10+Math.sin(t)*.075*k,z+Math.cos(t)*.055*k+(x-X)*-.08]});o.loft([r(X-.02,.35),r(X+.05,.5),r(X+.08,1),r(X+.19,1.05),r(X+.235,.75),r(X+.245,.3)].map(q=>q.reverse()),d.van||d.cab?'dark':'paint')});
 if(!lod){for(const[a,b]of[[-.52,.02],[.02,.55]]){const p=(x,h)=>{const q=surf(f,'front',[x,h],1);q[2]+=.018;q[1]+=.012;return q};o.tube([p(a,wy+.03),p(mix(a,b,.5),wy+.05),p(b,wy+.075)],.009,'dark',4)}const ry2=roof(rz+.3)-.014;if(!d.cab&&!d.van)o.loft([[0,1],[.045,.6],[.055,.15]].map(([h,k])=>[[-.018*k,ry2+h,rz+.32-h*.9],[0,ry2+h,rz+.36-h*.4],[.018*k,ry2+h,rz+.32-h*.9],[0,ry2+h,rz+.24-h*.9]]),'black')}
 if(d.cab){o.loft([[0,1,1],[.03,1.02,1.02],[.13,.92,.7],[.145,.8,.5]].map(([h,a,b])=>[[.19*a,d.H-.015+h,hz-.06+.055*b],[-.19*a,d.H-.015+h,hz-.06+.055*b],[-.19*a,d.H-.015+h,hz-.06-.055*b],[.19*a,d.H-.015+h,hz-.06-.055*b]]),'black');for(const s of[1,-1]){const z=hz-.06+s*.052,z1=hz-.06+s*.040;o.quad([-.165*s,d.H+.02,z],[.165*s,d.H+.02,z],[.155*s,d.H+.115,z1],[-.155*s,d.H+.115,z1],'taxi',[[0,0],[1,0],[1,1],[0,1]])}for(const s of[1,-1]){const X=surf(f,'side',[fz+.05,belt-.32],s)[0]+s*.004;o.quad([X,belt-.42,fz+.05+s*.1],[X,belt-.42,fz+.05-s*.1],[X,belt-.22,fz+.05-s*.1],[X,belt-.22,fz+.05+s*.1],'badge',[[0,0],[1,0],[1,1],[0,1]])}}
 if(d.rails)both(o,()=>{const x=wr-.07;o.tube([[x,roof(hz-.25)-.03,hz-.25],[x,roof(hz-.35)+.035,hz-.38],[x,roof((hz+rz)/2)+.035,(hz+rz)/2],[x,roof(rz+.2)+.03,rz+.25],[x,roof(rz+.1)-.03,rz+.1]],.014,'trim',5)});
 for(const e of d.extra||[])e(o,f,lod);
 return{hub:[zf,zr,R,hw-.028],info:st}}
