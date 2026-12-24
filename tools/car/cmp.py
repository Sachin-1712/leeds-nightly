# photo | render, same camera, same frame -> shots/car/c/cmp.jpg ; prints mean paint colours at matched places
import os
from PIL import Image,ImageDraw
import numpy as np
P=[('front','frontpng.png'),('f34','front34.jpg'),('low','lower-rear.jpg'),('up','upper-rear.jpg'),('wheel','wheel.jpg')];T=[];W=950
at={'front':[(865,480),(600,700),(860,790),(120,860)],'f34':[(500,180),(1050,440),(1440,480),(1500,650)],'low':[(1100,370),(900,440),(1250,560)],'up':[(500,480),(700,130),(850,640),(1150,420)],'wheel':[(420,480),(1450,500),(1350,350)]}
for n,f in P:
    a=Image.open('docs/ref/car/'+f).convert('RGBA');bg=Image.new('RGBA',a.size,(150,152,155,255));bg.alpha_composite(a);a=bg.convert('RGB');b=Image.open('shots/car/o/p_%s.jpg'%n).convert('RGB')
    for x,y in at[n]:
        q=[np.asarray(i.crop((x-12,y-12,x+12,y+12)),float).reshape(-1,3).mean(0).round().astype(int) for i in(a,b)];print(n,(x,y),'photo',q[0],'render',q[1])
    T.append([i.resize((W,int(i.height*W/i.width))) for i in(a,b)])
C=Image.new('RGB',(W*2+6,sum(t[0].height+6 for t in T)),(0,0,0));y=0
for a,b in T:C.paste(a,(0,y));C.paste(b,(W+6,y));y+=a.height+6
os.makedirs('shots/car/c',exist_ok=True);C.save('shots/car/c/cmp.jpg',quality=90)
