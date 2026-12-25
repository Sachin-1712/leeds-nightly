// The one noise texture every surface shader uses (uNz), also readable from script. r = four octaves, g = the coarsest, b = the finest
let made=null;
export const noiseData=()=>{if(made)return made;const N=512,C=16,d=new Uint8Array(N*N*4);let s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647},oct=c=>{const g=Float32Array.from({length:c*c},r),o=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x*c/N,v=y*c/N,i=u|0,j=v|0;let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const I=(i+1)%c,J=(j+1)%c;o[y*N+x]=(g[j*c+i]*(1-a)+g[j*c+I]*a)*(1-b)+(g[J*c+i]*(1-a)+g[J*c+I]*a)*b}return o},O=[1,2,4,8].map(k=>oct(C*k));for(let i=0;i<N*N;i++){d[i*4]=255*(O[0][i]*.5+O[1][i]*.27+O[2][i]*.15+O[3][i]*.08);d[i*4+1]=255*O[0][i];d[i*4+2]=255*O[3][i];d[i*4+3]=255}return made=d};
// the same numbers as `fbm(p)` in the shaders at full detail: repeats every 16 units, 32 texels per unit
export const fbm=(x,y)=>{const d=noiseData(),u=x*32-.5,v=y*32-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,A=i&511,B=i+1&511,C=(j&511)*512,D=(j+1&511)*512;
 return((d[(C+A)*4]*(1-a)+d[(C+B)*4]*a)*(1-b)+(d[(D+A)*4]*(1-a)+d[(D+B)*4]*a)*b)/255};
