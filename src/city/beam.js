// Headlight and brake-light glow of the driven car, added to every lit surface by lightmap.js. Written by the driving module.
import {Vector3} from 'three';
export const beamUniforms={cbPos:{value:[new Vector3(),new Vector3()]},cbDir:{value:[new Vector3(),new Vector3()]},cbOn:{value:new Vector3()}};
export const beamGLSL=`
uniform vec3 cbPos[2],cbDir[2],cbOn;
vec3 carBeam(vec3 worldPos, vec3 normal){
 vec3 light=vec3(0.);
 if(cbOn.x+cbOn.y<=0.)return light;
 for(int i=0;i<2;i++){
  vec3 D=cbDir[i],V=worldPos-cbPos[i],X=normalize(cross(vec3(0.,1.,0.),D));
  float z=dot(V,D),x=dot(V,X),y=dot(V,cross(D,X));
  float w=.48+max(0.,z)*.37;
  float edge=.035*clamp(x,0.,2.);
  float cut=1.-smoothstep(edge-.12,edge+.08+.008*max(z,0.),y);
  float beam=smoothstep(0.,.65,z)*cut*exp(-x*x/(w*w)-y*y/(.52+.016*z*z));
  float lambert=max(.09,-dot(normal,V)/max(.1,length(V)));
  light+=cbOn.x*vec3(.93,.97,1.)*beam*(.30+.34*lambert)*(5.+6.*smoothstep(2.,7.,z))/(1.+.022*z*z);
  vec3 tail=V+D*4.28;
  light+=cbOn.y*vec3(.73,.017,.004)*smoothstep(4.,5.,-z)/(1.+2.*dot(tail,tail));
 }
 return light;
}`;
