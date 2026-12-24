# Run from project root using blender -b -t 3 -P tools/life/convert.py
import bpy,os,glob,json,subprocess
from mathutils import Matrix
os.chdir('shots/life')
def load(f):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.fbx(filepath=os.path.abspath(f))
 return next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
for i in 'M03 M05 M07 M10 M12 M18 F04 F07 F09 F14'.split():
 rig=load(('Male' if i[0]=='M' else 'Female')+'_Adult_'+i[1:]+'.fbx')
 for o in bpy.context.scene.objects:
  o.animation_data_clear()
  if o.type=='MESH':
   print(i,o.name,[m.name for m in o.material_slots],len(o.data.polygons))
   o.data.shape_keys and o.shape_key_clear()
 bpy.ops.export_scene.gltf(filepath=os.path.abspath(i+'.glb'),export_animations=False,export_image_format='NONE',export_morph=False)
 for suffix,ratio in [('',1),('L',.22)]:
  subprocess.run(['node','pack/node_modules/gltfpack/cli.js','-i',i+'.glb','-o','../../assets/life/'+i+suffix+'.glb','-cc','-kn','-km','-kv','-vtf','-si',str(ratio),'-slb'],check=True)
