'use strict';
(() => {
  const $ = (selector) => document.querySelector(selector);
  const sky = $('.sky'), art = $('#art'), screen = $('#theatre'), films = $('#films');
  const buttons = [...document.querySelectorAll('.route button')];
  const stops = [
    { name: 'Noël', title: ['鲸鱼左边，','有一班','夜车'], lead: $('#intro').textContent,
      effect: '流星落在树顶，鲸背上的小村庄亮灯了。', back: '向左试试' },
    { name: 'Lagoon', title: ['喂几条鱼，','等一位','老朋友'], id: 'lagoon',
      lead: '在珊瑚海水平轻晃一次，给小鱼投喂。鲸鱼也会来做客，约 16 秒后就把海还给鱼群。', effect: '鱼食落下，鲸鱼也来凑热闹了。', back: '向左看鲸鱼' },
    { name: 'Orbit', title: ['穿过星环，','等一场','流星雨'], id: 'orbit',
      lead: '试着微微倾斜小电视，看看星环的角度。放平，再左右轻晃一下，就有流星划过。', effect: '流星雨来了，趁现在许个愿吧。', back: '向左去海底' },
    { name: 'Winter Rail', title: ['夜车驶过，','雪山亮起','极光'], id: 'rail',
      lead: '握住底座，左右轻快地晃一个来回。抬头看极光，也别错过桥上依次亮起的灯。', effect: '极光变亮，桥灯一盏盏亮了起来。', back: '向左看星环' }
  ];
  const pause = $('#pause'), feedback = $('#feedback'), idleText = feedback.textContent;
  let index = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer, sceneVideo, onScreen = true, litUntil = 0;
  const clipCache = new Map();
  const status = (msg) => {
    feedback.textContent = msg || idleText;
    feedback.classList.toggle('active', Boolean(msg));
  };
  const visible = () => !document.hidden && onScreen && !still;
  function syncVideo(){
    const v = sceneVideo;
    if (!v) return;
    if (!visible()) { v.pause();return; }
    v.play().catch(err => {
      if(v === sceneVideo && err.name !== 'AbortError') status('点一下画面，播放这一站的彩蛋。');
    });
  }
  function finishEffect(){
    clearTimeout(timer);litUntil=0;
    art.classList.remove('lit');status('');
  }
  function videoFor(stop,effect=false){
    const id=stop.id+(effect?'-effect':'');
    if (clipCache.has(id)) return clipCache.get(id);
    const v = document.createElement('video');
    v.defaultMuted = v.muted = v.playsInline = true;
    v.setAttribute('playsinline','');v.setAttribute('muted','');
    v.poster = 'art/'+stop.id+'.webp';
    v.preload='auto';
    v.src = 'art/'+id+'.mp4';
    v.loop = !effect;
    v.disablePictureInPicture = true;
    v.addEventListener('ended',()=>{
      if (v!==sceneVideo) return;
      finishEffect();showClip(stop,false);
    });
    v.addEventListener('error',()=>{ if(v===sceneVideo) status('暂时无法播放动画，可以往下看实物玩法。'); });
    clipCache.set(id,v);
    return v;
  }
  function showClip(stop,effect){
    if(sceneVideo)sceneVideo.pause();
    sceneVideo=stop.id ? videoFor(stop,effect) : null;
    films.replaceChildren();
    if(!sceneVideo)return;
    const clip=sceneVideo;
    films.appendChild(clip);
    if(clip.error || clip.ended || clip.currentTime>.1)clip.load();
    syncVideo();
  }
  function replay(el) {
    el.classList.remove('appear');void el.offsetWidth;el.classList.add('appear');
  }
  function choose(n){
    const next = (n+stops.length)%stops.length;
    if (next===index) return;
    if (sceneVideo) sceneVideo.pause();
    finishEffect();index=next;
    const stop=stops[index];
    sky.dataset.stop=String(index);
    const top=document.createElement('span'), bottom=document.createElement('span'), em=document.createElement('em');
    top.textContent=stop.title[0];em.textContent=stop.title[2];
    bottom.append(stop.title[1],em,'。');
    $('#headline').replaceChildren(top,bottom);
    $('#serial').textContent='0'+(index+1)+' / 04';
    $('#intro').textContent=stop.lead;
    $('#sceneName').textContent=stop.name;
    $('#destination').textContent=stop.back;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    showClip(stop,false);
    replay($('.copy'));replay(sceneVideo ? films : $('.whaleworld'));
    screen.setAttribute('aria-label',buttons[index].querySelector('span').textContent+'。左右滑动切景，点画面触发彩蛋');
    status('第 '+(index+1)+' 站 · '+buttons[index].querySelector('span').textContent+'　试试轻晃一下');
    timer=setTimeout(()=>status(''),3400);
  }
  function updatePause(){
    document.body.classList.toggle('paused',still);
    $('#playPath').setAttribute('d',still?'M7 4 19 12 7 20Z':'M8 5v14m8-14v14');
    pause.title=still?'播放动画':'暂停动画';
    pause.setAttribute('aria-label',pause.title);
    syncVideo(); reschedule();
  }
  function shake(){
    finishEffect();
    if(still){still=false;updatePause();}
    const s=stops[index];status(s.effect);
    if (sceneVideo){
      showClip(s,true);
    } else {
      void art.offsetWidth;art.classList.add('lit');
      litUntil=performance.now()+8200;
      timer=setTimeout(finishEffect,8200);
    }
  }
  $('#previous').addEventListener('click',()=>choose(index-1));
  $('#shake').addEventListener('click',shake);
  buttons.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
  pause.addEventListener('click',()=>{still=!still;updatePause();});
  sky.addEventListener('keydown',ev=>{
    if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
    ev.preventDefault();choose(index+(ev.key==='ArrowLeft'?-1:1));
    if (buttons.includes(ev.target)) buttons[index].focus({preventScroll:true});
  });
  let drag;
  screen.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary||ev.button!==0)return;
    drag={x:ev.clientX,y:ev.clientY};
    screen.setPointerCapture(ev.pointerId);
  });
  screen.addEventListener('pointerup',ev=>{
    if(!drag||!ev.isPrimary)return;
    const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;drag=null;
    if(Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)*1.25)choose(index+Math.sign(dx));
    else if(Math.hypot(dx,dy)<13)shake();
  });
  screen.addEventListener('pointercancel',()=>{drag=null;});
  screen.addEventListener('pointermove',ev=>{
    if(still || ev.pointerType!=='mouse')return;
    const b=screen.getBoundingClientRect();
    art.style.setProperty('--px',((ev.clientX-b.left)/b.width-.5)*15+'px');
    art.style.setProperty('--py',((ev.clientY-b.top)/b.height-.5)*10+'px');
  });
  screen.addEventListener('pointerleave',()=>{
    art.style.setProperty('--px','0px');art.style.setProperty('--py','0px');
  });

  const bg=$('#skyCanvas'), snow=$('#snow');
  const night=bg.getContext('2d'), flakes=snow.getContext('2d');
  let w,h,side,points=[],frame=0,lastDraw=0;
  function prepare(c,ctx){
    const width=c.clientWidth, height=c.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return [width,height];
  }
  function sizeSky(){
    [w,h]=prepare(bg,night);
    side=art.clientWidth;
    let dpr=Math.min(devicePixelRatio||1,2);
    snow.width=snow.height=Math.round(side*dpr);
    flakes.setTransform(dpr,0,0,dpr,0,0);
    let seed=1225;
    const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    points=Array.from({length:Math.max(112,Math.min(320,Math.round(w*h/3600)))},(_,i)=>({
      x:rnd(),y:rnd(),rad:i%19===0?2.8+rnd()*2.6:.35+rnd()*.84,
      warm:i%6===0,a:rnd()*6.28,s:rnd()+.4
    }));
    draw(performance.now());
  }
  function sparkle(ctx,x,y,r){
    ctx.beginPath();ctx.moveTo(x,y-r*1.23);ctx.lineTo(x+r*.16,y-r*.14);ctx.lineTo(x+r,y);
    ctx.lineTo(x+r*.16,y+r*.14);ctx.lineTo(x,y+r*1.23);ctx.lineTo(x-r*.16,y+r*.14);
    ctx.lineTo(x-r,y);ctx.lineTo(x-r*.16,y-r*.14);ctx.fill();
  }
  function draw(time){
    const t=time*.001;
    night.clearRect(0,0,w,h);
    for (const p of points){
      let x=p.x*w,y=p.y*h,r=p.rad;
      night.globalAlpha=(.48+.29*Math.sin(t*p.s+p.a))*((w>760?x<w*.48:y<h*.34) ? .38 : 1);
      night.fillStyle=p.warm?'#ffdc9f':'#cbf9ff';
      if(r>2){night.shadowBlur=8;night.shadowColor=night.fillStyle;sparkle(night,x,y,r);night.shadowBlur=0;}
      else night.fillRect(x,y,r,r);
    }
    if(index!==0)return;
    flakes.clearRect(0,0,side,side);
    const light=Math.min(1,Math.max(0,(litUntil-time)/1300));
    let i=0;
    for(const p of points.slice(0,43+Math.round(57*light))){
      i++;
      const x=p.x+.045*Math.sin(t*p.s+p.a),y=(p.y+t*.052*p.s)%1;
      const opacity=Math.max(0,Math.min(1,(.48-Math.hypot(x-.53,y-.49))/.16));
      const r=(.7+p.s*.65)*Math.min(side/450,1.2);
      flakes.globalAlpha=opacity*(.49+light*.36);
      flakes.fillStyle=i%3?'#ddf9ff':'#ffd384';
      if(i%9===0)sparkle(flakes,x*side,y*side,r*2.3);
      else{flakes.beginPath();flakes.arc(x*side,y*side,r,0,Math.PI*2);flakes.fill();}
    }
  }
  function loop(now){
    if(!visible())return;
    if(now-lastDraw>46){draw(now);lastDraw=now;}
    frame=requestAnimationFrame(loop);
  }
  function reschedule(){
    cancelAnimationFrame(frame);
    if(visible())frame=requestAnimationFrame(loop);
  }
  const observer=new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    sky.classList.toggle('paused',!onScreen);
    syncVideo();reschedule();
  });
  observer.observe(sky);
  document.addEventListener('visibilitychange',()=>{syncVideo();reschedule();});
  new ResizeObserver(sizeSky).observe(sky);sizeSky();updatePause();

  const pad=$('#ink'), pen=pad.getContext('2d'), strokes=[];
  const save=$('#save'), wipe=$('#wipe'), undo=$('#undo'), prompt=$('#prompt'), manual=$('#manual');
  let pointer=null, prevLink='';
  function stroke(ctx,path,wid,hei,size){
    ctx.lineWidth=size;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle='#113944';
    ctx.beginPath();
    const start=path[0];ctx.moveTo(start.x*wid,start.y*hei);
    if(path.length===1){ ctx.arc(start.x*wid,start.y*hei,size*.5,0,Math.PI*2);ctx.fill();return; }
    for(let n=1;n<path.length;n++) ctx.lineTo(path[n].x*wid,path[n].y*hei);
    ctx.stroke();
  }
  function redraw(){
    pen.clearRect(0,0,pad.clientWidth,pad.clientHeight);
    strokes.forEach(path=>stroke(pen,path,pad.clientWidth,pad.clientHeight,2.9));
    prompt.hidden=!!strokes.length;
    save.disabled=wipe.disabled=undo.disabled=!strokes.length;
  }
  function changed(){
    if(prevLink){URL.revokeObjectURL(prevLink);prevLink='';}
    manual.hidden=true;
    $('#privacy').textContent='笔迹只留在这台设备，刷新前记得保存。';redraw();
  }
  function inkPoint(e){
    const box=pad.getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n));
    const path=strokes[strokes.length-1];
    const pt={x:clamp((e.clientX-box.left)/box.width),y:clamp((e.clientY-box.top)/box.height)};
    const last=path[path.length-1];path.push(pt);
    stroke(pen,last?[last,pt]:[pt],box.width,box.height,2.9);
  }
  new ResizeObserver(()=>{prepare(pad,pen);redraw();}).observe(pad);
  pad.addEventListener('pointerdown',e=>{
    if(pointer!==null||e.button!==0)return;
    e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);strokes.push([]);
    inkPoint(e);changed();
  });
  pad.addEventListener('pointermove',e=>{if(e.pointerId===pointer)inkPoint(e);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>pad.addEventListener(name,e=>{if(e.pointerId===pointer)pointer=null;}));
  undo.addEventListener('click',()=>{if(pointer===null){strokes.pop();changed();}});
  wipe.addEventListener('click',()=>{if(pointer===null){strokes.length=0;changed();}});
  save.addEventListener('click',()=>{
    if(!strokes.length)return;
    const c=document.createElement('canvas');c.width=1500;c.height=880;
    const g=c.getContext('2d');g.fillStyle='#0a2530';g.fillRect(0,0,1500,880);
    g.fillStyle='#f8f1df';g.fillRect(56,56,1388,768);
    g.strokeStyle='#ae8443';g.lineWidth=2;g.strokeRect(78,78,1344,724);
    g.fillStyle='#935035';g.font='bold 25px sans-serif';
    g.fillText('V O Y A G E      /      W I N T E R    E X P R E S S',144,165);
    g.font='italic 102px Georgia,serif';g.fillText('05',1204,211);
    g.fillStyle='#173c42';g.font='600 53px VoyageSerif,serif';g.fillText('我的第五站',140,260);
    g.setLineDash([6,9]);g.beginPath();g.moveTo(143,662);g.lineTo(1357,662);g.stroke();g.setLineDash([]);
    g.font='600 32px VoyageSerif,serif';g.fillText('愿你偶尔也有空，坐一班不用赶的车。',143,750);
    g.fillStyle='#b0782e';sparkle(g,1316,731,36);sparkle(g,1264,711,12);
    const factor=Math.min(1190/pad.clientWidth,340/pad.clientHeight);
    const dw=pad.clientWidth*factor,dh=pad.clientHeight*factor;
    g.translate((1500-dw)/2,463-dh/2);
    strokes.forEach(path=>stroke(g,path,dw,dh,Math.max(4.8,2.9*factor)));
    if(prevLink) URL.revokeObjectURL(prevLink);
    c.toBlob(blob=>{
      if(!blob)return;
      prevLink=URL.createObjectURL(blob);
      manual.href=prevLink;manual.hidden=false;
      const a=document.createElement('a');a.href=prevLink;a.download='Voyage-05.png';a.click();
      $('#privacy').textContent='车票已生成。若没有自动下载，可打开图片保存。';
    },'image/png');
  });
})();
