'use strict';
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const number = i => String(i+1).padStart(2,'0');
const projects = [
  {
    title:'FujiVision', repo:'fujivision', year:2026, image:'fuji',
    tag:['光律 · AI 相机配方','Computational photography'],
    tools:['Android','Java','Vision AI','USB / PTP'],
    text:[
      ['看到喜欢的光线时，我想把那种感觉直接带进相机。光律从一张参考照片出发，分析场景，再把色彩、明暗和白平衡整理成一套富士直出配方。','相机能不能正确执行这套配方，和画面本身一样重要。在 X-T50 上，可以通过 USB 写入 C1 到 C7 自定义档位。写入前备份，写入后回读核对，试完还能恢复原来的设置。'],
      ['When I see a particular light, I want to carry that feeling straight into the camera. FujiVision looks at a reference shot and turns its color, contrast and white balance into a Fujifilm recipe.','The last step happens on the camera itself. On the X-T50, the app can write to custom slots C1 through C7 over USB. It backs up the settings first, reads them back to verify the change and lets me restore my previous look.']
    ]
  },
  {
    title:'Aether Motion', repo:'aether-motion', year:2026, visual:'torus',
    tag:['创意编程 · SVG 动效','Creative coding · SVG motion'],
    tools:['SVG','JavaScript','Node.js','CLI'],
    live:'https://panxing318.github.io/aether-motion/#covers',
    text:[
      ['一张 GitHub 项目封面能不能像一段片头，打开就动起来？在 Aether Motion 里，输入仓库名，选好场景、颜色和节奏，就能导出一张自带动画的 SVG。','我把编辑参数也留在文件里。以后想换字或调速度，把它拖回编辑器就能接着做。封面本身不需要脚本、外部字体或在线渲染服务。'],
      ['Could a GitHub README open like the title sequence of a film? Aether Motion takes a repository name, a scene, a palette and a tempo, then renders a self-contained animated SVG.','The file carries its own editing settings. Drop it back into the editor to change the title or speed. The cover needs no scripts, remote fonts or rendering service.']
    ]
  },
  {
    title:'AlphaView Pro', repo:'AlphaView', year:2026, image:'alpha',
    tag:['金融科技 · 多市场看盘终端','Fintech · Market terminal'],
    tools:['React','TypeScript','Supabase','Recharts'],
    text:[
      ['看行情时，我常在两个尺度之间切换。先看看整个市场在动什么，再回到某一根 K 线，追问当时发生了什么。AlphaView 把 A 股、ETF、基金、黄金、美股和指数放进同一个工作台。','从自选列表进入多周期图表，叠加成交量和技术指标，再回看提醒与 AI 复盘。每一步都围绕一个问题展开，这次变化值得继续跟踪吗？'],
      ['I move between two scales when I look at markets. I start with the wider picture, then return to a single candle to see what happened. AlphaView brings Chinese and US stocks, ETFs, funds, gold and indices into one workspace.','A watchlist opens into multi-timeframe charts, volume and indicators. Alerts and AI-assisted reviews give me a way to revisit a move and decide what deserves a closer look.']
    ]
  },
  {
    title:'VocaVerse', repo:'VocaVerse', year:2025, visual:'voice',
    tag:['语音交互 · AI 语言练习','Speech · AI language practice'],
    tools:['Whisper','GPT-4','TTS'],
    text:[
      ['能跟读一句话，却未必能接住对方的下一个问题。我想给口语练习加一点意外，让下一轮对话随着刚说出口的内容改变。','VocaVerse 把语音识别、生成式对话与发音反馈连在一起。可以从日常情景开始，也可以模拟一场面试，沿着自己的回答继续追问。'],
      ['Repeating a sentence is one thing. Responding to an unexpected follow-up is harder. I wanted my language practice to change direction with the answers I actually gave.','VocaVerse connects speech recognition, generative dialogue and pronunciation feedback. Start with a daily situation or a mock interview and let each answer shape the next question.']
    ]
  }
];

let lang=0, scene=0, selected=-1, playing=false;
const names=[['雪山','潮汐','光门'],['Summit','Tide','Portal']];
const dialog=$('#project');
const gallery=$('#gallery');
const header=$('#header');
const hero=$('#home');
const navLinks=$$('nav a');
const sections=$$('main>section');
const sound=$('#sound');
const choose=(zh,en)=> lang ? en : zh;

const reveal = new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    entry.target.classList.remove('waiting');
    reveal.unobserve(entry.target);
  }
},{rootMargin:'50px 0px'});
function watchReveal(){
  $$('.reveal').forEach(el=>{
    if(el.getBoundingClientRect().top>innerHeight && !reduced.matches) {
      el.classList.add('waiting');
      reveal.observe(el);
    }
  });
}

function artwork(p) {
  const view = p.image ? '<img src="assets/'+p.image+'.webp" alt="" loading="lazy">' :
    '<canvas data-art="'+p.visual+'"></canvas>';
  return '<span class="visual" aria-hidden="true">'+view+'</span>';
}
function displayPieces(){
  gallery.innerHTML=projects.map((p,i)=>
    '<button class="piece reveal" aria-haspopup="dialog" data-project="'+i+'">'+artwork(p)+
    '<span class="piece-info"><span><strong>'+p.title+'</strong><small>'+p.tag[lang]+
    '</small></span><span class="year mono">'+p.year+'</span>'+icon('ne')+'</span></button>'
  ).join('');
  window.dispatchEvent(new Event('gallerychange'));
}
const ext=' target="_blank" rel="noopener noreferrer"';
function showProject(i){
  selected=i;
  const p=projects[i];
  const mainLink=p.live || 'https://github.com/panxing318/'+p.repo;
  $('#detail').innerHTML=artwork(p)+'<div class="story"><div class="kicker mono">'+number(i)+' / '+p.year+
    '</div><h2 id="project-title">'+p.title+'</h2>'+p.text[lang].map(t=>'<p>'+t+'</p>').join('')+
    '<div class="stack mono">'+p.tools.map(t=>'<span>'+t+'</span>').join('')+'</div>'+
    '<div class="links"><a class="cta" href="'+mainLink+'"'+ext+'>'+
    (p.live?choose('打开编辑器','Try editor'):choose('查看项目','View project'))+icon('ne')+'</a>'+
    (p.live?'<a href="https://github.com/panxing318/'+p.repo+'"'+ext+'>GitHub '+icon('ne')+'</a>':'')+
    '<button id="another">'+choose('下一个','Next')+' '+icon('right')+'</button></div></div>';
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  $('#dismiss').focus({preventScroll:true});
  $('#another').onclick=()=>showProject((i+1)%projects.length);
  window.dispatchEvent(new Event('gallerychange'));
}
gallery.addEventListener('click',e=>{
  const piece=e.target.closest('.piece');
  if(piece)showProject(Number(piece.dataset.project));
});
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
};
$('#dismiss').onclick=()=>dialog.close();
dialog.onclose=()=>{selected=-1;$('#detail').replaceChildren();window.dispatchEvent(new Event('gallerychange'))};
$$('.layout').forEach((b,i)=>b.onclick=()=>{
  $$('.layout').forEach(el=>el.setAttribute('aria-pressed',el===b));
  gallery.classList.toggle('list',!!i);
});

function syncScene(){
  $$('.scene').forEach((el,i)=>el.classList.toggle('active',i===scene));
  $('#num').textContent=number(scene);
  $('#caption').textContent=number(scene)+' / '+names[lang][scene];
  $('.track i').style.transform='translateX('+(scene*100)+'%)';
  if(audio) audio.setScene(scene);
}
function move(step){scene=(scene+step+3)%3;syncScene()}
$('#next').onclick=()=>move(1);
$('#prev').onclick=()=>move(-1);
let touch;
hero.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
hero.addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX;
  const dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6)move(dx<0?1:-1);
  touch=null;
},{passive:true});
function menu(open){
  document.body.classList.toggle('expanded',open);
  $('#menu').setAttribute('aria-expanded',open);
  $('main').inert=open;
  $('footer').inert=open;
}
$('#menu').onclick=()=>menu(!document.body.classList.contains('expanded'));
$$('header a').forEach(a=>a.addEventListener('click',()=>menu(false)));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('expanded')){menu(false);$('#menu').focus()}
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input')||document.body.classList.contains('expanded'))return;
  const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!step)return;
  if(dialog.open)showProject((selected+step+projects.length)%projects.length);
  else if(scrollY<hero.clientHeight*.55)move(step);
});
function onScroll(){
  header.classList.toggle('pinned',scrollY>50);
  let idx=sections.findLastIndex(s=>s.getBoundingClientRect().top<=innerHeight*.38);
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)idx=3;
  navLinks.forEach((a,i)=>{
    if(i===idx)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  if(scrollY<hero.clientHeight && !reduced.matches)
    $('.landscape').style.transform='translateY('+scrollY*.22+'px)';
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>700)menu(false);onScroll()});

function soundLabel(){
  const label=playing?choose('关闭环境音','Mute ambient sound'):choose('开启环境音','Enable ambient sound');
  sound.setAttribute('aria-label',label);
  sound.title=label;
  sound.setAttribute('aria-pressed',playing);
}
function soundscape(){
  const ctx=new AudioContext(), volume=ctx.createGain(), filter=ctx.createBiquadFilter();
  volume.gain.value=0;
  volume.connect(ctx.destination);
  filter.type='lowpass';
  filter.connect(volume);
  const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
  const values=noise.getChannelData(0);
  for(let i=0;i<values.length;i++)values[i]=Math.random()-.5;
  const wind=ctx.createBufferSource();
  wind.buffer=noise;wind.loop=true;wind.connect(filter);wind.start();
  const layers=[.1,.045,.024,.018].map((level,i)=>{
    const tone=ctx.createOscillator(), gain=ctx.createGain(), lfo=ctx.createOscillator(), depth=ctx.createGain();
    tone.connect(gain).connect(volume);gain.gain.value=level;
    lfo.frequency.value=.045+i*.028;depth.gain.value=level*.6;
    lfo.connect(depth).connect(gain.gain);lfo.start();tone.start();return tone;
  });
  return {
    async toggle(on){
      if(on)await ctx.resume();
      volume.gain.setTargetAtTime(on ? .37 : 0,ctx.currentTime,.24);
      if(!on)setTimeout(()=>{if(!playing||document.hidden)ctx.suspend()},1300);
    },
    setScene(i){
      const chords=[[110,165,220,329.63],[98,146.83,220,293.66],[130.81,164.81,196,329.63]];
      filter.frequency.setTargetAtTime([480,880,260][i],ctx.currentTime,.6);
      layers.forEach((o,j)=>o.frequency.setTargetAtTime(chords[i][j],ctx.currentTime,.35));
    }
  };
}
let audio;
sound.onclick=async()=>{
  if(!audio){audio=soundscape();audio.setScene(scene)}
  playing=!playing;
  soundLabel();
  await audio.toggle(playing);
};
document.addEventListener('visibilitychange',()=>{if(playing)audio.toggle(!document.hidden)});

function setLanguage(i){
  lang=i;
  document.documentElement.lang=lang?'en':'zh-CN';
  document.title=choose('Muyan — 创意编程、AI 系统与数据智能','Muyan — Creative Coding, AI Systems & Data');
  $$('[data-en]').forEach(el=>{
    el.dataset.zh??=el.textContent;
    el.textContent=el.dataset[lang?'en':'zh'];
  });
  $$('[data-label]').forEach(el=>{
    el.dataset.cn??=el.getAttribute('aria-label');
    el.setAttribute('aria-label',lang?el.dataset.label:el.dataset.cn);
  });
  $('#lang').setAttribute('aria-label',choose('View in English','切换到中文'));
  $$('.piece-info small').forEach((s,i)=>s.textContent=projects[i].tag[lang]);
  soundLabel();syncScene();onScroll();
  window.dispatchEvent(new Event('languagechange'));
}
$('#lang').onclick=()=>{
  setLanguage(1-lang);
  try{localStorage.setItem('muyan-language',String(lang))}catch{}
};
displayPieces();
try{lang=Number(localStorage.getItem('muyan-language')==='1')}catch{}
setLanguage(lang);
watchReveal();
