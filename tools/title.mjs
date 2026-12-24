// node tools/title.mjs out.png  - transparent 1920x1080 title card
import {CHROME} from './chrome.mjs';
import p from 'puppeteer-core';const b=await p.launch({executablePath:CHROME,headless:true});const g=await b.newPage();await g.setViewport({width:1920,height:1080});
await g.setContent(`<body style="margin:0;height:100vh;display:grid;place-content:center;justify-items:center;color:#f4efe4;font-family:'Palatino Linotype',Palatino,Georgia,serif;text-shadow:0 2px 28px #000c,0 0 90px #000a"><div style="font-size:168px;letter-spacing:.16em;margin-right:-.16em;line-height:1">BRIGGATE</div><div style="display:flex;align-items:center;gap:34px;margin-top:26px;font-size:38px;letter-spacing:.34em"><i style="width:150px;height:1px;background:#f4efe4aa"></i><span style="margin-right:-.34em">LEEDS AFTER DARK</span><i style="width:150px;height:1px;background:#f4efe4aa"></i></div></body>`);
await g.screenshot({path:process.argv[2],omitBackground:true});await b.close();
