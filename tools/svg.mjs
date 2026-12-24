import {CHROME} from './chrome.mjs';
import p from 'puppeteer-core';const[,,a,o,w=1616,h=800]=process.argv;const b=await p.launch({executablePath:CHROME,headless:true});const g=await b.newPage();await g.setViewport({width:+w,height:+h});await g.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/'+a);await g.screenshot({path:o});await b.close();
