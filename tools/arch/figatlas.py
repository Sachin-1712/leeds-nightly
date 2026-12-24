# Fabric detail atlas for the shop figures: Rocketbox body textures (MIT) reduced to tintable grey, local mean = 0.5 linear
import bpy,numpy as np,os
N=1024;A=np.full((2*N,3*N),.5,np.float32)
def box(a,r):
    for ax in(0,1):
        p=np.pad(a,[(r+1,r) if k==ax else (0,0) for k in(0,1)]);c=np.cumsum(p,axis=ax,dtype=np.float64);a=(np.take(c,range(2*r+1,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-2*r-1),ax)).astype(np.float32)
    return a
for k,f in enumerate(['f007','f009','f017','m004','m013','m007']):
    im=bpy.data.images.load(os.path.abspath('shots/life/%s_body_color.tga'%f));W,H=im.size;p=np.empty(W*H*4,np.float32);im.pixels.foreach_get(p);p=p.reshape(H,W,4)[:,:,:3]
    p=np.where(p<.04045,p/12.92,((p+.055)/1.055)**2.4);q=W//N;p=p.reshape(N,q,N,q,3).mean((1,3));L=p@np.array([.3,.55,.15],np.float32);m=(L>.0012).astype(np.float32);s=L*m;w=m
    for r in(30,30):s,w=box(s,r)/(2*r+1)**2,box(w,r)/(2*r+1)**2
    d=np.where(m>0,L/np.maximum(s/np.maximum(w,1e-3),.002),1);d=np.clip(1+(d-1)*.9,.12,1.9)*.5;d[-10:,:10]=.5
    y=1-k//3;A[y*N:(y+1)*N,(k%3)*N:(k%3+1)*N]=d
S=np.where(A<.0031308,A*12.92,1.055*A**(1/2.4)-.055);o=np.ones((2*N,3*N,4),np.float32);o[:,:,:3]=S[:,:,None]
im=bpy.data.images.new('a',3*N,2*N);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(o.ravel());s=bpy.context.scene;s.view_settings.view_transform='Standard';im.filepath_raw=os.path.abspath('assets/tex/arch-fig.webp');im.file_format='WEBP';im.save(quality=78)
