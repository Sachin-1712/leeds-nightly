# painted panels, glass, seams. Curves are measured on the drawings (see docs/ref/car/SOURCES.md)
import math
from mathutils import Vector as V
from kit import *
PAINT='paint'
def body(k):
    S=k.S;C={}
    def path(name,*pts,ds=.023,smooth=True):
        P=[]
        for q in pts:
            if isinstance(q,V):P.append(q);continue
            v,a,b=q;h={'t':S.top,'s':S.side,'f':S.front,'r':S.rear}[v](a,b)
            if h is None:raise Exception('miss %s %s'%(name,q))
            P.append(h[0])
        L=crom(P,ds*.5) if smooth else [w for i in range(len(P)-1) for w in crom(P[i:i+2],ds*.5)[:-1]]+[P[-1]]
        a,b=L[0],L[-1];L=[S.near(p)[0] for p in L];L[0],L[-1]=a,b;C[name]=k.res(L,ds);return C[name]
    s=lambda *q:[('s',a,b) for a,b in q]
    t=lambda *q:[('t',a,b) for a,b in q]
    f=lambda *q:[('f',a,b) for a,b in q]
    r=lambda *q:[('r',a,b) for a,b in q]
    # ---- wheel arches
    def arch(zc,yc,hw,h,y0,y1,front,n=60):
        # points from (front side, y0) over the top to (rear side, y1)
        q=[]
        for i in range(n+1):
            a=math.pi*i/n;q.append((zc+hw*math.cos(a),yc+h*math.sin(a)))
        q=[(zc+hw,y0+(yc-y0)*i/6) for i in range(6)]+q+[(zc-hw,yc-(yc-y1)*i/6) for i in range(1,7)]
        return q
    AF=arch(1.225,.345,.388,.374,.19,.165,1);AR=arch(-1.225,.355,.408,.387,.165,.205,0)
    def acut(name,A,z0y0,z1y1):
        # part of an arch between two points on it
        def idx(p):return min(range(len(A)),key=lambda i:(A[i][0]-p[0])**2+(A[i][1]-p[1])**2)
        i,j=idx(z0y0),idx(z1y1);q=A[i:j+1];q[0]=z0y0;q[-1]=z1y1;return path(name,*s(*q))
    # ---- shared lines
    hc=('f',.385,.541)
    path('hoodF',*f((0,.538),(.13,.538),(.26,.539),(.385,.541)))
    path('bumpT',*f((.385,.541),(.5,.5425),(.6,.545),(.68,.547)),*s((1.94,.549),(1.8,.552),(1.7,.555),(1.61,.565),(1.528,.578)))
    path('hoodS',hc,*t((.418,2.0),(.462,1.85),(.508,1.70),(.552,1.54),(.602,1.34),(.648,1.13),(.688,.92),(.708,.79),(.714,.71)))
    path('cowl',*t((.714,.71),(.690,.745),(.64,.80),(.54,.875),(.4,.945),(.25,.990),(.12,1.010),(0,1.015)))
    path('corner',*t((.714,.71),(.718,.640)))
    path('pbase',*t((.718,.640)),*s((.612,.874)))
    path('doorF',*s((.612,.874),(.650,.822),(.684,.74),(.700,.64),(.702,.52),(.696,.40),(.684,.30),(.668,.235)))
    path('sillA',*s((.837,.235),(.75,.235),(.668,.235)))
    path('sillB',*s((.668,.235),(.4,.2345),(0,.236)))
    path('doorR',*s((0,.236),(-.1,.243),(-.2,.262),(-.3,.301),(-.39,.366),(-.465,.460),(-.522,.580),(-.557,.70),(-.564,.78),(-.548,.855),(-.515,.9015)))
    path('sillC',*s((-.02,.2362),(-.4,.236),(-.817,.236)))
    path('beltF',*s((.612,.874),(.55,.8855)))
    path('dloB',*s((.55,.8855),(.40,.8865),(.2,.888),(0,.891),(-.25,.8955),(-.515,.9015)))
    path('dloQ',*s((-.515,.9015),(-.75,.9105),(-.95,.918),(-1.10,.926),(-1.165,.934)))
    path('dloT',*s((-1.165,.934),(-1.186,.946),(-1.165,.964),(-1.05,1.022),(-.90,1.078),(-.70,1.131),(-.50,1.168),(-.30,1.184),(-.10,1.176),(.05,1.149),(.15,1.116),(.25,1.069),(.35,1.013),(.45,.956),(.52,.914),(.55,.8855)))
    path('apl',*t((.718,.640),(.703,.57),(.673,.44),(.640,.32),(.602,.215),(.568,.165)))
    path('head',*t((.568,.165),(.52,.178),(.4,.196),(.2,.212),(0,.217)))
    path('roofS',*t((.568,.165),(.553,.05),(.540,-.15),(.527,-.4),(.512,-.68),(.503,-.862)))
    path('roofR',*t((.503,-.862),(.3,-.869),(0,-.872)))
    path('rwS',*t((.503,-.862),(.523,-.90),(.527,-1.02),(.521,-1.3),(.510,-1.50),(.496,-1.60)))
    path('rwB',*t((.496,-1.60),(.3,-1.615),(0,-1.622)))
    path('lidS',*t((.496,-1.60),(.506,-1.70),(.530,-1.80),(.580,-1.88),(.640,-1.935)),*r((.715,.7685)))
    path('ltI',*r((0,.793),(.2,.7922),(.4,.7875),(.58,.7785),(.715,.7685)))
    path('ltO',*r((.715,.7685),(.78,.7635)),*s((-1.86,.7605),(-1.75,.757),(-1.655,.754)))
    path('lb',*r((0,.728),(.3,.7275),(.48,.722),(.64,.709),(.76,.699)),*s((-1.90,.694),(-1.80,.703),(-1.71,.730),(-1.655,.754)))
    path('seamR',*s((-1.655,.754),(-1.55,.757),(-1.45,.752),(-1.37,.743),(-1.317,.732)))
    # ---- wheel openings
    acut('aF1',AF,(1.613,.19),(1.528,.578));acut('aF2',AF,(1.528,.578),(.837,.235));acut('aF3',AF,(.837,.235),(.837,.165))
    acut('aR0',AR,(-.817,.165),(-.817,.236));acut('aR1',AR,(-.817,.236),(-1.317,.732));acut('aR2',AR,(-1.317,.732),(-1.633,.205))
    # ---- front bumper lower edge: round the big cooling openings
    path('fbB',*s((1.613,.19),(1.72,.19),(1.84,.19)),*f((.792,.19)))
    path('fbD',*f((.792,.19),(.800,.30),(.796,.385)),smooth=False)
    path('fbE',*f((.796,.385),(.785,.412),(.70,.417),(.60,.415),(.52,.408),(.475,.392),(.445,.352),(.425,.338)))
    path('fbM',*f((.425,.338),(.2,.336),(0,.336)))
    path('rbB',*s((-1.633,.205),(-1.70,.200),(-1.765,.199)))
    path('rbC',*s((-1.765,.199),(-1.815,.235),(-1.868,.290),(-1.915,.345),(-1.948,.385)),*r((.832,.405)))
    path('rbD',*r((.832,.405),(.80,.4085),(.70,.413),(.598,.416),(.45,.4225),(.30,.428),(.15,.4315),(0,.4325)))
    c=lambda *n:[C[q] if q[0]!='-' else C[q[1:]][::-1] for q in n]
    L={}
    top,side=Chart('top'),Chart('side')
    # ---- front lid with its two long creases
    def lid(p):
        x=abs(p.x);z=p.z;h=.0115*smooth(1.95,1.15,z);xc=.300-.050*smooth(1.0,1.95,z)
        return -h*smooth(xc,xc+.016,x)*(1-smooth(xc+.02,.62,x)*.85)
    crease=[]
    for i in range(70):
        z=1.02+i*.0135;xc=.300-.050*smooth(1.0,1.95,z)
        for d in(-.004,.002,.008,.014,.021):
            for sx in(1,-1):crease.append(S.top(sx*(xc+d),z)[0])
    L['hood']=k.loop(*c('hoodF','hoodS','cowl'),mirror=False)
    H=k.rnd(full(k,[*c('hoodF','hoodS','cowl')]),.028)
    k.panel('body',PAINT,top,H,disp=lid,extra=crease,h=.031)
    # ---- wings
    lampL=ellip(k,'front',.700,.681,.126,.119,.10,'f')
    mk=k.res(k.rnd(k.loop(path('mk',*s((1.700,.561),(1.62,.569),(1.558,.578),(1.543,.594),(1.565,.604),(1.62,.602),(1.668,.590),(1.700,.561)))),.006),.012,True)
    W=k.loop(*c('hoodS','corner','pbase','doorF','-sillA','-aF2','-bumpT'))
    k.panel('body',PAINT,Chart('roll',.35,.35),W,[lampL,mk],mirror=True,h=.031)
    L['lamp']=lampL;L['mk']=mk
    # ---- doors
    D=k.rnd(k.loop(*c('doorF','sillB','doorR','-dloB','-beltF')),.011,40)
    hd=handle(k)
    k.panel('door_l',PAINT,side,D,[hd],h=.028);L['handle']=hd;L['door']=D
    # ---- side frame: pillar, roof rail, rear quarter
    Q=k.loop(*c('beltF','-dloT','-dloQ','-doorR'),C['sillC'][1:],*c('aR1','-seamR','-ltO','-lidS','-rwS','-roofS','-apl','pbase'))
    k.panel('body',PAINT,Chart('roll',.25,.55),Q,mirror=True,h=.031)
    # ---- roof, rear lid
    k.panel('body',PAINT,top,k.rnd(full(k,c('-head','roofS','roofR'),flip=False),.012),h=.034)
    gr=k.res(k.rnd(full(k,[path('gr1',*t((0,-1.640),(.25,-1.634),(.462,-1.622))),path('gr2',*t((.462,-1.622),(.472,-1.70),(.468,-1.79),(.452,-1.870))),path('gr3',*t((.452,-1.870),(.40,-1.900),(.2,-1.925),(0,-1.932)))]),.022),.014,True)
    k.panel('body',PAINT,top,k.rnd(full(k,c('-rwB','lidS','-ltI')),.02),[gr],h=.031);L['grille']=gr
    # ---- bumpers
    def brow(p):    # painted hollow above the cooling flaps
        x=abs(p.x);y=p.y;return -.0135*(1-smooth(.408,.447,y))*smooth(.445,.51,x)*(1-smooth(.715,.775,x))
    FB=k.rnd(full(k,c('hoodF','bumpT','-aF1','fbB','fbD','fbE','fbM')),.012,40)
    k.panel('body',PAINT,Chart('cylf',1.1),FB,h=.031,disp=brow,extra=[S.front(sx*(.44+.0225*i),y)[0] for sx in(1,-1) for i in range(16) for y in(.4215,.4325,.4435,.455)])
    pl=k.rnd([S.rear(x,y)[0] for x,y in(lambda q:[(q[i-1][0]+(q[i][0]-q[i-1][0])*j/14,q[i-1][1]+(q[i][1]-q[i-1][1])*j/14) for i in range(len(q)) for j in range(14)])([(-.262,.652),(-.287,.470),(.287,.470),(.262,.652)])],.022)
    k.panel('body',PAINT,Chart('cylr',-1.1),k.rnd(full(k,c('lb','seamR','aR2','rbB','rbC','rbD')),.012,40),[pl],h=.031)
    k.panel('body',PAINT,Chart('rear'),k.inset(pl,-.001),off=-.013,h=.04,roll=False);wall(k,'body',PAINT,pl,0,-.014,mirror=False);L['plate']=pl
    # ---- sills
    path('sl',*s((.837,.165),(.4,.165),(0,.166),(-.4,.166),(-.817,.166)))
    k.panel('body',PAINT,side,k.loop(*c('sillA'),C['sillB'],C['sillC'],*c('-aR0','-sl','-aF3')),mirror=True,h=.04)
    # ---- arch lips turned inwards
    for q in(c('aF1','aF2','aF3'),c('aR0','aR1','aR2')):
        A=k.loop(*q);wall(k,'body','black',A,-.006,-.055,mirror=True,closed=False,shift=.002)
    # ---- glass
    dlo=k.loop(*c('dloB','dloQ','dloT'));L['dlo']=dlo
    return C,L
def smooth(a,b,x):
    q=(x-a)/(b-a);q=min(1,max(0,q));return q*q*(3-2*q)
def full(k,cs,flip=False):
    # closed loop from the left half: first curve starts on the centre line, last ends on it
    A=k.loop(*cs);
    if abs(A[0].x)<1e-4:A[0].x=0
    if abs(A[-1].x)<1e-4:A[-1].x=0
    B=[mir(p) for p in A[::-1]];out=A[:]
    for p in B:
        if (p-out[-1]).length>.0012 and (p-out[0]).length>.0012:out.append(p)
    return out
def ellip(k,view,cx,cy,rx,ry,tilt,v,n=72,p=2.0):
    q=[]
    for i in range(n):
        a=2*math.pi*i/n;c,s=math.cos(a),math.sin(a);u=rx*math.copysign(abs(c)**(2/p),c);w=ry*math.copysign(abs(s)**(2/p),s)
        q.append(getattr(k.S,view)(cx+u*math.cos(tilt)-w*math.sin(tilt),cy+u*math.sin(tilt)+w*math.cos(tilt))[0])
    return q
def handle(k):
    q=[]
    P=[(-.297,.690),(-.310,.704),(-.36,.712),(-.44,.7155),(-.487,.712),(-.500,.700),(-.495,.683),(-.46,.671),(-.39,.665),(-.33,.670)]
    for p in crom([V((*a,0)) for a in P],.01,True):q.append(k.S.side(p.x,p.y)[0])
    return q
def wall(k,node,mat,L,o0,o1,mirror=False,closed=True,shift=0,flip=False,steps=1):
    # strip standing on a surface curve, from offset o0 to o1 along the surface normal
    n=len(L);P=[];N=[];T=[];Ns=[k.S.near(p)[1] for p in L];D=k.inward(L,Ns)
    for p,d,m in zip(L,D,Ns):
        for i in range(steps+1):o=o0+(o1-o0)*i/steps;P.append(p+d*shift+m*o);N.append(-d)
    c=steps+1
    for i in range(n if closed else n-1):
        j=(i+1)%n
        for e in range(steps):
            a,b,x,y=i*c+e,i*c+e+1,j*c+e,j*c+e+1;q=[(a,x,y),(a,y,b)];nn=(P[x]-P[a]).cross(P[y]-P[a]);T+=q if nn.dot(N[a])>0 else [w[::-1] for w in q]
    k.o.add(node,mat,P,N,T,mirror=mirror);k.o.add(node,mat,P,[-n for n in N],[w[::-1] for w in T],mirror=mirror)
