import requests,json,time,subprocess,sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
import os
os.chdir('shots/life')
def fetch(url,f):
 f=Path(f)
 if not f.exists():
  f.parent.mkdir(exist_ok=True,parents=True)
  for i in range(4):
   r=requests.get(url,headers={'User-Agent':'AssetConverter/1.0'},timeout=40)
   if r.ok:break
   time.sleep(10 if r.status_code==429 else 1)
  r.raise_for_status()
  f.write_bytes(r.content)
 return f
paths=[a['path'] for a in json.loads(fetch('https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1','tree.json').read_bytes())['tree']]
def rocket(p):
 return fetch('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+p,p.split('/')[-1])
clips='walk_neutral idle_breathe_01 idle_look_around_01 cell_phone_textmessage gestic_talk_neutral_01 sit_chair_idle_neutral_01 umbrella_idle_01'.split()
pool=ThreadPoolExecutor(5)
if 'preview' in sys.argv:
 ps=[p for p in paths if '/Adults/' in p and p.endswith('.png')]
 out=Image.new('RGB',(900,1200))
 for i,f in enumerate(pool.map(rocket,ps)):
  im=Image.open(f);im.thumbnail((90,135));x,y=i%10*90,i//10*150;out.paste(im,(x,y));ImageDraw.Draw(out).text((x,y+135),f.name[0]+f.stem[-2:])
 out.save('choices.jpg')
if 'clips' in sys.argv:
 list(pool.map(rocket,[p for p in paths if p.split('/')[-1] in ['m_'+c+'.max.fbx' for c in clips] or p.endswith('/Male_Adult_01.fbx')]))
ids='M03 M05 M07 M10 M12 M18 F04 F07 F09 F14'.split()
def avatar(i):
 name=('Male' if i[0]=='M' else 'Female')+'_Adult_'+i[1:]
 for p in paths:
  if p.startswith('Assets/Avatars/Adults/'+name+'/') and (p.endswith(name+'.fbx') or p.lower().endswith('_color.tga')):
   f=rocket(p)
   if p.endswith('.tga'):
    im=Image.open(f); im.thumbnail((1024,1024) if 'body' in p else (512,512));im.save('../../assets/life/'+i+'_'+p.split('_')[-2]+'.webp',quality=86)
if 'people' in sys.argv:list(pool.map(avatar,ids))
props='trashbag metal_trash_can cardboard_box_01 plastic_crate_01 hand_truck WetFloorSign_01 standing_chalkboard_01 outdoor_table_chair_set_01 planter_box_01 fir_sapling'.split()
def prop(i):
 a=json.loads(fetch('https://api.polyhaven.com/files/'+i,i+'.json').read_bytes())['gltf']['1k']['gltf']
 g=fetch(a['url'],i+'.gltf')
 for k,v in a['include'].items():fetch(v['url'],k)
if 'props' in sys.argv:list(pool.map(prop,props))
