# sh tools/car/b.sh tools/car/build.py [-- quick] ; then node tools/car/pack.mjs shots/car/raw.json assets/city/porsche.glb
import sys,os,time,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import surf,glb,kit,body,parts,wheels,bake
try:import interior
except ImportError:interior=None
t0=time.time();S=surf.build();o=glb.Out();k=kit.Kit(S,o)
for n in('body','wheel_f','wheel_r','calf','calr'):o.node(n)
C,L=body.body(k);parts.parts(k,C,L);wheels.wheels(k)
if interior:interior.interior(k,C,L)
HINGE=(.845,.55,.665)
for (n,m),Ls in list(o.m.items()):
    if n.startswith('door_l'):o.m[n,m]=[(P-np.array(HINGE),N,I,U) for P,N,I,U in Ls]
o.node('door_l',HINGE);o.node('door_l#',HINGE)
print({n:sum(v for (a,b),v in o.tris().items() if a==n) for n in {a for a,_ in o.tris()}},'built',round(time.time()-t0,1))
q={};[q.__setitem__(b,q.get(b,0)+v*(4 if a[:5]=='wheel' else 2 if a[:3] in('cal','doo') else 1)) for (a,b),v in o.tris().items()];print(sorted(q.items(),key=lambda t:-t[1])[:16])
G=bake.bake(o,quick='quick' in sys.argv);B=bytearray();J={'nodes':{n:list(map(float,t[0])) for n,t in o.nodes.items()},'meshes':[]}
# right-hand door and calipers: mirror images, except for the lettering and the side the repeater lamp belongs to
for n in('door_l','calf','calr'):
    R=n[:-1]+'r' if n=='door_l' else n+'_r'
    for (node,fin),Ls in list(G.items()):
        if node==n:
            for P,N,I,U,C_,mat in Ls:
                if mat.endswith('t') and mat in('whitet','seamt'):continue
                U2=np.stack([U[:,0],np.full(len(U),7/16)],1) if mat=='ind_l' else U;G.setdefault((R,fin),[]).append((P*[-1,1,1],N*[-1,1,1],I[:,::-1],U2,C_,mat))
        elif node==n+'#':
            for P,N,I,U,C_,mat in Ls:G.setdefault((R,fin),[]).append((P*[-1,1,1],N*[-1,1,1],I[:,::-1],U,C_,mat))
    for key in[q for q in G if q[0]==n+'#']:del G[key]
o.node('door_r',(-HINGE[0],HINGE[1],HINGE[2]));J['nodes']['door_r']=[-HINGE[0],HINGE[1],HINGE[2]]
def put(a):
    while len(B)%4:B.append(0)
    q=len(B);B.extend(a.tobytes());return q
for (node,fin),Ls in G.items():
    P=np.concatenate([a[0] for a in Ls]);N=np.concatenate([a[1] for a in Ls]);U=np.concatenate([a[3] for a in Ls]);C_=np.concatenate([a[4] for a in Ls]);q=0;I=[]
    for a in Ls:I.append(a[2]+q);q+=len(a[0])
    I=np.concatenate(I);ln=np.linalg.norm(N,axis=1,keepdims=True);N=np.where(ln>1e-9,N/np.maximum(ln,1e-9),[0,1,0])
    J['meshes'].append(dict(node=node,mat=fin,nv=len(P),nt=len(I),P=put(P.astype('<f4')),N=put(N.astype('<f4')),U=put(U.astype('<f4')),C=put(C_.astype('<f4')),I=put(I.astype('<u4'))))
open('shots/car/raw.bin','wb').write(B);json.dump(J,open('shots/car/raw.json','w'));print('done',round(time.time()-t0,1),'s')
