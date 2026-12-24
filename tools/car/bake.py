# merge into final materials, bake ambient occlusion per vertex, write the raw GLB
import math,random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mats import *
OPEN={'glass','glass_t','lens'}
def merged(o):
    G={}
    for (node,mat),Ls in o.m.items():
        P=np.concatenate([a[0] for a in Ls]);N=np.concatenate([a[1] for a in Ls]);U=np.concatenate([a[3] for a in Ls]);q=0;I=[]
        for a in Ls:I.append(a[2]+q);q+=len(a[0])
        I=np.concatenate(I);C=np.ones((len(P),4));fin=mat
        if mat in M:
            fin,h,ro,me=M[mat];rgb=np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255]);C[:,:3]=rgb;U=np.tile([ro,me],(len(P),1))
        elif mat in LI:fin='lights';U=np.stack([U[:,0],np.full(len(P),LI[mat]/16)],1)
        elif mat in ATLAS:fin='atlas'
        G.setdefault((node,fin),[]).append((P,N,I,U,C,mat))
    return G
def place(node,o):
    t=o.nodes.get(node,((0,0,0),None,None));return np.array(t[0],float)
def bake(o,rays=26,far=.55,quick=False):
    G=merged(o);V=[];T=[];b=0;inst=[]
    POS={'wheel_f':[(.7935,.340,1.225)],'wheel_r':[(.7785,.361,-1.225)],'calf':[(.7935,.340,1.225)],'calr':[(.7785,.361,-1.225)]}
    for (node,fin),Ls in G.items():
        if fin in OPEN:continue
        for P,N,I,U,C,mat in Ls:
            sets=[P+np.array(p) for p in POS[node.strip('#')]] if node.strip('#') in POS else [P+place(node,o)]
            if node.startswith('door_l'):sets.append(P*[-1,1,1])
            for q in sets:
                if len(I):V.append(q);T.append(I+b);b+=len(q)
    V=np.concatenate(V);T=np.concatenate(T);bv=BVHTree.FromPolygons([tuple(p) for p in V],[tuple(int(x) for x in t) for t in T]) if not quick else None
    random.seed(4);D=[]
    for i in range(rays):
        z=1-(i+.5)/rays*.96;a=i*2.399963;r=math.sqrt(1-z*z);D.append((r*math.cos(a),r*math.sin(a),z))
    wt=np.array([d[2] for d in D]);n=0
    for (node,fin),Ls in G.items():
        for P,N,I,U,C,mat in Ls:
            if quick or mat in LI or fin in OPEN or fin=='screen':continue
            off=np.array(POS[node.strip('#')][0]) if node.strip('#') in POS else place(node,o);cache={}
            for i in range(len(P)):
                nn=Vector(N[i]);k=(round(P[i][0],3),round(P[i][1],3),round(P[i][2],3),round(nn.x,1),round(nn.y,1),round(nn.z,1))
                if k in cache:C[i,3]=cache[k];continue
                k2=(-k[0],k[1],k[2],-k[3],k[4],k[5])
                if node=='body' and k2 in cache:C[i,3]=cache[k2];continue
                t=nn.orthogonal().normalized();bt=nn.cross(t);p=Vector(P[i]+off)+nn*.0025;s=0
                for d,w in zip(D,wt):
                    h=bv.ray_cast(p,t*d[0]+bt*d[1]+nn*d[2],far)
                    if h[0] is None:s+=w
                    else:s+=w*min(1,h[3]/far)**1.2*.8
                C[i,3]=cache[k]=s/wt.sum();n+=1
    print('AO vertices',n);return G
