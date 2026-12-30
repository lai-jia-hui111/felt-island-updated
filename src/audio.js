(() => {
 'use strict';
 const base=window.MEDIA_BASE||'';
 const home=new Audio(base+'media/audio/music.mp3');
 const personal=new Audio(base+'media/audio/music.mp3');
 home.loop=personal.loop=true;
 home.preload=personal.preload='none';
 let prefs={master:true,music:true,nature:true,click:true,volume:1};
 try { Object.assign(prefs,JSON.parse(localStorage.getItem('felt-island-sound')||'{}')); } catch {}
 let context,noiseGain,noiseSources=[],lastClick=0,entered=false,videoPlaying=false,aboutOpen=false;
 let homeWasPlaying=false,fadeIds=new WeakMap();
 const ambient=window.ISLAND_NATURE_URL?new Audio(window.ISLAND_NATURE_URL):null;
 if(ambient){ambient.loop=true;ambient.preload='none';ambient.volume=0;}
 const listeners=new Set();
 const notify=()=>listeners.forEach(fn=>fn());
 function save(){try{localStorage.setItem('felt-island-sound',JSON.stringify(prefs))}catch{}}
 function fade(audio,target,ms=450){
  const old=fadeIds.get(audio);if(old)cancelAnimationFrame(old);
  const start=performance.now(),from=audio.volume;
  function tick(t){
   const p=Math.min(1,(t-start)/ms);
   audio.volume=Math.max(0,Math.min(1,from+(target-from)*p));
   if(p<1)fadeIds.set(audio,requestAnimationFrame(tick));
   else fadeIds.delete(audio);
  }
  fadeIds.set(audio,requestAnimationFrame(tick));
 }
 function play(audio){
  audio.muted=!prefs.master;
  return audio.play().then(()=>true).catch(()=>{status('请点击声音按钮开启播放');return false});
 }
 function status(s=''){const n=document.querySelector('#soundNote');if(n)n.textContent=s}
 function levels(){
  home.muted=personal.muted=!prefs.master;
  fade(home,prefs.master&&prefs.music&&!aboutOpen?(videoPlaying?.035:.22)*prefs.volume:0);
  fade(personal,prefs.master&&prefs.music?(videoPlaying?.035:.22)*prefs.volume:0);
  if(ambient)fade(ambient,prefs.master&&prefs.nature?(videoPlaying?.015:.06):0);
  if(noiseGain&&context)noiseGain.gain.setTargetAtTime(prefs.master&&prefs.nature?(videoPlaying?.2:1):0,context.currentTime,.3);
 }
 function ensureContext(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!context)context=new AC();
  if(context.state==='suspended')context.resume().catch(()=>{});
  return context;
 }
 function nature(){
  if(ambient){if(prefs.master&&prefs.nature&&ambient.paused)play(ambient);return;}
  if(noiseGain)return;
  const c=ensureContext();if(!c)return;
  noiseGain=c.createGain();noiseGain.gain.value=0;noiseGain.connect(c.destination);
  // A continuous, cross-faded noise bed supplies soft wind and water.
  const rate=c.sampleRate,len=rate*9,buf=c.createBuffer(2,len,rate);
  for(let ch=0;ch<2;ch++){
   const a=buf.getChannelData(ch);
   for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
   const n=Math.floor(rate*.5);
   for(let i=0;i<n;i++){const t=i/n;a[len-n+i]=a[len-n+i]*(1-t)+a[i]*t;}
  }
  for(const [freq,q,vol,type] of [[360,.5,.032,'lowpass'],[1050,.7,.008,'bandpass']]){
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
   src.buffer=buf;src.loop=true;filter.type=type;filter.frequency.value=freq;filter.Q.value=q;gain.gain.value=vol;
   src.connect(filter).connect(gain).connect(noiseGain);src.start();noiseSources.push(src);
   const lfo=c.createOscillator(),depth=c.createGain();lfo.frequency.value=type==='lowpass'?.12:.31;
   depth.gain.value=vol*.35;lfo.connect(depth).connect(gain.gain);lfo.start();
  }
 }
 function clickSound(){
  if(!prefs.master||!prefs.click||performance.now()-lastClick<85)return;
  lastClick=performance.now();const c=ensureContext();if(!c)return;
  const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;
  o.type='sine';o.frequency.setValueAtTime(560,t);o.frequency.exponentialRampToValueAtTime(330,t+.045);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.025,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+.06);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+.065);
 }
 function start(){
  entered=true;nature();levels();
  if(prefs.master&&prefs.music&&!aboutOpen)play(home).then(ok=>{if(ok)status()});
 }
 function syncControls(){
  for(const [id,key] of [['soundMaster','master'],['soundMusic','music'],['soundNature','nature'],['soundClick','click']]){
   const el=document.getElementById(id);if(el)el.checked=prefs[key];
  }
 }
 function apply(){
  save();syncControls();if(entered){nature();levels();}
  if(!prefs.master||!prefs.music){home.pause();personal.pause();}
  else if(entered&&!aboutOpen&&home.paused)play(home).then(ok=>{if(ok)status()});
  notify();
 }
 function openAbout(){
  aboutOpen=true;homeWasPlaying=!home.paused;
  home.pause();personal.pause();levels();notify();
 }
 function closeAbout(){
  if(!aboutOpen)return;
  personal.pause();aboutOpen=false;levels();
  if(homeWasPlaying&&prefs.master&&prefs.music)play(home);
  notify();
 }
 async function togglePersonal(){
  if(!personal.paused){personal.pause();notify();return;}
  if(!prefs.master||!prefs.music){prefs.master=true;prefs.music=true;save();syncControls();}
  nature();levels();await play(personal);notify();
 }
 for(const a of [home,personal])for(const event of ['play','pause','timeupdate','loadedmetadata','ended'])a.addEventListener(event,notify);
 document.addEventListener('click',e=>{if(e.target.closest('button,a,input'))clickSound()});
 document.querySelector('#soundToggle').addEventListener('click',()=>{
  const box=document.querySelector('#soundSettings'),button=document.querySelector('#soundToggle');
  box.hidden=!box.hidden;button.setAttribute('aria-expanded',String(!box.hidden));
  if(entered&&prefs.master&&prefs.music&&home.paused&&!aboutOpen)start();
 });
 for(const [id,key] of [['soundMaster','master'],['soundMusic','music'],['soundNature','nature'],['soundClick','click']]){
  document.getElementById(id).addEventListener('change',e=>{prefs[key]=e.target.checked;apply()});
 }
 const videoVolumes=new WeakMap();
 function updateVideo(video){
  if(!prefs.master){if(!videoVolumes.has(video))videoVolumes.set(video,video.volume);video.volume=0;}
  else if(videoVolumes.has(video)){video.volume=videoVolumes.get(video);videoVolumes.delete(video);}
 }
 document.addEventListener('play',e=>{
  if(e.target instanceof HTMLVideoElement){updateVideo(e.target);videoPlaying=true;levels();}
 },true);
 for(const event of ['pause','ended','emptied'])document.addEventListener(event,e=>{
  if(e.target instanceof HTMLVideoElement){videoPlaying=false;levels();}
 },true);
 document.addEventListener('change',()=>document.querySelectorAll('video').forEach(updateVideo));
 syncControls();
 window.IslandAudio={start,openAbout,closeAbout,togglePersonal,personal,
  subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},
  get playing(){return !personal.paused},
  get enabled(){return prefs.master&&prefs.music},
  get volume(){return prefs.volume},
  setVolume(v){prefs.volume=Math.max(0,Math.min(1,v));save();levels()},
  seek(t){if(Number.isFinite(personal.duration))personal.currentTime=Math.max(0,Math.min(t,personal.duration))},
  stopVideo(){videoPlaying=false;levels()}
 };
})();
