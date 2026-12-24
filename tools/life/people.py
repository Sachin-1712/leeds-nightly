# Fits skinned winter clothes to Rocketbox avatars (MIT) and exports them. Run from the project root, any number in parallel:
#   blender -b -t 2 -P tools/life/people.py -- M03 F07 ...        (add "preview" to also render shots/life/pv_<id>.jpg)
# Material names in the result: body (always shown), torso (hidden by the coat), head, hair, coat, scarf, hat
import bpy,bmesh,os,math,sys,subprocess
import numpy as np
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
os.chdir('shots/life')
SRC=dict(M03='Male_Adult_03',M05='Male_Adult_05',M07='Male_Adult_07',M10='Male_Adult_10',M12='Male_Adult_12',M18='Male_Adult_18',F04='Female_Adult_04',F07='Female_Adult_07',F09='Female_Adult_09',F14='Female_Adult_14',
 F20='Business_Female_01',F21='Business_Female_02',F05='Female_Adult_05',F08='Female_Adult_08',F15='Female_Adult_15',M13='Male_Adult_13',M21='Delivery_Male_01',M22='Business_Male_04',M02='Male_Adult_02',M23='Business_Male_07')
# style: 0 wool overcoat, 1 quilted puffer, 2 parka.  hem = height of the bottom edge
STYLE=dict(M03=(1,.80),M05=(2,.66),M07=(1,.79),M10=(2,.68),M12=(1,.80),M18=(0,.52),F04=(0,.50),F07=(2,.62),F09=(1,.77),F14=(0,.55),F20=(0,.48),F21=(0,.52),F05=(1,.60),F08=(2,.64),F15=(0,.42),M13=(2,.70),M21=(1,.80),M22=(0,.50),M02=(0,.54),M23=(2,.68))
args=sys.argv[sys.argv.index('--')+1:];preview='preview' in args
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def run(i):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=os.path.abspath(SRC[i]+'.fbx'))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for o in bpy.context.scene.objects:
        o.animation_data_clear()
        if o.type=='MESH' and o.data.shape_keys:o.shape_key_clear()
    for b in rig.pose.bones:b.matrix_basis=Matrix()
    bpy.context.view_layer.update()
    ms=[o for o in bpy.context.scene.objects if o.type=='MESH'];o=max(ms,key=lambda q:len(q.data.vertices));me=o.data;W=o.matrix_world.copy();Wi=W.inverted()
    J={b.name.replace('Bip01 ',''):rig.matrix_world@b.head for b in rig.pose.bones};B=lambda n:J[n]
    vg={g.index:g.name.replace('Bip01 ','') for g in o.vertex_groups};co=np.array([(W@v.co)[:] for v in me.vertices])
    dom=[];wts=[]
    for v in me.vertices:
        g=sorted(((x.weight,vg[x.group]) for x in v.groups),reverse=True);dom.append(g[0][1] if g else 'Pelvis');wts.append({n:w for w,n in g})
    mats=[m.name.split('_')[-1] if m else '' for m in me.materials];mi=lambda k:[a for a,n in enumerate(mats) if k in n]
    bodyM,headM=mi('body'),mi('head')
    style,hem=STYLE[i];k=B('Neck').z/1.52;hem*=k
    waist=B('Pelvis').z+.075;top=B('Neck').z-.035
    TOR={'Spine','Spine1','Spine2','L Clavicle','R Clavicle','L UpperArm','R UpperArm','L Forearm','R Forearm','Pelvis','Neck'}
    # how far down the forearm the sleeve runs, 0 elbow .. 1 wrist
    def along(p):
        s='L' if p[0]>0 else 'R';a,b=B(s+' Forearm'),B(s+' Hand');return (Vector(p)-a).dot(b-a)/(b-a).length_squared
    arm={'L UpperArm','R UpperArm','L Forearm','R Forearm'}
    # ---- the shell: a loosened copy of the clothed torso and arms
    bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();bm.faces.ensure_lookup_table()
    keep=[];under=[]
    for f in bm.faces:
        if f.material_index not in bodyM:continue
        vs=[v.index for v in f.verts];c=np.mean([co[a] for a in vs],0)
        if all(dom[a] in TOR or dom[a] in('L Hand','R Hand','L Thigh','R Thigh') for a in vs):
            isarm=any(dom[a] in arm for a in vs) or any(dom[a].endswith('Hand') for a in vs)
            if isarm and max(along(co[a]) for a in vs)>1.02:continue
            if not isarm and (c[2]<waist-.05 or max(co[a][2] for a in vs)>top+.03):continue
            keep.append(f.index)
            if (isarm and max(along(co[a]) for a in vs)<.93) or (not isarm and c[2]>waist-.03 and (c[2]<top-.07 or c[2]<top+.05 and min(math.hypot(co[a][0],co[a][1]-B('Neck').y) for a in vs)>.088 or min(math.hypot(co[a][0],co[a][1]-B('Neck').y) for a in vs)>.115)):under.append(f.index)
    ks=set(keep);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in ks],context='FACES');bmesh.ops.transform(bm,matrix=W,verts=bm.verts);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0006)
    for l in list(bm.loops.layers.uv):bm.loops.layers.uv.remove(l)
    # drop small loose bits such as buttons, ties and pocket flaps
    seen=set();isl=[]
    for v in bm.verts:
        if v in seen:continue
        st=[v];seen.add(v);q=[]
        while st:
            a=st.pop();q.append(a)
            for e in a.link_edges:
                b=e.other_vert(a)
                if b not in seen:seen.add(b);st.append(b)
        isl.append(q)
    big=max(len(q) for q in isl);bmesh.ops.delete(bm,geom=[v for q in isl if len(q)<big*.12 for v in q],context='VERTS')
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,waist),plane_no=(0,0,1),clear_inner=False,clear_outer=False)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().z<waist and abs(f.calc_center_median().x)<.27*k and f.calc_center_median().z<waist],context='FACES')
    s0=bpy.data.meshes.new('shell');bm.to_mesh(s0);bm.free();sh=bpy.data.objects.new('shell',s0);bpy.context.scene.collection.objects.link(sh)
    for g in o.vertex_groups:sh.vertex_groups.new(name=g.name)
    m=sh.modifiers.new('sub','SUBSURF');m.levels=1;m.subdivision_type='CATMULL_CLARK';m.boundary_smooth='PRESERVE_CORNERS'
    dg=bpy.context.evaluated_depsgraph_get();s1=bpy.data.meshes.new_from_object(sh.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
    # shapes to stay outside of
    tri=[p.vertices[:] for p in me.polygons if p.material_index in bodyM];skin=BVHTree.FromPolygons([Vector(c) for c in co],tri)
    bm=bmesh.new();bm.from_mesh(s1);dl=bm.verts.layers.deform.verify();gname={g.index:g.name.replace('Bip01 ','') for g in sh.vertex_groups}
    bm.normal_update();bm.verts.ensure_lookup_table()
    def armness(v):return sum(w for g,w in v[dl].items() if gname[g] in arm or gname[g].endswith('Hand'))
    puff=(.020,.034,.026)[style];N={}
    for v in bm.verts:N[v]=v.normal.copy()
    for _ in range(6):N={v:sum((N[e.other_vert(v)] for e in v.link_edges),N[v]*2).normalized() for v in bm.verts}
    aw={v:armness(v) for v in bm.verts}
    for v in bm.verts:
        d=puff*(1-.42*sm(.2,.8,aw[v]))
        if aw[v]>.5:d*=1-.45*sm(.75,1,along(v.co))+.35*sm(.05,-.05,abs(along(v.co)))*.3
        d*=1-.45*sm(top-.09,top+.02,v.co.z)
        v.co+=N[v]*d
    edge={v for v in bm.verts if v.is_boundary}
    for it in range(14 if style!=1 else 10):
        new={}
        for v in bm.verts:
            if v in edge:continue
            q=[e.other_vert(v).co for e in v.link_edges];new[v]=v.co.lerp(sum(q,Vector())/len(q),.5*(1-.35*sm(.3,.8,aw[v])))
        for v,c in new.items():v.co=c
    for it in range(3):
        for v in bm.verts:
            h=skin.find_nearest(v.co)
            if h[0] is None:continue
            d=(v.co-h[0]).dot(h[1]);lim=.008 if aw[v]>.5 else .011
            if d<lim and (v.co-h[0]).length<.06:v.co+=h[1]*(lim-d)*.8
    # even up the hem of the shell, then hang the skirt from it
    ring=[v for v in edge if abs(v.co.z-waist)<.05 and aw[v]<.5]
    for v in ring:v.co.z=waist
    c=Vector((0,sum(v.co.y for v in ring)/len(ring),0));body_low=[p for p,q in zip(tri,[1]*len(tri)) if max(co[a][2] for a in p)<waist+.06 and not any(dom[a] in arm or 'Hand' in dom[a] or 'Finger' in dom[a] for a in p)]
    low=BVHTree.FromPolygons([Vector(q) for q in co],body_low)
    ANG=lambda p:math.atan2(p.x-c.x,-(p.y-c.y)) # 0 at the front, + towards the wearer's left
    # evenly spaced, so that an open jacket underneath cannot pleat it
    R=max(5,int((waist-hem)/.045));n=40;rad=np.zeros((R+1,n));ang=[-math.pi+2*math.pi*(a+.5)/n for a in range(n)];raw=np.zeros(n)
    for v in ring:
        a=int((ANG(v.co)+math.pi)/(2*math.pi)*n)%n;raw[a]=max(raw[a],math.hypot(v.co.x-c.x,v.co.y-c.y))
    for _ in range(n):
        for a in range(n):
            if raw[a]==0:raw[a]=max(raw[a-1],raw[(a+1)%n])*.999
    for _ in range(2):raw=np.maximum((np.roll(raw,1)+2*raw+np.roll(raw,-1))/4,raw-.004)
    rad[0]=raw+.005
    for j in range(1,R+1):
        z=waist-(waist-hem)*j/R
        for a,t in enumerate(ang):
            d=Vector((math.sin(t),-math.cos(t),0));q=Vector((c.x,c.y,z))+d*.5;h=low.ray_cast(q,-d,.5);rad[j,a]=(.5-h[3] if h[0] is not None else 0)+.016
    rad=np.maximum.accumulate(rad,axis=0)
    ker=np.array([1,3,4,3,1])/12
    for _ in range(3):
        x=np.concatenate([rad[1:,-2:],rad[1:],rad[1:,:2]],1);rad[1:]=np.maximum(np.array([np.convolve(q,ker,'valid') for q in x]),rad[1:]-.012)
    flare=(.045,.0,.02)[style];prev=None;pel='Bip01 Pelvis';gi={g.name:g.index for g in sh.vertex_groups}
    if gi.get(pel) is None:sh.vertex_groups.new(name=pel);gi[pel]=sh.vertex_groups[pel].index;gname[gi[pel]]='Pelvis'
    skirt=set()
    for j in range(0,R+1):
        t=j/R;z=waist+(.022 if j==0 else 0)-(waist-hem)*t;row=[]
        for a,th in enumerate(ang):
            r=rad[j,a]+flare*t+(.008*math.sin(th*7+1.1)+.005*math.sin(th*11+2.3))*sm(.1,1,t)*(1.2 if style==0 else .4)
            if style and j==R:r-=.014 # gathered hem
            if j==0:r-=.004
            v=bm.verts.new((c.x+math.sin(th)*r,c.y-math.cos(th)*r,z));w=.82*sm(-.05,.55,(waist-.06-z)/.45);x=sm(-.10,.10,v.co.x);D=v[dl]
            D[gi[pel]]=1-w
            for s,q in(('L',x),('R',1-x)):
                if w*q>.01:D[gi['Bip01 '+s+' Thigh']]=w*q
            row.append(v);skirt.add(v);aw[v]=0
        if prev:
            for a in range(n):b=(a+1)%n;bm.faces.new((prev[a],row[a],row[b],prev[b]))
        prev=row
    hemrow=prev
    # turned edges at hem and cuffs so that the cloth has thickness
    def turn(vs,vec,f=1):
        new=[]
        for v in vs:
            q=bm.verts.new(v.co+vec(v));
            for g,w in v[dl].items():q[dl][g]=w
            aw[q]=aw[v];new.append(q)
        for a in range(len(vs)):
            b=(a+1)%len(vs)
            try:bm.faces.new((vs[a],new[a],new[b],vs[b]) if f>0 else (vs[b],new[b],new[a],vs[a]))
            except ValueError:pass
        return new
    turn(hemrow,lambda v:Vector((-(v.co.x-c.x),-(v.co.y-c.y),0)).normalized()*.014+Vector((0,0,.01)))
    for s,sx in(('L',1),('R',-1)):
        a,b=B(s+' Forearm'),B(s+' Hand');ax=(b-a).normalized();cu=[v for v in edge if v.is_valid and aw[v]>.5 and v.co.x*sx>0 and v.is_boundary]
        if len(cu)<5:continue
        m0=sum((v.co for v in cu),Vector())/len(cu);u=ax.orthogonal().normalized();w=ax.cross(u);cu.sort(key=lambda v:math.atan2((v.co-m0).dot(w),(v.co-m0).dot(u)))
        turn(cu,lambda v:((m0-v.co)-(m0-v.co).dot(ax)*ax).normalized()*.012-ax*.012,1)
    # collar: overcoat and parka fold over, the puffer stands up
    nk=B('Neck')+Vector((0,-.004,0));H=[p.vertices[:] for p in me.polygons if p.material_index in bodyM+headM];neck=BVHTree.FromPolygons([Vector(q) for q in co],H);M=26
    prof={0:[(-.045,.028),(.0,.020),(.034,.015),(.044,.020),(.034,.028),(.0,.038),(-.030,.048)],1:[(-.05,.034),(-.01,.030),(.03,.028),(.062,.026),(.07,.018),(.05,.010)],2:[(-.05,.030),(.0,.023),(.034,.018),(.046,.024),(.034,.034),(.0,.044),(-.03,.050)]}[style]
    base=top+.012;rows=[]
    for dz,e in prof:
        row=[]
        for a in range(M):
            t=2*math.pi*a/M;d=Vector((math.sin(t),-math.cos(t),0));z=base+dz+.018*(-math.cos(t))*-1*.0+(.026*(1+math.cos(math.pi-t))/2);hh=[]
            q=Vector((nk.x,nk.y,min(z,nk.z+.04)))+d*.16;h=neck.ray_cast(q,-d,.16);r=max(.052,.16-h[3] if h[0] is not None else .06);r=min(r,.105)
            front=math.exp(-(min(t,2*math.pi-t)/.42)**2)
            v=bm.verts.new((nk.x+d.x*(r+e),nk.y+d.y*(r+e),z-front*(.030 if style!=1 else .008)));D=v[dl];up=sm(-.03,.07,dz);D[gi['Bip01 Neck']]=.15+.5*up;D[gi['Bip01 Spine2']]=.85-.5*up;aw[v]=0;row.append(v)
        rows.append(row)
    for A,Bb in zip(rows,rows[1:]):
        for a in range(M):b=(a+1)%M;bm.faces.new((A[a],A[b],Bb[b],Bb[a]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    # atlas coordinates: torso and skirt around the body, sleeves around the arm
    uv=bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        f.smooth=True;ar=sum(aw[v] for v in f.verts)/len(f.verts)>.5;L=[]
        for v in f.verts:
            p=v.co
            if ar:
                s='L' if p.x>0 else 'R';S0,E0,H0=B(s+' UpperArm'),B(s+' Forearm'),B(s+' Hand');la,lb=(E0-S0).length,(H0-E0).length;tb=(p-E0).dot((H0-E0).normalized())
                if tb>0:g=la+tb;ax=(H0-E0).normalized();q=p-E0
                else:ax=(E0-S0).normalized();g=(p-S0).dot(ax);q=p-S0
                q=q-q.dot(ax)*ax;rf=Vector((0,-1,0));rf=(rf-rf.dot(ax)*ax).normalized();w=ax.cross(rf);L.append((math.atan2(q.dot(w),q.dot(rf))/(2*math.pi),g/(la+lb)))
            else:L.append((ANG(p)/(2*math.pi),p.z/k))
        r0=L[0][0];L=[((a-round(a-r0)),b) for a,b in L]
        for l,(a,b) in zip(f.loops,L):
            if ar:l[uv].uv=(.755+.23*(a+.5) if -.5<=a<=.5 else .755+.23*min(1,max(0,a+.5)),.02+.96*(1-min(1.05,max(-.1,b))/1.05*.95))
            else:l[uv].uv=(.005+.73*min(1.02,max(-.02,a+.5)),.01+.98*min(1,max(0,(b-.38)/1.27)))
    cm=bpy.data.meshes.new('coat');bm.to_mesh(cm);bm.free();coat=bpy.data.objects.new('coat',cm);bpy.context.scene.collection.objects.link(coat);cm.materials.clear();cm.materials.append(bpy.data.materials.new('coat'))
    for p in cm.polygons:p.material_index=0
    for g in sh.vertex_groups:coat.vertex_groups.new(name=g.name)
    bpy.data.objects.remove(sh)
    def part(name,V,F,UV,wf):
        q=bpy.data.meshes.new(name);q.from_pydata(V,[],F);l=q.uv_layers.new(name='UVMap')
        for p in q.polygons:
            p.use_smooth=True
            for li in p.loop_indices:l.data[li].uv=UV[q.loops[li].vertex_index]
        b=bmesh.new();b.from_mesh(q);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(q);b.free()
        q.materials.append(bpy.data.materials.new(name));ob=bpy.data.objects.new(name,q);bpy.context.scene.collection.objects.link(ob)
        for a,v in enumerate(V):
            for n_,w in wf(v).items():
                g=ob.vertex_groups.get('Bip01 '+n_) or ob.vertex_groups.new(name='Bip01 '+n_);g.add([a],w,'REPLACE')
        return ob
    # ---- scarf: two soft turns and two hanging ends
    V=[];F=[];UV=[];P=12;S=30;csk=BVHTree.FromObject(coat,bpy.context.evaluated_depsgraph_get())
    def tube(path,rad,close,flat=.72,uo=0):
        b=len(V)
        for a,p in enumerate(path):
            nx=path[(a+1)%len(path)] if close or a<len(path)-1 else p;pr=path[a-1] if close or a else p;tg=(nx-pr).normalized();out=Vector((p.x-nk.x,p.y-nk.y,0)).normalized();up=tg.cross(out).normalized();out=up.cross(tg)
            for q in range(P):
                t=2*math.pi*q/P;r=rad(a)*(1+.10*math.sin(a*2.1+q*1.7));V.append(p+out*math.cos(t)*r*flat+up*math.sin(t)*r*1.25);UV.append((a*.09+uo,q/P))
        L=len(path)
        for a in range(L if close else L-1):
            for q in range(P):A=b+a*P+q;Bq=b+a*P+(q+1)%P;C=b+((a+1)%L)*P;F.append((A,Bq,C+(q+1)%P,C+q))
        if not close:
            for e in(0,L-1):F.append(tuple(b+e*P+q for q in range(P)))
    for lp in range(2):
        path=[]
        for a in range(S):
            t=2*math.pi*a/S;d=Vector((math.sin(t),-math.cos(t),0));z=nk.z+.012+lp*.036-.030*(1+math.cos(t))/2+.008*math.sin(t*2+lp*2);h=neck.ray_cast(Vector((nk.x,nk.y,z))+d*.17,-d,.17);r=min(.10,.17-h[3] if h[0] is not None else .06);path.append(Vector((nk.x,nk.y,z))+d*(r+.040+.006*lp))
        tube(path,lambda a:.030,True,uo=lp*.4)
    fr=nk.y-.10
    for sx,ln in((-.032,.30),(.038,.22)):
        path=[]
        for a in range(8):
            z=nk.z-.02-ln*a/7;h=csk.ray_cast(Vector((sx,fr-.4,z)),Vector((0,1,0)),.6);y=(h[0].y if h[0] is not None else fr)-.020;path.append(Vector((sx*(1+.25*a/7),min(y,fr-.012 if a<2 else 9),z)))
        b=len(V);W2=.042
        for a,p in enumerate(path):
            for q in range(8):t=2*math.pi*q/8;V.append(p+Vector((math.cos(t)*W2,math.sin(t)*.011,0)));UV.append((a*.12+.7,q/8))
        for a in range(7):
            for q in range(8):F.append((b+a*8+q,b+a*8+(q+1)%8,b+(a+1)*8+(q+1)%8,b+(a+1)*8+q))
        F.append(tuple(b+56+q for q in range(8)))
    scarf=part('scarf',V,F,UV,lambda v:(lambda u:{'Neck':.15+.55*u,'Spine2':.85-.55*u})(sm(nk.z-.05,nk.z+.06,v.z)))
    # ---- hat: a ribbed cap drawn over the hair
    hd=B('Head');hv=[a for a,q in enumerate(dom) if co[a][2]>hd.z-.02];hs=set(hv);allp=[p.vertices[:] for p in me.polygons if all(a in hs for a in p.vertices)];scalp=[p for p in allp];hb=BVHTree.FromPolygons([Vector(q) for q in co],scalp);crown=max(co[a][2] for a in hv);cc=Vector((0,np.mean([co[a][1] for a in hv if co[a][2]>crown-.10]),crown-.115))
    V=[];F=[];UV=[];N2=30;K=10;rr=np.zeros((K+1,N2))
    el=[-.40+(math.pi/2+.40)*a/K for a in range(K+1)]
    for a,e in enumerate(el):
        for q in range(N2):
            t=2*math.pi*q/N2;d=Vector((math.sin(t)*math.cos(e),-math.cos(t)*math.cos(e),math.sin(e)+.10*(-math.cos(t)) *-1*0));h=hb.ray_cast(cc+d*.3,-d,.3);rr[a,q]=min(.128,max(.080,.3-h[3] if h[0] is not None else .1))
    for _ in range(4):
        x=np.concatenate([rr[:,-1:],rr,rr[:,:1]],1);rr=np.maximum(rr-.004,(x[:,:-2]+2*x[:,1:-1]+x[:,2:])/4);rr[1:-1]=(rr[:-2]+2*rr[1:-1]+rr[2:])/4
    fold=[(0,.004),(0,.011),(1.2,.012),(2.4,.011),(2.6,.006)]
    rowsP=[(a,x) for a,x in fold]+[(a,.007+.007*(a/K)**2) for a in range(3,K+1)]
    for ri,(a,x) in enumerate(rowsP):
        lo_,hi=int(a),min(K,int(a)+1);f_=a-int(a);e=el[lo_]*(1-f_)+el[hi]*f_
        for q in range(N2):
            t=2*math.pi*q/N2;tilt=.062*(1+math.cos(t))/2*(1-a/K);r=(rr[lo_,q]*(1-f_)+rr[hi,q]*f_)+x+.005+.0022*math.cos(q*math.pi)*(1 if a<K-1 else 0);V.append(cc+Vector((math.sin(t)*math.cos(e)*r,-math.cos(t)*math.cos(e)*r,math.sin(e)*r+tilt)));UV.append((q/N2*4,ri*.11))
    for a in range(len(rowsP)-1):
        for q in range(N2):b=(q+1)%N2;F.append((a*N2+q,a*N2+b,(a+1)*N2+b,(a+1)*N2+q))
    hat=part('hat',V,F,UV,lambda v:{'Head':1})
    # ---- split the avatar: what the coat hides becomes "torso"
    us=set(under);nb=bpy.data.materials.new('torso');me.materials.append(nb);ti=len(me.materials)-1
    for a in us:me.polygons[a].material_index=ti
    for a,nm in enumerate(mats):
        me.materials[a].name={'body':'body','head':'head'}.get(nm,'hair' if 'opacity' in nm and 'glasses' not in me.materials[a].name else nm)
    for ob in(coat,scarf,hat):
        ob.data.transform(Wi);ob.matrix_world=W.copy();md=ob.modifiers.new('a','ARMATURE');md.object=rig;ob.parent=o.parent;ob.matrix_parent_inverse=o.matrix_parent_inverse.copy();ob.matrix_world=W.copy()
    print('PEOPLE',i,'coat',len(cm.polygons),'mats',[m.name for m in me.materials])
    if preview:
        s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='STUDIO';s.display.shading.show_cavity=True;s.display.shading.color_type='MATERIAL';s.render.resolution_x=520;s.render.resolution_y=900
        for m,cl in dict(coat=(.33,.30,.27,1),scarf=(.5,.12,.12,1),hat=(.15,.2,.3,1),body=(.6,.6,.62,1),head=(.8,.62,.52,1),torso=(.9,.1,.9,1)).items():
            q=bpy.data.materials.get(m)
            if q:q.diffuse_color=cl
        # walking pose shows whether the skirt follows the legs
        def rot(n,d):
            b=rig.pose.bones['Bip01 '+n];Wr=rig.matrix_world;m=Wr@b.matrix;h=m.translation.copy();b.matrix=Wr.inverted()@Matrix.Translation(h)@Matrix.Rotation(math.radians(d),4,'X')@Matrix.Translation(-h)@m;bpy.context.view_layer.update()
        me.materials[ti].diffuse_color=(.9,.1,.9,1);s.render.film_transparent=False;s.render.image_settings.file_format='JPEG'
        for a,(t,walk) in enumerate([(25,0),(160,0),(70,1)]):
            if walk:rot('L Thigh',-24);rot('L Calf',8);rot('R Thigh',18);rot('R Calf',22);rot('L UpperArm',18);rot('R UpperArm',-18)
            cd=bpy.data.cameras.new('c');cd.type='ORTHO';cd.ortho_scale=1.9;oc=bpy.data.objects.new('c',cd);s.collection.objects.link(oc);t=math.radians(t);C=Vector((0,0,.92));oc.location=C+Vector((math.sin(t)*5,-math.cos(t)*5,.8));oc.rotation_euler=(C-oc.location).to_track_quat('-Z','Y').to_euler();s.camera=oc;s.render.filepath=os.path.abspath('pv_%s_%d.jpg'%(i,a));bpy.ops.render.render(write_still=True)
        for b in rig.pose.bones:b.matrix_basis=Matrix()
        bpy.context.view_layer.update()
    for q in list(bpy.context.scene.objects):
        if q.type=='MESH' and q not in(o,coat,scarf,hat):bpy.data.objects.remove(q)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(i+'_p.glb'),export_animations=False,export_image_format='NONE',export_morph=False)
    for suf,ratio in(('',1),('L',.26)):
        subprocess.run(['node','pack/node_modules/gltfpack/cli.js','-i',i+'_p.glb','-o','../../assets/life/'+i+suf+'.glb','-cc','-kn','-km','-kv','-vtf','-si',str(ratio)]+(['-slb'] if ratio<1 else []),check=True)
for i in args:
    if i in SRC:run(i)
