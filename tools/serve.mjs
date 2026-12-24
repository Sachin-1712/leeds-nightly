// in-memory build + static server on a free port; node tools/serve.mjs [port] to browse by hand
import http from 'http';import fs from 'fs';import path from 'path';import {bundle} from '../build.mjs';
const T={'.js':'text/javascript','.html':'text/html','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary','.bin':'application/octet-stream'};
export async function serve(port=0){const b=await bundle(false,true);const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const m=b[u==='/'?'index.html':u.slice(1)];if(m){r.setHeader('content-type',T[path.extname(u)]||'text/html');return r.end(m)}
const f=path.join(process.cwd(),path.normalize(u));if(!u.startsWith('/assets/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)});await new Promise(r=>s.listen(port,'127.0.0.1',r));return{url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()}}
if(process.argv[1]?.endsWith('serve.mjs'))console.log((await serve(+process.argv[2]||5173)).url);
