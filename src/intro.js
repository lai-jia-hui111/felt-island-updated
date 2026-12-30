/* The opening uses a locally rendered, transparent felt sculpture. */
(() => {
'use strict';
const intro=document.querySelector('#intro'),button=document.querySelector('#enterIsland');
const skip=document.querySelector('#skipIntro'),paw=document.querySelector('#feltPaw'),app=document.querySelector('.app');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
let entering=false;
function warmIsland(){
 if(!window.islandStarted&&window.startIsland)window.startIsland();
}
function enter(skipping){
 if(entering)return;
 window.IslandAudio.start();
 entering=true;intro.classList.add('entering');
 if(skipping)intro.classList.add('skipping');
 document.documentElement.classList.remove('paw-ready');
 button.disabled=true;skip.disabled=true;
 // Paint the press before constructing the island if it is still cold.
 setTimeout(warmIsland,30);
 const minimum=reduced.matches||skipping?0:550;
 const ready=window.islandReady?Promise.resolve():new Promise(resolve=>window.addEventListener('island-ready',resolve,{once:true}));
 Promise.all([ready,new Promise(resolve=>setTimeout(resolve,minimum))]).then(()=>{
  intro.classList.add('revealing');
  const fade=reduced.matches?180:skipping?500:950;
  setTimeout(()=>{
   app.inert=false;app.removeAttribute('aria-hidden');
   document.documentElement.classList.remove('intro-active');
   intro.remove();
   document.querySelector('nav button')?.focus({preventScroll:true});
  },fade);
 });
}
button.addEventListener('click',()=>enter(false));
skip.addEventListener('click',()=>enter(true));
function hover(e,on){
 intro.classList.toggle('cat-hover',on);
 if(!on||reduced.matches){button.style.removeProperty('--tilt');button.style.removeProperty('--lift');return}
 const r=button.getBoundingClientRect();
 const x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width/2)));
 const y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height/2)));
 button.style.setProperty('--tilt',x*1.4+'deg');
 button.style.setProperty('--lift',y*-1.5+'px');
}
button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover(e,true)});
button.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hover(e,true)});
button.addEventListener('pointerleave',e=>hover(e,false));
intro.addEventListener('pointermove',e=>{
 if(!fine.matches||e.pointerType!=='mouse'||entering)return;
 paw.style.transform='translate3d('+(e.clientX+12)+'px,'+(e.clientY+10)+'px,0)';
 document.documentElement.classList.add('paw-ready');
});
intro.addEventListener('pointerleave',()=>document.documentElement.classList.remove('paw-ready'));
intro.addEventListener('pointerdown',()=>paw.classList.add('pressed'));
window.addEventListener('pointerup',()=>paw.classList.remove('pressed'));
intro.addEventListener('keydown',()=>document.documentElement.classList.remove('paw-ready'));
// Prepare the existing island after the opening has painted.
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if('requestIdleCallback' in window)requestIdleCallback(warmIsland,{timeout:2200});
 else setTimeout(warmIsland,500);
}));
})();
