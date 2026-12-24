// Where Chrome is, and which graphics backend to ask for. Override the path with the CHROME environment variable.
import fs from 'fs';
const known=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'];
export const CHROME=known.find(f=>f&&fs.existsSync(f))||known[1];
export const ANGLE='--use-angle='+({win32:'d3d11',darwin:'metal'}[process.platform]||'gl');
