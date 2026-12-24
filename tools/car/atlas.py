# places in the texture atlas (u0,v0,u1,v1; v down). The picture itself is painted by atlas_paint.py
W,H=1024,1024
def r(x,y,w,h):return(x/W,y/H,(x+w)/W,(y+h)/H)
R={'plate_f':(0,0,1024,218),'plate_r':(0,220,1024,218),'script':(0,440,1024,108),'porsche':(0,550,1024,62),'gts':(0,614,300,68),'shield':(304,614,120,150),'tyre':(0,770,1024,64),'cal':(430,614,300,60),'gtsw':(740,614,284,68)}
UV={k:r(*v) for k,v in R.items()}
