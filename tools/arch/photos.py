# Packs public-domain shop photographs (see docs/CREDITS-architecture.md) into an 8x8 atlas of 512 px tiles. usage: python tools/arch/photos.py <photo dir>
import sys,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
D=sys.argv[1]+'/';A=Image.new('RGB',(4096,4096))
def put(i,f,box,sat=.85,br=1.):
    a=Image.open(D+f+'.jpg').convert('RGB').crop(box).resize((512,512),Image.LANCZOS);a=ImageEnhance.Color(a).enhance(sat);a=ImageEnhance.Brightness(a).enhance(br);A.paste(a,(i%8*512,i//8*512))
# Alternatively use the original 2048-square atlas as old.webp.
from pathlib import Path
if Path(D+'old.webp').exists():
    old=Image.open(D+'old.webp')
    assert old.size==(2048,2048)
    for i in range(16):
        x,y=i%4*512,i//4*512
        A.paste(old.crop((x,y,x+512,y+512)),(i%8*512,i//8*512))
else:
    put(0,'wm2_0.5',(300,60,705,470));put(1,'wm2_0.3',(0,90,420,520));put(2,'wm2_0.3',(400,370,920,690));put(3,'wm2_0.5',(735,110,1044,560))
    put(4,'wm1_6.0',(560,430,1580,990));put(5,'wm1_6.2',(380,60,1500,1130));put(6,'wm1_6.4',(60,70,1870,960));put(7,'wm1_5.4',(230,80,910,1230))
    put(8,'wm1_5.7',(1180,60,1880,980));put(9,'wm2_0.1',(1010,330,1900,930));put(10,'wm1_8.3',(150,40,1290,1060));put(11,'wm3_0.0',(300,60,1330,1000))
    put(12,'wm3_0.4',(330,70,1180,1080));put(13,'wm1_6.0',(90,860,1700,1450));b=Image.open(D+'wm1_4.0.jpg');w,h=b.size;put(15,'wm1_4.0',(int(w*.1),int(h*.1),int(w*.9),int(h*.9)))
    r=np.random.default_rng(3);Y,X=np.mgrid[0:512,0:512]/512.;im=np.dstack([.62+.25*(1-Y),.66+.2*(1-Y),.72+.16*(1-Y)]) # invented winter ridge line
    for k in range(6):
        n=sum(np.interp(np.arange(512),np.linspace(0,511,3*2**o+2),r.random(3*2**o+2))*.5**o for o in range(6));l=.36+.1*k-.10*n/(1+k*.12);f=1-k/6;c=np.array([.10+.42*f,.15+.42*f,.18+.44*f]);t=np.abs(((np.arange(512)*(.11+.02*k))%1)-.5)*(.03+.016*k);m=Y>(l+t)[None]
        im[m]=(c*(.86+.3*r.random()))*np.ones((m.sum(),3));im=im*.97+.03*.75
    A.paste(Image.fromarray((im*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)),(3072,512))

# Supply additional originals named by the tile numbers in the credits.
# Crop the bakery counter below the attendant and the clothes rail inside the mirrors.
from PIL import ImageOps
for i in range(16,64):
    a=ImageOps.exif_transpose(Image.open(D+str(i)+'.jpg')).convert('RGB')
    w,h=a.size
    if i==39: a=a.crop((int(.18*w),int(.32*h),int(.81*w),h))
    if i==48: a=a.crop((int(.28*w),int(.13*h),int(.64*w),h))
    if i==42: a=a.crop((0,0,int(.76*w),h))
    a=ImageOps.fit(a,(512,512),Image.Resampling.LANCZOS)
    a=ImageEnhance.Color(a).enhance(.77)
    a=a.point([int(x*.91+5) for x in range(256)]*3)
    A.paste(a,(i%8*512,i//8*512))
A.save('assets/tex/arch-photo.webp',quality=78,method=6)
A.resize((1536,1536)).save(sys.argv[2] if len(sys.argv)>2 else 'shots/photo.jpg',quality=92)
