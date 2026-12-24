import re,sys
src=open(sys.argv[1]+'/headrow.py').read().split('out=dict(')[0];exec(src)
g=lambda x,n:round(dtm(x,n)-42.8,2)
print('brig',[(n,g(-40,n),round(.0415*(n-62),2)) for n in(0,20,62,80,100,110,118,124)])
import math
def head(x): return 124.4-(x+33.8)*(.1711) if x>-33.8 else 124.4-(x+33.8)*.176
for x in range(-240,121,10):
    n=head(x); print(x,round(n,1),'cross',[g(x,n+d) for d in(-16,-12,-9,-6,-3,0,3,6,9,12,16)])
print('NB',[(x,n,g(x,n)) for x,n in((-31,131),(-29.6,140),(-25,156),(-19,177),(-16,185),(-8,196))])
print('Har',[(x,n,g(x,n)) for x,n in((18,188),(47,181),(74,172),(103,170),(118,169))])
print('Vic',[(x,n,g(x,n)) for x,n in((112,99),(110,108),(113,144),(118,169),(121,147),(118,113))])
