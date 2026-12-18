'use strict';
// All drawings are local. Hidden canvases stop requesting frames.
(()=>{
  const TAU=Math.PI*2, {sin,cos,pow,PI}=Math;
  function fit(canvas){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  }

  // Circles are threaded along a trefoil. Two perpendicular vectors at each
  // point define its cross section, projected onto a gently tilting camera.
  function torus(ctx,w,h,t){
    ctx.fillStyle='#e4e3df';ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(w*.5,h*.51);
    const scale=Math.min(w/8.4,h/7.6);
    ctx.scale(scale,scale);
    ctx.rotate(-.31);
    const tilt=.95+.24*Math.sin(t*.5);
    const turn=.34+.24*sin(t*.36);
    const rings=[];
    for(let i=0;i<246;i++){
      const a=(i/246+t*.012)*TAU;
      const x=sin(a)+2*sin(2*a), y=cos(a)-2*cos(2*a), z=-sin(3*a);
      const vx=cos(a)+4*cos(2*a),vy=-sin(a)+4*sin(2*a),vz=-3*cos(3*a);
      const len=Math.hypot(vx,vy,vz),nl=Math.hypot(vx,vy);
      const nx=-vy/nl,ny=vx/nl;
      const bx=-vz*ny/len,by=vz*nx/len,bz=nl/len;
      const points=new Path2D(),r=.65+.04*cos(a*6+t*.5);
      for(let j=0;j<=56;j++){
        const u=TAU*j/56, c=r*cos(u),s=r*sin(u);
        const xx=x+nx*c+bx*s,yy=y+ny*c+by*s,zz=z+bz*s;
        const dx=xx*cos(turn)+zz*sin(turn),dz=zz*cos(turn)-xx*sin(turn);
        points.lineTo(dx,yy*cos(tilt)-dz*sin(tilt));
      }
      points.closePath();
      rings.push({points,depth:y*sin(tilt)+(z*cos(turn)-x*sin(turn))*cos(tilt),lit:i<28});
    }
    ctx.lineWidth=1.25/Math.max(30,scale);
    for(const r of rings.sort((a,b)=>a.depth-b.depth)){
      ctx.fillStyle='#e4e3df';ctx.fill(r.points);
      ctx.strokeStyle=r.lit?'#fa421a':'#131313';ctx.stroke(r.points);
    }
    ctx.restore();
  }
  function voice(ctx,w,h,t){
    const g=ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#ff692c');g.addColorStop(.52,'#ff4716');g.addColorStop(1,'#d62706');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(0,h*.50);
    // A stack of offset sound envelopes
    for(let j=0;j<86;j++){
      const v=j/85, phase=v*4.3+t*.84;
      ctx.beginPath();
      for(let k=0;k<=240;k++){
        const u=k/240;
        const c=u-.5+.09*sin(phase*.89);
        const env=Math.exp(-c*c*14);
        const l=sin(u*16-phase)*.22+sin(u*7.3+phase)*.17+cos(u*19+phase*1.2)*.045;
        const y=(env*l+(v-.5)*.14+sin(phase+u*7)*.047)*h;
        ctx.lineTo(u*w,y);
      }
      ctx.strokeStyle='rgba(255,246,220,'+(.2+.65*v)+')';
      ctx.lineWidth=Math.max(.8,w/700);ctx.stroke();
    }
    ctx.restore();
  }

  const art=$('#art'), tempo=$('#tempo'), density=$('#density'), play=$('#play');
  let active=!reduced.matches, mode=0, time=1, px=.5,py=.5,targetX=.5,targetY=.5;
  function readPointer(e){
    const r=art.getBoundingClientRect();
    targetX=Math.max(0,Math.min(1,(e.clientX-r.x)/r.width));
    targetY=Math.max(0,Math.min(1,(e.clientY-r.y)/r.height));
    $('#coord-x').textContent=targetX.toFixed(2);
    $('#coord-y').textContent=targetY.toFixed(2);
    if(!active){px=targetX;py=targetY;draw(art)}
  }
  art.addEventListener('pointermove',readPointer);
  art.addEventListener('pointerdown',readPointer);
  // Two independent sets of Gaussian walks. Rotating between them keeps
  // each sampled increment Gaussian while making a continuous animation.
  const walks=Array.from({length:100},()=>{
    let x=0,y=0;
    return Array.from({length:220},()=>{
      const r=Math.sqrt(-2*Math.log(1-Math.random())), a=Math.random()*TAU;
      x+=r*sin(a);y+=r*cos(a);
      return [x,y];
    });
  });
  function syncHint(){
    const hints=[
      ['在画布上移动，改变线条的走向。喜欢哪一帧，就把它存成壁纸。','Move across the canvas to bend the lines. Save a frame as your wallpaper.'],
      ['左右移动，让波峰错开。上下移动，调整浪的高度。','Move sideways to shift the crests. Move up and down to set their height.'],
      ['移动指针，改变椭圆的倾角和宽度，看看轨道如何交叠。','Move to change the tilt and width of each ellipse and watch their paths cross.'],
      ['用蒙特卡洛模拟画一组随机路径。左右调趋势，上下调波动。','Monte Carlo paths. Move sideways to adjust the drift and vertically to change the spread.']
    ];
    $('.note').textContent=hints[mode][lang];
  }
  syncHint();
  window.addEventListener('languagechange',syncHint);
  function draw(c){
    const ctx=c.getContext('2d'),w=c.clientWidth||c.width,h=c.clientHeight||c.height;
    const line=Math.min(w/850,h/380), n=Number(density.value);
    ctx.fillStyle='#121212';ctx.fillRect(0,0,w,h);
    ctx.lineWidth=Math.max(.65,line*.75);
    if(mode===0){
      const mx=.6+(px-.5)*.34+.06*sin(time*.42),my=.29+(py-.5)*.37;
      ctx.beginPath();ctx.arc(w*mx,h*my,Math.min(h*.17,w*.13),0,TAU);
      ctx.fillStyle='#ff5021';ctx.fill();
      for(let i=0;i<n;i++){
        const d=i/(n-1), z=d*4+time*.45;
        ctx.beginPath();
        for(let j=0;j<=320;j++){
          const x=j/320;
          const peak=(a,b)=>Math.exp(-pow((x-a)/b,2));
          const spine=.19*peak(.34+.09*sin(z*.86)+.21*(px-.5),.105)+.16*peak(.76+.12*cos(z),.14);
          const folds=.073*sin(x*12+z)+.04*sin(x*26-z)+.023*cos(x*37+z*2.5)+.01*sin(x*86-z);
          const mask=pow(sin(PI*x),.55);
          const y=.52+d*.4+(folds-spine)*mask*(1.55-py*.74)+.13*(py-.5);
          ctx.lineTo(x*w,h*y);
        }
        ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fillStyle='#121212';ctx.fill();
        ctx.strokeStyle='rgba(241,238,231,'+(.18+.78*sin(PI*(.08+d*.91)))+')';
        ctx.stroke();
      }
    } else if(mode===1){
      for(let i=0;i<n;i++){
        const v=i/n, phase=v*4.6+time;
        ctx.beginPath();
        for(let j=0;j<=310;j++){
          const x=j/310;
          const y=sin(x*10.2+phase+px*5)*.22*cos(phase*.68)+cos(x*13.4-phase)*.14;
          ctx.lineTo(x*w,h*(.5+y*sin(x*PI)*(1.35-py*.68)+(v-.5)*.18));
        }
        ctx.strokeStyle=i%12<3?'#ff521f':'rgba(242,239,230,.67)';ctx.stroke();
      }
    } else if(mode===3){
      const a=time*.4, cx=cos(a),cy=sin(a);
      for(let i=n-1;i>=0;i--){
        ctx.beginPath();ctx.moveTo(0,h*.5);
        walks[i].forEach(([x,y],k)=>{
          const u=(k+1)/220, dy=(x*cx+y*cy)*(.004+.01*py);
          ctx.lineTo(w*u,h*(.5+dy+(.5-px)*u*.68));
        });
        ctx.lineWidth=i<3?line*1.65:Math.max(.7,line*.78);
        ctx.strokeStyle=i<3?'#ff5021':'rgba(240,237,229,.36)';
        ctx.stroke();
      }
    } else {
      ctx.save();ctx.translate(w*.5,h*.5);
      const r=Math.min(w*.38,h*.42);
      ctx.rotate(time*.15);
      for(let i=0;i<n;i++){
        const v=i/n, a=v*PI;
        ctx.beginPath();
        ctx.ellipse(r*.15*cos(2*a+time),0,r*(.69+.3*sin(a*3+time)),r*(.17+py*.37),a+sin(a*4+time*.6)*px,0,TAU);
        ctx.strokeStyle=v<.3?'#ff5021':'rgba(242,239,230,.75)';ctx.stroke();
      }
      ctx.restore();
    }
  }
  function syncPlay(){
    play.setAttribute('aria-pressed',active);
    const label=active?choose('暂停','Pause'):choose('播放','Play');
    play.title=label;play.setAttribute('aria-label',label);
    play.innerHTML=active?'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 24 24"><path d="M6 4v16l13-8Z"/></svg>';
  }
  syncPlay();
  window.addEventListener('languagechange',syncPlay);
  play.onclick=()=>{active=!active;syncPlay();wake()};
  density.oninput=()=>draw(art);
  $$('.modes button').forEach((b,i)=>b.onclick=()=>{
    mode=i;syncHint();$$('.modes button').forEach(el=>el.setAttribute('aria-pressed',el===b));
    draw(art);
  });
  $('#save').onclick=()=>{
    const frame=document.createElement('canvas');
    const ratio=art.clientWidth/art.clientHeight;
    frame.width=Math.round(2880*Math.min(1,ratio));
    frame.height=Math.round(frame.width/ratio);
    draw(frame);
    frame.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='Muyan-'+['Ridges','Tides','Orbits','Walks'][mode]+'.png';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    });
  };

  const sky=$('#weather');
  const motes=Array.from({length:125},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  let drift=0;
  hero.addEventListener('pointermove',e=>drift=e.clientX/innerWidth-.5);
  function atmosphere(ctx,w,h,t){
    ctx.clearRect(0,0,w,h);
    if(reduced.matches)return;
    for(const [u,v,z,q] of motes){
      const x=((u+t*(.004+z*.009)+.024*sin(t*.35+v*30)+drift*z*.024)%1)*w;
      const y=((v+t*(scene===2?.23:scene===1?-.025:.024)*(.3+z)+1000)%1)*h;
      const a=.29*(.5+.5*sin(t*.8+q*TAU))*(x<w*.35?.35:1);
      ctx.fillStyle='rgba(255,248,241,'+a+')';
      ctx.fillRect(x,y,.8+z,scene===2?3+11*z:.85+z);
    }
  }

  const visible=new Set(),observed=new Set();
  let raf=0,last=0;
  function render(c,now){
    const w=c.clientWidth,h=c.clientHeight;
    if(!w||!h)return;
    const ctx=c.getContext('2d');
    if(c===art)draw(c);
    else if(c===sky)atmosphere(ctx,w,h,now/1000);
    else (c.dataset.art==='torus'?torus:voice)(ctx,w,h,reduced.matches?0:now/1000);
  }
  function animate(c){return c===art?active:!reduced.matches}
  function frame(now){
    raf=0;
    if(document.hidden)return;
    const live=[...visible].filter(c=>animate(c) && (!dialog.open||dialog.contains(c)));
    if(!live.length)return;
    const delta=now-last;
    if(delta>=1000/30-1){
      last=now;
      if(active&&visible.has(art)){
        time+=Math.min(delta,50)*.00015*Number(tempo.value);
        px+=(targetX-px)*.15;py+=(targetY-py)*.15;
      }
      for(const c of live)render(c,now);
    }
    wake();
  }
  function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
  const seen=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting&&observed.has(entry.target)){
        visible.add(entry.target);render(entry.target,performance.now());
      }else visible.delete(entry.target);
    }
    wake();
  });
  const size=new ResizeObserver(entries=>{
    for(const {target:c} of entries){fit(c);render(c,performance.now())}
  });
  function mount(){
    for(const c of observed)if(!c.isConnected){
      seen.unobserve(c);size.unobserve(c);visible.delete(c);observed.delete(c);
    }
    for(const c of $$('canvas'))if(!observed.has(c)){
      observed.add(c);size.observe(c);seen.observe(c);
    }
    wake();
  }
  mount();
  window.addEventListener('gallerychange',mount);
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',()=>{
    active=!reduced.matches;syncPlay();
    for(const c of visible)render(c,0);
    wake();
  });
})();
