# everything on the outside that is not a painted panel
import math
from mathutils import Vector as V, Matrix
from mathutils.kdtree import KDTree
from kit import *
from body import smooth,full,ellip,wall
def parts(k,C,L):
    S=k.S;o=k.o;sg=lambda q:math.copysign(1,q)
    c=lambda *n:[C[q] if q[0]!='-' else C[q[1:]][::-1] for q in n]
    top,side,cf,cr=Chart('top'),Chart('side'),Chart('cylf',1.1),Chart('cylr',-1.1)
    line=lambda *q,n=14:[V((*[a+(b-a)*i/n for a,b in zip(p,r)],)) for p,r in zip(q,q[1:]) for i in range(n)]+[V(q[-1])]
    # ================= windscreen: a Coons patch between pillars, roof edge and cowl
    A=k.res(C['apl'],.7/24);H=k.res(C['head'],.05);base=crom([V(p) for p in((.7185,A[0].y-.002,.642),(.655,.869,.715),(.54,.868,.803),(.4,.868,.868),(.2,.869,.920),(0,.870,.938))],.03)
    def at(L_,t):
        q=t*(len(L_)-1);i=min(int(q),len(L_)-2);return L_[i].lerp(L_[i+1],q-i)
    def ws(u,v,off=0):        # u -1..1 across (left = +1), v 0 cowl .. 1 roof
        a=abs(u);b=at(base,1-a);t=at(H,1-a);l=at(A,v);r=mir(l)
        if u<0:b,t=mir(b),mir(t)
        w=(u+1)/2;bl=at(base,0);br=mir(bl);tl=at(A,1);tr=mir(tl)
        return b*(1-v)+t*v+l*w+r*(1-w)-((bl*w+br*(1-w))*(1-v)+(tl*w+tr*(1-w))*v)
    def patch(mat,us,vs,off,cells=None,flip=False,node='body',ang=60,fn=ws):
        P=[];Fq=[];n=len(us)
        for v in vs:
            for u in us:
                e=.004;p=fn(u,v);du=fn(min(1,u+e),v)-fn(max(-1,u-e),v);dv=fn(u,min(1,v+e))-fn(u,max(0,v-e));m=du.cross(dv).normalized();m=m if m.y>0 else -m;P.append(p+m*off)
        for j in range(len(vs)-1):
            for i in range(n-1):
                if cells is None or cells((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2):Fq.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
        a,b,d,_=Fq[0];fl=(P[b]-P[a]).cross(P[d]-P[a]).y<0;k.mesh(node,mat,P,Fq,ang=ang,flip=fl!=flip)
    us=[-.997,-.955]+[-.955+1.91*i/22 for i in range(1,22)]+[.955,.997];vs=[.0,.07]+[.07+.875*i/12 for i in range(1,12)]+[.945,.996]
    patch('glass',us,vs,-.002)
    fr=lambda u,v:abs(u)>.955 or v<.07 or v>.945 or (abs(u)<.13 and v>.80)
    us2=sorted(set(us+[-.13,.13]));patch('gloss',us2,vs+[],-.0035,fr);patch('trim',us2,vs,-.0045,fr,flip=True)
    # cowl under the screen, and wipers for a right-hand-drive car
    cw=k.res(C['cowl'],.03);R=[]
    for i,p in enumerate(cw):
        t=i/(len(cw)-1);b=at(base,t);R.append([p+V((0,-.006,.004)),p+V((0,-.014,-.004)),p.lerp(b,.5)+V((0,-.015-.004*math.sin(math.pi*t),0)),b+V((0,-.004,.006)),b+V((0,.003,-.012))])
    for m in(0,1):k.rings('body','trim',[[mir(q) for q in r] for r in R] if m else R,closed=False,flip=bool(m),ang=60)
    for i in range(3,len(cw)-1,2):      # grille slots in the cowl
        a=R[i][1].lerp(R[i][2],.3);b=R[i][2].lerp(R[i][3],.2)
        for m in(0,1):
            q=[a+V((0,.002,0)),b+V((0,.004,0))];q=[mir(w) for w in q] if m else q;k.tube('body','gloss',q,.0028,4)
    for x0,u0,u1,v0 in((-.33,-.88,.02,.035),(.24,-.10,.80,.035)):
        pv=S.top(x0,.93 if abs(x0)<.3 else .89)[0]+V((0,.0,0));bl=[ws(u0+(u1-u0)*i/16,v0+.012*math.sin(math.pi*i/16))+V((0,.007,.006)) for i in range(17)]
        mid=bl[8]+V((0,.012,.010));k.lathe('body','trim',[(0,.022),(.014,.022),(.017,.014),(.019,-.01)],20,'y',pv,flip=True)
        k.tube('body','trim',[pv+V((0,.016,0)),pv.lerp(mid,.5)+V((0,.016,.004)),mid],lambda t:(.0085-.003*t,.0045),8)
        k.tube('body','rubber',bl,lambda t:(.006,.0035),6);k.tube('body','trim',[p+V((0,.006,.003)) for p in bl[1:-1]],.003,5)
    # ================= side glass
    B1=k.cv('side',[(-.4975,.9012),(-.520,1.03),(-.552,1.158)]);
    dT=C['dloT'];i=min(range(len(dT)),key=lambda i:(dT[i]-B1[-1]).length);B1[-1]=dT[i]
    dB=C['dloB'];j=min(range(len(dB)),key=lambda i:(dB[i]-B1[0]).length);B1[0]=dB[j]
    dg=k.loop(dB[:j+1],B1,dT[i:]);qg=k.loop(dB[j:],C['dloQ'],dT[:i+1],B1[::-1])
    k.panel('door_l','glass_t',side,dg,off=-.0035,h=.06,roll=False,gap=.003)
    k.panel('body','glass_t',side,qg,off=-.0035,h=.06,roll=False,gap=.003,mirror=True)
    k.ribbon('door_l','gloss',k.orient(dg,side),.001,.013,off=-.0015);k.ribbon('body','gloss',k.orient(qg,side),.001,.017,off=-.0015,mirror=True)
    k.ribbon('door_l','trim',k.orient(dg,side),.001,.02,off=-.006);
    B2=[S.side(z,y)[0] for z,y in[(-.655,.915),(-.672,1.03),(-.692,1.105),(-.70,1.128)]];
    bp=k.loop(k.res(B1,.03),k.cv('side',[(-.552,1.158),(-.62,1.146),(-.70,1.128)]),k.res(B2[::-1],.03),k.cv('side',[(-.655,.9085),(-.58,.9045),(-.4975,.9012)]))
    k.panel('body','gloss',side,bp,off=-.0025,h=.06,roll=False,gap=.002,mirror=True)
    k.ribbon('door_l','rubber',C['dloB'],-.007,.004,off=.0004,closed=False,th=.003)
    k.ribbon('body','rubber',C['dloQ'],-.005,.004,off=.0004,closed=False,th=.003,mirror=True)
    # ================= rear window and grille
    rw=k.rnd(full(k,c('-roofR','rwS','rwB')),.03)
    k.panel('body','glass_t',top,rw,off=-.0015,h=.07,roll=False,gap=.004);k.ribbon('body','gloss',k.orient(rw,top),.002,.040,off=-.0009);k.ribbon('body','trim',k.orient(rw,top),.002,.05,off=-.006)
    G=L['grille'];wall(k,'body','trim',k.orient(G,top,True),0,-.045);k.panel('body','dark',top,k.inset(k.orient(G,top),-.004),off=-.044,h=.09,roll=False)
    for sx in(1,-1):
        for i in range(9):
            x=.072+i*.0445;zf=-1.648+.010*(x/.46)**2;zb=-1.924+.072*(x/.46)**2.4;R=[]
            for j in range(7):
                z=zf+(zb-zf)*j/6;p,n=S.top(sx*x,z);d=.0018+.010*(abs(j/3-1)**6);w=.0066
                R.append([p+V((sx*(-w),-d-.030,0)),p+V((sx*(-w*.75),-d-.001,0)),p+V((sx*(w*.2),-d,0)),p+V((sx*(w+.006),-d-.009,0)),p+V((sx*(w+.011),-d-.030,0))])
            k.rings('body','gloss',R,closed=False,flip=sx<0,ang=30);k.rings('body','gloss',R,closed=False,flip=sx>0,ang=30)
    for x,m,w in((-.019,'brake',.006),(.019,'brake',.006),(0,'chrome',.0045),(-.040,'gloss',.007),(.040,'gloss',.007)):
        R=[]
        for j in range(11):
            z=-1.665-.235*j/10;p,n=S.top(x,z);e=.0+.012*abs(j/5-1)**8;R.append([p+V((-w,-.03,0)),p+V((-w,-e,0)),p+V((-w*.5,.0025-e,0)),p+V((w*.5,.0025-e,0)),p+V((w,-e,0)),p+V((w,-.03,0))])
        k.rings('body',m,R,closed=False,ang=30,flip=False,caps=False);
    # ================= tail light band
    LT=C['ltI']+C['ltO'][1:];LB=C['lb'];n=90;a=k.res(LT,1.25/n);b=k.res(LB,1.25/n);n=min(len(a),len(b));a=k.res(LT,sum((p-q).length for p,q in zip(LT,LT[1:]))/(n-1));b=k.res(LB,sum((p-q).length for p,q in zip(LB,LB[1:]))/(n-1));n=min(len(a),len(b))
    kd=KDTree(len(b));[kd.insert(p,i) for i,p in enumerate(b)];kd.balance()
    R=[];FR=[]
    for i in range(n):
        p,q=a[i],b[i];m=(p-q);u=m.normalized();N=S.near((p+q)/2)[1];h=m.length;t=i/(n-1);dp=.030*min(1,h/.045)*(1-.55*smooth(.80,1,t));FR.append((p,q,u,N,h,dp))
        R.append([p-N*.0,p-N*dp*.7-u*.002,p-N*dp-u*.006,q-N*dp+u*.006,q-N*dp*.7+u*.002,q])
    def both(mat,R,**kw):
        k.rings('body',mat,R,**kw);kw['flip']=not kw.get('flip',False);k.rings('body',mat,[[mir(p) for p in r] for r in R],**kw)
    both('gloss',R,closed=False,flip=True,ang=35)
    def bar(mat,i0,i1,s0,s1,d0,d1,th=.004,rel=False,node='body',mirror=True):
        # bar following the band: from distance s0 to s1 below the top edge, front face at depth d1, back at d0
        Q=[]
        for i in range(i0,i1+1):
            p,q,u,N,h,dp=FR[i];f=h if rel else 1;x0,x1=s0*f,s1*f;x1=min(x1,h*.9);x0=min(x0,x1-.001);D=lambda s_,d:p-u*s_-N*(dp*d)
            Q.append([D(x0,d0),D(x0,d1+.12),D(x0+th*.5,d1),D(x1-th*.5,d1),D(x1,d1+.12),D(x1,d0)])
        if mirror:both(mat,Q,closed=False,flip=True,ang=35)
        else:k.rings(node,mat,Q,closed=False,flip=True,ang=35)
        for e in(0,-1):
            if Q[e][0].x>1e-3:
                for fl in(False,True):both(mat,[Q[e][:3],Q[e][:2:-1]],closed=False,flip=fl)
    iX=lambda x:min(range(n),key=lambda i:abs(a[i].x-x)+(0 if a[i].z<-1.60 else 9))
    e1=max(i for i in range(n) if FR[i][3]and FR[i][4]>.026);bar('tail',0,e1,.0095,.0172,1,.02,th=.0024);bar('lens_r',0,e1,.0065,.0205,1,.22,th=.003)
    bar('tail2',iX(.42),iX(.815),.0385,.0428,1,.12,th=.002);bar('bezel',iX(.365),iX(.812),.0345,.0372,1,.16,th=.001)
    bar('revl',iX(.40),iX(.47),.0265,.0325,1,.3)
    # sweeping indicators: eight cells on each side, inner to outer (uv.x carries the cell number for the shader)
    for sx,mt in((1,'ind_l'),(-1,'ind_r')):
        i0,i1=iX(.49),iX(.812);Q=[];U=[]
        for i in range(i0,i1+1):
            p,q,u,N,h,dp=FR[i];s0,s1=min(.0255,h*.55),min(.0335,h*.85);P=[p-u*s_-N*(dp*.28) for s_ in(s0,s1)];Q+=[mir(w) for w in P] if sx<0 else P;U+=[((i-i0)/(i1-i0),0),((i-i0)/(i1-i0),1)]
        F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(i1-i0)];k.mesh('body',mt,Q,F,uv=U,flip=sx<0)
    # ================= headlamps
    lamp=k.orient(L['lamp'],Chart('front'));Ns=[S.near(p)[1] for p in lamp];ctr=sum(lamp,V())/len(lamp);_q=lamp[0]-ctr;lamp_a0=math.atan2((lamp[0].y-.681)/.119,(lamp[0].x-.700)/.126);lamp_ccw=math.sin(math.atan2(lamp[3].y-.681,lamp[3].x-.70)-math.atan2(lamp[0].y-.681,lamp[0].x-.70))>0;cN=sum(Ns,V()).normalized();
    k.ribbon('body','gloss',lamp,.0012,.0060,off=.0004,mirror=True,th=.0014)
    def dome(s,off,b):   # scaled lamp outline: s 0 centre..1 rim
        R=[]
        for p,nn in zip(lamp,Ns):
            q=ctr.lerp(p,s);w,m=S.near(q);R.append(w+m*(off+b*(1-s*s)))
        return R
    rr=[dome(s,.001,.007) for s in(.985,.9,.78,.62,.45,.28,.12)];k.rings('body','lens',rr,flip=False,ang=60,mirror=True);k.mesh('body','lens',[ctr*0+sum(rr[-1],V())/len(lamp)]+rr[-1],[(0,i+1,(i+1)%len(lamp)+1) for i in range(len(lamp))],ang=60,mirror=True)
    bk=V((0,0,-1))
    # window: a rounder, smaller opening inside the lens. Points are taken in the front view and set back from the surface
    n_=len(lamp);fv=lambda cx,cy,rx,ry,d:[(lambda h:V((h[0].x,h[0].y,h[0].z))-cN*d)(S.front(cx+rx*math.cos(.10)*math.cos(a)-ry*math.sin(.10)*math.sin(a),cy+rx*math.sin(.10)*math.cos(a)+ry*math.cos(.10)*math.sin(a))) for a in[2*math.pi*i/n_*(1 if lamp_ccw else -1)+lamp_a0 for i in range(n_)]]
    st=[(.700,.681,.1235,.1165,.0012),(.6995,.6805,.1185,.1118,.0035),(.699,.680,.1165,.1100,.0075),(.6975,.679,.1000,.0990,.0125),(.6965,.6785,.0975,.0968,.0110),(.6955,.678,.0925,.0935,.0150)]
    bz=[fv(*q) for q in st];k.rings('body','bezel',bz,ang=24,mirror=True)
    wd=[fv(.6955,.678,.0925,.0935,.0150),fv(.695,.677,.0900,.0915,.034),fv(.695,.677,.084,.086,.060),fv(.695,.677,.05,.05,.074),fv(.695,.677,.002,.002,.078)]
    k.rings('body','lampin',wd,ang=30,mirror=True)
    k.rings('body','chrome',[fv(.6965,.6785,.0985,.0977,.0105),fv(.6963,.6784,.0970,.0963,.0098),fv(.696,.678,.0962,.0957,.0112)],ang=25,mirror=True)
    cx0,cy0=.6945,.677
    for ix,iy in((-1,1),(1,1),(-1,-1),(1,-1)):
        x=cx0+ix*.0400;y=cy0+(.0285 if iy>0 else -.0275);z=S.front(x,y+.010)[0].z-.043;P0=V((x,y,z));q=k_round([(-.0285,-.0195),(.0285,-.0195),(.0285,.0165),(-.0285,.0165)],.007)
        k.prism('body','gloss',q,lambda u,v,w:P0+V((u,v,w)),-.055,-.004,0,mirror=True)
        k.rings('body','lampin',[[P0+V((u*f_,v*f_,w)) for u,v in q] for f_,w in((1,-.02),(1,.0005),(.93,.0015),(.86,-.006))],mirror=True,ang=30)
        k.lathe('body','glassy',[(.0178,-.0045),(.0172,-.0015),(.0160,-.0012)],28,'z',P0,mirror=True,ang=30,flip=True)
        k.lathe('body','proj',[(.0160,-.0012),(.0140,.0014),(.0105,.0034),(.0060,.0046),(.0002,.0050)],24,'z',P0,mirror=True,ang=60,flip=True)
        k.lathe('body','head',[(.0066,.0047),(.0038,.0052),(.0002,.0054)],16,'z',P0,mirror=True,ang=60,flip=True)
        pr=[]
        for i in range(9):          # light bar: thickest near the outside, rising towards it
            t=i/8;xx=cx0+ix*(.0125+.0505*t);yy=y+.0220+.0052*t;zz=S.front(xx,yy)[0].z-.024-.004*t;hh=.0011+.0010*t
            pr.append([V((xx,yy-hh,zz-.02)),V((xx,yy-hh,zz)),V((xx,yy+hh*.7,zz-.001)),V((xx,yy+hh*.7,zz-.02))])
        k.rings('body','drl',pr,closed=True,caps=True,flip=ix>0,mirror=True,ang=30)
        k.rings('body','lampin',[[g+V((0,.0012 if j<2 else .0085,.0010 if j in(1,) else 0 if j!=2 else -.010)) for j,g in enumerate(r)] for r in pr],closed=True,caps=True,flip=ix>0,mirror=True,ang=30)
    k.rings('body','lampin',[[V((cx0+dx,yy,S.front(cx0,yy)[0].z-d)) for dx,d in((-.0085,.060),(-.0085,.033),(-.0045,.029),(.0045,.029),(.0085,.033),(.0085,.060))] for yy in(cy0-.046,cy0-.042,cy0-.002,cy0+.002,cy0+.044,cy0+.048)],closed=False,ang=30,mirror=True,flip=True)
    k.rings('body','lampin',[[V((cx0+dx,yy,S.front(cx0,yy)[0].z-d)) for dx,d in((-.0085,.060),(-.0085,.033),(-.0045,.029),(.0045,.029),(.0085,.033),(.0085,.060))] for yy in(cy0-.046,cy0-.042,cy0-.002,cy0+.002,cy0+.044,cy0+.048)],closed=False,ang=30,mirror=True)
    for yy,h_ in((cy0+.054,.013),(cy0-.066,.018)):z=S.front(cx0,yy)[0].z-.022;k.box('body','glassy',(cx0,yy,z),(.0022,h_,.006),0,mirror=True);k.box('body','gloss',(cx0,yy,z-.012),(.022,h_*1.3,.014),.003,mirror=True)
    # side marker / front indicator
    mk=k.orient(L['mk'],side);wall(k,'body','gloss',k.orient(mk,side,True),0,-.012,mirror=True)
    for sx,mt in((1,'ind_l'),(-1,'ind_r')):
        P=[S.side(z,y)[0]-S.side(z,y)[1]*.0075 for z,y in((1.685,.5665),(1.62,.576),(1.562,.584),(1.562,.5975),(1.62,.5945),(1.665,.584))];P=[mir(p) for p in P] if sx<0 else P;k.mesh('body',mt,P,[(0,1,4,5),(1,2,3,4)],uv=[(0,0),(.5,0),(1,0),(1,1),(.5,1),(0,1)],flip=sx<0)
    k.panel('body','gloss',side,mk,off=-.011,h=.05,roll=False,gap=0,mirror=True);k.panel('body','lens',side,mk,off=.0002,h=.05,roll=False,gap=.002,mirror=True)
    # ================= front lower: cooling flaps, centre intake, blade
    fbot=k.cv('front',[(.792,.19),(.5,.19),(.2,.19),(0,.19)]);low=full(k,[C['fbM'][::-1],C['fbE'][::-1],C['fbD'][::-1],fbot])
    F=lambda *q,r=.01,sm=False:k.rnd(k.res([S.front(p.x,p.y)[0] for p in (crom([V((*w,0)) for w in q],.01,True) if sm else line(*[(*w,0) for w in q],(*q[0],0),n=16)[:-1])],.012,True),r)
    duct=[F((sx*.474,.218),(sx*.478,.330),(sx*.500,.388),(sx*.60,.404),(sx*.70,.406),(sx*.774,.402),(sx*.786,.375),(sx*.789,.30),(sx*.780,.212),(sx*.62,.212),r=.014) for sx in(1,-1)]
    slot=[F((sx*.372,.214),(sx*.356,.318),(sx*.398,.316),(sx*.416,.214),r=.007) for sx in(1,-1)]
    cen=F((-.312,.206),(-.286,.330),(.286,.330),(.312,.206),r=.008)
    def strut(p):       # hollow beside the intake, a proud fin before the cooling opening, shelf running out below
        x=abs(p.x);y=p.y;u=smooth(.196,.226,y)*(1-smooth(.312,.340,y));return u*(-.020*(1-smooth(.292,.354,x))+.010*smooth(.402,.436,x)*(1-smooth(.446,.474,x)))+.012*(1-smooth(.196,.222,y))*(1-smooth(.70,.79,x))
    ex=[S.front(sx*x,y)[0] for sx in(1,-1) for x in(.319,.327,.335,.343,.351,.402,.410,.418,.426,.434,.442,.450,.458,.466) for y in[.2+.0092*i for i in range(15)]]+[S.front(-.78+.02*i,y)[0] for i in range(79) for y in(.1985,.2055)]
    k.panel('body','trim',cf,low,[*duct,*slot,cen],h=.024,gap=.002,disp=strut,extra=ex)
    for q,d in((duct[0],.10),(duct[1],.10),(slot[0],.06),(slot[1],.06),(cen,.085)):
        w=k.orient(q,cf,True);wall(k,'body','dark',w,-.008,-d);k.panel('body','dark',cf,k.inset(k.orient(q,cf),-.004),off=-d+.002,h=.07,roll=False,gap=0)
    for sx in(1,-1):
        for i in range(5):    # active flaps: upright vanes, each turned a little; the top rolls over in a quarter circle on the outer side
            x0=.484+i*.0605;w=.0505;R=[]
            for y in(.214,.225,.25,.28,.31,.335,.352,.366,.377,.385,.3895):
                q_=max(0,(y-.350)/.0395);cut=.034*(1-math.sqrt(max(0,1-q_*q_)));tp=.010*((y-.214)/.18)**1.3
                a_=S.front(sx*(x0+tp*.5),y);b_=S.front(sx*(x0+w+tp*.5-cut),y);bow=.006*math.sin(math.pi*min(1,(y-.2)/.2))
                p=a_[0]-a_[1]*(.016-bow);q=b_[0]-b_[1]*(.036-bow);m=(q-p).normalized();nn=V((0,1,0)).cross(m)*sx;nn=nn if nn.z>0 else -nn
                R.append([p-nn*.012,p-nn*.004,p-nn*.0012+m*.0010,p+m*.0045,q-m*.004,q-nn*.003,q-nn*.012])
            k.rings('body','trim',R,closed=False,flip=sx<0,ang=32);k.rings('body','trim',R,closed=False,flip=sx>0,ang=32)
        for j in range(13):   # fine mesh behind the flaps
            y=.222+j*.0145;k.tube('body','dark',[S.front(sx*x,y)[0]-S.front(sx*x,y)[1]*.075 for x in(.480,.63,.783)],.0022,4,ds=.06)
    for j in range(11):
        y=.224+j*.0093;k.tube('body','gloss',[S.front(x,y)[0]-S.front(x,y)[1]*.055 for x in(-.300,-.15,0,.15,.300)],.0021,4,ds=.07)
    for x in[-.24+.06*i for i in range(9)]:k.tube('body','gloss',[S.front(x,y)[0]-S.front(x,y)[1]*.056 for y in(.218,.27,.320)],.0024,4)
    def skirt(chart,uvs,prof,mat='trim',flip=False,ang=35,node='body'):
        R=[]
        for u,y,w in uvs:
            p,n_=chart.ray(S,u,y);n2=V((n_.x,0,n_.z)).normalized();R.append([p+n2*(d*w)+V((0,h,0)) for d,h in prof])
        k.rings(node,mat,R,closed=False,flip=flip,ang=ang)
    th=math.atan2(.918,1.625-1.1);m=60
    def lipw(i):t=abs(i/m*2-1);return 1-.72*smooth(.80,1,t)
    skirt(cf,[((i/m*2-1)*th*.6,.189,lipw(i)) for i in range(m+1)],[(-.03,.002),(-.003,.0015),(.003,-.005),(.006,-.020),(.007,-.031),(.010,-.0335),(.024,-.036),(.027,-.0385),(.0275,-.052),(.023,-.057),(-.02,-.062),(-.25,-.058)],ang=20)
    # ================= rear lower: reflectors, diffuser, exhaust
    rb1=k.cv('rear',[(.838,.225),(.6,.208),(.3,.200),(0,.200)]);low=full(k,[C['rbD'][::-1],C['rbC'][::-1],[C['rbC'][0],rb1[0]],rb1])
    Rr=lambda q,r=.01:k.rnd(k.res([S.rear(p.x,p.y)[0] for p in line(*[(*w,0) for w in q],(*q[0],0),n=16)[:-1]],.012,True),r)
    dif=Rr([(-.592,.212),(-.566,.268),(-.528,.322),(-.480,.349),(-.400,.362),(-.2,.372),(.2,.372),(.400,.362),(.480,.349),(.528,.322),(.566,.268),(.592,.212)],.02)
    rf=[Rr([(sx*.640,.3745),(sx*.6335,.3985),(sx*.74,.3950),(sx*.829,.3860),(sx*.840,.3750),(sx*.828,.3600),(sx*.74,.3680)],.004) for sx in(1,-1)]
    k.panel('body','trim',cr,low,[dif,*rf],h=.03,gap=.002)
    for q in rf:wall(k,'body','trim',k.orient(q,cr,True),0,-.012);k.panel('body','reflector',cr,q,off=-.003,h=.05,gap=.002,depth=.01,seal=False)
    dr=k.orient(dif,cr,True);wall(k,'body','dark',dr,-.0,-.10);k.panel('body','dark',cr,k.inset(k.orient(dif,cr),-.004),off=-.098,h=.08,roll=False,gap=0)
    # stepped frame round the diffuser
    k.ribbon('body','trim',dr,.001,.030,off=.0,th=.009);k.ribbon('body','trim',dr,-.012,.004,off=-.012,th=.006)
    zr=lambda x,y,d:S.rear(x,y)[0].z+d
    for sx in(1,-1):
        cx=.143*sx;cy=.284;z0_=zr(cx,cy,0);RX,RY=1.13,1.0
        rr_=lambda hx,h0,h1,r:k_round([(-hx,h0),(-hx*.92,h1),(hx*.92,h1),(hx,h0)],r,5)
        # nested frames, each a step further back towards the pipe
        fr=[(rr_(.104,-.082,.086,.026),.055),(rr_(.104,-.082,.086,.026),-.004),(rr_(.100,-.080,.082,.024),-.009),(rr_(.087,-.073,.071,.022),-.009),(rr_(.083,-.070,.067,.020),-.002),(rr_(.077,-.066,.062,.020),-.002),(rr_(.072,-.062,.058,.020),.012),(rr_(.060,-.052,.050,.022),.030),(rr_(.02,-.02,.02,.01),.034)]
        R=[[V((cx+u,cy+v,z0_+w)) for u,v in q] for q,w in fr]
        k.rings('body','trim',R[:7],ang=26,flip=False);k.rings('body','dark',R[6:],ang=50,flip=False)
        ov=lambda prof,m_,n,ang,fl:k.rings('body',m_,[[V((cx+r*RX*math.cos(t),cy+r*RY*math.sin(t),z0_+a)) for r,a in prof] for t in[2*math.pi*i/n for i in range(n)]],closed=False,loop=True,ang=ang,flip=fl)
        ov([(.0505,.03),(.0525,-.024),(.0540,-.034),(.0535,-.0385),(.0515,-.0395),(.0490,-.0375),(.0478,-.030),(.0470,.02)],'exh',48,26,False)
        ov([(.0472,.004),(.0002,.006)],'dark',32,40,False);ov([(.0472,.004),(.0002,.006)],'dark',32,40,True)
        k.prism('body','dark',k_round([(-.105,-.074),(-.125,.052),(.085,.066),(.115,.030),(.140,-.074)] if sx>0 else [(.105,-.074),(.125,.052),(-.085,.066),(-.115,.030),(-.140,-.074)],.012),lambda u,v,w,sx=sx:V((.410*sx+u,.284+v,zr(.410*sx+u,.284,w))),.095,.060,.006,flip=True)
    k.box('body','trim',(0,.284,zr(0,.284,.030)),(.052,.150,.05),.010)
    th=math.atan2(.90,1.64-1.1)
    skirt(cr,[((i/m*2-1)*th*.6,.206+.012*abs(i/m*2-1)**2,1) for i in range(m+1)],[(-.03,.004),(-.003,.002),(.003,-.003),(.0045,-.010),(.000,-.017),(-.03,-.021),(-.16,-.006)],flip=True)
    # ================= sills, arches, floor
    R=[]
    for i in range(41):
        z=.842-1.662*i/40;p,nn=S.side(z,.1655);e=1-.5*(smooth(.9,1,i/40)+1-smooth(0,.08,i/40));R.append([p+V((-.006,.002,0)),p+V((.001,-.001,0)),p+V((.006*e,-.006,0)),p+V((.017*e,-.020,0)),p+V((.020*e,-.028,0)),p+V((.018*e,-.036,0)),p+V((-.01,-.046,0)),p+V((-.12,-.046,0))])
    k.rings('body','trim',R,closed=False,flip=False,ang=35,mirror=True)
    for zc,yc,rw,x0,x1 in((1.225,.345,.392,.50,.885),(-1.225,.355,.412,.47,.885)):
        R=[]
        for i in range(29):
            a_=math.pi*(-.13+1.26*i/28);R.append([V((x,max(.12,yc+rw*math.sin(a_)*(.96 if x<.8 else .975)),zc+rw*math.cos(a_))) for x in(x1,x1-.03,.7,x0)])
        k.rings('body','well',R,closed=False,ang=50,mirror=True,flip=False);k.mesh('body','well',[r[-1] for r in R]+[V((x0,.12,zc))],[(i,i+1,29) for i in range(28)],mirror=True,flip=True)
    k.box('body','well',(0,.128,.10),(1.0,.012,3.1),0);k.box('body','well',(0,.130,.01),(1.68,.012,1.60),0)
    k.box('body','well',(0,.136,1.80),(1.16,.01,.40),0);k.box('body','well',(0,.222,-1.80),(1.10,.01,.34),0)
    # ================= door handle, seams drawn as fine dark lines
    hd=k.orient(L['handle'],side);k.panel('door_l','paint',side,hd,off=-.001,h=.03,gap=.0045,depth=.014)
    ring=lambda view,x,y,r,mat='seam',w=.0016,mirror=False,node='body':k.ribbon(node,mat,ellip(k,view,x,y,r,r,0,'',24),-w/2,w/2,off=.0004,mirror=mirror)
    for x,y in((.33,.452),(.735,.470)):ring('front',x,y,.0105,mirror=True)
    ring('front',.385,.4435,.027)
    for x,y in((.62,.585),):ring('rear',x,y,.0105,mirror=True)
    ring('rear',.42,.52,.026)
    fl=[S.ray((-3*math.cos(.95)*.7-.3,3*math.sin(.95)*.7+.35,.86),(0,0,1))] if 0 else None
    q=[];pc,nc=S.near((-.835,.815,.865));t1=V((0,0,1));t2=nc.cross(t1).normalized();t1=t2.cross(nc).normalized()
    for i in range(56):a_=2*math.pi*i/56;q.append(S.near(pc+t1*(.082*math.cos(a_))+t2*(.078*math.sin(a_)))[0])
    k.ribbon('body','seam',q,-.0015,.0015,off=.0005)
    # ================= mirrors
    def mirror_(node):
        R=[];RB=[];nq=26;cx,cy,cz=.925,.925,.300
        # shell: super-elliptic slices from the leading nose back to the glass
        prof=[(.0,.02,.13),(.012,.30,.115),(.03,.52,.10),(.06,.74,.078),(.095,.90,.052),(.135,.985,.022),(.165,1.0,.0)]
        for d,s_,_ in prof:
            r=[]
            for i in range(nq):
                a_=2*math.pi*i/nq;c_,n_=math.cos(a_),math.sin(a_);x=.092*s_*sg(c_)*abs(c_)**.78;y=(.060 if n_>0 else .056)*s_*sg(n_)*abs(n_)**.85
                y+=.012*(x/.092)*(-1)*(1 if n_>0 else .2);r.append(V((cx+x+.012*(1-s_)-.004,cy+y-.006*(1-s_),cz+.120-d+.055*(-(x/.092))*.55)))
            R.append(r)
        up=[(r[:nq//2+1]) for r in R];dn=[r[nq//2:]+[r[0]] for r in R]
        k.rings(node,'paint',up,closed=False,ang=50,flip=True);k.rings(node,'trim',dn,closed=False,ang=50,flip=True)
        rim=R[-1];cc=sum(rim,V())/nq;k.rings(node,'gloss',[rim,[cc.lerp(p,.94)+V((0,0,-.003)) for p in rim],[cc.lerp(p,.92)+V((0,0,.010)) for p in rim]],flip=True,ang=30)
        # the glass: normals aimed so that the driver sees the street behind (as if tilted in its housing) and slightly convex. The inner ring keeps the dark of the bezel (baked occlusion) at the edge
        g=[cc+V((0,0,.0028))]+[cc.lerp(p,a_)+V((0,0,z_)) for a_,z_ in((.80,.0058),(.925,.007)) for p in rim]
        o.add(node,'mirror',g,[(V((-.31,.17,-.935))+(p-cc)*1.1).normalized() for p in g],[(0,(i+1)%nq+1,i+1) for i in range(nq)]+[t for i in range(nq) for t in((i+1,(i+1)%nq+1,(i+1)%nq+nq+1),(i+1,(i+1)%nq+nq+1,i+nq+1))])
        b0=S.side(.395,.835)[0];b0=V((b0.x-.006,b0.y,.40))
        k.rings(node,'trim',[[b0+V((0,y*1.0,z*1.0)) for y,z in((-.018,-.050),(.012,-.046),(.016,.0),(.012,.048),(-.018,.044),(-.024,0))],[V((.872,.850,.365))+V((0,y*.55,z*.72)) for y,z in((-.018,-.050),(.012,-.046),(.016,.0),(.012,.048),(-.018,.044),(-.024,0))],[V((.925,.884,.345))+V((0,y*.5,z*.9)) for y,z in((-.018,-.050),(.012,-.046),(.016,.0),(.012,.048),(-.018,.044),(-.024,0))]],caps=True,ang=60)
        for sx in(1,):k.tube(node,'ind_l',[V((1.004,.898,.30)),V((.985,.893,.372)),V((.94,.889,.405))],.0030,5)
    mirror_('door_l')
    # ================= lettering and badges
    def decal(node,view,x0,x1,y0,y1,uv,off=.0007,n=16,m=3,mat='decal',mirrorx=False,skew=0):
        P=[];N=[];T=[];U=[]
        for j in range(m+1):
            for i in range(n+1):
                a_,b_=i/n,j/m;x=x0+(x1-x0)*a_;y=y0+(y1-y0)*b_;h=getattr(S,view)(x,y);P.append(h[0]+h[1]*off);N.append(h[1]);U.append((uv[0]+(uv[2]-uv[0])*a_,uv[3]+(uv[1]-uv[3])*b_))
        for j in range(m):
            for i in range(n):
                q=j*(n+1)+i;t=[(q,q+1,q+n+2),(q,q+n+2,q+n+1)];f=(P[t[0][1]]-P[q]).cross(P[t[0][2]]-P[q]).dot(N[q])<0;T+=[w[::-1] for w in t] if f else t
        o.add(node,mat,P,N,T,uv=U)
    L['decal']=decal
    from atlas import UV
    # PORSCHE between the light bar and the lower lamps: letters standing on the black band
    def band(x,d,up_):       # point on the band at x (signed), d below the top edge, up_ out of its floor
        ax=abs(x);i=0
        while i<n-2 and a[i+1].x<ax:i+=1
        t=min(1,max(0,(ax-a[i].x)/((a[i+1].x-a[i].x) or 1)));P_=[]
        for j in(i,i+1):p,q,u,N,h,dp=FR[j];P_.append(p-u*d-N*(dp*(1-up_)))
        w=P_[0].lerp(P_[1],t);return V((w.x*(1 if x>=0 else -1),w.y,w.z))
    W_=8.72;wide=.655
    bk_=V((0,0,-1))
    k.text('body','letter','PORSCHE','arialbd.ttf',lambda u_,v:band(wide/2-u_/W_*wide,.0440-.0222*v,.50),1.42,0,.36,up=bk_)
    k.text('body','gloss','PORSCHE','arialbd.ttf',lambda u_,v:band(wide/2-u_/W_*wide,.0446-.0222*v,.40),1.42,0,.36,up=bk_)
    # script on the tail, set as one line
    x_=.190
    for t_,fo,sc,vh,y0,sx_,sh_,gp,sp_ in(('911','arialbd.ttf',.0290,.0185,.6950,1.12,.22,.05,.012),('Carrera','BRUSHSCI.TTF',.0420,.0260,.6930,1.36,.05,-.012,.012),('GTS','arialbd.ttf',.0290,.0185,.6950,1.42,.24,.06,0)):
        w_=k.text('body','seamt',t_,fo,(lambda x0,y0=y0,sc=sc,vh=vh:lambda u_,v:(lambda h:h[0]+h[1]*.0012)(S.rear(x0-u_*sc,y0+v*vh)))(x_),sx_,sh_,gp,up=bk_,res=3 if t_=='Carrera' else 2);x_-=w_*sc+sp_
    for nd,rev in(('door_l',0),('door_l#',1)):
        def gts(a,v,rev=rev):
            h=S.side(.660-(3.05-a if rev else a)*.0560,.258+.036*v);return h[0]+h[1]*.0008
        k.text(nd,'seamt','GTS','arialbd.ttf',gts,1.5,.26,.10,up=V((1,0,0)))
    # plates: a thin plate with rounded corners, front and rear
    for view,yc,w,h,z,sg_,uv in(('front',.2665,.52,.111,.010,1,UV['plate_f']),('rear',.541,.52,.111,.010,-1,UV['plate_r'])):
        zc=getattr(S,view)(.18,yc)[0].z+sg_*(.006 if view=='rear' else .012);zc2=getattr(S,view)(0,yc)[0].z;zc=zc2+.010 if view=='front' else min(zc,zc2+.006)
        ti=-.06*sg_ if view=='front' else .06;pl=lambda u,v,q:V((u,yc+v,zc+sg_*q+(v*.10 if view=='front' else -v*.10)))
        q=k_round([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],.010);k.prism('body','trim',q,pl,-.012,.002,0,back=True)
        Pq=[pl(u*w/2*.998,v*h/2*.99,.0026) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))];uq=[(uv[0],uv[3]),(uv[2],uv[3]),(uv[2],uv[1]),(uv[0],uv[1])]
        if view=='rear':uq=[uq[1],uq[0],uq[3],uq[2]]
        k.mesh('body','plate',Pq,[(0,1,2,3)],uv=uq,flip=view=='rear')
    for u in(-.15,.15):k.box('body','trim',(u,.2665,S.front(u,.2665)[0].z-.030),(.03,.05,.085),.003)
    k.box('body','dark',(0,.628,S.rear(0,.628)[0].z+.012),(.50,.030,.020),.004)
    # shield on the front lid: an original, plain device
    p0,n0=S.top(0,2.045);t1=V((1,0,0));t2=n0.cross(t1).normalized();t2=t2 if t2.y>0 else -t2;sh=shield(.024,.031);k.prism('body','badge',sh,lambda u,v,w:p0+t1*u+t2*v+n0*w,0,.0028,.0012)
    uv=UV['shield'];sc=.93;k.mesh('body','decal',[p0+t1*u*sc+t2*v*sc+n0*.0032 for u,v in sh],[tuple(range(len(sh)))],uv=[((uv[0]+uv[2])/2+u/.050*(uv[2]-uv[0]),(uv[1]+uv[3])/2-v/.064*(uv[3]-uv[1])) for u,v in sh],flip=(t1.cross(t2)).dot(n0)<0)
def shield(w,h):
    q=[(-w,h*.86),(-w*.55,h*.93),(0,h),(w*.55,h*.93),(w,h*.86)];r=[(w*1.0,h*.2),(w*.93,-h*.2),(w*.74,-h*.56),(w*.42,-h*.84),(0,-h)];return (q+r+[(-a,b) for a,b in r[-2::-1]])[::-1]
def k_round(P,r,n=4):
    out=[];m=len(P)
    for i in range(m):
        a,b,c=[V((*P[(i+d)%m],0)) for d in(-1,0,1)];u=(a-b);v=(c-b);q=min(r,u.length*.45,v.length*.45);A=b+u.normalized()*q;B=b+v.normalized()*q
        for j in range(n+1):t=j/n;p=A*(1-t)**2+b*2*t*(1-t)+B*t*t;out.append((p.x,p.y))
    return out
