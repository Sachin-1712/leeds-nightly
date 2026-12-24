import json,os,subprocess,glob,struct,io
from PIL import Image
os.chdir('shots/life')
for f in glob.glob('*.gltf'):
 if f=='stage.gltf':continue
 g=json.load(open(f))
 if f.startswith('fir'):
  # Keep the woody skeleton. Collapse dense needles to wider, sparser blades.
  import numpy as np
  g['scenes'][0]['nodes']=[0]
  g['nodes']=g['nodes'][:1];g['meshes']=g['meshes'][:1]
  buf=bytearray(open(g['buffers'][0]['uri'],'rb').read())
  def attr(j,dtype,cols):
   a=g['accessors'][j];off=g['bufferViews'][a['bufferView']]['byteOffset']
   return np.frombuffer(buf,dtype,a['count']*cols,off).reshape(-1,cols)
  xyz,uv,nor,idx=attr(4,'f',3),attr(5,'f',2),attr(6,'f',3),attr(7,'I',1).reshape(-1,3)
  rng=np.random.default_rng(13)
  tri=xyz[idx];longest=np.linalg.norm(tri-np.roll(tri,1,axis=1),axis=2).max(axis=1)
  keep=np.flatnonzero((longest>.009)&(longest<.055))
  chosen=rng.choice(keep,10000,replace=False)
  v=tri[chosen];centre=v.mean(axis=1,keepdims=True)
  # Expand across each twig more strongly than along it.
  e=v-np.roll(v,1,axis=1)
  axis=e[np.arange(len(e)),np.linalg.norm(e,axis=2).argmax(axis=1)][:,None,:]/longest[chosen,None,None]
  delta=v-centre
  v=centre+delta*6.4-axis*(axis*delta).sum(axis=2,keepdims=True)*4.6
  xyz[:v.size//3]=v.reshape(-1,3)
  for arr in [uv,nor]:arr[:v.size//3]=arr[idx[chosen].ravel()]
  idx[:len(v)]=np.arange(len(v)*3).reshape(-1,3)
  g['accessors'][7]['count']=len(v)*3
  for j in [4,5,6]:g['accessors'][j]['count']=len(v)*3
  g['buffers'][0]['uri']='fir_stage.bin'
  open('fir_stage.bin','wb').write(buf)
 if f.startswith('metal'):g['scenes'][0]['nodes']=[i for i in g['scenes'][0]['nodes'] if 'rust' not in g['nodes'][i]['name']]
 n=sum(g['accessors'][p['indices']]['count'] for m in g['meshes'] for p in m['primitives'])//3
 print(f,n)
 json.dump(g,open('stage.gltf','w'))
 subprocess.run(['node','pack/node_modules/gltfpack/cli.js','-i','stage.gltf','-o','stage.glb','-cc','-si',str(min(1,(21000 if f.startswith('fir') else 2500)/n)),'-sp','-sa'],check=True)
 b=open('stage.glb','rb').read()
 end=20+int.from_bytes(b[12:16],'little')
 g=json.loads(b[20:end]);data=bytearray(b[end+8:])
 # Replace embedded JPEGs, compacting views in offset order.
 images={i['bufferView']:i for i in g['images']}
 raw=bytearray()
 for j,v in sorted(enumerate(g['bufferViews']),key=lambda a:a[1].get('byteOffset',0)):
  if v.get('buffer',0)!=0:continue
  off=v.get('byteOffset',0);chunk=data[off:off+v['byteLength']]
  if j in images:
   im=Image.open(io.BytesIO(chunk));buf=io.BytesIO();im.save(buf,'WEBP',quality=77);chunk=buf.getvalue()
   images[j]['mimeType']='image/webp'
  v.update(byteOffset=len(raw),byteLength=len(chunk));raw+=chunk;raw+=bytes(-len(raw)%4)

 views=[v['extensions']['EXT_meshopt_compression'] for v in g['bufferViews'] if 'extensions' in v]
 start=min(v['byteOffset'] for v in views)
 for v in views:v['byteOffset']+=len(raw)-start
 raw+=data[start:]
 for t in g['textures']:t['extensions']={'EXT_texture_webp':{'source':t.pop('source')}}
 for k in ['extensionsUsed','extensionsRequired']:g[k].append('EXT_texture_webp')
 g['buffers'][0]['byteLength']=len(raw)
 js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
 open('../../assets/life/'+f[:-5]+'.glb','wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(raw),len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw)
