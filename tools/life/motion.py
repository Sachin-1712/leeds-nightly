# Samples Rocketbox clips to assets/life/motion.bin. Run from the project root: blender -b -t 2 -P tools/life/motion.py
# Blender glTF changes basis X,Y,Z -> X,Z,-Y. Walks keep their real forward travel; src/gait.js plants the feet.
import bpy,json,os,math,struct
import numpy as np
from mathutils import Matrix
os.chdir('shots/life')
C=Matrix.Rotation(-math.pi/2,4,'X')
CL=dict(mw0='m_walk_neutral',mw1='m_walk_neutral_01',mw2='m_walk_stroll_01',mw3='m_walk_fast_01',mw4='m_walk_slow_01',fw0='f_walk_neutral',fw1='f_walk_neutral_01',fw2='f_walk_stroll_01',fw3='f_walk_fast_01',
 idle='m_idle_breathe_01',look='m_idle_look_around_01',cell='m_cell_phone_textmessage',gestic='m_gestic_talk_neutral_01',sit='m_sit_chair_idle_neutral_01',umbrella='m_umbrella_idle_01',fidle='f_idle_neutral_01',flook='f_idle_look_around_01',fwait='f_idle_waiting_01',mwait='m_idle_waiting_01',midle='m_idle_neutral_03')
H={};blob=[];off=0;names=None
for k,f in CL.items():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.fbx(filepath=os.path.abspath(f+'.max.fbx'))
 rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
 end=int(rig.animation_data.action.frame_range.y);walk='walk' in f
 bones=[b for b in rig.pose.bones if b.name.split()[-1] in 'Pelvis Spine Spine1 Spine2 Neck Head Clavicle UpperArm Forearm Hand Thigh Calf Foot Toe0'.split() or 'Finger' in b.name and 'Nub' not in b.name]
 nm=[b.name.replace(' ','') for b in bones]
 if names is None:names=nm
 assert sorted(nm)==sorted(names),f
 order=[nm.index(n) for n in names];fr=[]
 for t in range(1,min(end,301)+1,1 if walk else 3):
  bpy.context.scene.frame_set(t);row={}
  for b,n in zip(bones,nm):
   m=b.parent.matrix.inverted()@b.matrix if b.parent else C@rig.matrix_world@b.matrix
   if not b.parent:pos=m.translation[:]
   w,x,y,z=m.to_quaternion();row[n]=(x,y,z,w)
  fr.append(list(pos)+[v for n in names for v in row[n]])
 a=np.array(fr);P=a[:,:3];Q=a[:,3:]
 d=(np.clip(P,-7.9,7.9)*4096).round().astype('<i2').tobytes()+(Q*32767).round().astype('<i2').tobytes()
 H[k]=dict(n=len(fr),at=off,walk=int(walk));blob.append(d);off+=len(d);print('CLIP',k,end,len(fr),P[0].round(3),P[-1].round(3))
h=json.dumps(dict(names=names,clips=H)).encode();h+=b' '*(-len(h)%4)
open('../../assets/life/motion.bin','wb').write(struct.pack('<I',len(h))+h+b''.join(blob));print('bytes',off)
