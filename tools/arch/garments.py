# Garments on hangers: torso and sleeves fused into one skin, then gravity folds, lapels and plackets. Own work, no source assets
# except the fabric detail in the shared atlas. blender -b -P tools/arch/garments.py
import sys;sys.path.insert(0,'tools/arch')
import figures as Fg
from figures import *
from mathutils import noise
CELL=Fg.CELL;CELL.update(G_wool=1,G_tweed=3,G_plain=4,G_cotton=4,G_knit=2)
REG={'G_wool':(.38,.62,.05,.27),'G_tweed':(.40,.60,.06,.30),'G_plain':(.43,.57,.05,.33),'G_cotton':(.43,.57,.05,.33),'G_knit':(.42,.58,.19,.38)}
# len, shoulder half width, hem half width, waist factor, sleeve length, sleeve radius, depth, fabric, front: lapel | placket | plain
T={'coat':(1.08,.215,.27,.93,.66,.058,.062,'G_wool','lapel'),'blazer':(.76,.215,.235,.94,.63,.054,.056,'G_tweed','lapel'),'shirt':(.76,.205,.235,1.0,.61,.045,.04,'G_plain','placket'),
   'dress':(1.02,.185,.30,.84,.20,.05,.045,'G_cotton','plain'),'knit':(.66,.215,.225,1.0,.60,.055,.055,'G_knit','plain'),'jacket':(.64,.22,.22,1.0,.62,.062,.07,'G_cotton','placket')}
def ringz(z,x,d,cx=0,cy=0,n=28,p=2.6):
    o=[]
    for i in range(n):
        a=2*math.pi*i/n;c,s=math.cos(a),math.sin(a);o.append((cx+x*math.copysign(abs(c)**(2/p),c),cy+d*math.copysign(abs(s)**(2/p),s),z))
    return o
def tube(bm,R):
    V=[[bm.verts.new(p) for p in r] for r in R];n=len(R[0])
    for a,b in zip(V,V[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(V[0][::-1]);bm.faces.new(V[-1])
def make(name,seed):
    L,sh,hm,wa,sl,sr,dp,fab,front=T[name];bpy.ops.wm.read_factory_settings(use_empty=True);bm=bmesh.new();top=-.085;R=[]
    for t,w,d in((0,.055,.030),(.008,.075,.034),(.022,.12,.036),(.04,sh*.86,.040),(.058,sh*.97,.045),(.09,sh,.052)):R.append(ringz(top-t,w,d*dp/.055))
    for k in range(1,13):
        q=k/12;w=sh*.93+(hm-sh*.93)*q;w*=1-(1-wa)*math.sin(min(1,q*1.7)*math.pi)**2;R.append(ringz(top-.09-(L-.09)*q,w,dp*(1+.25*q)))
    tube(bm,R)
    for s in(-1,1):
        S=[]
        for k in range(12):
            q=k/11;r=sr*(1.05-.28*q);S.append(ringz(top-.055-sl*q,r*.8,r,s*(sh-.028+.05*min(1,q*2.2)+.01*q),-.018*q-.02*q*q,14,2))
        tube(bm,S)
    if front!='plain' or name=='knit': # stand of the collar
        tube(bm,[ringz(top-.03,.075,.045),ringz(top+.02,.062,.040),ringz(top+.03,.055,.034)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('g');bm.to_mesh(me);o=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.0085;m2=o.modifiers.new('s','SMOOTH');m2.iterations=5;bpy.ops.object.modifier_apply(modifier='r');bpy.ops.object.modifier_apply(modifier='s');me=o.data
    smooth=lambda a,b,x:(lambda q:q*q*(3-2*q))(min(1,max(0,(x-a)/(b-a))))
    N=[v.normal.copy() for v in me.vertices];part_={}
    Ld=.34 if name=='coat' else .30
    for v,n in zip(me.vertices,N):
        x,y,z=v.co;t=(top-z)/L;b=smooth(.1,.75,t);sleeve=abs(x)>sh*.98+.0 and t>.1
        ph=x*34+noise.noise((x*3,seed,z*1.3))*3.2;f=math.sin(ph)*.6+.4*noise.noise((x*17+seed,y*6,z*2.2));am={'dress':.017,'shirt':.010,'coat':.0085,'knit':.005,'blazer':.005,'jacket':.006}[name]
        d=f*am*(b if not sleeve else .5)+.004*noise.noise((x*9,y*9+seed,z*9))+.0035*noise.noise((x*22,y*22,z*14+seed))
        if sleeve:d+=.0022*math.sin(z*38+noise.noise((x*8,z*5,seed))*7)*smooth(.25,.5,t)*(1-smooth(.6,.8,t))
        if name in('knit','jacket') and z<top-L+.055:d-=.006*(1+math.sin(math.atan2(y,x)*60)*.25)
        if y<0 and n.y<-.3 and not sleeve:
            if front=='lapel':
                e=.105*(1-t/Ld);k=abs(x)-max(0,e*.55) # V opening, then the lapel, lying proud of the front
                if t<Ld and k<0:d-=.012*smooth(0,.012,-k);part_[v.index]=4
                elif t<Ld and k<.052*(1-t/Ld*.55):d+=.0085
                elif x*0+abs(x-.012)<.006 and t>Ld:d-=.006
                if abs(abs(x)-.13)<.055 and abs(t-.62)<.02:d+=.005
            elif front=='placket':
                if abs(x)<.017:d+=.0035
                elif abs(abs(x)-.021)<.005:d-=.004
        v.co=v.co+n*d
        # the whole garment hangs a little out of true
        v.co.x+=.012*math.sin(z*2.1+seed)*b;v.co.y+=.018*math.sin(z*2.7+seed*1.7)*b
    ul=me.uv_layers.new(name='UVMap');u0,u1,v0,v1=REG[fab];w_=u1-u0;h_=v1-v0
    tri=lambda a:(lambda q:2-q if q>1 else q)(a%2)
    for p in me.polygons:
        p.use_smooth=True
        for li in p.loop_indices:
            q=me.vertices[me.loops[li].vertex_index].co;ul.data[li].uv=(u0+w_*tri(q.x/.42+.5+abs(q.y)*1.5),1-(v0+h_*tri(-q.z/.42)))
    a=me.attributes.new('part','INT','FACE')
    for p in me.polygons:a.data[p.index].value=4 if all(v in part_ for v in p.vertices) else 0
    k=lods(o,'g_'+name,fab,[1500,220]);preview2(k,'g_'+name)
def preview2(o,name):
    me=o.data;C=me.color_attributes.new('pv','FLOAT_COLOR','CORNER')
    for p in me.polygons:
        for l in p.loop_indices:x=me.color_attributes['ao'].data[me.loops[l].vertex_index].color[0]*(.5 if me.attributes['part'].data[p.index].value==0 else .15);C.data[l].color=(x,x*.8,x*.65,1)
    me.color_attributes.active_color=C;me.color_attributes.render_color_index=list(me.color_attributes).index(C);bpy.context.scene.world=None;shoot(OUT+'/'+name,300,560,(-30,),(0,0,-.55),1.25,'VERTEX')
for i,n in enumerate(T):make(n,i*3.7+1)
