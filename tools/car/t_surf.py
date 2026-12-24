import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import surf,glb,time
t=time.time();s=surf.build();o=glb.Out();o.add('body','paint',s.P,s.N,s.T);o.save('shots/car/surf.glb');print('t',round(time.time()-t,1))
for n,p in [('side z=1.2',s.side(1.2,.5)),('top',s.top(0,-.2)),('front',s.front(0,.43)),('rear',s.rear(0,.66))]:print(n,p)
