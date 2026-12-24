import sys,struct,zlib,array
def load(p,tc):
    b=open(p,'rb').read(); e='<' if b[:2]==b'II' else '>'
    o=struct.unpack(e+'I',b[4:8])[0]; n=struct.unpack(e+'H',b[o:o+2])[0]; t={}
    for i in range(n):
        g,ty,c,_=struct.unpack(e+'HHI4s',b[o+2+12*i:o+14+12*i]); f={3:'H',4:'I'}.get(ty)
        if not f: continue
        z=struct.calcsize(e+f)*c; q=o+10+12*i
        if z>4: q=struct.unpack(e+'I',b[q:q+4])[0]
        t[g]=struct.unpack(e+f*c,b[q:q+z])
    W,H=t[256][0],t[257][0]; assert t.get(259,(1,))[0]==1,"compressed"
    tw,th=t[322][0],t[323][0]; rows=[array.array(tc) for _ in range(H)]; k=0
    for y in range(0,H,th):
        for x in range(0,W,tw):
            a=array.array(tc); a.frombytes(b[t[324][k]:t[324][k]+t[325][k]]); k+=1
            if (e=='<')!=(sys.byteorder=='little'): a.byteswap()
            for r in range(min(th,H-y)): rows[y+r].extend(a[r*tw:r*tw+min(tw,W-x)])
    return W,H,rows

