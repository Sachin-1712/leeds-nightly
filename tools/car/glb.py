# collects triangles per (node, material) and writes a plain GLB; gltfpack compresses it afterwards
import json,struct
import numpy as np
class Out:
    def __init__(s):s.m={};s.nodes={}
    def node(s,name,t=(0,0,0),parent=None,q=None):s.nodes[name]=(t,parent,q)
    def add(s,node,mat,P,N,I,uv=None,mirror=False):
        P=np.asarray(P,float).reshape(-1,3);N=np.asarray(N,float).reshape(-1,3);I=np.asarray(I,int).reshape(-1,3)
        if not len(I):return
        uv=np.zeros((len(P),2)) if uv is None else np.asarray(uv,float).reshape(-1,2)
        s.m.setdefault((node,mat),[]).append((P,N,I,uv))
        if mirror:k=np.array([-1,1,1]);s.m[node,mat].append((P*k,N*k,I[:,::-1],uv))
    def tris(s):return {k:sum(len(a[2]) for a in v) for k,v in s.m.items()}
    def save(s,path,uvmats=()):
        J={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'accessors':[],'bufferViews':[],'buffers':[]};B=bytearray();mats={}
        def acc(a,ty,ct,tgt,mm=False):
            while len(B)%4:B.append(0)
            b=a.tobytes();J['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(b),'target':tgt});B.extend(b)
            d={'bufferView':len(J['bufferViews'])-1,'componentType':ct,'count':len(a) if a.ndim>1 else a.size,'type':ty}
            if mm:d['min']=[float(x) for x in a.min(0)];d['max']=[float(x) for x in a.max(0)]
            J['accessors'].append(d);return len(J['accessors'])-1
        names=list(s.nodes);
        for n in {k[0] for k in s.m}:
            if n not in names:names.append(n);s.nodes[n]=((0,0,0),None,None)
        for n in names:
            t,p,q=s.nodes[n];d={'name':n,'translation':[float(x) for x in t]}
            if q:d['rotation']=[float(x) for x in q]
            pr=[]
            for (nn,mt),L in s.m.items():
                if nn!=n:continue
                if mt not in mats:mats[mt]=len(mats);J['materials'].append({'name':mt,'doubleSided':False})
                P=np.concatenate([a[0] for a in L]);N=np.concatenate([a[1] for a in L]);U=np.concatenate([a[3] for a in L]);o=0;I=[]
                for a in L:I.append(a[2]+o);o+=len(a[0])
                I=np.concatenate(I);ln=np.linalg.norm(N,axis=1,keepdims=True);N=np.where(ln>1e-9,N/np.maximum(ln,1e-9),[0,1,0])
                at={'POSITION':acc(P.astype('<f4'),'VEC3',5126,34962,True),'NORMAL':acc(N.astype('<f4'),'VEC3',5126,34962)}
                if mt in uvmats:at['TEXCOORD_0']=acc(U.astype('<f4'),'VEC2',5126,34962)
                pr.append({'attributes':at,'indices':acc(I.astype('<u4').reshape(-1),'SCALAR',5125,34963),'material':mats[mt]})
            if pr:J['meshes'].append({'name':n,'primitives':pr});d['mesh']=len(J['meshes'])-1
            J['nodes'].append(d)
        for i,n in enumerate(names):
            p=s.nodes[n][1]
            if p:J['nodes'][names.index(p)].setdefault('children',[]).append(i)
            else:J['scenes'][0]['nodes'].append(i)
        while len(B)%4:B.append(0)
        J['buffers']=[{'byteLength':len(B)}];j=json.dumps(J).encode();j+=b' '*(-len(j)%4)
        open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B))
