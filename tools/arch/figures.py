# Shop figures from MIT Rocketbox bodies: pose, plaster head and hands, cloth-simulated coat skirt, baked AO, two LODs.
# blender -b -P tools/arch/figures.py -- [ids]   -> shots/arch2/fig/<id>.npz-like json+bin, packed by tools/arch/packfig.mjs
import sys;sys.path.insert(0,'tools/arch')
from figpose import *
import bmesh,json,numpy as np
from mathutils.bvhtree import BVHTree
OUT=os.path.abspath('shots/arch2/fig');os.makedirs(OUT,exist_ok=True)
CELL={'F07':0,'F09':1,'F14':2,'M03':3,'M07':4,'M12':5}
# parts: 0 outer, 1 trousers, 2 skin, 3 shoes, 4 shirt.  x,y in tenths of the texture, y from the top
def part(i,x,y,C):
    m=min(x,10-x);R,G,B=C;L=(R+G+B)/3
    if i in('F07','F09','F14'):
        if m<2.1 and y<2.75 and L>.35:return 2
        if m<3.65 and y<3 :return 3
        if i=='F07' and m<3 and y>=8.75:return 3
        if m<(3 if i!='F14' else 2.87) and y>5.1:return 1
        if m>4 and 4<y<6.4:
            if R>.55 and G>.4 and i!='F14':return 2
            if i=='F07' and R>2.2*G and R>.3:return 4
            if i=='F14' and L<.2:return 4
        if i=='F09' and y>6.3 and L>.42 and m>2.7:return 4
        return 0
    if y>8.4 and m<2.45 and R>1.25*B and L>.12 and not(i=='M03' and R>2*G):return 2
    if y<(4.6 if i=='M07' else 4.4) and m<(3.05 if i=='M03' else 2.9):return 1
    if i=='M03':return 4 if R>1.9*G and R>.12 else 3 if y>7 and 2.2<m<4.3 and (y>8.5 or m<3.3) else 0
    if i=='M07':return 3 if y>8.55 and 2.2<m<4.2 else 4 if R>1.45*G else 0
    return 3 if y>6 and 2.2<m<4.35 and L>.4 or y>8.3 and 2.2<m<4.35 else 4 if L>.6 and y<1.2 else 0
A=lambda s,d:[(s+' UpperArm','Y',(d if s=='L' else -d))]
POSE={
 # contrapposto, right hand resting at the hip, head turned
 'F07a':dict(src='F07',coat=1,b=[('L UpperArm','Y',43),('L UpperArm','X',6),('L Forearm','X',14),('R UpperArm','Y',-10),('R UpperArm','X',-16),('R Forearm','Z',-24),('R Forearm','Y',-88),('R Hand','Y',30),('Head','Z',24),('Head','Y',-4),('Spine2','Y',-3),('L Thigh','X',9),('L Calf','X',-17),('L Thigh','Y',-5),('L Foot','Z',14)]),
 'F07b':dict(src='F07',b=[('L UpperArm','Y',40),('L UpperArm','X',-10),('L Forearm','X',30),('R UpperArm','Y',-44),('R Forearm','X',10),('Head','Z',-28),('R Thigh','X',12),('R Calf','X',-22),('R Foot','Z',-12)]),
 'F07c':dict(src='F07',coat=2,b=[('L UpperArm','Y',42),('L UpperArm','X',12),('L Forearm','X',72),('L Forearm','Z',-18),('R UpperArm','Y',-43),('R UpperArm','X',-8),('R Forearm','X',8),('Head','Z',-20),('Head','X',5),('R Thigh','X',-10),('L Thigh','X',14),('L Calf','X',-10)]),
 'F09a':dict(src='F09',b=[('L UpperArm','Y',42),('L UpperArm','X',-8),('L Forearm','X',18),('R UpperArm','Y',-42),('R UpperArm','X',10),('R Forearm','X',58),('R Forearm','Z',-24),('Head','Z',-18),('Head','Y',5),('L Thigh','X',-7),('R Thigh','X',13),('R Calf','X',-19),('R Foot','Z',-10)]),
 'F14a':dict(src='F14',b=[('L UpperArm','Y',20),('L UpperArm','X',-22),('L Forearm','Z',30),('L Forearm','Y',86),('L Hand','Y',-26),('R UpperArm','Y',-44),('R Forearm','X',16),('Head','Z',-26),('Head','X',-4),('R Thigh','X',10),('R Calf','X',-16),('R Thigh','Y',5),('R Foot','Z',-16)]),
 'F14b':dict(src='F14',b=[('L UpperArm','Y',42),('L UpperArm','X',14),('L Forearm','X',14),('R UpperArm','Y',-42),('R UpperArm','X',-14),('R Forearm','X',12),('Head','Z',16),('L Thigh','X',-14),('L Calf','X',-8),('R Thigh','X',18),('R Calf','X',-10)]),
 'M03a':dict(src='M03',b=[('L UpperArm','Y',41),('L UpperArm','X',8),('L Forearm','X',70),('L Forearm','Z',-34),('R UpperArm','Y',-41),('R Forearm','X',12),('Head','Z',22),('L Thigh','X',8),('L Calf','X',-14),('L Thigh','Y',-4),('L Foot','Z',12)]),
 'M03b':dict(src='M03',b=[('L UpperArm','Y',40),('L Forearm','X',14),('R UpperArm','Y',-40),('R UpperArm','X',-8),('R Forearm','X',26),('Head','Z',-24),('R Thigh','X',12),('R Calf','X',-18),('R Foot','Z',-10)]),
 'M07a':dict(src='M07',b=[('L UpperArm','Y',41),('L UpperArm','X',-6),('L Forearm','X',20),('R UpperArm','Y',-22),('R UpperArm','X',-22),('R Forearm','Z',-28),('R Forearm','Y',-78),('R Hand','Y',24),('Head','Z',14),('Head','X',4),('L Thigh','X',11),('L Calf','X',-16)]),
 'M12a':dict(src='M12',b=[('L UpperArm','Y',40),('L UpperArm','X',10),('L Forearm','X',26),('R UpperArm','Y',-42),('R UpperArm','X',-12),('R Forearm','X',10),('Head','Z',-22),('L Thigh','X',-10),('R Thigh','X',14),('R Calf','X',-10)]),
}
def fingers(rig):
    for s,k in(('L',1),('R',-1)):
        for f in range(1,5):
            for j,d in(('',14),('1',20),('2',14)):
                b=rig.pose.bones.get('Bip01 %s Finger%d%s'%(s,f,j))
                if not b:continue
                W=rig.matrix_world;m=W@b.matrix;h=m.translation.copy();hd=W@rig.pose.bones['Bip01 '+s+' Hand'].matrix;t=W@rig.pose.bones['Bip01 '+s+' Finger1'].head;p=W@rig.pose.bones['Bip01 '+s+' Finger4'].head
                ax=(t-p).normalized()*(1 if s=='L' else -1) # knuckle line
                b.matrix=W.inverted()@Matrix.Translation(h)@Matrix.Rotation(math.radians(-d*.8+f*1.5),4,ax)@Matrix.Translation(-h)@m;bpy.context.view_layer.update()
def skirt(o0,kind,arms):
    """coat skirt hung from the waist: one overlapping strip, pinned at the top, then draped with cloth physics"""
    o=o0.copy();o.data=o0.data.copy();bpy.context.scene.collection.objects.link(o);bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index in arms or v.co.z>1.3],context='VERTS');bm.to_mesh(o.data)
    bv=BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons]);z0=1.035;hem=.47 if kind==1 else .36
    c=Vector((0,.0,z0));pts=[h for a in range(24) if (h:=bv.ray_cast(c,Vector((math.cos(a*math.pi/12),math.sin(a*math.pi/12),0)),.22)[0])];c=sum(pts,Vector())/len(pts)
    N=150;R=36;over=.34;V=[];F=[];uv=[];import numpy as np
    ang=[-math.pi/2-over*.55+(2*math.pi+over)*i/N for i in range(N+1)];Z=[z0-(z0-hem)*j/R for j in range(R+1)];S=np.zeros((R+1,N+1))
    for j,z in enumerate(Z):
        for i,a in enumerate(ang):
            d=Vector((math.cos(a),math.sin(a),0));q=Vector((c.x,c.y,z));o_=q.copy();rr=.0
            while True:
                h=bv.ray_cast(q,d,.25-(q-o_).length)
                if h[0] is None:break
                rr=(h[0]-o_).length;q=h[0]+d*.0015
            S[j,i]=rr
    S=np.maximum.accumulate(S,axis=0) # cloth falls straight from the widest point above
    ker=np.exp(-np.linspace(-2,2,17)**2);ker/=ker.sum()
    for _ in range(2):S=np.array([np.convolve(np.pad(q,8,'edge'),ker,'valid') for q in S])
    for _ in range(3):S[1:-1]=(S[:-2]+2*S[1:-1]+S[2:])/4
    for j in range(R+1):
        t=j/R;b=max(0,t-.22)/.78
        for i in range(N+1):
            s=i/N;a=ang[i];d=Vector((math.cos(a),math.sin(a),0));lap=.008*(1-s)+.004
            fold=(.011*math.sin(a*5+1.3+t)+.006*math.sin(a*8+2-t*2)+.004*math.sin(a*13))*b**.8
            V.append(Vector((c.x,c.y,Z[j]))+d*(S[j,i]+.006*min(1,t*8)+lap+(.055 if kind==1 else .03)*b+fold));uv.append((s,t))
    for j in range(R):
        for i in range(N):a=j*(N+1)+i;F.append((a,a+N+1,a+N+2,a+1))
    me=bpy.data.meshes.new('coat');me.from_pydata(V,[],F);s=bpy.data.objects.new('coat',me);bpy.context.scene.collection.objects.link(s)
    g=s.vertex_groups.new(name='pin')
    for i in range((N+1)*13):g.add([i],1,'ADD')
    o.modifiers.new('col','COLLISION');o.collision.thickness_outer=.004;o.collision.cloth_friction=8
    m=s.modifiers.new('cl','CLOTH');k=m.settings;k.quality=6;k.mass=.45;k.tension_stiffness=40;k.compression_stiffness=40;k.shear_stiffness=20;k.bending_stiffness=9;k.air_damping=2;k.vertex_group_mass='pin';m.collision_settings.distance_min=.004
    sc=bpy.context.scene;sc.frame_start=1;sc.frame_end=46;m.point_cache.frame_end=46
    for f in range(1,47):sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();ev=bpy.data.meshes.new_from_object(s.evaluated_get(dg),depsgraph=dg);bpy.data.objects.remove(o);bpy.data.objects.remove(s)
    L=ev.uv_layers.new(name='UVMap')
    for p in ev.polygons:
        for li in p.loop_indices:
            a,b=uv[ev.loops[li].vertex_index];T=a*3%2;T=2-T if T>1 else T # mirrored repeats of the plain back panel
            L.data[li].uv=(.425+.14*T,1-(.30+.10*b))
    # belt over the waist seam, with a buckle block at the front
    top=[Vector(V[i]) for i in range(N+1)];b=bmesh.new();ul=b.loops.layers.uv.new('UVMap');rows=[[b.verts.new((p+(p-c).normalized()*e+Vector((0,0,dz))-Vector((0,0,0)))) for p in top[::3]] for dz,e in((-.03,.002),(-.028,.0065),(.012,.0065),(.014,.0))]
    for x in range(3):
        for q in range(len(rows[0])-1):
            fc=b.faces.new((rows[x][q],rows[x][q+1],rows[x+1][q+1],rows[x+1][q]))
            for l in fc.loops:l[ul].uv=(.002,.998)
    p=top[N//13];q=(p-c).normalized();side=Vector((-q.y,q.x,0))
    for f0 in bmesh.ops.create_cube(b,size=1,matrix=Matrix.Translation(p+q*.009+Vector((0,0,-.008)))@Matrix((side,q,Vector((0,0,1)))).transposed().to_4x4()@Matrix.Diagonal((.05,.008,.052,1)))['verts']:
        for l in f0.link_loops:l[ul].uv=(.002,.998)
    belt=bpy.data.meshes.new('belt');b.to_mesh(belt)
    # turned edges: front edge and hem get thickness
    n=bpy.data.objects.new('coat',ev);bpy.context.scene.collection.objects.link(n);so=n.modifiers.new('s','SOLIDIFY');so.thickness=.0045;so.offset=1
    return n,belt
def bakeAO(o):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.device='CPU'
    if not sc.world:sc.world=bpy.data.worlds.new('w')
    sc.world.light_settings.distance=.22
    for x in bpy.context.selected_objects:x.select_set(False)
    a=o.data.color_attributes.get('ao') or o.data.color_attributes.new('ao','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=a;o.select_set(True);bpy.context.view_layer.objects.active=o
    sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO')
def dump(o,name,src,lod):
    me=o.data;me.calc_loop_triangles();uvl=me.uv_layers.active.data;ao=me.color_attributes['ao'].data;key={};P=[];G=[[] for _ in range(6)];nr=me.corner_normals
    pa=me.attributes['part'].data
    for t in me.loop_triangles:
        g=pa[t.polygon_index].value
        for l in t.loops:
            v=me.loops[l].vertex_index;co=me.vertices[v].co;n=nr[l].vector;u=uvl[l].uv;k=(v,round(u[0],4),round(u[1],4),round(n[0],1),round(n[1],1),round(n[2],1))
            if k not in key:key[k]=len(P);P.append([co.x,co.z,-co.y,n.x,n.z,-n.y,u[0],u[1],min(1,ao[v].color[0])])
            G[g].append(key[k])
    json.dump(dict(cell=CELL.get(src,0),P=[[round(x,5) for x in p] for p in P],G=G),open('%s/%s_%d.json'%(OUT,name,lod),'w'));print('FIG',name,lod,'verts',len(P),'tris',[len(g)//3 for g in G])
def lods(o,name,src,targets):
    for k,T in enumerate(targets):
        c=o.copy();c.data=o.data.copy();bpy.context.scene.collection.objects.link(c);n=sum(len(p.vertices)-2 for p in c.data.polygons)
        if n>T:
            m=c.modifiers.new('d','DECIMATE');m.ratio=T/n;m.use_collapse_triangulate=True
            for x in bpy.context.selected_objects:x.select_set(False)
            c.select_set(True);bpy.context.view_layer.objects.active=c;bpy.ops.object.modifier_apply(modifier='d')
        o.hide_render=True;c.hide_render=False;bakeAO(c);dump(c,name,src,k);c.hide_render=True
        if k==0:keep=c
        else:bpy.data.objects.remove(c)
    keep.hide_render=False;return keep
def preview(o,name):
    me=o.data;C=me.color_attributes.new('pv','FLOAT_COLOR','CORNER');pal=[(.42,.30,.2),(.1,.11,.14),(.66,.63,.58),(.05,.04,.04),(.6,.56,.5),(.2,.05,.05)]
    for p in me.polygons:
        for l in p.loop_indices:a=me.color_attributes['ao'].data[me.loops[l].vertex_index].color[0];q=pal[me.attributes['part'].data[p.index].value];C.data[l].color=(q[0]*a,q[1]*a,q[2]*a,1)
    me.color_attributes.active_color=C;me.color_attributes.render_color_index=list(me.color_attributes).index(C);s=bpy.context.scene;shoot(OUT+'/'+name,430,860,(-25,),(0,0,.92),1.95,'VERTEX')
def build(name):
    p=POSE[name];src=p['src']
    graft=None
    if src in('F09','F14'): # clean head from another body on the same skeleton
        rg=load('F07')
        for b,a,d in p['b']:rot(rg,b,a,d)
        hm=freeze(rg)[0].data;hn=[m.name for m in hm.materials];fs_=[q for q in hm.polygons if 'head' in hn[q.material_index]];ids=sorted({v for q in fs_ for v in q.vertices});ix={v:k for k,v in enumerate(ids)};graft=([hm.vertices[v].co.copy() for v in ids],[[ix[v] for v in q.vertices] for q in fs_])
    rig=load(src);ga={g.index for o in bpy.context.scene.objects if o.type=='MESH' for g in o.vertex_groups if any(w in g.name for w in('UpperArm','Forearm','Hand','Finger'))}
    for b,a,d in p['b']:rot(rig,b,a,d)
    fingers(rig);WM=rig.matrix_world;lm={k:(WM@rig.pose.bones['Bip01 '+b].matrix).translation.copy() for k,b in(('lip','MUpperLip'),('le','LEye'),('re','REye'))};hb=WM@rig.pose.bones['Bip01 Head'].matrix;lm['head']=hb.translation+Vector((0,0,.09))
    o=freeze(rig)[0];me=o.data
    names=[m.name for m in me.materials];bm=bmesh.new();bm.from_mesh(me);uvl=bm.loops.layers.uv.active;pl=bm.faces.layers.int.new('part')
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if 'opacity' in names[f.material_index]],context='FACES')
    keepcol=src=='F07'
    if graft:
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if 'head' in names[f.material_index]],context='FACES');vs=[bm.verts.new(q) for q in graft[0]];h0=names.index(next(n for n in names if 'head' in n))
        for q in graft[1]:
            try:f=bm.faces.new([vs[k] for k in q]);f.material_index=h0
            except ValueError:pass
    im=next(m for m in bpy.data.images if 'body_color' in m.name.lower() or 'body_color' in m.filepath.lower());W,H=im.size;px=np.empty(W*H*4,dtype=np.float32);im.pixels.foreach_get(px);px=px.reshape(H,W,4);zz=min(v.co.z for v in bm.verts)
    for f in bm.faces:
        if 'head' in names[f.material_index]:f[pl]=2
        else:
            u=sum((l[uvl].uv for l in f.loops),Vector((0,0)))/len(f.loops);f[pl]=part(src,(u.x%1)*10,(1-u.y%1)*10,px[int(u.y%1*(H-1)),int(u.x%1*(W-1)),:3])
        zc=f.calc_center_median().z-zz
        if zc<.085:f[pl]=3 if f[pl]!=1 or zc<.02 else 1
        elif src=='F14' and zc<.86 and f[pl]==0 and f.calc_center_median().y<.1 and zc>.6:f[pl]=1
        if f[pl]==2:
            for l in f.loops:l[uvl].uv=(.002,.998) # flat plaster
        if f[pl]==3 and f.calc_center_median().z-zz>.6 and not keepcol:f[pl]=0
        f.smooth=True
    for _ in range(4): # tidy ragged borders between fabrics
        ch=[]
        for f in bm.faces:
            nb=[g[pl] for e in f.edges for g in e.link_faces if g is not f]
            for k in set(nb):
                if k!=f[pl] and k!=2 and f[pl]!=2 and nb.count(k)*2>len(nb):ch.append((f,k))
        for f,k in ch:f[pl]=k
    bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if all(f[pl]==2 for f in v.link_faces)],dist=1e-4)
    # abstract the portrait: soften the face and fuse the eyes
    hd=lambda f:'head' in names[f.material_index]
    seen=set()
    for v in list(bm.verts): # drop eyeballs
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            a=st.pop();c.append(a)
            for e in a.link_edges:
                w=e.other_vert(a)
                if w not in seen:seen.add(w);st.append(w)
        if len(c)<130 and all(hd(f) for v in c for f in v.link_faces) and c[0].co.z>1.4:bmesh.ops.delete(bm,geom=c,context='VERTS')
    for _ in range(2): # mouth cavity: faces that look at the inside of the head
        bm.normal_update();bv=BVHTree.FromBMesh(bm);bad=[]
        for f in bm.faces:
            if hd(f) and f.calc_center_median().z>1.4:
                h=bv.ray_cast(f.calc_center_median()+f.normal*.0008,f.normal,.06) if (f.calc_center_median()-lm['lip']).length<.05 else (None,)
                if h[0] is not None and h[1].dot(f.normal)<(-.2 if src[0]=='F' else .3):bad.append(f)
        bmesh.ops.delete(bm,geom=bad,context='FACES')
    ed=[e for e in bm.edges if e.is_boundary and hd(e.link_faces[0]) and all(min((v.co-lm[k]).length for k in lm if k!='head')<.055 for v in e.verts)];r0=set(bm.faces)
    bmesh.ops.holes_fill(bm,edges=ed,sides=0);new=[f for f in bm.faces if f not in r0];bmesh.ops.triangulate(bm,faces=new)
    hi=names.index(next(n for n in names if 'head' in n))
    for f in bm.faces:
        if f not in r0:
            f[pl]=2;f.material_index=hi;f.smooth=True
            for l in f.loops:l[uvl].uv=(.002,.998)
    hv=[v for v in bm.verts if v.link_faces and all('head' in names[f.material_index] for f in v.link_faces) and v.co.z>1.5 and not v.is_boundary]
    back=(lm['head']-lm['lip']);back.z=0;back.normalize()
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.link_faces and all(hd(f) for f in v.link_faces) and src[0]=='F' and (v.co-lm['head']).dot(back)>.098-.25*max(0,lm['head'].z-.02-v.co.z) and v.co.z>lm['head'].z-.06],context='VERTS') # pony tail
    seen=set()
    for v in list(bm.verts):
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            a=st.pop();c.append(a)
            for e in a.link_edges:
                w=e.other_vert(a)
                if w not in seen:seen.add(w);st.append(w)
        if len(c)<90 and c[0].co.z>lm['head'].z-.14:bmesh.ops.delete(bm,geom=c,context='VERTS')
    hv=[v for v in bm.verts if v.link_faces and all(hd(f) for f in v.link_faces) and v.co.z>lm['head'].z-.12 and not v.is_boundary]
    near=[v for v in hv if min((v.co-lm[k]).length for k in lm if k!='head')<.034]
    for _ in range(26 if src[0]=='F' else 70):bmesh.ops.smooth_vert(bm,verts=near,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for _ in range(9):bmesh.ops.smooth_vert(bm,verts=hv,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(me);me.materials.clear();z=min(v.co.z for v in me.vertices)
    for v in me.vertices:v.co.z-=z
    arms={v.index for v in me.vertices if v.groups and max(v.groups,key=lambda g:g.weight).group in ga}
    # thin the dense face and fingers before anything else
    if p.get('coat'):
        c,belt=skirt(o,p['coat'],arms);dg=bpy.context.evaluated_depsgraph_get();cm=bpy.data.meshes.new_from_object(c.evaluated_get(dg),depsgraph=dg);bpy.data.objects.remove(c)
        a=cm.attributes.new('part','INT','FACE')
        for q in cm.polygons:a.data[q.index].value=0;q.use_smooth=True
        cm.uv_layers[0].name=me.uv_layers[0].name;c=bpy.data.objects.new('c',cm);bpy.context.scene.collection.objects.link(c)
        a=belt.attributes.new('part','INT','FACE')
        for q in belt.polygons:a.data[q.index].value=5;q.use_smooth=len(belt.polygons)-q.index>6
        belt.uv_layers[0].name=me.uv_layers[0].name;bo=bpy.data.objects.new('b',belt);bpy.context.scene.collection.objects.link(bo)
        # jacket tails and pockets under the coat are never seen
        bm=bmesh.new();bm.from_mesh(me);pl=bm.faces.layers.int['part'];bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[pl]==0 and all(v.co.z<1.0 and abs(v.co.x)<.21 for v in f.verts)],context='FACES');bm.to_mesh(me)
        for x in bpy.context.selected_objects:x.select_set(False)
        c.select_set(True);bo.select_set(True);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.join()
    n=sum(len(q.vertices)-2 for q in me.polygons);g=o.vertex_groups.new(name='thin');sk={v for q in me.polygons if me.attributes['part'].data[q.index].value==2 for v in q.vertices};g.add(list(sk),1,'ADD')
    k=lods(o,name,src,[9000,2300,850]);preview(k,name)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];
    for n in a or POSE:build(n)
