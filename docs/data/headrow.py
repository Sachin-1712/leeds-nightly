# Survey of The Headrow in world metres (x east, n north). Run: python -I headrow.py <this folder>
import json,sys,math,struct,array,zlib
D0=sys.argv[1]
exec(open(D0+'/tif.py').read());exec(open(D0+'/geo0.py').read().replace('import json,sys,math,struct,array',''))
W1,H1,Ds=load(D0+'/dsm.tif','f');W2,H2,Dt=load(D0+'/dtm.tif','f');print(W1,H1,W2,H2)
X0,Y1=429880-OE,434080-ON
def smp(A,x,y):
    x-=X0;y=Y1-y;i=min(W1-2,max(0,int(x)));j=min(H1-2,max(0,int(y)));u=x-i;v=y-j
    return (A[j][i]*(1-u)+A[j][i+1]*u)*(1-v)+(A[j+1][i]*(1-u)+A[j+1][i+1]*u)*v
dtm=lambda x,y:smp(Dt,x,y);dsm=lambda x,y:smp(Ds,x+1,y-2)
els=json.load(open(D0+'/osm.json',encoding='utf-8'))['elements']
xy=lambda p:[round(c,1) for c in (lambda e:(e[0]-OE,e[1]-ON))(osgb(p['lat'],p['lon']))]
def inside(x,y,P):
    c=False;j=len(P)-1
    for i in range(len(P)):
        if (P[i][1]>y)!=(P[j][1]>y) and x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0]: c=not c
        j=i
    return c
out=dict(roads=[],buildings=[],shops=[])
for e in els:
    t=e.get('tags',{});g=e.get('geometry')
    if 'highway' in t and g:
        P=[xy(p) for p in g]
        if any(-200<p[0]<160 and 90<p[1]<230 for p in P): out['roads'].append(dict(n=t.get('name'),k=t['highway'],P=P,**{k:t[k] for k in('lanes','oneway','surface','width','maxspeed') if k in t}))
    if ('shop' in t or 'amenity' in t) and t.get('name'):
        p=xy(e) if 'lat' in e else (xy(g[0]) if g else None)
        if p and -200<p[0]<160 and 95<p[1]<210: out['shops'].append([t['name'],p,t.get('shop') or t.get('amenity'),t.get('addr:street')])
    if 'building' in t:
        if not g:
            o=[m['geometry'] for m in e.get('members',[]) if m.get('role')=='outer' and m.get('geometry')]
            if not o: continue
            g=max(o,key=len)
        P=[xy(p) for p in g][:-1];xs=[p[0] for p in P];ys=[p[1] for p in P]
        if max(xs)<-230 or min(xs)>180 or max(ys)<95 or min(ys)>260: continue
        h=sorted(dsm(x,y)-0 for x in range(int(min(xs)),int(max(xs))+1,2) for y in range(int(min(ys)),int(max(ys))+1,2) if inside(x,y,P))
        if len(h)<4: continue
        cx,cy=sum(xs)/len(xs),sum(ys)/len(ys)
        q=lambda f:round(h[int(len(h)*f)]-42.8,1)
        out['buildings'].append(dict(id=e['id'],n=t.get('name'),lv=t.get('building:levels'),P=P,g=round(dtm(cx,cy)-42.8,1),top=[q(.3),q(.7),q(.95)]))
json.dump(out,open(D0+'/headrow.json','w'))
for r in out['roads']: print('ROAD',r['n'],r['k'],r.get('lanes'),r.get('oneway'),r.get('surface'),r['P'][:9])
for b in out['buildings']: print('B',b['id'],b['n'],b['lv'],'x',min(p[0] for p in b['P']),max(p[0] for p in b['P']),'n',min(p[1] for p in b['P']),max(p[1] for p in b['P']),'g',b['g'],'top',b['top'])
for s in out['shops']: print('S',s)
