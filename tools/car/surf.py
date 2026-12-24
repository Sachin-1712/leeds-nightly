# Base surface of the car: a quad cage through measured points (metres, car space: x left, y up, z forward), subdivided.
import bpy,bmesh,math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
# cross-sections front to back. 15 points each: 0-6 side from sill up, 7 shoulder, 8 glass base, 9-10 side glass, 11 roof rail, 12-13 roof, 14 centre line.
# in front of the windscreen 7-14 run over wing crest and front lid instead.
S={
 2.00:[(.700,.130),(.742,.200),(.762,.280),(.772,.365),(.768,.440),(.750,.500),(.708,.543),(.640,.573),(.560,.592),(.480,.603),(.395,.610),(.300,.615),(.200,.618),(.100,.620),(0,.621)],
 1.88:[(.785,.130),(.826,.200),(.845,.280),(.855,.365),(.853,.450),(.838,.525),(.792,.583),(.715,.615),(.630,.632),(.545,.642),(.455,.650),(.350,.656),(.235,.660),(.117,.662),(0,.663)],
 1.75:[(.825,.130),(.868,.200),(.886,.280),(.897,.370),(.897,.462),(.886,.550),(.848,.630),(.770,.680),(.680,.698),(.590,.700),(.495,.699),(.385,.699),(.260,.701),(.130,.703),(0,.704)],
 1.58:[(.845,.130),(.892,.200),(.912,.285),(.924,.380),(.927,.480),(.920,.585),(.888,.690),(.815,.765),(.725,.789),(.630,.784),(.530,.768),(.415,.758),(.280,.756),(.140,.757),(0,.758)],
 1.40:[(.850,.130),(.900,.205),(.920,.290),(.932,.390),(.936,.500),(.931,.615),(.900,.728),(.830,.801),(.740,.825),(.645,.822),(.545,.808),(.428,.798),(.290,.795),(.145,.796),(0,.797)],
 1.20:[(.850,.130),(.900,.205),(.920,.290),(.932,.390),(.936,.500),(.931,.625),(.902,.745),(.835,.823),(.748,.848),(.655,.848),(.555,.838),(.436,.831),(.295,.829),(.147,.830),(0,.831)],
 1.02:[(.848,.130),(.893,.205),(.912,.290),(.923,.390),(.927,.500),(.924,.628),(.897,.753),(.834,.836),(.752,.862),(.660,.865),(.560,.860),(.440,.857),(.298,.857),(.149,.859),(0,.861)],
 .88:[(.846,.130),(.884,.205),(.900,.290),(.909,.390),(.912,.500),(.910,.630),(.888,.758),(.832,.845),(.755,.871),(.665,.876),(.565,.876),(.443,.880),(.300,.886),(.150,.890),(0,.893)],
 .74:[(.845,.130),(.878,.205),(.890,.290),(.896,.390),(.899,.500),(.901,.632),(.882,.762),(.830,.852),(.758,.880),(.690,.890),(.590,.906),(.455,.928),(.305,.945),(.152,.955),(0,.959)],
 .58:[(.845,.130),(.876,.205),(.884,.290),(.889,.390),(.893,.505),(.896,.638),(.880,.765),(.830,.856),(.765,.884),(.735,.905),(.700,.926),(.500,.984),(.320,1.013),(.160,1.029),(0,1.035)],
 .40:[(.845,.130),(.876,.205),(.882,.290),(.886,.390),(.890,.505),(.894,.640),(.880,.768),(.832,.859),(.769,.887),(.731,.945),(.694,.996),(.655,1.027),(.440,1.085),(.220,1.117),(0,1.128)],
 .20:[(.845,.130),(.876,.205),(.881,.290),(.884,.390),(.888,.505),(.893,.640),(.880,.770),(.832,.861),(.770,.889),(.712,1.004),(.652,1.098),(.603,1.143),(.425,1.190),(.213,1.215),(0,1.223)],
 .00:[(.845,.130),(.876,.205),(.881,.290),(.883,.390),(.887,.505),(.892,.640),(.880,.771),(.831,.863),(.768,.891),(.698,1.040),(.626,1.164),(.568,1.213),(.420,1.250),(.210,1.274),(0,1.282)],
 -.22:[(.845,.130),(.876,.205),(.881,.290),(.883,.390),(.887,.505),(.892,.640),(.880,.773),(.830,.866),(.762,.895),(.694,1.053),(.621,1.182),(.562,1.229),(.415,1.265),(.208,1.288),(0,1.296)],
 -.46:[(.845,.130),(.876,.205),(.881,.290),(.882,.392),(.886,.510),(.893,.645),(.886,.776),(.836,.869),(.752,.901),(.686,1.045),(.616,1.166),(.557,1.215),(.411,1.253),(.206,1.277),(0,1.285)],
 -.70:[(.848,.132),(.882,.207),(.892,.292),(.900,.395),(.906,.515),(.913,.650),(.910,.781),(.846,.875),(.735,.910),(.674,1.020),(.612,1.123),(.553,1.173),(.408,1.217),(.204,1.244),(0,1.253)],
 -.92:[(.850,.135),(.893,.210),(.912,.297),(.923,.400),(.930,.520),(.936,.655),(.932,.784),(.855,.880),(.722,.924),(.662,.996),(.608,1.068),(.550,1.115),(.405,1.161),(.203,1.189),(0,1.198)],
 -1.15:[(.850,.140),(.898,.215),(.920,.303),(.932,.405),(.938,.525),(.940,.655),(.932,.782),(.852,.876),(.712,.928),(.645,.968),(.590,1.013),(.535,1.050),(.396,1.093),(.198,1.121),(0,1.130)],
 -1.40:[(.846,.150),(.896,.225),(.919,.312),(.931,.412),(.937,.530),(.937,.655),(.922,.775),(.838,.860),(.706,.910),(.630,.938),(.568,.963),(.510,.984),(.375,1.017),(.188,1.041),(0,1.050)],
 -1.65:[(.832,.165),(.882,.240),(.905,.325),(.917,.422),(.922,.535),(.919,.655),(.895,.760),(.812,.831),(.695,.873),(.617,.893),(.548,.909),(.480,.923),(.350,.946),(.175,.963),(0,.970)],
 -1.83:[(.808,.178),(.856,.252),(.878,.335),(.889,.430),(.893,.540),(.887,.655),(.856,.747),(.775,.805),(.670,.838),(.590,.854),(.518,.867),(.445,.878),(.320,.894),(.160,.906),(0,.911)],
 -1.98:[(.765,.190),(.810,.262),(.830,.342),(.840,.435),(.843,.540),(.834,.650),(.798,.730),(.720,.776),(.622,.803),(.545,.816),(.472,.827),(.400,.835),(.285,.847),(.142,.855),(0,.858)]}
for _z,_d in {1.88:.006,1.75:.012,1.58:.022,1.40:.021,1.20:.017,1.02:.011,.88:.003}.items():   # front lid lies lower than the wing crests
    S[_z]=[(x,y-_d*w) for (x,y),w in zip(S[_z],[0]*9+[.45,1.05,1.12,1.05,1,1])]
Z=sorted(S,reverse=True);NJ=15;A=6;NP=NJ-A   # A = corner line, NP = cap columns (0..8)
FX=[1,.905,.795,.68,.555,.42,.28,.14,0]        # cap column spread
def fair(lam=.004):
    # remove small waves along the car: x and y of every line as smooth functions of z, moved only a few mm
    z=np.array(Z);n=len(z);h=.17;D=np.zeros((n-2,n))
    for i in range(1,n-1):
        a,b=z[i]-z[i-1],z[i+1]-z[i];D[i-1,i-1]=2/(a*(a+b))*h*h;D[i-1,i]=-2/(a*b)*h*h;D[i-1,i+1]=2/(b*(a+b))*h*h
    D3=np.diff(D,axis=0);W=np.eye(n);W[0,0]=W[-1,-1]=50;M=np.linalg.inv(W+lam*D3.T@D3)@W
    A_=np.array([S[k] for k in Z]);B_=np.einsum('ij,jkl->ikl',M,A_);print('fairing max mm',round(np.abs(B_-A_).max()*1000,1))
    for i,k in enumerate(Z):S[k]=[tuple(p) for p in B_[i]]
def plan(tab,x):return float(np.interp(x,[t[0] for t in tab],[t[1] for t in tab]))
def smoothtab(t):
    # monotone-ish cubic through a small table, sampled finely
    x=np.array([a for a,_ in t]);y=np.array([b for _,b in t]);m=np.gradient(y,x);xs=np.linspace(x[0],x[-1],200);i=np.clip(np.searchsorted(x,xs)-1,0,len(x)-2);h=x[i+1]-x[i];u=(xs-x[i])/h
    return list(zip(xs,(2*u**3-3*u**2+1)*y[i]+(u**3-2*u**2+u)*h*m[i]+(-2*u**3+3*u**2)*y[i+1]+(u**3-u**2)*h*m[i+1]))
FRONT=smoothtab([(0,2.262),(.15,2.257),(.30,2.236),(.45,2.194),(.58,2.128),(.68,2.066),(.772,2.0)])
REAR=smoothtab([(0,-2.291),(.15,-2.287),(.30,-2.274),(.45,-2.246),(.58,-2.203),(.70,-2.140),(.79,-2.060),(.845,-1.98)])
# cap rows from the corner row down: (height at side, height at centre, setback at centre)
FR={5:(.500,.548,.150),4:(.440,.478,.030),3:(.365,.405,.002),2:(.280,.310,.010),1:(.200,.215,.030),0:(.130,.130,.045)}
RR={5:(.650,.772,.105),4:(.540,.672,.008),3:(.435,.550,.012),2:(.342,.430,.010),1:(.262,.300,.030),0:(.190,.195,.085)}
def cage():
    V=[];F=[];cr={};idx={}
    def v(p):V.append(p);return len(V)-1
    for i,z in enumerate(Z):
        for j,(x,y) in enumerate(S[z]):idx[i,j]=v((x,y,z))
    for i in range(len(Z)-1):
        for j in range(NJ-1):F.append((idx[i,j],idx[i,j+1],idx[i+1,j+1],idx[i+1,j]))
    for end,tab,rows,st in((0,FRONT,FR,0),(1,REAR,RR,len(Z)-1)):
        C={}
        for q in range(A+1):C[q,0]=idx[st,q]
        for p in range(NP):C[A,p]=idx[st,A+p]
        for q in range(A):
            ys,yc,sb=rows[q];x0=S[Z[st]][q][0]
            for p in range(1,NP):
                x=x0*FX[p];w=1-FX[p]**2.2          # 0 at the side, 1 in the middle
                xm=x*(.772 if end==0 else .845)/x0
                z=plan(tab,xm);k=sb*(w**.8)
                if q==5:x=x*(1-.03*w)
                C[q,p]=v((x,ys+(yc-ys)*(w**.7),z-k if end==0 else z+k))
        for q in range(A):
            for p in range(NP-1):
                f=(C[q,p],C[q,p+1],C[q+1,p+1],C[q+1,p]);F.append(f if end==0 else f[::-1])
    return np.array(V),F
def subdiv(V,F,lev):
    me=bpy.data.meshes.new('c');me.from_pydata([tuple(p) for p in V],[],F);me.update()
    ob=bpy.data.objects.new('c',me);bpy.context.collection.objects.link(ob)
    m=ob.modifiers.new('s','SUBSURF');m.levels=lev;m.render_levels=lev;m.use_limit_surface=True;m.boundary_smooth='PRESERVE_CORNERS'
    dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg);q=e.to_mesh()
    P=np.empty(len(q.vertices)*3);q.vertices.foreach_get('co',P);P=P.reshape(-1,3)
    N=np.empty(len(q.vertices)*3);q.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
    fs=[tuple(f.vertices) for f in q.polygons] if lev>1 else None
    e.to_mesh_clear();bpy.data.objects.remove(ob);bpy.data.meshes.remove(me);return P,N,fs
def build(level=4,iters=5):
    fair()
    H,F=cage()
    # mirror
    n=len(H);mir=[];V=[tuple(p) for p in H]
    for i,p in enumerate(H):
        if abs(p[0])<1e-6:mir.append(i)
        else:mir.append(len(V));V.append((-p[0],p[1],p[2]))
    F2=F+[tuple(mir[i] for i in f[::-1]) for f in F];T=np.array(V);C=T.copy()
    for _ in range(iters):
        P,_,_=subdiv(C,F2,1);C+=.85*(T-P[:len(T)])
    # relax the cage round the two poles (front corner under the headlamp, rear corner in the tail lamp) by minimising bending
    nb=[set() for _ in T]
    for f in F2:
        for i in range(4):nb[f[i]]|={f[i-1],f[(i+1)%4]}
    n2=len(T);Lp=np.zeros((n2,n2))
    for i,q in enumerate(nb):
        q=list(q);w=np.array([1/max(.02,np.linalg.norm(T[i]-T[j])) for j in q]);w/=w.sum();Lp[i,i]=-1
        for j,a in zip(q,w):Lp[i,j]=a
    bd=np.zeros(n2,bool);cnt={}
    for f in F2:
        for i in range(4):e=tuple(sorted((f[i-1],f[i])));cnt[e]=cnt.get(e,0)+1
    for e,c in cnt.items():
        if c==1:bd[list(e)]=True
    Lp[bd]=0
    fr=np.zeros(n2,bool)
    for c,r in(((.708,.543,2.0),.185),((-.708,.543,2.0),.185),((.80,.735,-1.98),.12),((-.80,.735,-1.98),.12)):fr|=np.linalg.norm(T-np.array(c),axis=1)<r
    fr&=~bd;B=Lp.T@Lp;C0=C.copy();mu=.02
    C[fr]=np.linalg.solve(B[np.ix_(fr,fr)]+mu*np.eye(fr.sum()),mu*C0[fr]-B[np.ix_(fr,~fr)]@C[~fr]);print('relaxed',fr.sum(),'moved mm',round(np.abs(C-C0).max()*1000,1))
    P,N,fs=subdiv(C,F2,level)
    if N[np.argmax(P[:,1])][1]<0:fs=[f[::-1] for f in fs];N=-N
    err=np.abs(subdiv(C,F2,1)[0][:len(T)]-T).max();print('cage',len(H),'dense',len(P),'fit error mm',round(err*1000,2))
    return Surf(P,N,fs)
class Surf:
    def __init__(s,P,N,fs):
        s.P,s.N=P,N;s.T=[(f[0],f[1],f[2]) for f in fs]+[(f[0],f[2],f[3]) for f in fs]
        s.vs=[Vector(p) for p in P];s.bvh=BVHTree.FromPolygons(s.vs,s.T)
    def _n(s,c,i):
        a,b,d=s.T[i];A,B,D=s.vs[a],s.vs[b],s.vs[d];v0=B-A;v1=D-A;v2=c-A;d00=v0.dot(v0);d01=v0.dot(v1);d11=v1.dot(v1);d20=v2.dot(v0);d21=v2.dot(v1);q=d00*d11-d01*d01 or 1e-12
        v=(d11*d20-d01*d21)/q;w=(d00*d21-d01*d20)/q;n=s.N[a]*(1-v-w)+s.N[b]*v+s.N[d]*w;return Vector(n).normalized()
    def ray(s,o,d):
        h=s.bvh.ray_cast(Vector(o),Vector(d).normalized());return None if h[0] is None else (h[0],s._n(h[0],h[2]))
    def near(s,p):
        h=s.bvh.find_nearest(Vector(p));return h[0],s._n(h[0],h[2])
    def side(s,z,y):return s.ray((3,y,z),(-1,0,0))
    def top(s,x,z):return s.ray((x,3,z),(0,-1,0))
    def front(s,x,y):return s.ray((x,y,4),(0,0,-1))
    def rear(s,x,y):return s.ray((x,y,-4),(0,0,1))
