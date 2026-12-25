// The graphics context can be taken away at any time: a driver reset, a phone short of memory. Baked light, probes and depth captures live only
// there, so the page starts again where the visitor stood. By itself at most once a minute; after that the visitor decides. OWNER: lead
const K='briggate-lost',$=i=>document.getElementById(i);
export function watchContext(el,keep){const s={lost:false};let done=false,wait=0;
 const again=()=>{try{keep()}catch{}location.reload()};
 // true once a minute, and never where that cannot be remembered
 const may=()=>{try{const now=Date.now(),t=+sessionStorage.getItem(K)||0;if(Math.abs(now-t)<6e4)return false;sessionStorage.setItem(K,now);return +sessionStorage.getItem(K)===now}catch{return false}};
 const auto=()=>{if(done)return;if(document.hidden){document.addEventListener('visibilitychange',auto,{once:true});return}done=true;clearTimeout(wait);if(may()){again();return}
  $('st').textContent='The graphics on this device stopped working again. A lower picture quality, or closing other tabs, may help.';const b=document.createElement('button');b.textContent='Start again';b.style.justifySelf='center';b.onclick=again;$('load').append(b);b.focus({preventScroll:true})};
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();if(s.lost)return;s.lost=true;document.exitPointerLock?.();$('load').classList.remove('gone');$('tr').hidden=true;$('st').textContent='The graphics stopped for a moment. Starting again\u2026';wait=setTimeout(auto,4000)});
 el.addEventListener('webglcontextrestored',()=>setTimeout(auto,600));return s}
