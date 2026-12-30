(() => {
 'use strict';
 const panel=document.querySelector('#panel'),body=document.querySelector('#panelBody');
 const audio=window.IslandAudio,base=window.MEDIA_BASE||'';
 const heading=(en,title)=>`<div class="kicker">${en}</div><h2>${title}</h2>`;
 const blessings=[
  '愿新的一年，平安常伴，日子温暖而从容。',
  '愿你的每一份努力，都在新年里开出花来。',
  '愿书页翻动之间，藏着新的灵感与收获。',
  '愿你睡得安稳，醒来总有值得期待的事。',
  '愿新的旅程一路顺风，也一路有好风景。',
  '愿工作顺心，付出的心力都被看见。',
  '愿你保有好奇，勇敢尝试喜欢的创作。',
  '愿家人安康，团聚时总有说不完的笑话。',
  '愿忙碌的日子里，仍有闲暇晒晒太阳。',
  '愿难题慢慢找到答案，计划稳稳向前。',
  '愿你遇见合拍的人，也遇见喜欢的自己。',
  '愿每一次落笔，都带来新的想法。',
  '愿新年的第一束光，照亮你的每一天。',
  '愿学习有进步，考试有好发挥。',
  '愿你心里有热爱，手边有好消息。',
  '愿平凡的饭菜和相聚，都带来好心情。',
  '愿你在新的尝试里，发现自己的更多可能。',
  '愿每个小愿望，都有实现的机会。',
  '愿生活少些匆忙，多些轻松的时刻。',
  '愿你有勇气出发，也有安心休息的地方。',
  '愿灵感如春雨，悄悄落在纸上。',
  '愿好天气与好心情，经常一起来访。',
  '愿新的一年，身体有力，心中安宁。',
  '愿每一次合作，都收获信任与默契。',
  '愿你跨过眼前的难关，看到更开阔的风景。',
  '愿你有时间做喜欢的事，也有朋友一起分享。',
  '愿新的知识带来新的底气。',
  '愿你的作品找到懂它的人。',
  '愿惊喜藏在日常，快乐来得刚刚好。',
  '愿未来的每一步，都走得踏实又自在。',
  '愿你珍惜已有的，也期待即将到来的。',
  '愿新年有新绿，心里有明亮的盼头。'
 ];
 const categories=[
  {key:'short',name:'短片',icon:'▶',color:'rose',desc:'短片放映',file:'media/video/short-web.mp4'},
  {key:'photo',name:'摄影',icon:'◎',color:'sage',desc:'摄影相册',folder:'photography',count:10},
  {key:'douyin',name:'抖音账号运营',icon:'♫',color:'sand',desc:'账号运营素材',folder:'douyin',count:2},
  {key:'wechat',name:'公众号',icon:'✉',color:'blue',desc:'公众号文章'},
  {key:'ai',name:'AI 剧',icon:'▷',color:'lilac',desc:'白酒矿泉水 · 第 1 集',file:'media/video/ai-web.mp4'}
 ];
 let current='',dispose=()=>{},lastBless=-1;
 function reset(){
  dispose();dispose=()=>{};
  body.replaceChildren();panel.querySelector('.panel-inner').scrollTop=0;
 }
 function portfolio(){
  reset();current='work';
  body.innerHTML=heading('PORTFOLIO · 01','作品集')+
   '<p>打开布艺作品册，浏览各类作品。</p><div class="folder-shelf">'+
   categories.map(c=>`<button class="felt-folder ${c.color}" data-category="${c.key}"><span class="folder-icon" aria-hidden="true">${c.icon}</span><strong>${c.name}</strong><small>打开作品册 ↗</small></button>`).join('')+'</div>';
 }
 function imagePath(folder,n,thumb=false){
  return base+`media/${folder}/${n}`+(thumb?'-thumb.jpg':folder==='photography'&&[8,9].includes(n)?'.png':'.jpg');
 }
 function lightbox(folder,count,index,onSelect){
  const d=document.createElement('dialog');d.className='photo-lightbox';d.setAttribute('aria-label','照片大图');
  d.innerHTML='<button class="light-close" aria-label="关闭大图">×</button><img alt=""><div class="light-controls"><button data-prev aria-label="上一张">‹</button><span role="status"></span><button data-next aria-label="下一张">›</button></div>';
  document.body.append(d);
  const update=()=>{d.querySelector('img').src=imagePath(folder,index+1);d.querySelector('img').alt='照片 '+(index+1);d.querySelector('span').textContent=`${index+1} / ${count}`;onSelect(index);};
  const move=n=>{index=(index+n+count)%count;update()};
  d.querySelector('[data-prev]').onclick=()=>move(-1);
  d.querySelector('[data-next]').onclick=()=>move(1);
  d.querySelector('.light-close').onclick=()=>d.close();
  d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
  d.addEventListener('close',()=>d.remove(),{once:true});
  update();d.showModal();
  return d;
 }
 // CSS perspective and continuously varying depth keep neighboring frames in space.
 function carousel(host,folder,count,linked=false){
  let phase=0,shown=0,offset=linked?-audio.personal.currentTime/5:0,frame=0,alive=true,light=null,drag=null,suppress=false,lastWheel=0;
  host.innerHTML='<div class="cover-stage" tabindex="0" aria-label="照片轮播，使用左右方向键切换"></div><div class="carousel-controls"><button data-left aria-label="上一张">‹</button><span role="status"></span><button data-right aria-label="下一张">›</button></div>';
  const stage=host.querySelector('.cover-stage'),label=host.querySelector('.carousel-controls span');
  const cards=Array.from({length:count},(_,i)=>{
   const b=document.createElement('button');b.className='cover-frame';b.setAttribute('aria-label','查看照片 '+(i+1));
   b.innerHTML=`<img loading="lazy" draggable="false" src="${imagePath(folder,i+1,true)}" alt="照片 ${i+1}">`;
   stage.append(b);b.onclick=()=>{
    if(suppress)return;
    select(i);light=lightbox(folder,count,i,n=>select(n));
    light.addEventListener('close',()=>{light=null;select(shown)},{once:true});
   };return b;
  });
  const wrap=n=>((n%count)+count)%count;
  function select(i){
   const ref=linked?audio.personal.currentTime/5:0;
   offset=i-ref;phase=i;shown=i;paint();
  }
  function step(n){select(wrap(Math.round(phase)+n))}
  function paint(){
   shown=wrap(Math.round(phase));
   const narrow=matchMedia('(max-width:650px)').matches;
   const spacing=narrow?Math.min(105,stage.clientWidth*.23):Math.min(180,stage.clientWidth*.21);
   cards.forEach((b,i)=>{
    let d=((i-phase+count/2)%count+count)%count-count/2;
    const dist=Math.abs(d),visible=dist<(narrow?1.85:2.85);
    const x=d*spacing,z=-dist*85,scale=Math.max(.58,1-dist*.13);
    b.style.transform=`translate(-50%,-50%) translate3d(${x}px,${dist*5}px,${z}px) rotateY(${-d*24}deg) scale(${scale})`;
    b.style.opacity=visible?Math.min(1,(narrow?1.85:2.85)-dist):0;
    b.style.visibility=visible?'visible':'hidden';
    b.style.zIndex=String(100-Math.round(dist*12));
    b.tabIndex=dist<.5?0:-1;
   });
   const text=`${shown+1} / ${count}`;if(label.textContent!==text)label.textContent=text;
  }
  host.querySelector('[data-left]').onclick=()=>step(-1);
  host.querySelector('[data-right]').onclick=()=>step(1);
  stage.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}});
  stage.addEventListener('pointerdown',e=>{drag={x:e.clientX,id:e.pointerId};suppress=false});
  stage.addEventListener('pointermove',e=>{if(drag&&Math.abs(e.clientX-drag.x)>12)suppress=true});
  function release(e){
   if(!drag)return;const dx=e.clientX-drag.x;drag=null;
   if(Math.abs(dx)>35){suppress=true;step(dx<0?1:-1);setTimeout(()=>suppress=false,100)}
  }
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',()=>{drag=null;suppress=false});
  stage.addEventListener('pointerleave',e=>{if(drag&&e.pointerType==='mouse')release(e)});
  stage.addEventListener('wheel',e=>{
   if(Math.abs(e.deltaX)<8&&document.activeElement!==stage)return;
   e.preventDefault();if(performance.now()-lastWheel<350)return;
   lastWheel=performance.now();step((e.deltaX||e.deltaY)>0?1:-1);
  },{passive:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function tick(){
   if(!alive)return;
   stage.classList.toggle('is-rolling',linked&&audio.playing&&!light&&!reduced.matches);
   if(linked&&audio.playing&&!light&&!document.hidden&&!reduced.matches){
    phase=offset+audio.personal.currentTime/5;paint();
   }
   frame=requestAnimationFrame(tick);
  }
  function visibility(){cancelAnimationFrame(frame);if(!document.hidden&&alive&&linked)frame=requestAnimationFrame(tick)}
  document.addEventListener('visibilitychange',visibility);
  const resize=new ResizeObserver(paint);resize.observe(stage);
  paint();if(linked)frame=requestAnimationFrame(tick);
  return ()=>{alive=false;cancelAnimationFrame(frame);resize.disconnect();document.removeEventListener('visibilitychange',visibility);if(light?.open)light.close()};
 }
 function category(key){
  const c=categories.find(x=>x.key===key);if(!c)return;
  reset();current='category';
  body.innerHTML='<button class="back-link" data-back>‹ 返回作品集</button>'+heading('PORTFOLIO',c.name);
  if(c.folder){
   const host=document.createElement('div');host.className='album';body.append(host);
   dispose=carousel(host,c.folder,c.count);
  }else if(c.file){
   const box=document.createElement('div');box.className='film-frame';body.append(box);
   box.innerHTML=`<p>${c.desc}</p><button class="action" data-watch>▶ 观看视频</button>`;
   box.querySelector('button').onclick=()=>{
    box.innerHTML=`<video controls playsinline preload="metadata" src="${base+c.file}"></video><p><a href="${base+c.file}" target="_blank" rel="noopener">单独打开视频</a></p>`;
    const v=box.querySelector('video');v.play().catch(()=>{});
    dispose=()=>{v.pause();v.removeAttribute('src');v.load();audio.stopVideo()};
   };
  }else{
   body.innerHTML+='<div class="article-preview"><div class="article-mark">✉</div><h3>公众号文章</h3><p>前往微信阅读完整文章。</p><a class="action" href="https://mp.weixin.qq.com/s/Bh0bOD2EO3LGhY3miN2nNQ" target="_blank" rel="noopener">阅读公众号文章 ↗</a></div>';
  }
 }
 function gift(){
  reset();current='gift';
  body.innerHTML=heading('NEW YEAR · 02','新年')+'<div class="new-year"><button class="red-envelope" id="drawGift"><span aria-hidden="true">福</span><b>点击领取新年祝福</b></button><div class="blessing" role="status" hidden></div><button class="action" id="drawAgain" hidden>再抽一条</button></div>';
 }
 function draw(){
  let n;do{n=Math.floor(Math.random()*blessings.length)}while(n===lastBless);lastBless=n;
  const card=body.querySelector('.blessing');card.hidden=false;card.classList.remove('unfold');void card.offsetWidth;
  card.textContent=blessings[n];card.classList.add('unfold');
  body.querySelector('#drawGift').classList.add('opened');body.querySelector('#drawGift b').textContent='新年祝福';
  body.querySelector('#drawAgain').hidden=false;
 }
 function resume(){
  reset();current='resume';
  body.innerHTML=heading('RESUME · 03','个人简历')+`<div class="resume-folder"><iframe title="个人简历 PDF" src="${base}media/resume/resume.pdf"></iframe><a class="action" href="${base}media/resume/resume.pdf" target="_blank" rel="noopener">打开原始 PDF ↗</a></div>`;
 }
 function about(){
  reset();current='about';audio.openAbout();
  body.innerHTML=heading('ABOUT ME · 04','自我介绍')+
   '<div class="about-album album"></div><div class="music-box"><span class="play-hint">点击播放</span><div class="music-controls"><button id="personalPlay" aria-label="播放音乐">▶</button><input id="personalSeek" type="range" min="0" max="100" value="0" step=".1" aria-label="音乐播放进度"></div><label class="volume-control">音量 <input id="personalVolume" type="range" min="0" max="100" value="100" aria-label="音乐音量"></label></div>';
  const stopAlbum=carousel(body.querySelector('.about-album'),'about',14,true);
  const play=body.querySelector('#personalPlay'),seek=body.querySelector('#personalSeek'),hint=body.querySelector('.play-hint');
  function sync(){
   play.textContent=audio.playing?'Ⅱ':'▶';play.setAttribute('aria-label',audio.playing?'暂停音乐':'播放音乐');
   if(audio.playing)hint.hidden=true;
   if(Number.isFinite(audio.personal.duration))seek.value=100*audio.personal.currentTime/audio.personal.duration;
  }
  play.onclick=()=>audio.togglePersonal();
  const volume=body.querySelector('#personalVolume');volume.value=audio.volume*100;
  volume.oninput=()=>audio.setVolume(Number(volume.value)/100);
  seek.oninput=()=>{if(Number.isFinite(audio.personal.duration))audio.seek(Number(seek.value)*audio.personal.duration/100)};
  const unsub=audio.subscribe(sync);sync();
  dispose=()=>{unsub();stopAlbum();audio.closeAbout()};
 }
 function open(key){
  if(key==='work')portfolio();else if(key==='gift')gift();else if(key==='resume')resume();else if(key==='about'){if(current==='about'&&panel.open)return;about()}else return;
  panel.classList.add('wide-panel');if(!panel.open)panel.showModal();
 }
 body.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.category)category(b.dataset.category);
  else if(b.hasAttribute('data-back'))portfolio();
  else if(b.id==='drawGift'||b.id==='drawAgain')draw();
 });
 function cleanup(){
  reset();current='';panel.classList.remove('wide-panel');
  panel.dispatchEvent(new Event('island-panel-closing'));
 }
 function closePanel(){cleanup();panel.close()}
 document.querySelector('#closePanel').onclick=closePanel;
 panel.addEventListener('click',e=>{if(e.target===panel)closePanel()});
 panel.addEventListener('cancel',cleanup);
 panel.addEventListener('close',()=>{if(!panel.open&&current)cleanup()});
 window.IslandContent={open};
})();
