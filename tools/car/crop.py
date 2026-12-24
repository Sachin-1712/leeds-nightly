import sys
from PIL import Image
# crop.py out w  img[:x0,y0,x1,y1] ... : tile crops side by side (2 columns)
o,w=sys.argv[1],int(sys.argv[2]);T=[]
for a in sys.argv[3:]:
    f,_,c=a.partition('@');i=Image.open(f).convert('RGB')
    if c:i=i.crop(tuple(int(v) for v in c.split(',')))
    T.append(i.resize((w,int(i.height*w/i.width))))
rows=[T[i:i+2] for i in range(0,len(T),2)];H=sum(max(i.height for i in r) for r in rows);C=Image.new('RGB',(w*2 if len(T)>1 else w,H));y=0
for r in rows:
    for j,i in enumerate(r):C.paste(i,(j*w,y))
    y+=max(i.height for i in r)
C.save(o,quality=90)
