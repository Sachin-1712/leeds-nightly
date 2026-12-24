# metre grid over a reference drawing: python grid.py img out x0 y0 x1 y1 scaleup  ox oy mmpx dir   (a = ox-axis origin px, value at origin)
import sys
from PIL import Image,ImageDraw
f,out,x0,y0,x1,y1,k,ox,av,oy,bv,mm,d=sys.argv[1:3]+[float(v) for v in sys.argv[3:]]
im=Image.open(f).convert('RGB').crop((int(x0),int(y0),int(x1),int(y1)));im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS)
D=ImageDraw.Draw(im);s=mm/1000
import math
for i in range(-60,61):
  v=i*.05
  X=((v-av)/(d*s)+ox-x0)*k;Y=(oy-(v-bv)/s-y0)*k
  c=(0,90,255) if i%2==0 else (150,200,255)
  if 0<=X<im.width:
    D.line((X,0,X,im.height),fill=c)
    if i%2==0:D.text((X+2,2),'%.1f'%v,fill=(200,0,200))
  if 0<=Y<im.height:
    D.line((0,Y,im.width,Y),fill=c)
    if i%2==0:D.text((2,Y+1),'%.1f'%v,fill=(200,0,200))
im.save(out)
