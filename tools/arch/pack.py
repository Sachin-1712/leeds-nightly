# Packs scanned CC0 sources into assets/tex/arch-*.webp. usage: python tools/arch/pack.py <download dir> [name ...]
import sys,os,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=sys.argv[1];ONLY=sys.argv[2:];OUT='assets/tex/arch-'
rng=np.random.default_rng(5)
def im(p,s,mode='RGB'):
    a=Image.open(D+'/'+p)
    if a.mode.startswith('I'):a=Image.fromarray((np.asarray(a).astype(float)/256).astype('uint8'))
    return a.convert(mode).resize((s,s) if isinstance(s,int) else s,Image.LANCZOS)
def save(n,a,q):
    if not isinstance(a,Image.Image):a=Image.fromarray(np.clip(a,0,255).astype('uint8'))
    a.save(OUT+n+'.webp',quality=q,method=6);print(n,a.size,os.path.getsize(OUT+n+'.webp')//1024,'KB')
def want(n):return not ONLY or n in ONLY
def ph(n,src,s,qc=80,qn=82):
    if not want(n):return
    save(n+'_d',im(f'ph/{src}_Diffuse.jpg',s),qc);save(n+'_n',im(f'ph/{src}_nor_gl.jpg',s),qn)
    r=np.asarray(im(f'ph/{src}_Rough.jpg',s//2,'L'));ao=np.asarray(im(f'ph/{src}_AO.jpg',s//2,'L')) if os.path.exists(f'{D}/ph/{src}_AO.jpg') else r*0+255
    save(n+'_r',np.dstack([ao,r,r*0]),78)
ph('brick','red_brick',2048,76,74);ph('brickv','brick_wall_006',2048,72,70);ph('brickp','red_brick_03',1024);ph('ashlar','sandstone_blocks_08',1024,90,92);ph('render','painted_plaster_wall',1024)
ph('granite','granite_tile_03',1024,78,75);ph('slate','roof_slates_03',1024);ph('floor','laminate_floor_02',1024,72,70)
def nrm(h,k):
    gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0)
    n=np.dstack([-gx*k,gy*k,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return n*127.5+127.5
def blur(h,r):
    fy=np.fft.fftfreq(h.shape[0])[:,None];fx=np.fft.rfftfreq(h.shape[1])[None];return np.fft.irfft2(np.fft.rfft2(h)*np.exp(-2*(np.pi*r)**2*(fx*fx+fy*fy)),s=h.shape)
def cav(h,k,rs=(3,9,24)):
    o=np.ones_like(h)
    for r in rs:o-=np.clip((blur(h,r)-h)*k,0,.45)
    return np.clip(o,.12,1)
def noise(w,h,f,o=5):
    a=np.zeros((h,w));s=1;t=0
    for i in range(o):
        g=rng.random((max(1,f*h//w),f));y=np.arange(h)*g.shape[0]/h;x=np.arange(w)*f/w;yi=y.astype(int);xi=x.astype(int);fy=(y-yi)[:,None];fx=(x-xi)[None];fy=fy*fy*(3-2*fy);fx=fx*fx*(3-2*fx);H,W=g.shape
        A=g[yi%H][:,xi%W];B=g[yi%H][:,(xi+1)%W];C=g[(yi+1)%H][:,xi%W];E=g[(yi+1)%H][:,(xi+1)%W];a+=s*((A*(1-fx)+B*fx)*(1-fy)+(C*(1-fx)+E*fx)*fy);t+=s;s*=.55;f*=2
    return a/t
if want('wood'): # neutral painted-timber detail: brush texture, crazing, chips (blue = chip mask)
    P='PaintedWood005_1K-JPG/PaintedWood005_1K-JPG_';c=np.asarray(im(P+'Color.jpg',1024)).astype(float);l=c.mean(2);chip=np.clip((c[...,0]-c[...,2]-8)/26,0,1);l=1+(np.clip(l/blur(l,40),.3,1.8)-1)*.2;save('wood_d',np.dstack([np.clip(l*150,0,255)]*3),76);save('wood_n',im(P+'NormalGL.jpg',1024),76)
    r=np.asarray(im(P+'Roughness.jpg',1024,'L')).astype(float);save('wood_r',np.dstack([r*0+255,np.clip((r-r.mean())*.5+110,0,255),chip*255]),76)
if want('metal'):
    P='PaintedMetal004_1K-JPG/PaintedMetal004_1K-JPG_';r=np.asarray(im(P+'Roughness.jpg',1024,'L')).astype(float);m=np.asarray(im(P+'Metalness.jpg',1024,'L')).astype(float);n=noise(1024,1024,8)
    save('metal_r',np.dstack([r*0+255,np.clip(60+r*.9+n*70,0,255),m]),76);save('metal_n',im(P+'NormalGL.jpg',512),76)
if want('fabric'):
    P='Fabric061_1K-JPG/Fabric061_1K-JPG_';save('fabric_n',im(P+'NormalGL.jpg',512),70)
if want('leak'): # R: long soot/rain streaks, G: second streak field, B: rising damp
    a=np.asarray(im('Leaking001_1K-PNG/Leaking001_1K-PNG_Opacity.png',(1024,512),'L'));b=np.asarray(im('Leaking003_1K-PNG/Leaking003_1K-PNG_Opacity.png',(1024,512),'L'));c=np.asarray(im('Leaking009_1K-PNG/Leaking009_1K-PNG_Opacity.png',(1024,512),'L'))
    save('leak',np.dstack([a,b,c]),80)
if want('flags'): # worn York stone flags for the arcade: 4.7 m x 6.27 m, courses run across the passage
    W,H=1536,2048;px=W/4.7;src=[np.asarray(im(f'ph/{n}_Diffuse.jpg',1024)).astype(float) for n in('painted_plaster_wall','large_sandstone_blocks_01','sandstone_blocks_08')];src=[s/s.mean((0,1)) for s in src]
    col=np.zeros((H,W,3));hgt=np.zeros((H,W));rough=np.zeros((H,W));y=0;n1=noise(W,H,10,6);n2=noise(W,H,60,4)
    warp=(noise(W,H,40,3)-.5)*7
    while y<H:
        h=min(H-y,int(rng.choice([.44,.52,.6,.68])*px));h=H-y if H-y-h<.3*px else h
        x=-int(rng.random()*.8*px)
        while x<W:
            w=int(rng.uniform(.62,1.35)*px);x0,x1=max(0,x),min(W,x+w)
            if x1-x0>4:
                yy,xx=np.mgrid[y:y+h,x0:x1];d=np.minimum(np.minimum(xx-x,x+w-xx),np.minimum(yy-y,y+h-yy)).astype(float)+warp[y:y+h,x0:x1]*.5
                k=[s[np.ix_((np.arange(h)+rng.integers(700))%1024,(np.arange(x1-x0)+rng.integers(700))%1024)] for s in src]
                tone=np.array(rng.choice([[.40,.36,.29],[.36,.33,.28],[.43,.38,.29],[.33,.31,.28],[.38,.33,.26],[.44,.41,.35]],axis=0))*rng.uniform(.82,1.1)
                t=k[0]*(.72+.28*k[1])*(.7+.3*k[2])*tone;t=t*(1-.35*np.clip(n1[y:y+h,x0:x1]*2.6-1.3,0,1))[...,None]
                e=np.clip(d/7,0,1);t*=(.35+.65*e)[...,None]*(1-.18*np.exp(-d/30))[...,None]
                j=d<2.6;t[j]=np.array([.13,.115,.09])*(.7+.6*n2[y:y+h,x0:x1][j])[:,None]
                worn=np.clip((np.clip(d,0,14)/14)**.5,0,1);wearmid=.12*np.sin(np.pi*(xx/W))
                hgt[y:y+h,x0:x1]=worn*.8+rng.uniform(-.09,.09)+k[1].mean(2)*.05+n1[y:y+h,x0:x1]*.32+(xx-x-w/2)/w*rng.uniform(-.14,.14)-j*.25
                rough[y:y+h,x0:x1]=.62-wearmid*1.3+n1[y:y+h,x0:x1]*.25-.1+j*.25;col[y:y+h,x0:x1]=t
            x+=w
        y+=h
    for _ in range(420): # gum and drips
        cx,cy,r=rng.integers(W),rng.integers(H),rng.uniform(2,6.5);Y,X=np.ogrid[max(0,cy-9):min(H,cy+9),max(0,cx-9):min(W,cx+9)];q=((X-cx)**2+((Y-cy)*rng.uniform(.8,1.3))**2)<r*r;col[max(0,cy-9):cy+9,max(0,cx-9):cx+9][q]*=rng.choice([.55,.6,1.25])
    srgb=np.clip(col,0,1)**(1/2.2)*255;save('flags_d',srgb,78);save('flags_n',nrm(blur(hgt,1.2),9),78);save('flags_r',np.asarray(Image.fromarray(np.clip(np.dstack([cav(hgt,.7,(4,12))*255,rough*255,rough*0]),0,255).astype('uint8')).resize((768,1024))),76)
if want('orn'): # carved panels as height fields: rows = scrolling acanthus frieze, dog-tooth & bead band, spandrel foliage
    W,H=2048,512
    def fld():return np.zeros((H,W))
    Y,X=np.mgrid[0:H,0:W].astype(float)
    def dome(h,x,y,rx,ry,a,z,p=.5,vein=0):
        r=int(max(rx,ry)*1.05)+2;x0,x1,y0,y1=int(max(0,x-r)),int(min(W,x+r)),int(max(0,y-r)),int(min(H,y+r))
        if x1<=x0 or y1<=y0:return
        u=X[y0:y1,x0:x1]-x;v=Y[y0:y1,x0:x1]-y;c,s=math.cos(a),math.sin(a);p1=(u*c+v*s)/rx;p2=(-u*s+v*c)/ry;q=1-p1*p1-p2*p2;t=np.where(q>0,z*np.clip(q,0,1)**p,0)
        if vein:t=t*(1-vein*np.exp(-(p2*7)**2))
        h[y0:y1,x0:x1]=np.maximum(h[y0:y1,x0:x1],t)
    def leaf(h,x,y,L,a,z,side=1): # one lobed acanthus leaf curling away from its stem
        for i,(f,l,b) in enumerate([(.95,.52,0),(.62,.44,.75),(.62,.44,-.75),(.3,.36,1.05),(.3,.36,-1.05)]):
            cx=x+math.cos(a)*L*f*.75;cy=y+math.sin(a)*L*f*.75;q=a+b;dome(h,cx+math.cos(q)*L*l*.4,cy+math.sin(q)*L*l*.4,L*l*.62,L*l*.27,q,z*(1-.12*abs(b)),.6,.35)
        dome(h,x+math.cos(a)*L*.45,y+math.sin(a)*L*.45,L*.6,L*.1,a,z*.9,.5)
    def spiral(h,x,y,r,d,t0,z,turn=8.2):
        n=150
        for i in range(n+1):
            t=i/n;a=t0+d*t*turn;q=r*(1-t)**.85;w=r*(.13-.055*t);dome(h,x+q*math.cos(a),y+q*math.sin(a),w,w,0,z*(.75+.25*t),.5)
        for i in range(9):
            t=(i+.3)/13;a=t0+d*t*turn;q=r*(1-t)**.85;leaf(h,x+q*math.cos(a),y+q*math.sin(a),r*(.62-.3*t),a+d*(.55),z*.85);
            if i%2==0:leaf(h,x+q*math.cos(a),y+q*math.sin(a),r*(.34-.12*t),a+math.pi+d*.5,z*.7)
        for k in range(6):a=k*math.pi/3;dome(h,x+r*.13*math.cos(a),y+r*.13*math.sin(a),r*.12,r*.08,a,z*1.05,.5,.3)
        dome(h,x,y,r*.09,r*.09,0,z*1.2)
    A=fld()
    for s in(-1,1):
        spiral(A,1024+s*300,262,150,s,math.pi/2,1);spiral(A,1024+s*640,250,140,-s,-math.pi/2,1);spiral(A,1024+s*915,268,86,s,math.pi/2,.9)
    for k in range(-3,4):leaf(A,1024,430,330-abs(k)*42,-math.pi/2+k*.42,1.05)
    for k in range(5):dome(A,1024,150+k*46,34-k*2,26,0,1.25)
    base=noise(W,H,14,6);A+=(base-.5)*.10
    B=fld() # dog-tooth over bead and small leaf, tiles in x
    for i in range(16):
        x=64+i*128
        for k in range(4):a=k*math.pi/2+math.pi/4;leaf(B,x,150,92,a,1)
        dome(B,x,150,22,22,0,1.2)
        for q in(-32,32):dome(B,x+q,330,24,30,0,.9)
        for k in(-.5,0,.5):leaf(B,x,505,92,-math.pi/2+k,.9)
    B+=(noise(W,H,14,6)-.5)*.10
    for n,h in(('orna',A),('ornb',B)):
        h=blur(h,1.6);save(n+'_n',nrm(h,26 if n=='orna' else 24),80);c=cav(h,1.0,(4,12,30));lit=np.clip(.62+.5*np.clip(h,0,1),0,1);n3=noise(W,H,30,5)
        save(n+'_r',np.asarray(Image.fromarray(np.clip(np.dstack([c*255,190+n3*60,np.clip(h,0,1)*255]),0,255).astype('uint8')).resize((1024,256))),80)
