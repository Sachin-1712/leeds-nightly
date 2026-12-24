import json,sys,math,struct,array
D0=sys.argv[1]
def osgb(lat,lon):
    a,b=6378137.0,6356752.3141; e2=1-b*b/a/a; p,l=math.radians(lat),math.radians(lon)
    n=a/math.sqrt(1-e2*math.sin(p)**2); x=n*math.cos(p)*math.cos(l);y=n*math.cos(p)*math.sin(l);z=(1-e2)*n*math.sin(p)
    tx,ty,tz=-446.448,125.157,-542.060; s=1+20.4894e-6; rx,ry,rz=[math.radians(v/3600) for v in(-0.1502,-0.2470,-0.8421)]
    x,y,z=tx+x*s-y*rz+z*ry, ty+x*rz+y*s-z*rx, tz-x*ry+y*rx+z*s
    a,b=6377563.396,6356256.909; e2=1-b*b/a/a; q=math.hypot(x,y); p=math.atan2(z,q*(1-e2))
    for _ in range(8): n=a/math.sqrt(1-e2*math.sin(p)**2); p=math.atan2(z+e2*n*math.sin(p),q)
    l=math.atan2(y,x); F=0.9996012717; p0,l0=math.radians(49),math.radians(-2); nn=(a-b)/(a+b)
    v=a*F/math.sqrt(1-e2*math.sin(p)**2); r=a*F*(1-e2)/(1-e2*math.sin(p)**2)**1.5; h2=v/r-1
    M=b*F*((1+nn+1.25*nn**2+1.25*nn**3)*(p-p0)-(3*nn+3*nn**2+21/8*nn**3)*math.sin(p-p0)*math.cos(p+p0)+(15/8*(nn**2+nn**3))*math.sin(2*(p-p0))*math.cos(2*(p+p0))-35/24*nn**3*math.sin(3*(p-p0))*math.cos(3*(p+p0)))
    c,s_,t=math.cos(p),math.sin(p),math.tan(p); d=l-l0
    N=M-100000+v/2*s_*c*d**2+v/24*s_*c**3*(5-t*t+9*h2)*d**4
    E=400000+v*c*d+v/6*c**3*(v/r-t*t)*d**3
    return E,N
OE,ON=430300,433620
