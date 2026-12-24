// node tools/plan.mjs out.svg : plan of the district, to check roads against surveyed buildings
import {build} from 'esbuild';import fs from 'fs';
const r=await build({stdin:{contents:"export * from './src/city/terrain.js'",resolveDir:'.'},bundle:true,format:'esm',write:false,external:[]});fs.writeFileSync('.plan.tmp.mjs',r.outputFiles[0].text);const t=await import('../.plan.tmp.mjs');fs.unlinkSync('.plan.tmp.mjs');
const D=JSON.parse(fs.readFileSync('docs/data/headrow.json','utf8')),X=x=>((x+264)*4).toFixed(1),Y=n=>((262-n)*4).toFixed(1),pl=P=>P.map(p=>X(p[0])+','+Y(p[1])).join(' ');let s='';
for(let n=62;n<226;n+=1)for(let x=-262;x<140;x+=1)if(t.kerb(x,n)<0)s+=`<rect x="${X(x-.5)}" y="${Y(n+.5)}" width="4" height="4" fill="#556"/>`;
for(const b of D.buildings)s+=`<polygon points="${pl(b.P)}" fill="#c96" fill-opacity=".5" stroke="#000"/><text x="${X(b.P[0][0])}" y="${Y(b.P[0][1])}" font-size="11">${b.id%100000} ${b.top[1]}</text>`;
for(const p of Object.values(t.PATHS))s+=`<polyline points="${pl(p.pts)}" fill="none" stroke="${p.kind==='turn'?'#f44':'#4f4'}" stroke-width="1.5"/>`;
for(const q of D.shops)s+=`<circle cx="${X(q[1][0])}" cy="${Y(q[1][1])}" r="2"/><text x="${X(q[1][0])}" y="${Y(q[1][1])}" font-size="8" fill="#00f">${q[0].replace(/[<&]/g,'')}</text>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1616" height="800" style="background:#eee">${s}</svg>`;fs.writeFileSync(process.argv[2],svg);
console.log('Y',[-230,-150,-80,-40,0,50,110].map(x=>x+':'+t.heightAt(x,124).toFixed(2)).join(' '),'mouth',t.heightAt(-37,117.6).toFixed(3));console.log(Object.values(t.PATHS).map(p=>p.id+' '+t.along(p.pts).len.toFixed(0)+'m').join('  '));
