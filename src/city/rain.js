// Drizzle that travels with the camera, for districts without a roof map. OWNER: lead
import * as T from 'three';
export function cityRain(U,low){const N=low?2600:11000,B=30,d=new Float32Array(N*4);let s=91;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<N*4;i++)d[i]=r();
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));g.instanceCount=N;g.setAttribute('drop',new T.InstancedBufferAttribute(d,4));
 const m=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:U.uTime,lights:U.uNear,wind:{value:new T.Vector3()}},vertexShader:`attribute vec4 drop;uniform float time;uniform vec4 lights[12];uniform vec3 wind;varying vec2 st;varying vec3 tint;
 void main(){st=uv*2.-1.;float fall=8.+3.*drop.w;vec3 B=vec3(${B.toFixed(1)},14.,${B.toFixed(1)}),q=drop.xyz*B-vec3(.6,fall,0.)*time;vec3 p=cameraPosition+mod(q-cameraPosition,B)-B*.5;float d=distance(p,cameraPosition);
  tint=vec3(.27,.34,.43);for(int i=0;i<12;i++){vec3 a=p-lights[i].xyz;tint+=vec3(1.,.8,.55)*lights[i].w*.32/(1.+dot(a,a));}tint*=smoothstep(.5,2.6,d)*(1.-smoothstep(7.,15.,d))*(.027+.09*drop.w);
  vec4 e=viewMatrix*vec4(p,1.);vec3 v=mat3(viewMatrix)*(vec3(-.6,-fall,0.)-wind);e.xyz+=v*.0085*st.y;e.x+=st.x*max(.002,d*.0011);gl_Position=projectionMatrix*e;}`,
  fragmentShader:'varying vec2 st;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.-smoothstep(.08,1.,dot(st,st)));}'});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=20;o.name='cityrain';o.layers.set(1);o.matrixAutoUpdate=false;return o}
