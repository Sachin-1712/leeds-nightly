# shared helpers: load a Rocketbox figure (MIT), pose it in world space, freeze it
import bpy,os,math
from mathutils import Matrix,Vector,Quaternion
SRC=os.path.abspath('shots/life')
def load(i):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=SRC+'/'+('Male' if i[0]=='M' else 'Female')+'_Adult_'+i[1:]+'.fbx')
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for o in bpy.context.scene.objects:
        o.animation_data_clear()
    for b in rig.pose.bones: b.matrix_basis=Matrix()
    return rig
def rot(rig,name,axis,deg):
    "turn a bone about a world axis through its own head"
    b=rig.pose.bones['Bip01 '+name];W=rig.matrix_world;m=W@b.matrix;h=m.translation.copy()
    r=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-h)
    b.matrix=W.inverted()@r@m;bpy.context.view_layer.update()
def freeze(rig):
    "evaluated copies of all body meshes, in world space, metres, rig removed"
    dg=bpy.context.evaluated_depsgraph_get();out=[]
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':continue
        if o.data.shape_keys:
            pass
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg);me.transform(o.matrix_world);n=bpy.data.objects.new(o.name+'_f',me);bpy.context.scene.collection.objects.link(n);out.append(n)
    for o in list(bpy.context.scene.objects):
        if o not in out:bpy.data.objects.remove(o)
    return out
def shoot(path,w=500,h=900,views=(0,),center=(0,0,.9),scale=2,ct='MATERIAL'):
    s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='STUDIO';s.display.shading.show_cavity=True;s.display.shading.color_type=ct
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.image_settings.file_format='JPEG'
    for a in views:
        c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=scale;o=bpy.data.objects.new('c',c);s.collection.objects.link(o);t=math.radians(a)
        o.location=Vector(center)+Vector((math.sin(t)*5,-math.cos(t)*5,.6));o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler();s.camera=o;s.render.filepath=path+'_%d.jpg'%a;bpy.ops.render.render(write_still=True)
