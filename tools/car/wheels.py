# wheels in their own space: hub at the origin, +x outwards. Front 245/35 R20, rear 315/30 R21, centre lock.
import math
from mathutils import Vector as V, Matrix
from atlas import UV
from parts import k_round
def wheels(k):
    for nm,R,W,rr,rw,rd in(('wheel_f',.3395,.245,.254,.222,.204),('wheel_r',.361,.312,.267,.300,.190)):
        w=W/2;hw=rw/2;n=60;o=k.o
        # ---- tyre: sidewall bulge, shoulder, tread with four grooves
        half=[(rr-.006,hw-.010),(rr+.004,hw-.001),(rr+.012,hw+.0035),(rr+.020,hw+.0045),(rr+.0215,hw+.0035),(rr+.030,w-.0022),(rr+(R-rr)*.55,w),(R-.022,w-.0025),(R-.019,w-.0045),(R-.010,w-.010),(R-.0045,w-.0185),(R-.0018,w-.030)]
        gr=[];gw=.0055;pos=[.62,.21] if W<.3 else [.66,.24]
        for p in pos:x=w*p;gr+=[(R-.0009,x+gw+.0012),(R-.0085,x+gw*.72),(R-.0085,x-gw*.72),(R-.0004,x-gw-.0012)]
        half+=gr;prof=half+[(r,-x) for r,x in(half[::-1][:len(gr)+3]+[(R-.010,w-.010),(R-.022,w-.0025),(rr+.030,w-.0022),(rr-.006,hw-.010)])]
        k.lathe(nm,'tyre',prof,n,'x',ang=32)
        # sipes across the tread shoulders
        m=44
        for i in range(m):
            for s in(-1,1):
                a=2*math.pi*(i+(.5 if s<0 else 0))/m;P=[]
                for t in range(4):
                    x=s*(w*pos[0]+gw+.003+(w-.012-w*pos[0]-gw-.003)*t/3);aa=a+s*.020*t/3;r=R+.0005 if x*s<w-.031 else R-.0012-.030*max(0,(x*s-(w-.031)))**1.0*4.0*.25-(max(0,x*s-(w-.02))*.45)
                    for d in(-.0021,.0021):P.append(V((x,r*math.sin(aa)+d*math.cos(aa),r*math.cos(aa)-d*math.sin(aa))))
                k.mesh(nm,'groove',P,[(2*t,2*t+1,2*t+3,2*t+2) for t in range(3)],flip=s>0)
        # wall lettering, two arcs
        u0,v0,u1,v1=UV['tyre'];r0,r1=rr+.032,rr+.032+min(.020,(R-rr)*.27);P=[];U=[];N=72
        for i in range(N+1):
            a=-2*math.pi*i/N
            for r,v in((r0,v1),(r1,v0)):P.append(V((w+.0009,r*math.sin(a),r*math.cos(a))));U.append((u0+(u1-u0)*((i/N*2)%1 if i not in(N//2,N) else 1),v))
        F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(N)];P2=[];U2=[];F2=[]
        for q,f in enumerate(F):
            i=q;b=len(P2);P2+=[P[2*i],P[2*i+1],P[2*i+3],P[2*i+2]];ua=u0+(u1-u0)*(((N-1-i)*2/N)%1);ub=ua+(u1-u0)*2/N;U2+=[(ub,v1),(ub,v0),(ua,v0),(ua,v1)];F2.append((b,b+1,b+2,b+3))
        k.mesh(nm,'decal',P2,F2,uv=U2,flip=False)
        # ---- rim barrel, both faces
        k.lathe(nm,'rim',[(rr+.0075,hw-.006),(rr+.0095,hw-.0015),(rr+.0085,hw+.0015),(rr+.0045,hw+.0018),(rr+.0035,hw-.0012),(rr-.001,hw-.0030),(rr-.0025,hw-.0060),(rr-.0075,hw-.0075),(rr-.011,hw-.030),(rr-.013,hw-.05),(rr-.022,0),(rr-.024,-hw+.05),(rr-.006,-hw+.004)],n,'x',ang=28,flip=True)
        k.lathe(nm,'dark',[(rr+.002,-hw+.002),(rr-.010,-hw+.05),(rr-.010,hw-.05)],36,'x',ang=40,flip=True)
        # ---- five Y units: a short stem from the hub splits into two straight, thin arms (46 degrees apart at the rim, 26 to the neighbour)
        xh=hw-(.060 if nm=='wheel_f' else .084);xr=hw-.0075;Re=rr-.0035;half_a=math.radians(23);rs=.084
        face=lambda r:xh+(xr-xh)*max(0,(r-.045)/(Re-.045))**1.25
        for i in range(5):
            ax=2*math.pi*(i/5+.25);e=V((math.cos(ax),math.sin(ax),0));f=V((-e.y,e.x,0))       # e along the Y, f across it (plane z,y)
            for s in(1,-1):
                P0=e*.046+f*(s*.0125);P1=e*(rs-.012)+f*(s*.0098);P2=e*(rs+.012)+f*(s*.0145);P3=(e*math.cos(half_a)+f*(s*math.sin(half_a)))*Re
                pts=[P0,P0.lerp(P1,.55),P1,P1.lerp(P2,.5)-f*(s*.0008),P2]+[P2.lerp(P3,t) for t in(.20,.45,.70,.90,.97,1)];S_=[];m=len(pts)
                for q,c in enumerate(pts):
                    d=((pts[min(q+1,m-1)]-pts[max(q-1,0)])).normalized();n_=V((-d.y,d.x,0))*s                      # n_ points away from the Y's own middle
                    r=c.length;t=(r-.046)/(Re-.046);w=.0128 if q<2 else .0112 if q<4 else .0098-.0052*min(1,(t-.2)/.7)+.0065*max(0,(t-.93)/.07)**1.5
                    x=face(r);dp=(.034 if nm=='wheel_f' else .040)-.015*t;sk=.0030*(1-t)                         # inner flank dips towards the crotch
                    C=lambda o,x_:(lambda g:V((x_,g.y,g.x)))(c+n_*o)
                    S_.append([C(-w,x-.0022-sk),C(-w+.0014,x-sk*.6),C(w-.0014,x),C(w,x-.0016),C(w*1.22,x-dp),C(-w*1.22,x-dp)])
                k.rings(nm,'rim',S_,ang=20,flip=s<0)
            # web that closes the stem between the two arms, sunk a little
            wb=[e*.044+f*.004,e*.044-f*.004,e*(rs+.007)-f*.003,e*(rs+.007)+f*.003];k.mesh(nm,'rim',[V((face(g.length)-.0045,g.y,g.x)) for g in wb],[(0,1,2,3)]);k.mesh(nm,'rim',[V((face(g.length)-.0045,g.y,g.x)) for g in wb],[(0,1,2,3)],flip=True)
        # hub and centre lock
        k.lathe(nm,'rim',[(.072,xh-.045),(.066,xh-.020),(.058,xh-.006),(.0535,xh-.0005),(.0505,xh+.0005),(.0500,xh-.0015)],56,'x',ang=30,flip=True)
        k.lathe(nm,'gloss',[(.0500,xh-.0015),(.0495,xh+.0022),(.0480,xh+.0030),(.0365,xh+.0030),(.0355,xh+.0045),(.0325,xh+.0055),(.0315,xh+.0205),(.0300,xh+.0222),(.0265,xh+.0222),(.0255,xh+.0190)],48,'x',ang=28,flip=True)
        for i in range(14):
            a=2*math.pi*i/14;k.box(nm,'trim',(xh+.0130,.0345*math.sin(a),.0345*math.cos(a)),(.0150,.0062,.0074),0,rot=Matrix.Rotation(-a+math.pi/2,3,'X'))
        for i in range(10):      # marks on the plate
            a=2*math.pi*(i+.5)/10;k.box(nm,'whitet' if i%5 else 'red',(xh+.0032,.0425*math.sin(a),.0425*math.cos(a)),(.0006,.0008,.0032 if i%5 else .0050),0,rot=Matrix.Rotation(-a+math.pi/2,3,'X'))
        k.lathe(nm,'red_ano',[(.0262,xh+.0215),(.0262,xh+.0230),(.0243,xh+.0230),(.0243,xh+.0200)],40,'x',ang=30,flip=True)
        k.lathe(nm,'dark',[(.0258,xh+.0196),(.0002,xh+.0200)],32,'x',flip=True);
        from parts import shield
        u=UV['shield'];sh=shield(.0135,.0172);k.mesh(nm,'decal',[V((xh+.0207,y,-z)) for z,y in sh],[tuple(range(len(sh)))],uv=[((u[0]+u[2])/2+a/.029*(u[2]-u[0]),(u[1]+u[3])/2-b/.036*(u[3]-u[1])) for a,b in sh],flip=False)
        # valve
        k.tube(nm,'chrome',[V((hw-.03,0,rr-.012)),V((hw-.012,0,rr-.022))],.003,6)
        # ---- brake disc: drilled iron with a black bell
        xd=.010
        k.lathe(nm,'disc',[(rd*.60,xd),(rd-.001,xd),(rd,xd-.002),(rd,xd-.013)],72,'x',ang=30);k.lathe(nm,'dark',[(rd-.001,xd-.013),(rd-.001,xd-.022)],72,'x',ang=30);k.lathe(nm,'disc',[(rd,xd-.022),(rd,xd-.035),(rd*.60,xd-.036)],48,'x',ang=30)
        k.lathe(nm,'dark',[(rd*.61,xd-.001),(rd*.585,xd+.003),(rd*.55,xd+.018),(.06,xd+.020)],48,'x',ang=30,flip=True)
        P=[];F=[]
        for i in range(26):
            for j in range(4):
                a=2*math.pi*(i+j*.23)/26;r=rd*(.665+.09*j);b=len(P)
                for q in range(6):t=2*math.pi*q/6;P.append(V((xd+.0006,r*math.sin(a)+.0029*math.sin(t),r*math.cos(a)+.0029*math.cos(t))))
                F.append(tuple(b+q for q in range(6)))
        k.mesh(nm,'groove',P,F,flip=True)
        # ---- six/four piston caliper, does not turn. front one sits behind the axle, rear one ahead of it
        cn='cal'+nm[-1];mid=math.pi if nm=='wheel_f' else 0;span=.60 if nm=='wheel_f' else .52;ri,ro=rd*.585,rd+.016;S_=[]
        for i in range(17):
            t=i/16;a=mid+span*(t*2-1);e=min(1,min(t,1-t)*7);q=.35+.65*e**.5;bul=.004*math.sin(t*math.pi*3)**2
            r0,r1=ri+(1-q)*.03,ro-(1-q)*.02+bul;x1=.0400*(.62+.38*q);C=lambda r,x:V((x,r*math.sin(a),r*math.cos(a)))
            S_.append([C(r0,.016),C(r0,x1-.008),C(r0+.008,x1),C((r0+r1)/2,x1+.0015),C(r1-.012,x1-.001),C(r1-.003,x1-.007),C(r1,x1-.016),C(r1,-.040),C(r1-.012,-.05),C(r0,-.05),C(r0,-.030),C(rd-.004+.007,-.030),C(rd+.006,.014),C(r0,.0155)])
        k.rings(cn,'cal',S_,caps=True,ang=34,flip=True)
        for t in(-.62,.62):
            a=mid+span*t;c=V((.0405,(ri+ro)/2*math.sin(a)*.97,(ri+ro)/2*math.cos(a)*.97));k.lathe(cn,'dark',[(.0075,-.004),(.0075,.0015),(.0045,.002),(.0040,-.001),(.0002,-.001)],14,'x',c,flip=True)
        u0_=span*.60;hh=.0165;r_=rd*.80;sgn=1 if nm=='wheel_f' else -1
        def pl(t,v):q=mid+(t-.5)*2*u0_*.80;r=r_+hh*v;return V((.0431,r*math.sin(q),r*math.cos(q)))
        for nd,rev in((cn,0),(cn+'#',1)):     # '#' = reads correctly after the part is mirrored to the other side
            up=(nm=='wheel_f')!=bool(rev)
            k.text(nd,'whitet','PORSCHE','arialbd.ttf',lambda a,v:pl((a/6.1) if up else 1-a/6.1,v if nm=='wheel_f' else 1-v),1.25,0,.12,up=V((1,0,0)))
        k.box(cn,'dark',(-.03,0,(-1 if nm=='wheel_f' else 1)*rd*.40),(.05,.05,rd*.6),.006);k.lathe(cn,'dark',[(.075,-.03),(.075,-.09),(.03,-.16)],20,'x')
