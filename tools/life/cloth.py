# Own work: paints height fields for the coats and knitwear. r,g = normal, b = shade. python tools/life/cloth.py
import numpy as np
from PIL import Image,ImageFilter
import os
N=1024;Y,X=np.mgrid[0:N,0:N];u=(X+.5)/N;v=1-(Y+.5)/N;rng=np.random.default_rng(5)
def noise(sx,sy,blur=1):
    a=rng.random((max(2,int(sy)),max(2,int(sx)))).astype('f4');return np.asarray(Image.fromarray(a).resize((N,N),Image.BICUBIC))
def fbm(sx,sy,o=4):return sum(noise(sx*2**k,sy*2**k)*.5**k for k in range(o))/sum(.5**k for k in range(o))-.5
torso=u<.745;a=(u-.005)/.73-.5;z=.38+(v-.01)/.98*1.27;x=a*1.12 # x metres round the body from the front centre
b=(1-(v-.02)/.96)/.95*1.05;sa=(u-.755)/.23-.5 # b along the arm, sa round it
ed=lambda d,w:np.exp(-(d/w)**2);st=lambda e,w:1/(1+np.exp(-np.clip(e/w,-40,40)))
def box(cx,cz,w,h,r=.004):return st(w/2-np.abs(x-cx),r*.5)*st(h/2-np.abs(z-cz),r*.5)
def disc(cx,cz,r):d=np.hypot(x-cx,z-cz);return st(r-d,.0012),d
H=[];S=[]
# 0 wool overcoat
h=.010*fbm(9,4)+.0050*fbm(26,7)+.0009*fbm(260,260,2);s=.90+.5*fbm(200,200,2)*.5+.18*fbm(7,5)
lap=np.clip((z-1.13)/.33,0,1);edge=.018+.075*lap;ov=st(x-.018,.0015)*st(1.14-z,.004)*np.exp(-np.clip(x-.018,0,9)/.05);h+=.0035*ov
for q in(-1,1):
    on=(z>1.13)&(z<1.47);d=q*x-edge;h+=np.where(on,.0042*st(-d,.0015)*st(q*x+.02,.004),0);notch=ed(z-1.36-.25*(q*x-.05),.0022)*(q*x>.02)*(q*x<edge+.0);h-=.004*notch;s-=.22*notch
    s-=np.where(on,.25*ed(d-.002,.0035),0)
s-=.30*ed(x-.021,.0035)*(z<1.14)
for zz in(1.08,.96,.84,.72):
    for xx in(-.045,.068):
        m,d=disc(xx,zz,.0125);h+=.0045*m-.002*ed(d-.0125,.002);s=s*(1-m)+m*(.42+.25*ed(d-.009,.002))
for q in(-1,1):
    p=box(q*.185,.86,.155,.05);h+=.0035*p;s-=.22*ed(z-.833,.004)*(np.abs(x-q*.185)<.08);h-=.0025*ed(x-q*.29,.002);h-=.002*ed(np.abs(x)-.4,.002)
bk=ed(np.abs(x)-.56,.0025);h-=.003*bk;s-=.22*bk
sl=.010*fbm(12,9)+.0050*noise(16,30)*np.exp(-((b-.55)/.13)**2);ss=.92+.2*fbm(40,40);cf=ed(b-.90,.006);sl-=.003*cf;ss-=.2*cf;sl-=.0025*ed(sa+.02,.012);sl+=.0008*fbm(260,260,2)
H.append(np.where(torso,h,sl));S.append(np.where(torso,s,ss))
# 1 quilted puffer: tubes with gathered stitching
def quilt(t,p):
    f=t/p-np.floor(t/p);r=np.sqrt(np.clip(1-(2*f-1)**2,0,1));return r**.8,np.minimum(f,1-f)*p
r,d=quilt(z+.004*fbm(20,3),.072);g=noise(150,26);h=.017*r*(1+.35*fbm(9,14))+.0050*g*np.exp(-(d/.014)**1.2)+.003*fbm(30,30);s=.78+.26*r+.10*fbm(9,20)
zp=ed(x,.013);h=h*(1-zp)+.012*zp;h+=.0025*ed(x,.0035)*(np.sin(z*1500)*.5+.5);s=s*(1-.55*ed(x,.006));fl=ed(np.abs(x)-.022,.003);h-=.006*fl;s-=.25*fl
for q in(-1,1):
    k=ed((x-q*.21)-.22*q*(z-.94),.003)*(np.abs(z-.94)<.075);h-=.007*k;s-=.4*k
r2,d2=quilt(b*.58,.068);sl=.014*r2*(1+.3*fbm(10,14))+.0045*noise(110,40)*np.exp(-(d2/.013)**1.2);ss=.78+.26*r2
H.append(np.where(torso,h,sl));S.append(np.where(torso,s,ss))
# 2 parka: storm flap, bellows pockets, waist cord
h=.010*fbm(10,6)+.006*fbm(26,20)+.0008*fbm(200,200,2);s=.92+.16*fbm(8,6)+.2*fbm(180,180,2)
fp=st(.034-np.abs(x-.008),.0012);h+=.0045*fp;s-=.26*(ed(x-.044,.003)+ed(x+.028,.003))
for zz in np.arange(.70,1.46,.105):
    m,d=disc(.030,zz,.0075);h+=.003*m;s=s*(1-m)+m*(.7+.5*ed(d,.003))
for q in(-1,1):
    for cx,cz,w,hh in((.175,.83,.165,.19),(.13,1.235,.125,.13)):
        p=box(q*cx,cz,w,hh);f=box(q*cx,cz+hh/2-.028,w+.012,.062);h+=.0065*p+.004*f;s-=.24*ed(z-(cz+hh/2-.061),.0045)*(np.abs(x-q*cx)<w/2);s-=.16*(ed(np.abs(x-q*cx)-w/2,.004)*(np.abs(z-cz)<hh/2)+ed(z-(cz-hh/2),.004)*(np.abs(x-q*cx)<w/2));m,d=disc(q*cx,cz+hh/2-.046,.0065);h+=.0025*m;s=s*(1-m)+m*.65
w=ed(z-1.0,.010);h-=.007*w;h+=.0055*noise(130,60)*ed(z-1.0,.034);s-=.14*w;yk=ed(z-1.36,.002)*(np.abs(x)>.3);h-=.003*yk;s-=.2*yk
sl=.012*fbm(12,10)+.007*noise(14,26)*np.exp(-((b-.55)/.15)**2);ss=.92+.2*fbm(30,30);cf=st(b-.93,.003);sl+=.003*cf;ss-=.2*ed(b-.925,.006);sl-=.0025*ed(sa,.012)
H.append(np.where(torso,h,sl));S.append(np.where(torso,s,ss))
def save(h,s,f,mx,mz,k=1.):
    gx=np.gradient(h,axis=1)/mx*k;gz=-np.gradient(h,axis=0)/mz*k;l=np.sqrt(gx*gx+gz*gz+1);im=np.dstack([(-gx/l*.5+.5),(-gz/l*.5+.5),np.clip(s*.8,0,1)])
    Image.fromarray((im*255).round().astype('uint8')).save(f,quality=88,method=6);print(f,os.path.getsize(f)//1024,'KB')
for i in range(3):save(H[i],S[i],f'assets/life/coat{i}.webp',1.12/(.73*N),1.27/(.98*N),.8)
# knit: a 24-stitch wide, 24-row tile of interlocking V stitches
N0=N;N=512;q=24;Y,X=np.mgrid[0:N,0:N];p=X/N*q;r=Y/N*q;fx=p-np.floor(p);sd=np.abs(fx-.5)*2;fy=(r+.55*sd)%1;h=np.sqrt(np.clip(1-(2*fy-1)**2,0,1))*np.sqrt(np.clip(1-(2*((sd*1)%1)-1)**2,0,1));rib=.5+.5*np.cos(X/N*2*np.pi*6)
sh=.58+.42*h;save(h*.0035+rib*.004,sh*(.8+.2*rib),'assets/life/knit.webp',.24/N,.24/N,1.1)
