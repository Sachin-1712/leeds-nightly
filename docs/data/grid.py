# ground heights on a 3 m grid, smoothed -> assets/city/ground.json (centimetres above the page's zero)
import sys,json,math
src=open(sys.argv[1]+'/headrow.py').read().split('out=dict(')[0];exec(src)
X0g,N0g,S,W,H=-264,72,3,140,66
raw=[[sum(dtm(X0g+i*S+a,N0g+j*S+b) for a in(-1,0,1) for b in(-1,0,1))/9-42.8+1.9 for i in range(W)] for j in range(H)]
k=[math.exp(-d*d/2/1.1**2) for d in range(-3,4)];s=sum(k);k=[c/s for c in k]
cl=lambda v,m:min(m-1,max(0,v))
t=[[sum(k[d+3]*raw[j][cl(i+d,W)] for d in range(-3,4)) for i in range(W)] for j in range(H)]
g=[[round(100*sum(k[d+3]*t[cl(j+d,H)][i] for d in range(-3,4))) for i in range(W)] for j in range(H)]
json.dump(dict(x0=X0g,n0=N0g,s=S,w=W,h=H,y=[c for r in g for c in r]),open(sys.argv[2],'w'),separators=(',',':'))
