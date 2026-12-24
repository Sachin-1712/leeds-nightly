# python tools/car/atlas_paint.py : paints plates, lettering, shield, tyre wall marks -> assets/city/porsche_atlas.webp
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from atlas import R,W,H
K=2;A=Image.new('RGBA',(W*K,H*K),(0,0,0,0));F='C:/Windows/Fonts/'
def cell(n):x,y,w,h=R[n];return Image.new('RGBA',(w*K,h*K),(0,0,0,0)),w*K,h*K
def put(n,i):x,y,w,h=R[n];A.paste(i,(x*K,y*K))
def text(s,font,size,sx=1,shear=0,fill=(8,8,9,255),stroke=0,sp=0):
    f=ImageFont.truetype(F+font,size);wd=sum(f.getlength(c)+sp for c in s) if sp else f.getlength(s)
    i=Image.new('RGBA',(int(wd+size*1.2),int(size*1.8)),fill[:3]+(0,));d=ImageDraw.Draw(i);x=size*.5
    if sp:
        for c in s:d.text((x,size*.3),c,font=f,fill=fill,stroke_width=stroke,stroke_fill=fill);x+=f.getlength(c)+sp
    else:d.text((x,size*.3),s,font=f,fill=fill,stroke_width=stroke,stroke_fill=fill)
    if shear:i=i.transform((i.width+int(abs(shear)*i.height),i.height),Image.AFFINE,(1,shear,-shear*i.height if shear>0 else 0,0,1,0),Image.BICUBIC)
    b=i.getchannel('A').getbbox();i=i.crop(b);return i.resize((max(1,int(i.width*sx)),i.height),Image.LANCZOS)
def fit(c,i,x0,y0,x1,y1,keep=True):
    if keep:k=min((x1-x0)/i.width,(y1-y0)/i.height);w,h=int(i.width*k),int(i.height*k)
    else:w,h=int(x1-x0),int(y1-y0)
    i=i.resize((w,h),Image.LANCZOS);c.alpha_composite(i,(int((x0+x1-w)/2),int((y0+y1-h)/2)))
# number plates. "BR1 GATE" fits no registration format ever issued in the UK.
for n,bg in(('plate_f',(226,228,224,255)),('plate_r',(236,186,22,255))):
    c,w,h=cell(n);d=ImageDraw.Draw(c);d.rectangle((0,0,w,h),fill=bg);u=w/520.
    x=52*u
    for g in('BR1','GATE'):
        for ch in g:
            i=text(ch,'arialbd.ttf',400,1);cw=(50 if ch!='1' else 22)*u;i=i.resize((int(cw),int(79*u*.98)),Image.LANCZOS);c.alpha_composite(i,(int(x),int(15*u)));x+=cw+11.5*u
        x+=30*u
    s=text('LEEDS  CITY','arialbd.ttf',60);fit(c,s,200*u,98.5*u,320*u,104*u);d.rectangle((2,2,w-3,h-3),outline=(30,30,30,255),width=3);put(n,c)
c,w,h=cell('script')
a=text('911','bahnschrift.ttf',300,1.15,.18,stroke=3);b=text('Carrera','BRUSHSCI.TTF',420,1.22,.05,stroke=5);g=text('GTS','bahnschrift.ttf',300,1.35,.22,stroke=4)
fit(c,a,.10*w,.24*h,.26*w,.80*h);fit(c,b,.24*w,.02*h,.70*w,.98*h);fit(c,g,.68*w,.24*h,.88*w,.80*h);put('script',c)
c,w,h=cell('porsche')
for i,ch in enumerate('PORSCHE'):q=text(ch,'bahnschrift.ttf',300,1,fill=(176,180,184,255),stroke=5);cw=w*.112;fit(c,q,w*(.012+i*.1445),h*.08,w*(.012+i*.1445)+cw,h*.92,False)
put('porsche',c)
for n,col in(('gts',(8,8,9,255)),('gtsw',(176,178,180,255))):c,w,h=cell(n);fit(c,text('GTS','bahnschrift.ttf',300,1.5,.25,fill=col,stroke=6),4,4,w-4,h-4,False);put(n,c)
c,w,h=cell('cal');fit(c,text('PORSCHE','bahnschrift.ttf',300,1.35,0,fill=(232,232,232,255),stroke=4,sp=20),6,6,w-6,h-6,False);put('cal',c)
# plain shield: gold field, dark chevron and three bars. Not anybody's crest.
c,w,h=cell('shield');d=ImageDraw.Draw(c);d.rectangle((0,0,w,h),fill=(150,112,42,255));
d.rectangle((0,0,w,h*.27),fill=(24,24,26,255))
for i in range(3):d.rectangle((w*(.16+.25*i),h*.09,w*(.34+.25*i),h*.19),fill=(170,130,52,255))
d.polygon([(0,h*.42),(w/2,h*.70),(w,h*.42),(w,h*.58),(w/2,h*.86),(0,h*.58)],fill=(120,16,18,255));d.polygon([(w*.5,h*.34),(w*.60,h*.47),(w*.5,h*.58),(w*.40,h*.47)],fill=(24,24,26,255));put('shield',c)
c,w,h=cell('tyre')
for i,s in enumerate(('BRIGGATE','GRIP  ONE','245/35 ZR20','LEEDS')):fit(c,text(s,'ariblk.ttf' if i<2 else 'arialbd.ttf',200,1.4,.15 if i<2 else 0,fill=(60,60,62,255)),w*(.02+.25*i),h*(.18 if i<2 else .34),w*(.20+.25*i),h*(.82 if i<2 else .66))
put('tyre',c)
A=A.resize((W,H),Image.LANCZOS);A.save('assets/city/porsche_atlas.webp',quality=90,method=6);A.convert('RGBA').save('shots/car/atlas.png');print(os.path.getsize('assets/city/porsche_atlas.webp'))
