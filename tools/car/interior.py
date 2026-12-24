# right-hand-drive cabin. Driver sits at x = -0.37 (car space: +x is the car's left)
import math
from mathutils import Vector as V, Matrix
from kit import *
from body import smooth,full,wall
from parts import k_round,shield
from atlas import UV
DX=-.37;SW=(DX,.776,.365);TILT=.38
def interior(k,C,L):
    S=k.S;o=k.o;N='cabin';o.node(N);o.node('steer',SW);top,side=Chart('top'),Chart('side')
    c=lambda *n:[C[q] if q[0]!='-' else C[q[1:]][::-1] for q in n];bell=lambda x,w,e=2:math.exp(-abs(x/w)**e)
    # ---- lining: the painted panels again, moved inwards and turned round
    k.panel(N,'head_l',top,full(k,c('-head','roofS','roofR')),h=.09,off=-.028,roll=False,flip=True,gap=-.01)
    Q=k.loop(*c('beltF','-dloT','-dloQ','-doorR'),C['sillC'][1:],*c('aR1','-seamR','-ltO','-lidS','-rwS','-roofS','-apl','pbase'))
    k.panel(N,'head_l',Chart('roll',.25,.55),Q,h=.06,off=-.024,roll=False,flip=True,gap=-.012,mirror=True)
    # edges of the openings seen from inside
    for nm,m in(('apl','head_l'),('head','head_l'),('dloT','rubber'),('rwS','head_l'),('roofR','head_l'),('dloQ','rubber')):
        q=C[nm];w=[S.near(p) for p in q];R=[[p-n*.003,p-n*.027] for p,n in w];
        for f in(0,1):k.rings(N,m,R,closed=False,flip=bool(f));k.rings(N,m,[[mir(p) for p in r] for r in R],closed=False,flip=not f)
    # B pillar inside
    for sx in(1,-1):
        P=[];
        for y in(.40,.60,.80,.90,1.0,1.08,1.150):
            z=-.555-(y-.9)*.14 if y>.9 else -.555;h=S.side(z,y)[0].x-.035;P.append([V((sx*h,y,z+.075)),V((sx*(h-.022),y,z+.055)),V((sx*(h-.028),y,z-.03)),V((sx*(h-.01),y,z-.10))])
        k.rings(N,'head_l',P,closed=False,flip=sx>0,ang=60)
        k.box(N,'plastic',(sx*(.655),1.02,-.555),(.018,.07,.035),.006);k.tube(N,'belt',[V((sx*.640,1.02,-.55)),V((sx*.56,.80,-.60)),V((sx*.585,.35,-.52))],(.0225,.0018),6)
    # ---- dashboard, lofted from the driver's door to the passenger's door
    def prof(x):
        b=bell(x-DX,.185,4);e=smooth(.52,.74,abs(x));zf=.80-.20*(abs(x)/.72)**2.6;up=.043*b;bk=.030*b;ce=bell(x,.17,4)*(1-b)
        rz=.545-.045*e-bk;ry=.882+up-.016*e
        return [(max(zf,rz+.05),.852),(rz+.045+(zf-.6)*.25,ry-.004),(rz+.022,ry),(rz+.006,ry-.004),(rz-.002,ry-.012),(rz,ry-.022),(rz+.012,ry-.028),(rz+.030+bk*.5,ry-.036),
          (.575-.045*e,.768),(.560-.045*e,.744),(.528-.045*e,.738),(.519-.045*e,.730),(.519-.045*e,.712),(.527-.045*e,.704),(.545-.045*e,.698),(.553-.045*e,.645),(.590-.045*e,.60),(.68,.52),(.82,.45)]
    xs=[-.735+1.47*i/70 for i in range(71)];R=[[V((x,y,z)) for z,y in prof(x)] for x in xs]
    def seg(m,a,b,ang=50):k.rings(N,m,[r[a:b] for r in R],closed=False,ang=ang,flip=True)
    seg('leather',0,8);seg('plastic',7,10);seg('carbon',9,14,30);seg('leather2',13,19)
    k.tube(N,'stitch',[V((x,prof(x)[2][1]+.0002,prof(x)[2][0]+.010)) for x in xs[::3]],.0011,4,ds=.05)
    k.tube(N,'amb',[V((x,prof(x)[13][1]-.0035,prof(x)[13][0]-.0005)) for x in[.12+.56*i/12 for i in range(13)]],.0013,4,ds=.06)
    # defroster slot and speaker
    k.rings(N,'dark',[[V((x,.8795-.0085*(abs(x)/.6)**2,.70-.06*(x/.6)**2)),V((x,.8790-.0085*(abs(x)/.6)**2,.718-.06*(x/.6)**2))] for x in[-.55+1.1*i/20 for i in range(21)]],closed=False,flip=True)
    # ---- curved instrument display
    def disp(cx,cy,cz,w,h,tilt,rad,uv,rim=.007,n=20):
        # screen facing the driver (towards -z), curved about a vertical axis
        ct,s_=math.cos(tilt),math.sin(tilt)
        def at(u,v,d=0):
            x=(u-.5)*w;zc=-(x*x)/(2*rad) if rad else 0;y=(v-.5)*h;return V((cx-x,cy+y*ct+d*s_,cz+y*s_+zc-d*ct))
        P=[];U=[]
        for i in range(n+1):
            for j in(0,1):P.append(at(i/n,j));U.append((uv[0]+(uv[2]-uv[0])*i/n,uv[3]+(uv[1]-uv[3])*j))
        k.mesh(N,'screen',P,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],uv=U,ang=60)
        rx,ry=rim/w,rim/h;R=[]
        for i in range(n+1):
            u=-rx+(1+2*rx)*i/n;R.append([at(u,-ry,-.012),at(u,-ry,.0005),at(u,0,.0012),at(u,0,-.0004)]);
        k.rings(N,'gloss',R,closed=False,ang=30,flip=False)
        R=[[at(-rx+(1+2*rx)*i/n,1,-.0004),at(-rx+(1+2*rx)*i/n,1,.0012),at(-rx+(1+2*rx)*i/n,1+ry,.0005),at(-rx+(1+2*rx)*i/n,1+ry,-.012)] for i in range(n+1)];k.rings(N,'gloss',R,closed=False,ang=30,flip=False)
        for a,b in((-rx,0),(1,1+rx)):k.rings(N,'gloss',[[at(a,v,-.012),at(a,v,.0008),at(b,v,.0008),at(b,v,-.012)] for v in(-ry,1+ry)],closed=False,ang=30,flip=False)
        return at
    disp(DX,.830,.532,.322,.119,.20,.75,(0,0,1,380/1024))
    disp(.0,.806,.533,.268,.1125,.20,0,(0,400/1024,1,830/1024))
    # Sport Chrono clock on top
    zc=.585;k.lathe(N,'leather',[(.047,.03),(.046,-.006),(.043,-.012),(.0375,-.012)],36,'z',(0,.918,zc));k.lathe(N,'alu',[(.0375,-.012),(.0350,-.0105),(.0345,-.004)],36,'z',(0,.918,zc));k.lathe(N,'gloss',[(.0347,-.0045),(.0002,-.0045)],36,'z',(0,.918,zc))
    for i in range(12):
        a=math.pi*i/6;k.box(N,'key',(.030*math.sin(a),.918+.030*math.cos(a),zc-.0052),(.0012,.0045,.0006),0,rot=Matrix.Rotation(-a,3,'Z'))
    for a,l in((.7,.026),(2.9,.017)):k.box(N,'red' if l>.02 else 'key',(l/2*math.sin(a),.918+l/2*math.cos(a),zc-.0058),(.0014,l,.0006),0,rot=Matrix.Rotation(-a,3,'Z'))
    # ---- air vents, switches, controls
    def vent(x,y,z,w,h,nl=4,yaw=0):
        rt=Matrix.Rotation(yaw,3,'Y');k.box(N,'dark',(x,y,z+.018),(w,h,.03),0,rot=rt)
        for s_ in(-1,1):k.box(N,'plastic',V((x,y,z))+rt@V((s_*w/2,0,.004)),(.006,h+.008,.018),.0018,rot=rt);k.box(N,'plastic',V((x,y,z))+rt@V((0,s_*h/2,.004)),(w+.006,.005,.018),.0015,rot=rt)
        for i in range(nl):k.box(N,'gloss',V((x,y-h/2+h*(i+.7)/(nl+.4),z+.006)),(w-.004,.0028,.014),.0008,rot=rt@Matrix.Rotation(.25,3,'X'))
        k.box(N,'knob',V((x,y,z))+rt@V((0,0,-.001)),(.012,.010,.008),.002,rot=rt)
    for sx in(1,-1):vent(.055*sx,.668,.536,.096,.040);vent(.625*sx,.672,.505,.115,.040,yaw=.25*sx)
    for i in range(5):
        x=-.088+.044*i;k.box(N,'knob',(x,.7215,.514),(.030,.009,.018),.002,rot=Matrix.Rotation(.3,3,'X'));k.box(N,'key' if i!=2 else 'red',(x,.7265,.507),(.006,.0012,.002),0)
    k.lathe(N,'knob',[(.017,.02),(.017,-.006),(.015,-.009),(.0002,-.009)],28,'z',(-.622,.735,.468),ang=30);k.box(N,'key',(-.622,.735,.4585),(.0015,.012,.001),0)
    # ---- centre console
    con=[(.56,.655,.105),(.50,.625,.108),(.42,.585,.110),(.30,.560,.112),(.10,.545,.112),(-.02,.548,.110),(-.08,.560,.105)];R=[]
    for z,y,w in con:R.append([V((x*w,yy,z)) for x,yy in((1.12,.18),(1.06,y-.05),(1.0,y-.012),(.90,y),(-.90,y),(-1.0,y-.012),(-1.06,y-.05),(-1.12,.18))])
    k.rings(N,'leather2',R,closed=False,ang=40,flip=True)
    P=lambda z:[ (lambda a,b,t:a[1]+(b[1]-a[1])*t)(a,b,(z-a[0])/(b[0]-a[0])) for a,b in zip(con,con[1:]) if b[0]<=z<=a[0]][0]
    k.rings(N,'gloss',[[V((x*.085,P(z)+.0028,z)) for x in(1,-1)] for z in[.50,.45,.42,.36,.30,.20,.12]],closed=False,flip=True);
    k.rings(N,'gloss',[[V((x*.085,P(z)+.0028,z)) for x in(1,-1)] for z in[.50,.45,.42,.36,.30,.20,.12]],closed=False,flip=False)
    for i in range(3):
        for sx in(1,-1):k.box(N,'key',(sx*.052,P(.45-.05*i)+.0036,.45-.05*i),(.016,.0006,.0016),0,rot=Matrix.Rotation(-.45 if i<1 else -.1,3,'X'))
    k.tube(N,'alu',[V((sx*.088,P(z)+.003,z)) for sx in(1,) for z in(.50,.42,.30,.12)],.002,5);k.tube(N,'alu',[V((-.088,P(z)+.003,z)) for z in(.50,.42,.30,.12)],.002,5)
    # stubby gear selector, drinks holder, arm rest
    k.box(N,'gloss',(0,.590,.285),(.030,.050,.034),.008,rot=Matrix.Rotation(-.25,3,'X'));k.box(N,'knob',(0,.612,.279),(.026,.012,.028),.004,rot=Matrix.Rotation(-.25,3,'X'))
    k.lathe(N,'alu',[(.043,0),(.043,.0035),(.0395,.0035),(.0395,-.003)],32,'y',(-.0,.5475,.155),ang=30,flip=True);k.lathe(N,'dark',[(.0395,.001),(.0002,.001)],32,'y',(-.0,.5475,.155),flip=True)
    k.rings(N,'leather',[[V((x*w,y+dy,z)) for x,dy in((1.02,-.10),(1.0,-.02),(.86,0),(0,.004),(-.86,0),(-1,-.02),(-1.02,-.10))] for z,y,w in((.045,.585,.070),(.035,.602,.080),(0,.612,.084),(-.16,.618,.086),(-.30,.612,.086),(-.33,.590,.080),(-.335,.52,.078))],closed=False,ang=50,flip=True)
    # ---- steering wheel (its own node, turns about local z; the driver looks along +z)
    W='steer';r0=.1830;P=[];U=[]
    rim=[V((r0*math.sin(a)*1.0,r0*math.cos(a)*(1 if math.cos(a)>-.9 else 1.0),0)) for a in[2*math.pi*i/72 for i in range(72)]]
    k.tube(W,'suede',rim,(.0145,.0165),12,closed=True,ds=.016);k.tube(W,'stitch',[p*(.1700/r0)+V((0,0,-.004)) for p in rim],.0009,4,closed=True,ds=.03)
    k.lathe(W,'leather',[(.064,.030),(.066,.0),(.064,-.018),(.058,-.027),(.040,-.0325),(.0002,-.0345)],48,'z',(0,0,0),ang=60)
    k.lathe(W,'gloss',[(.0665,.004),(.069,.0),(.0665,-.006)],48,'z',ang=40)
    # twin side spokes and a split lower one
    def spoke(p,m,w0,w1,z0,z1):
        d=(m-p).normalized();b=V((-d.y,d.x,0));k.rings(W,m_,[[q+b*(w*.5)+V((0,0,z+.009)),q+b*(w*.5)+V((0,0,z)),q+b*(w*.36)+V((0,0,z-.005)),q-b*(w*.36)+V((0,0,z-.005)),q-b*(w*.5)+V((0,0,z)),q-b*(w*.5)+V((0,0,z+.009))] for q,w,z in((p,w0,z0),(p.lerp(m,.5),(w0+w1)*.47,(z0+z1)/2),(m,w1,z1))],closed=True,ang=30,flip=True)
    for sx in(1,-1):
        m_='carbon';spoke(V((sx*.055,.004,0)),V((sx*.172,.012,0)),.052,.040,-.010,-.002);m_='rimtrim';spoke(V((sx*.020,-.055,0)),V((sx*.052,-.168,0)),.022,.018,-.006,-.002)
        k.box(W,'gloss',(sx*.108,.010,-.0165),(.050,.030,.012),.005);k.lathe(W,'knob',[(.0065,-.0),(.0065,.014)],16,'y',(sx*.108,.003,-.024),flip=True,ang=30);k.lathe(W,'knob',[(.0065,0),(.0002,0)],16,'y',(sx*.108,.003,-.024));k.lathe(W,'knob',[(.0065,.014),(.0002,.014)],16,'y',(sx*.108,.003,-.024),flip=True)
        for y in(.020,-.001):k.box(W,'key',(sx*.128,y,-.0230),(.006,.0012,.0006),0);k.box(W,'key',(sx*.090,y,-.0230),(.005,.0012,.0006),0)
        k.box(W,'plastic',(sx*.095,.045,.022),(.072,.022,.004),.0015,rot=Matrix.Rotation(sx*.25,3,'Z'))      # shift paddles
    # drive mode dial, bottom right for the driver (= -x)
    dc=(-.076,-.066,-.012);k.lathe(W,'gloss',[(.021,.016),(.021,-.008),(.019,-.012),(.0125,-.012)],32,'z',dc,ang=30);k.lathe(W,'knob',[(.0195,-.0115),(.0185,-.0140),(.0130,-.0140),(.0125,-.0115)],32,'z',dc,ang=30);k.lathe(W,'red',[(.0120,-.0125),(.0100,-.0145),(.0002,-.0148)],28,'z',dc,ang=40)
    k.box(W,'plastic',(-.066,-.055,.0),(.03,.02,.008),.003,rot=Matrix.Rotation(.8,3,'Z'))
    u=UV['shield'];sh=shield(.0165,.021);k.prism(W,'badge',sh,lambda a,b,w:V((-a,b,-.0335-w)),0,.0022,.0008,flip=False)
    k.mesh(W,'decal',[V((-a*.93,b*.93,-.0360)) for a,b in sh],[tuple(range(len(sh)))],uv=[((u[0]+u[2])/2+a/.036*(u[2]-u[0]),(u[1]+u[3])/2-b/.045*(u[3]-u[1])) for a,b in sh],flip=False)
    # column, stalks, knee panel
    ax=V((0,-math.sin(TILT),math.cos(TILT)));cw=V(SW)
    k.rings(N,'plastic',[[cw+ax*d+V((math.cos(a)*w,math.sin(a)*h*math.cos(TILT),math.sin(a)*h*math.sin(TILT))) for a in[2*math.pi*i/16 for i in range(16)]] for d,w,h in((.035,.050,.040),(.05,.062,.050),(.12,.068,.058),(.24,.066,.06))],ang=60,flip=True)
    for sx in(1,-1):k.tube(N,'gloss',[cw+ax*.055+V((sx*.055,.012,0)),cw+ax*.055+V((sx*.135,.030,-.005))],lambda t:(.0075,.0045),8);k.box(N,'gloss',cw+ax*.052+V((sx*.150,.034,-.006)),(.038,.018,.010),.004)
    # ---- seats
    def seat(cx,sgn):
        # back rest: slices across, from the base to the head rest. (height along the back, half width, bolster depth, centre depth, material)
        base=V((cx,.335,-.36));ang=.36;up=V((0,math.cos(ang),-math.sin(ang)));fw=V((0,math.sin(ang),math.cos(ang)))
        rows=[(0,.215,.075,.030),(.08,.235,.085,.034),(.18,.250,.098,.036),(.30,.256,.108,.034),(.42,.258,.106,.030),(.52,.250,.088,.028),(.58,.226,.060,.030),(.62,.178,.040,.036),(.66,.138,.036,.040),(.72,.134,.036,.046),(.79,.124,.036,.046),(.835,.102,.032,.036),(.855,.065,.020,.020)]
        cols=[-1,-.93,-.80,-.66,-.56,-.52,-.3,0,.3,.52,.56,.66,.80,.93,1];R=[];Bk=[]
        for h,w,bo,ce in rows:
            r=[]
            for u in cols:
                a=abs(u);d=ce+(bo-ce)*smooth(.50,.80,a)-bo*.95*smooth(.80,1,a)**1.6-(.004 if .5<a<.57 else 0)+.004*math.cos(h*70)*(a<.5)*(h<.56 and h>.05);r.append(base+up*h+V((u*w,0,0))+fw*(d+.03*0))
            R.append(r);Bk.append([base+up*h+V((u*w*(.99 if abs(u)<1 else 1),0,0))-fw*(.052*(1-abs(u)**4)*(1 if h<.6 else .7)+(0)) for u in cols])
        lo=[r[3:12] for r in R];k.rings(N,'leather',[r[:5] for r in R],closed=False,ang=60);k.rings(N,'leather',[r[10:] for r in R],closed=False,ang=60)
        k.rings(N,'fabric',[r[4:11] for r in R[:8]],closed=False,ang=50);k.rings(N,'leather',[r[4:11] for r in R[7:]],closed=False,ang=60)
        k.rings(N,'leather2',Bk,closed=False,ang=60,flip=True)
        for r,b in((R[-1],Bk[-1]),(R[0],Bk[0])):
            for f in(False,True):k.rings(N,'leather',[r,b],closed=False,flip=f)
        for i in(4,10):k.tube(N,'stitch',[r[i]+fw*.001 for r in R[:8]],.0011,4,ds=.05)
        # openings under the head rest
        for sx in(1,-1):
            q=[base+up*h+V((sx*x,0,0))+fw*.0375 for h,x in((.575,.055),(.578,.115),(.612,.098),(.622,.055))];k.mesh(N,'dark',q,[(0,1,2,3)],flip=sx>0)
        g=UV['gtsw'];q=[base+up*(.725+.020*b)+V((-a*.036,0,0))+fw*.0478 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];k.mesh(N,'decal',q,[(0,1,2,3)],uv=[(g[0],g[3]),(g[2],g[3]),(g[2],g[1]),(g[0],g[1])],flip=False)
        # cushion
        R=[];zz=[(-.40,.345,.20),(-.30,.352,.235),(-.15,.370,.25),(0,.392,.252),(.09,.405,.245),(.125,.400,.235),(.142,.372,.225),(.146,.30,.22)]
        for i,(z,y,w) in enumerate(zz):
            r=[V((cx-w*1.02,y-.10,z))]
            for u in cols:a=abs(u);bo=.055*(1 if i<5 else .5);r.append(V((cx+u*w,y+bo*smooth(.52,.82,a)-bo*1.4*smooth(.84,1,a)**1.5-(.004 if .5<a<.57 else 0)+.0035*math.cos(z*70)*(a<.5)*(i<5),z)))
            r.append(V((cx+w*1.02,y-.10,z)));R.append(r)
        [k.rings(N,m,q,closed=False,ang=60,flip=True) for m,q in(('leather',[r[:6] for r in R]),('leather',[r[11:] for r in R]),('fabric',[r[5:12] for r in R[:6]]),('leather',[r[5:12] for r in R[5:]]))]
        k.box(N,'plastic',(cx,.24,-.12),(.40,.10,.46),.02)
    seat(DX,1);seat(-DX,-1)
    # ---- behind the seats: small rear seats, shelf under the window
    R=[]
    for z,y,w in((-.52,.20,.62),(-.60,.42,.62),(-.92,.43,.60),(-.99,.47,.60),(-1.15,.80,.60),(-1.19,.845,.60),(-1.30,.86,.575),(-1.62,.895,.50)):R.append([V((x*w,y+(.012 if abs(x)>.9 else 0)+(.03 if abs(x)<.12 and z<-.55 and z>-1.1 else 0),z)) for x in(-1.12,-1,-.92,-.5,-.14,-.1,0,.1,.14,.5,.92,1,1.12)])
    k.rings(N,'leather2',R,closed=False,ang=40,flip=True);
    for sx in(1,-1):k.rings(N,'leather2',[[V((sx*.62,.18,z)),V((sx*.63,y*.7,z)),V((sx*(x0-.03),y,z))] for z,y,x0 in((-.50,.885,.75),(-.75,.90,.735),(-1.0,.905,.70),(-1.25,.90,.68),(-1.55,.88,.66))],closed=False,ang=50,flip=sx>0)
    # ---- floor, bulkhead, tunnel
    k.box(N,'carpet',(0,.170,.05),(1.50,.02,1.70),0);k.rings(N,'carpet',[[V((x,.18,.78)),V((x,.26,.98)),V((x,.50,1.04)),V((x,.84,.95))] for x in(-.76,.76)],closed=False,flip=False)
    for sx in(1,-1):
        k.rings(N,'carpet',[[V((sx*.70,.175,z)),V((sx*.70,.60 if z>.5 else .235,z)),V((sx*(.72 if z<=.62 else .78),.84 if z>.62 else .245,z))] for z in(1.05,.90,.66)],closed=False,flip=sx<0)
        k.rings(N,'carpet',[[V((sx*x,y,.655)) for x in(.655,.80)] for y in(.17,.45,.80,.872)],closed=False,flip=sx>0);k.rings(N,'carpet',[[V((sx*x,y,.655)) for x in(.655,.80)] for y in(.17,.45,.80,.872)],closed=False,flip=sx<0)
        k.rings('body','trim',[[V((sx*.66,.178,z)),V((sx*.665,.228,z)),V((sx*.675,.236,z)),V((sx*.872,.234,z))] for z in(.66,.3,0,-.3,-.56)],closed=False,flip=sx<0,ang=30)
    for x,w,h in((DX-.065,.055,.075),(DX+.065,.085,.05)):k.box(N,'knob',(x,.33,.83),(w,h if w>.06 else .13,.012),.004,rot=Matrix.Rotation(-.45,3,'X'))
    # ---- rear-view mirror, visors, roof console
    mc=V((0,1.112,.325));q=k_round([(-.118,-.030),(.118,-.030),(.124,.012),(.100,.034),(-.100,.034),(-.124,.012)],.018)
    Rm=Matrix.Rotation(-.30,3,'Y')@Matrix.Rotation(.06,3,'X');k.prism(N,'plastic',q,lambda a,b,w:mc+Rm@V((a*(1-.2*(w>.02)),b*(1-.2*(w>.02)),w)),0,.030,.006);
    k.rings(N,'gloss',[[mc+Rm@V((a,b,0)) for a,b in q],[mc+Rm@V((a*.975,b*.93,-.0025)) for a,b in q]],flip=True);k.mesh(N,'mirror',[mc+Rm@V((a*.975,b*.93,-.0022)) for a,b in q],[tuple(range(len(q)))],flip=True)
    k.tube(N,'plastic',[mc+V((0,.01,.02)),V((0,1.160,.345)),V((0,1.178,.30))],.010,8);k.box(N,'plastic',(0,1.196,.205),(.15,.020,.115),.008,rot=Matrix.Rotation(-.30,3,'X'));k.box(N,'key',(.03,1.1845,.185),(.012,.0012,.006),0);k.box(N,'key',(-.03,1.1845,.185),(.012,.0012,.006),0)
    for sx in(1,-1):k.box(N,'head_l',(sx*.335,1.168,.158),(.33,.012,.135),.005,rot=Matrix.Rotation(-.22,3,'X')@Matrix.Rotation(-.12*sx,3,'Z'))
    # ================= door: card, pocket, edges (node door_l, mirrored for the right-hand door in the page)
    D='door_l';rows=[]
    zs=[.655,.60,.50,.36,.20,.05,-.10,-.25,-.36,-.44,-.505]
    for z in zs:
        xb=S.side(min(z,.6),.88)[0].x if z<.6 else S.side(.6,.868)[0].x;arm=smooth(.52,.30,z)*(1-smooth(-.36,-.50,z));lo=.262+(.0 if z>-.12 else .72*(max(0,-.12-z))**1.35*1.25);lo=min(lo,.62)
        yb=.884+(.012 if z<-.3 else 0) - (.016 if z>.6 else 0)
        rows.append([V((xb-.012,yb,z)),V((xb-.026,yb+.006,z)),V((xb-.052,yb-.002,z)),V((xb-.064,yb-.030,z)),V((xb-.066,.80,z)),V((xb-.060,.765,z)),V((xb-.062,.735,z)),V((xb-.066-.030*arm,.700,z)),V((xb-.068-.072*arm,max(lo+.04,.672),z)),V((xb-.066-.074*arm,max(lo+.035,.645),z)),V((xb-.062-.020*arm,max(lo+.03,.615),z)),V((xb-.056,max(lo+.02,.50),z)),V((xb-.052-.03*arm*(lo<.4),max(lo+.012,.40),z)),V((xb-.045-.03*arm*(lo<.4),lo+.006,z)),V((xb+.02,lo-.006,z))])
    # keep the card inside the door's own outline
    F=sorted((p.y,p.z) for p in C['doorF']);B=sorted((p.y,p.z) for p in C['doorR'])
    def lerp(T,y):
        if y<=T[0][0]:return T[0][1]
        for (a,u),(b,v) in zip(T,T[1:]):
            if y<=b:return u+(v-u)*(y-a)/((b-a) or 1)
        return T[-1][1]
    for r in rows:
        for p in r:
            yy=max(.27,p.y);p.z=min(p.z,lerp(F,yy)-.014);p.z=max(p.z,lerp(B,yy)+.014)
    def ds(m,a,b,ang=45):k.rings(D,m,[r[a:b] for r in rows],closed=False,ang=ang,flip=True)
    ds('leather',0,6);ds('carbon',5,7,30);ds('leather2',6,8);ds('leather',7,11);ds('fabric',10,12);ds('leather2',11,15)
    k.tube(D,'amb',[r[6]+V((-.002,-.002,0)) for r in rows[1:-1]],.0014,4,ds=.06);k.tube(D,'stitch',[r[2]+V((-.002,.001,0)) for r in rows],.0011,4,ds=.06)
    k.tube(D,'alu',[V((.690,.752,.34)),V((.672,.752,.31)),V((.672,.752,.22)),V((.692,.752,.19))],(.004,.009),8)
    for i in range(2):k.box(D,'gloss',(.632+.0*i,.697,.24-.035*i),(.022,.008,.026),.003)
    for r in(rows[0],rows[-1]):
        x1=[V((S.side(min(.6,max(-.5,p.z)),min(.845,p.y))[0].x-.013,min(.845,p.y),p.z)) for p in r]
        for f in(False,True):k.rings(D,'trim',[r,x1],closed=False,flip=f,ang=30)
    k.lathe(D,'fabric',[(.075,-.004),(.070,-.012),(.0002,-.014)],32,'x',(.700,.42,.42),ang=60,flip=False)
    wall(k,D,'black',k.orient(L['door'],side),-.010,-.055,shift=.004)
    # opening in the body
    wall(k,'body','black',C['doorF']+C['sillB'][1:]+C['doorR'][1:],-.010,-.050,shift=-.006,mirror=True,closed=False);wall(k,'body','black',C['doorF']+C['sillB'][1:]+C['doorR'][1:],-.010,-.050,shift=.006,mirror=True,closed=False)
