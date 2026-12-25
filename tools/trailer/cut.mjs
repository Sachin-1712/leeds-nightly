// node tools/trailer/cut.mjs out.mp4 [sound.wav] : joins the filmed shots on the beat, puts the title on, adds the sound
// The title first shows the city through its letters, then the black lifts.
import ff from 'ffmpeg-static';import fs from 'fs';import {spawnSync} from 'child_process';
const [,,out='shots/v5t/trailer.mp4',wav]=process.argv,O='shots/v5t',E=JSON.parse(fs.readFileSync(O+'/edit.json')),n=E.shots.length,I=[],F=[],V='setsar=1,fps=30,format=yuv420p,settb=1/30,setpts=N';
E.shots.forEach((s,i)=>{I.push('-i',`${O}/seg/${s.id}.mp4`);const N=Math.round(s.dur*30);if(!s.title){F.push(`[${i}]trim=end_frame=${N},${V}[v${i}]`);return}
 F.push(`[${i}]trim=end_frame=${N},${V},split[a${i}][b${i}]`,`[${n}]format=rgba,alphaextract,loop=${N}:1,${V.replace('format=yuv420p,','')},format=gray[m${i}]`,`color=black:s=1920x1080:r=30,trim=end_frame=${N},${V}[k${i}]`,
  // through the letters
  `[a${i}]format=gbrp,curves=all='0/0.20 0.05/0.42 0.25/0.80 1/1',eq=saturation=1.35,format=yuva420p[aa${i}]`,`[aa${i}][m${i}]alphamerge[c${i}]`,`[k${i}][c${i}]overlay=format=auto,format=yuv420p,settb=1/30[d${i}]`,
  `[${n+1}]format=rgba,loop=${N}:1,setpts=N/30/TB,fade=in:st=1.7:d=0.9:alpha=1[t${i}]`,`[b${i}]settb=1/30,setpts=N[e${i}]`,`[d${i}][e${i}]xfade=transition=fade:duration=1.0:offset=1.5,format=yuv420p[f${i}]`,`[f${i}][t${i}]overlay=format=auto:shortest=1,fade=out:st=${(s.dur-.8).toFixed(2)}:d=0.7,${V}[v${i}]`)});
const parts=[];E.shots.forEach((s,i)=>{if(s.title){F.push(`color=black:s=1920x1080:r=30,trim=end_frame=${Math.round((E.titleAt-E.blackAt)*30)},${V}[blk]`);parts.push('[blk]')}parts.push(`[v${i}]`)});
F.push(`${parts.join('')}concat=n=${parts.length}:v=1:a=0,setpts=N/30/TB,fade=in:st=0:d=0.5[v]`);
const a=['-v','error','-stats','-y',...I,'-i',O+'/mask.png','-i',O+'/title.png',...(wav?['-i',wav]:[]),'-filter_complex',F.join(';'),'-map','[v]',...(wav?['-map',`${n+2}:a`,'-c:a','aac','-b:a','320k']:[]),'-c:v','libx264','-preset','slow','-crf','17','-maxrate','18M','-bufsize','30M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-t',String(E.total),out];
const r=spawnSync(ff,a,{stdio:['ignore','inherit','inherit']});if(r.status)process.exit(r.status);console.log(out,(fs.statSync(out).size/1e6).toFixed(1)+' MB',E.total+'s')
