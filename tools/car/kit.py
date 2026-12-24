# CAD-like helpers: curves on the base surface, trimmed panels with real gaps and rolled edges, strips, sweeps, lathes
import math
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.kdtree import KDTree
V=Vector;X=V((-1,1,1))
def mir(p):return V((-p[0],p[1],p[2]))
def crom(P,ds,closed=False):
    # centripetal-ish Catmull-Rom through points, resampled about every ds
    P=[V(p) for p in P];n=len(P)
    if n==2 and not closed:
        k=max(1,round((P[1]-P[0]).length/ds));return [P[0].lerp(P[1],i/k) for i in range(k+1)]
    out=[];m=n if closed else n-1
    T=[]
    for i in range(n):
        a=P[i-1] if (closed or i) else P[0];b=P[(i+1)%n] if (closed or i<n-1) else P[-1]
        da=(P[i]-a).length or 1e-9;db=(b-P[i]).length or 1e-9
        if not closed and i==0:T.append((P[1]-P[0])/db)
        elif not closed and i==n-1:T.append((P[-1]-P[-2])/da)
        else:T.append(((P[i]-a)/da*db+(b-P[i])/db*da)/(da+db))
    for i in range(m):
        a,b=P[i],P[(i+1)%n];L=(b-a).length;k=max(1,round(L/ds))
        for q in range(k):
            t=q/k;h=t*t*(3-2*t);out.append(a*(1-h)+b*h+T[i]*L*(t*(1-t)**2)-T[(i+1)%n]*L*(t*t*(1-t)))
    if not closed:out.append(P[-1])
    return out
def pip(poly,Q):
    x,y=Q[:,0],Q[:,1];r=np.zeros(len(Q),bool);n=len(poly);j=n-1
    for i in range(n):
        xi,yi=poly[i];xj,yj=poly[j]
        if yi!=yj:
            c=((yi>y)!=(yj>y))&(x<(xj-xi)*(y-yi)/(yj-yi)+xi);r^=c
        j=i
    return r
class Chart:
    def __init__(s,kind,a=0,b=0,R=.6):s.k,s.a,s.b,s.R=kind,a,b,R;s.hand={'top':-1,'side':-1,'roll':1,'cylf':1,'cylr':-1,'front':1,'rear':-1}[kind]
    def uv(s,p):
        k=s.k
        if k=='top':return(p[0],p[2])
        if k=='side':return(p[2],p[1])
        if k in('front','rear'):return(p[0],p[1])
        if k=='roll':return(math.atan2(p[1]-s.b,p[0]-s.a)*s.R,p[2])
        if k=='cylf':return(math.atan2(p[0],p[2]-s.a)*s.R,p[1])
        return(math.atan2(p[0],s.a-p[2])*s.R,p[1])
    def ray(s,S,u,v):
        k=s.k
        if k=='top':return S.top(u,v)
        if k=='side':return S.side(u,v)
        if k=='front':return S.front(u,v)
        if k=='rear':return S.rear(u,v)
        t=u/s.R;c,n=math.cos(t),math.sin(t)
        if k=='roll':return S.ray((s.a+3*c,s.b+3*n,v),(-c,-n,0))
        if k=='cylf':return S.ray((3*n,v,s.a+3*c),(-n,0,-c))
        return S.ray((3*n,v,s.a-3*c),(-n,0,c))
class Kit:
    def __init__(k,S,out):k.S,k.o=S,out;k.gap=.0034;k.r=.0022
    # curve on the surface given in a view ('top': x,z  'side': z,y  'front'/'rear': x,y  '3': points)
    def cv(k,view,pts,ds=.016,smooth=True):
        S=k.S;P=[]
        q=[V((a,b,0)) for a,b in pts];q=crom(q,ds*.5) if smooth else [w for i in range(len(q)-1) for w in crom(q[i:i+2],ds*.5)[:-1]]+[q[-1]]
        for w in q:
            h=getattr(S,view)(w[0],w[1])
            if h is None:raise Exception('miss %s %.3f %.3f'%(view,w[0],w[1]))
            P.append(h[0])
        return k.res(P,ds)
    def res(k,P,ds,closed=False):
        # even spacing by arc length
        P=[V(p) for p in P]
        if closed:P=P+[P[0]]
        L=[0]
        for a,b in zip(P,P[1:]):L.append(L[-1]+(b-a).length)
        n=max(1,round(L[-1]/ds));out=[];j=0
        for i in range(n+1):
            t=L[-1]*i/n
            while j<len(P)-2 and L[j+1]<t:j+=1
            f=(t-L[j])/((L[j+1]-L[j]) or 1);out.append(P[j].lerp(P[j+1],min(1,max(0,f))))
        return out[:-1] if closed else out
    def loop(k,*cs,mirror=False,r=.0,ds=.016):
        L=[]
        for c in cs:
            for p in c:
                if not L or (p-L[-1]).length>.0012:L.append(V(p))
        if mirror:
            m=[mir(p) for p in reversed(L)]
            for p in m:
                if (p-L[-1]).length>.0012 and (p-L[0]).length>.0012:L.append(p)
        if (L[0]-L[-1]).length<.0012:L.pop()
        return k.rnd(L,r) if r else L
    def rnd(k,L,r,ang=28):
        # round every sharp corner of a closed loop
        n=len(L);co=[]
        for i in range(n):
            a=(L[i]-L[i-1]).normalized();b=(L[(i+1)%n]-L[i]).normalized()
            if math.degrees(a.angle(b,0))>ang:co.append(i)
        if not co:return L
        drop=set();ins={}
        for i in co:
            def walk(d):
                j=i;s=0
                while True:
                    q=(j+d)%n;l=(L[q]-L[j]).length
                    if s+l>=r:return L[j].lerp(L[q],(r-s)/l)
                    s+=l;j=q;drop.add(j)
                    if s>4*r:return L[j]
            A=walk(-1);B=walk(1);c=L[i];m=5 if r>.012 else 3
            ins[i]=[A*(1-t)**2+c*2*t*(1-t)+B*t*t for t in[q/m for q in range(m+1)]];
        out=[]
        for i in range(n):
            if i in ins:out+=ins[i]
            elif i not in drop:out.append(L[i])
        q=[]
        for p in out:
            if not q or (p-q[-1]).length>.0008:q.append(p)
        if (q[0]-q[-1]).length<.0008:q.pop()
        return q
    def orient(k,L,ch,hole=False):
        q=[ch.uv(p) for p in L];a=sum(q[i-1][0]*q[i][1]-q[i][0]*q[i-1][1] for i in range(len(q)))*ch.hand
        return L[::-1] if (a>0)==hole else L
    def inward(k,L,Ns):
        n=len(L);D=[]
        for i in range(n):
            a=(L[i]-L[i-1]).normalized();b=(L[(i+1)%n]-L[i]).normalized();N=Ns[i]
            da=N.cross(a).normalized();db=N.cross(b).normalized();m=da+db
            m=m.normalized() if m.length>.2 else da;c=max(.45,m.dot(da));D.append(m/c)
        return D
    def inset(k,L,d,Ns=None):
        S=k.S;Ns=Ns or [S.near(p)[1] for p in L];D=k.inward(L,Ns);return [S.near(p+q*d)[0] for p,q in zip(L,D)]
    # a trimmed piece of the surface. loops: outer then holes (3D points on the surface)
    def panel(k,node,mat,ch,outer,holes=(),h=.028,off=0,disp=None,gap=None,roll=True,depth=.012,seal=True,flip=False,mirror=False,extra=(),edge=None,dens=None):
        S=k.S;gap=k.gap if gap is None else gap;r=k.r if roll else 0
        LL=[k.orient(outer,ch)]+[k.orient(q,ch,True) for q in holes]
        def pt(p,n=None):
            q,n=S.near(p)
            if disp:
                e=.004;t=n.orthogonal().normalized();b=n.cross(t);d0=disp(q);gx=(disp(q+t*e)-disp(q-t*e))/(2*e);gy=(disp(q+b*e)-disp(q-b*e))/(2*e)
                return q+n*(d0+off),(n-t*gx-b*gy).normalized()
            return q+n*off,n
        P=[];N=[];T=[];uvs=[];edges=[];kd=KDTree(sum(len(l) for l in LL));fl=-1 if flip else 1;SP=[];SN=[];ST=[]
        c=0
        for L in LL:
            Ns=[S.near(p)[1] for p in L];D=k.inward(L,Ns);n=len(L);rings=[]
            def ring(d,dep,tilt):
                R=[]
                for p,q,nn in zip(L,D,Ns):
                    a,m=pt(p+q*d);o=-q.normalized();a=a-m*dep;R.append((a,(m*math.cos(tilt)+o*math.sin(tilt)).normalized()))
                return R
            g=gap/2
            rr=[ring(g+r,0,0)]
            if roll:rr+=[ring(g+r*.29,r*.29,math.pi/4),ring(g,r,math.pi/2)]
            if depth and roll:rr+=[ring(g,depth,math.pi/2)]
            base=[]
            for R in rr:
                base.append(len(P))
                for a,m in R:P.append(a);N.append(m*fl)
            for q in range(len(rr)-1):
                a,b=base[q],base[q+1]
                for i in range(n):
                    j=(i+1)%n;f=[(a+i,b+i,b+j),(a+i,b+j,a+j)];T+=[t[::-1] for t in f] if flip else f
            if seal and depth and roll:   # dark strip that closes the gap from below
                s0=len(SP)
                for p,q,nn in zip(L,D,Ns):
                    a,m=pt(p+q*(g+.002));SP.append(a-m*(depth-.001));SN.append(m);a,m=pt(p-q*(g+.004));SP.append(a-m*(depth-.001));SN.append(m)
                for i in range(n):
                    j=(i+1)%n;a,b,e,f=s0+2*i,s0+2*i+1,s0+2*j,s0+2*j+1;ST+=[(a,b,f),(a,f,e)]
            for i in range(n):
                p=P[base[0]+i];uvs.append((V(ch.uv(p)),base[0]+i));edges.append((c+i,c+(i+1)%n));kd.insert(p,c+i)
            c+=n
        kd.balance()
        loops2=[];q=0
        for L in LL:loops2.append(np.array([tuple(uvs[q+i][0]) for i in range(len(L))]));q+=len(L)
        U=loops2[0];lo,hi=U.min(0),U.max(0);nu=int((hi[0]-lo[0])/h)+1;nv=int((hi[1]-lo[1])/(h*.87))+1
        G=np.array([(lo[0]+(i+(.5 if j%2 else 0))*h,lo[1]+j*h*.87) for j in range(nv+1) for i in range(nu+1)])
        if dens:G=np.concatenate([G]+[np.array([ch.uv(p) for p in dens])])
        m=pip(loops2[0],G)
        for l in loops2[1:]:m&=~pip(l,G)
        idx=[u[1] for u in uvs];vv=[u[0] for u in uvs]
        for g_ in G[m]:
            hit=ch.ray(S,g_[0],g_[1])
            if hit is None:continue
            a,b=pt(hit[0])
            if kd.find(a)[2]<(.42*h):continue
            idx.append(len(P));P.append(a);N.append(b*fl);vv.append(V((g_[0],g_[1])))
        for p in extra:
            a,b=pt(p)
            if kd.find(a)[2]<.004:continue
            idx.append(len(P));P.append(a);N.append(b*fl);vv.append(V(ch.uv(p)))
        r2=delaunay_2d_cdt(vv,edges,[],0,1e-7)
        vo,fo,ov=r2[0],r2[2],r2[3]
        mp=[idx[o[0]] if o else None for o in ov]
        ctr=np.array([[sum(vo[i][q] for i in f)/3 for q in(0,1)] for f in fo]) if fo else np.zeros((0,2));m=pip(loops2[0],ctr)
        for l in loops2[1:]:m&=~pip(l,ctr)
        for f,ok in zip(fo,m):
            if not ok or any(mp[i] is None for i in f):continue
            t=tuple(mp[i] for i in f);A,B,C=(P[i] for i in t);nn=(B-A).cross(C-A)
            if nn.length<1e-12:continue
            T.append(t if nn.dot(N[t[0]]+N[t[1]]+N[t[2]])>0 else t[::-1])
        k.o.add(node,mat,P,N,T,mirror=mirror)
        if ST:k.o.add(node,'black',SP,SN,ST,mirror=mirror)
        return LL
    # flat ribbon along a curve lying on the surface, between offsets d0..d1 (towards the inside of the loop), lifted by off
    def ribbon(k,node,mat,L,d0,d1,off=.0006,closed=True,mirror=False,th=0):
        S=k.S;n=len(L);Ns=[S.near(p)[1] for p in L]
        if closed:D=k.inward(L,Ns)
        else:
            D=[]
            for i in range(n):
                t=(L[min(i+1,n-1)]-L[max(i-1,0)]).normalized();D.append(Ns[i].cross(t).normalized())
        P=[];N=[];T=[];m=n if closed else n-1
        prof=[(d0,off,0)]+([(d0+(d1-d0)*.12,off+th,0),(d1-(d1-d0)*.12,off+th,0)] if th else [])+[(d1,off,0)]
        c=len(prof)
        for p,q in zip(L,D):
            for d,o,_ in prof:
                a,b=S.near(p+q*d);P.append(a+b*o);N.append(b)
        for i in range(m):
            j=(i+1)%n
            for e in range(c-1):
                a,b,x,y=i*c+e,i*c+e+1,j*c+e,j*c+e+1;f=(a,x,y),(a,y,b)
                nn=(P[x]-P[a]).cross(P[y]-P[a]);T+=f if nn.dot(N[a])>0 else [t[::-1] for t in f]
        k.o.add(node,mat,P,N,T,mirror=mirror)
    # generic mesh with smooth normals split at sharp angles
    def mesh(k,node,mat,P,F,mirror=False,ang=38,uv=None,flip=False):
        P=[V(p) for p in P];tri=[]
        for f in F:
            f=f[::-1] if flip else f
            for i in range(1,len(f)-1):tri.append((f[0],f[i],f[i+1]))
        fn=[];adj={}
        for ti,t in enumerate(tri):
            n=(P[t[1]]-P[t[0]]).cross(P[t[2]]-P[t[0]]);fn.append(n)
            for v in t:adj.setdefault(v,[]).append(ti)
        ca=math.cos(math.radians(ang));un=[n.normalized() if n.length>1e-14 else V((0,0,0)) for n in fn];oP=[];oN=[];oT=[];oU=[];key={}
        for ti,t in enumerate(tri):
            if fn[ti].length<1e-13:continue
            q=[]
            for v in t:
                s=V((0,0,0))
                for a in adj[v]:
                    if un[a].dot(un[ti])>ca:s+=fn[a]
                s=s.normalized() if s.length>1e-14 else un[ti];kk=(v,round(s.x,3),round(s.y,3),round(s.z,3))
                if kk not in key:
                    key[kk]=len(oP);oP.append(P[v]);oN.append(s)
                    if uv is not None:oU.append(uv[v])
                q.append(key[kk])
            oT.append(q)
        k.o.add(node,mat,oP,oN,oT,uv=oU if uv is not None else None,mirror=mirror)
    # connect rings of points (each the same length)
    def rings(k,node,mat,R,closed=True,loop=False,caps=False,**o):
        n=len(R[0]);P=[p for r in R for p in r];F=[];m=len(R)
        for a in range(m if loop else m-1):
            b=(a+1)%m
            for i in range(n if closed else n-1):
                j=(i+1)%n;F.append((a*n+i,a*n+j,b*n+j,b*n+i))
        if caps:F.append(tuple(range(n))[::-1]);F.append(tuple((m-1)*n+i for i in range(n)))
        k.mesh(node,mat,P,F,**o)
    def lathe(k,node,mat,prof,n=64,axis='x',at=(0,0,0),**o):
        # prof: (radius, along). axis x: along +x
        R=[]
        for i in range(n):
            t=2*math.pi*i/n;c,s=math.cos(t),math.sin(t)
            R.append([V(at)+(V((a,r*c,r*s)) if axis=='x' else V((r*c,a,r*s)) if axis=='y' else V((r*c,r*s,a))) for r,a in prof])
        k.rings(node,mat,R,closed=False,loop=True,**o)
    def tube(k,node,mat,path,r,n=8,closed=False,ds=None,**o):
        P=crom(path,ds or .02,closed) if len(path)>2 else [V(p) for p in path];m=len(P);R=[];up=None
        for i in range(m):
            t=((P[(i+1)%m] if closed or i<m-1 else P[i])-(P[i-1] if closed or i else P[i])).normalized()
            if up is None:up=t.orthogonal().normalized()
            up=(up-t*up.dot(t)).normalized();b=t.cross(up);rr=r(i/(m-1)) if callable(r) else r
            rx,ry=rr if isinstance(rr,tuple) else (rr,rr);R.append([P[i]+up*(math.cos(a)*rx)+b*(math.sin(a)*ry) for a in[2*math.pi*q/n for q in range(n)]])
        k.rings(node,mat,R,loop=closed,caps=not closed,**o)
    def box(k,node,mat,c,s,b=0,rot=None,**o):
        # box with chamfered edges, centre c, full size s, optional rotation matrix
        x,y,z=[q/2 for q in s];b=min(b,x*.98,y*.98,z*.98);P=[];F=[]
        if b<=0:
            P=[V((sx*x,sy*y,sz*z)) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)];F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        else:
            idx={}
            for sx in(-1,1):
                for sy in(-1,1):
                    for sz in(-1,1):
                        for a in range(3):
                            q=[sx*(x-b*(a!=0)),sy*(y-b*(a!=1)),sz*(z-b*(a!=2))];idx[sx,sy,sz,a]=len(P);P.append(V(q))
            I=lambda *q:idx[q]
            for a in range(3):
                for s_ in(-1,1):
                    c4=[]
                    for u,v in((-1,-1),(1,-1),(1,1),(-1,1)):
                        q=[0,0,0];q[a]=s_;q[(a+1)%3]=u;q[(a+2)%3]=v;c4.append(I(*q,a))
                    F.append(tuple(c4) if s_>0 else tuple(c4[::-1]))
            for a in range(3):
                b_,c_=(a+1)%3,(a+2)%3
                for u in(-1,1):
                    for v in(-1,1):
                        q0=[0,0,0];q1=[0,0,0];q0[a]=-1;q1[a]=1
                        for q in(q0,q1):q[b_]=u;q[c_]=v
                        f=(I(*q0,b_),I(*q1,b_),I(*q1,c_),I(*q0,c_));F.append(f if u*v<0 else f[::-1])
            for sx in(-1,1):
                for sy in(-1,1):
                    for sz in(-1,1):
                        f=(I(sx,sy,sz,0),I(sx,sy,sz,1),I(sx,sy,sz,2));F.append(f if sx*sy*sz>0 else f[::-1])
        cc=V(c);P=[cc+(rot@p if rot else p) for p in P];k.mesh(node,mat,P,F,ang=o.pop('ang',20),**o)
    def prism(k,node,mat,poly,place,d0,d1,bev=0,**o):
        # extrude a 2D polygon: place(u,v,w)->3D
        n=len(poly);R=[]
        A=sum(poly[i-1][0]*poly[i][1]-poly[i][0]*poly[i-1][1] for i in range(n))
        if A<0:poly=poly[::-1]
        def ins(d):
            q=[]
            for i in range(n):
                a=V((*poly[i-1],0));b=V((*poly[i],0));c=V((*poly[(i+1)%n],0));e=(b-a).normalized();f=(c-b).normalized();na=V((-e.y,e.x,0));nb=V((-f.y,f.x,0));m=na+nb;m=m.normalized() if m.length>.1 else na;q.append(b+m*(d/max(.4,m.dot(na))))
            return q
        R=[[place(p.x,p.y,d0) for p in ins(0)]]
        if bev:R+=[[place(p.x,p.y,d1-(bev if d1>d0 else -bev)) for p in ins(0)],[place(p.x,p.y,d1) for p in ins(bev)]]
        else:R+=[[place(p.x,p.y,d1) for p in ins(0)]]
        P=[p for r in R for p in r];F=[]
        for a in range(len(R)-1):
            for i in range(n):j=(i+1)%n;F.append((a*n+i,a*n+j,(a+1)*n+j,(a+1)*n+i))
        from mathutils.geometry import tessellate_polygon
        q=ins(bev) if bev else ins(0);b=(len(R)-1)*n
        for t in tessellate_polygon([q]):
            nz=(q[t[1]]-q[t[0]]).cross(q[t[2]]-q[t[0]]).z;t=t if nz>0 else t[::-1];F.append(tuple(b+i for i in t));
            if o.get('back'):F.append(tuple(t[::-1]))
        o.pop('back',None)
        k.mesh(node,mat,P,F,ang=o.pop('ang',25),**o)

    # flat lettering as triangles: place(u,v) -> point, u to the right as read, v up, in units of the letter height
    def text(k,node,mat,s,font,place,sx=1,shear=0,gap=0,flip=False,res=2,up=None):
        import bpy
        f=bpy.data.fonts.load('C:/Windows/Fonts/'+font,check_existing=True);x=0
        for ch in s:
            c=bpy.data.curves.new('t','FONT');c.body=ch;c.font=f;c.resolution_u=res;ob=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(ob);dg=bpy.context.evaluated_depsgraph_get();me=ob.evaluated_get(dg).to_mesh();P=[v.co.copy() for v in me.vertices];me.calc_loop_triangles();F=[tuple(q.vertices) for q in me.loop_triangles]
            if not F:continue
            w=max(p.x for p in P);lo=min(p.x for p in P);G=[place((x+(p.x-lo)*sx)+shear*p.y,p.y/.70) for p in P]
            if up is not None:flip=sum(((G[b]-G[a]).cross(G[c]-G[a]) for a,b,c in F),V((0,0,0))).dot(up)<0
            k.mesh(node,mat,G,F,flip=flip);x+=(w-lo)*sx+gap
            bpy.data.objects.remove(ob);bpy.data.curves.remove(c)
        return x
