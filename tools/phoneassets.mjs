// Smaller copies of the pictures, props and baked light, for phones: assets/tex-m, life-m, bake-m, bake-city-m. The copies are kept in the project, so that
// a build needs nothing but node.   node tools/phoneassets.mjs [tex] [life] [bake]      (no word = all; run again after changing a source or the bake)
import fs from 'fs';import path from 'path';import zlib from 'zlib';import {execFileSync} from 'child_process';import ffmpeg from 'ffmpeg-static';
const A='assets/',on=k=>process.argv.length<3||process.argv.includes(k),mk=d=>{fs.rmSync(A+d,{recursive:true,force:true});fs.mkdirSync(A+d,{recursive:true})},kb=d=>(fs.readdirSync(A+d).reduce((s,f)=>s+fs.statSync(A+d+'/'+f).size,0)/1e6).toFixed(2)+' MB';
const pic=(from,to,vf,q)=>execFileSync(ffmpeg,['-v','error','-y','-i',from,'-vf',vf,'-c:v','libwebp','-compression_level','6','-quality',String(q),'-frames:v','1',to]);
// ---- wall, floor and shop pictures. Upside down already (first row = bottom), because a decoded bitmap cannot be flipped on its way to the graphics chip
if(on('tex')){mk('tex-m');const W={'arch-photo':[1536,1536],'arch-fig':[1152,768],'arch-flags_d':[768,1024],'arch-flags_n':[768,1024],'arch-flags_r':[192,256],'pavement_04_d':[1024,1024],'pavement_04_n':[1024,1024],'atmos-pavement_04':[512,512],'atmos-concrete_floor_worn_001':[512,512]};
 for(const f of fs.readdirSync(A+'tex')){const n=f.replace(/\.\w+$/,'');if(!/^arch-.*webp$|^pavement_04_[dn]|^atmos-(pav|con)/.test(f)||/arch-(metal|fabric|leak)/.test(n))continue;const[w,h]=W[n]||(/_r$/.test(n)?[256,256]:[512,512]);
  pic(A+'tex/'+f,A+`tex-m/${n}.webp`,`scale=${w}:${h}:flags=area,vflip`,/_n$/.test(n)?88:82)}
 // the right way up: these are drawn into other pictures
 pic(A+'tex/arch-leak.webp',A+'tex-m/arch-leak.webp','scale=512:512:flags=area',85);pic(A+'tex/arch-photo.webp',A+'tex-m/arch-photo-up.webp','scale=1024:1024:flags=area',78);console.log('tex-m',kb('tex-m'))}
// ---- people and props
if(on('life')){mk('life-m');const S={body:512,head:256,hair:256};
 for(const f of fs.readdirSync(A+'life')){const m=f.match(/^[MF]\d\d_(body|head|hair)\.webp$/);if(m||/^(coat\d|knit)\.webp$/.test(f)){const s=m?S[m[1]]:256;pic(A+'life/'+f,A+'life-m/'+f,`scale=${s}:${s}:flags=area`,82)}}
 for(const n of'trashbag metal_trash_can cardboard_box_01 plastic_crate_01 hand_truck WetFloorSign_01 standing_chalkboard_01 outdoor_table_chair_set_01'.split(' ')){
  const b=fs.readFileSync(A+`life/${n}.glb`),jl=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+jl)),bin=b.subarray(28+jl,28+jl+b.readUInt32LE(20+jl)),tmp=A+'life-m/.t';
  // colour only: relief and gloss maps of a bin or a crate do not show on a phone
  const imgs=[],texs=[];for(const m of J.materials){const p=m.pbrMetallicRoughness||={},metal=!!p.metallicRoughnessTexture&&/can|truck/.test(n);delete m.normalTexture;delete m.occlusionTexture;delete p.metallicRoughnessTexture;p.metallicFactor=metal?.45:0;p.roughnessFactor=metal?.55:.72;
   const t=p.baseColorTexture;if(t){const o=J.textures[t.index],src=o.extensions?.EXT_texture_webp?.source??o.source;let i=imgs.findIndex(q=>q.src===src);if(i<0)i=imgs.push({src})-1;texs.push({...o,extensions:{EXT_texture_webp:{source:i}}});t.index=texs.length-1}}
  const cut=(o,l)=>bin.subarray(o||0,(o||0)+l),parts=[];let at=0;const add=q=>{const o=at;parts.push(q);at+=q.length;const pad=(4-at%4)%4;if(pad){parts.push(Buffer.alloc(pad));at+=pad}return o},old=new Set(J.images.map(i=>i.bufferView)),keep=new Map(),V=[];
  J.bufferViews.forEach((v,i)=>{if(old.has(i))return;const x=v.extensions?.EXT_meshopt_compression;if(x&&!x.buffer)x.byteOffset=add(cut(x.byteOffset,x.byteLength));if(!v.buffer&&!x)v.byteOffset=add(cut(v.byteOffset,v.byteLength));keep.set(i,V.push(v)-1)});
  for(const a of J.accessors)if(a.bufferView!==undefined)a.bufferView=keep.get(a.bufferView);
  const images=imgs.map(({src})=>{const v=J.bufferViews[J.images[src].bufferView];fs.writeFileSync(tmp+'.webp',cut(v.byteOffset,v.byteLength));pic(tmp+'.webp',tmp+'2.webp','scale=384:384:flags=area',82);const q=fs.readFileSync(tmp+'2.webp');return{mimeType:'image/webp',bufferView:V.push({buffer:0,byteOffset:add(q),byteLength:q.length})-1}});
  J.images=images;J.textures=texs;J.bufferViews=V;J.buffers[0].byteLength=at;let j=Buffer.from(JSON.stringify(J));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const h=Buffer.alloc(20);h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+at,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);const c=Buffer.alloc(8);c.writeUInt32LE(at,0);c.write('BIN\0',4);
  fs.writeFileSync(A+`life-m/${n}.glb`,Buffer.concat([h,j,c,...parts]))}
 for(const f of['.t.webp','.t2.webp'])fs.rmSync(A+'life-m/'+f,{force:true});console.log('life-m',kb('life-m'))}
// ---- baked light: the pages smaller, and of the light codes only the meshes that phones still build exactly as they were baked (tools/phonebake.json,
// written by tools/phonematch.mjs): everything else there is lit by the probes
if(on('bake'))for(const d of['bake','bake-city']){mk(d+'-m');const O=A+d+'-m/',J=JSON.parse(fs.readFileSync(A+d+'/bake.json')),D=zlib.inflateRawSync(fs.readFileSync(A+d+'/mesh.bin')),want=JSON.parse(fs.readFileSync('tools/phonebake.json'))[d],n=J.charts,F=J.chartFields;
 const px=Math.round(J.size*.3125);for(const p of J.pages)pic(A+d+'/'+p,O+p,`scale=${px}:${px}:flags=area`,90);fs.copyFileSync(A+d+'/probes.bin',O+'probes.bin');
 const T=new Int32Array(n*F),B=Buffer.from(T.buffer);for(let i=0;i<n*F;i++)for(let b=0;b<4;b++)B[i*4+b]=D[J.chartOff+b*n*F+i];for(let f=0;f<3;f++)for(let i=1;i<n;i++)T[f*n+i]+=T[f*n+i-1];
 const un=v=>(v>>>1)^-(v&1),zig=v=>v<0?-v*2-1:v*2,vb=(o,v)=>{while(v>127){o.push(v&127|128);v>>>=7}o.push(v)},meshes=J.meshes.filter((m,i)=>want.includes(i)),used=[],id=new Map();
 const walk=(m,chart,plain)=>{const S=D.subarray(m.s[0],m.s[0]+m.s[1]);let i=0,ch=0;const rd=()=>{let r=0,s=0,b;do{b=S[i++];r|=(b&127)<<s;s+=7}while(b&128);return r>>>0};for(let t=0;t<m.f[0];t+=3){const a=rd();if(a){ch+=un(a-1);chart(ch)}else plain([rd(),rd(),rd()])}};
 for(const m of meshes)walk(m,c=>{if(!id.has(c)){id.set(c,-1);used.push(c)}},()=>{});used.sort((a,b)=>a-b).forEach((c,i)=>id.set(c,i));
 const parts=[];let at=0;const add=b=>{const o=at;parts.push(b);at+=b.length;return o};
 for(const m of meshes){const o=[];let ch=0;walk(m,c=>{const k=id.get(c);vb(o,zig(k-ch)+1);ch=k},r=>{o.push(0);for(const v of r)vb(o,v)});const C=D.subarray(m.v[0],m.v[0]+m.v[1]*3);m.s=[add(Buffer.from(o)),o.length];m.v=[add(C),m.v[1]]}
 const N=used.length,q=new Int32Array(N*F);for(let f=0;f<F;f++)for(let i=0;i<N;i++)q[f*N+i]=T[f*n+used[i]]-(f<3&&i?T[f*n+used[i-1]]:0);const qb=Buffer.from(q.buffer),pl=Buffer.alloc(N*F*4);for(let i=0;i<N*F;i++)for(let b=0;b<4;b++)pl[b*N*F+i]=qb[i*4+b];
 J.chartOff=add(pl);J.charts=N;J.meshes=meshes;fs.writeFileSync(O+'mesh.bin',zlib.deflateRawSync(Buffer.concat(parts),{level:9}));fs.writeFileSync(O+'bake.json',JSON.stringify(J));console.log(d+'-m',meshes.length,'meshes',N,'charts',kb(d+'-m'))}
