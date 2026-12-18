'use strict';
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const engine = fieldEngine($('#field'), $('#typefield'), reduced);

let lang = 0,
  shape = 0,
  chapter = -1,
  step = 0,
  volumeOn = false,
  player;
try {
  lang = Number(localStorage.getItem('muyan-language') === '1');
} catch {}
const L = (zh, en) => (lang ? en : zh);
const micro = (n) => ('0' + (n + 1)).slice(-2);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const icon = (name, cls = '') =>
  '<svg aria-hidden="true" class="' + cls + '"><use href="#' + name + '"/></svg>';
const arrow = icon('arrow', 'ne');
const home = $('#home'),
  header = $('header'),
  stage = $('.theatre'),
  art = $('#artboard'),
  intro = $('.intro'),
  bottom = $('.bottom'),
  arch = $('.architecture'),
  night = $('#night'),
  call = $('#call'),
  mapPanel = $('#map');
const links = $$('nav a');
let inScene = false,
  scrollFrame,
  progress = 0,
  lastNav = -1;
const dialog = $('#reader');
function updateChapter(i) {
  chapter = i;
  const c = systems[i];
  $$('#steps button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  $('#architecture-copy').innerHTML = '<div class="enter"><h2>' + c.title[lang] + '</h2></div>';
  showMap(i);
}
function goToChapter(i) {
  const y = ((home.offsetHeight - stage.offsetHeight) * [2.13, 3.07, 4.15][i]) / 4.35;
  window.scrollTo({ top: y, behavior: reduced.matches ? 'instant' : 'smooth' });
}
function syncScroll() {
  scrollFrame = null;
  const y = scrollY,
    travel = home.offsetHeight - stage.offsetHeight;
  const p = (progress = clamp(y / travel, 0, 1) * 4.35),
    small = innerWidth <= 760 && innerHeight > 570;
  const a = ease((p - 0.04) / 0.905),
    d = ease((p - 0.13) / 0.32),
    introAlpha = 1 - ease(p / 0.45),
    callAlpha = ease((p - 0.46) / 0.4) * (1 - ease((p - 1.19) / 0.33)),
    archAlpha = ease((p - 1.51) / 0.35);
  const i = p < 2.63 ? 0 : p < 3.62 ? 1 : 2;
  if (chapter !== i) updateChapter(i);
  if (p > 0 || inScene) {
    if (!inScene || p === 0) engine.reset();
    if (p < 1.14) engine.scroll(shape, 1, ease((p - 0.04) / 0.91), d);
    else if (p < 2.27) engine.scroll(1, 3, ease((p - 1.14) / 0.77), d);
    else if (p < 3.31) engine.scroll(3, 4, ease((p - 2.28) / 0.69), d);
    else engine.scroll(4, 5, ease((p - 3.32) / 0.65), d);
  }
  inScene = p > 0;
  const zoom = reduced.matches ? 1 : 1 + 0.125 * Math.sin(a * Math.PI);
  art.style.left = (small ? 50 : 71.5 - 44 * a) + '%';
  art.style.top = (small ? 67 - 38 * a : 49 + 2 * a) + '%';
  art.style.transform = 'translate(-50%,-50%) scale(' + zoom + ')';
  $('#shadow').style.opacity = 1 - d;
  $('.drag-note').style.visibility = p > 0.1 ? 'hidden' : '';
  night.style.opacity = d;
  $('.gateMark').style.opacity = reduced.matches ? 0 : ease((p - 0.36) / 0.09) * (1 - ease((p - 0.54) / 0.1));
  art.style.opacity = p > 0.9 ? 1 : 0.96 + 0.04 * Math.cos(2 * Math.PI * p);
  intro.style.opacity = introAlpha;
  intro.style.translate = '0 ' + -70 * (1 - introAlpha) + 'px';
  bottom.style.opacity = introAlpha;
  call.style.opacity = callAlpha;
  call.inert = callAlpha < 0.35;
  call.style.translate = '0 ' + (reduced.matches ? 0 : 45 * (1 - callAlpha) * (p < 1 ? 1 : -1)) + 'px';
  art.style.opacity = 1 - 0.64 * archAlpha - 0.18 * callAlpha;
  mapPanel.style.opacity = arch.style.opacity = archAlpha;
  mapPanel.style.transform =
    'translateY(-50%) scale(' + (reduced.matches ? 1 : 0.83 + 0.17 * archAlpha) + ')';
  mapPanel.inert = archAlpha < 0.35;
  journeyScroll(p, travel);
  arch.style.translate = '0 ' + 40 * (1 - archAlpha) + 'px';
  intro.inert = bottom.inert = p > 0.3;
  arch.inert = mapPanel.inert;
  header.classList.toggle('dark', p > 0.3 && y < travel + stage.clientHeight - 48);
  header.classList.toggle('solid', y > 26);
  $('#progress').style.transform =
    'scaleX(' + clamp(y / (document.documentElement.scrollHeight - innerHeight)) + ')';
  const passed = (id) => $(id).getBoundingClientRect().top < innerHeight * 0.43;
  const idx = passed('#notes')
    ? 5
    : passed('#projects')
      ? 4
      : passed('#lab')
        ? 3
        : p > 1.53
          ? 2
          : p > 0.48
            ? 1
            : 0;
  if (idx !== lastNav) {
    links.forEach((l, j) =>
      j === idx ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current'),
    );
    lastNav = idx;
  }
  const principle = $('#principle').getBoundingClientRect();
  tunnel = clamp((innerHeight - principle.top) / (innerHeight + principle.height));
  if (principle.top < innerHeight && principle.bottom > 0) {
    $$('.idea p').forEach((row, j) => {
      const a = reduced.matches ? 1 : ease((tunnel - 0.06 - j * 0.07) / 0.23);
      row.style.opacity = 0.14 + 0.86 * a;
      row.style.transform = 'translate(' + (1 - a) * (j % 2 ? 86 : -86) + 'px,' + (1 - a) * 58 + 'px)';
    });
  }
  const notesTop = $('#notes').getBoundingClientRect().top;
  if (notesTop < innerHeight * 1.5 && notesTop > -innerHeight * 1.8) {
    const ratio = clamp((innerHeight - notesTop) / innerHeight);
    arcRise = reduced.matches ? 1 : ease((ratio - 0.08) / 0.74);
    arrange();
  }
  const rect = $('footer').getBoundingClientRect();
  footerProgress = clamp((innerHeight - rect.top) / rect.height);
  $('.verse').style.transform = reduced.matches ? '' : 'translateY(' + (1 - footerProgress) * 64 + 'px)';
  if (reduced.matches) {
    drawOcean(0);
    drawVortex(0);
  }
}
function schedule() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(syncScroll);
}
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', () => {
  if (innerWidth > 760) menu(false);
  schedule();
  arrange();
  redraw();
});
function menu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#menu').setAttribute('aria-expanded', open);
  $('main').inert = $('footer').inert = open;
}
$('#menu').onclick = () => menu(!document.body.classList.contains('menu-open'));
$$('header a').forEach((l) => l.addEventListener('click', () => menu(false)));
function changeShape(delta) {
  shape = (shape + delta + 3) % 3;
  $('#serial').textContent = micro(shape);
  $('.fig').style.setProperty('--step', 100 * shape + '%');
  $('#formName').textContent = ['NEURAL KNOT', 'LATENT ORB', 'DATA TORUS'][shape];
  engine.change(shape);
  if (player) player.tune(shape);
}
$('#back').onclick = () => changeShape(-1);
$('#next').onclick = () => changeShape(1);
$('#inside').onclick = () => read('system', chapter);
function labels() {
  document.documentElement.lang = lang ? 'en' : 'zh-CN';
  document.title = L('Muyan — 企业智能架构、数据与金融科技', 'Muyan — AI Systems, Data & Fintech');
  $$('[data-en]').forEach((el) => {
    el.dataset.zh ??= el.textContent;
    el.textContent = lang ? el.dataset.en : el.dataset.zh;
  });
  $$('[data-label]').forEach((el) => {
    el.dataset.cn ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label', lang ? el.dataset.label : el.dataset.cn);
  });
  $('#lang').setAttribute('aria-label', L('View in English', '切换到中文'));
  $('#steps').innerHTML = systems.map((c) => '<button>' + c.tab[lang] + '</button>').join('');
  $$('#steps button').forEach((b, i) => (b.onclick = () => goToChapter(i)));
  startJourney();
  updateChapter(Math.max(0, chapter));
  renderLab();
  renderStories();
  updateSound();
  schedule();
}
$('#lang').onclick = () => {
  lang = 1 - lang;
  labels();
  try {
    localStorage.setItem('muyan-language', String(lang));
  } catch {}
};
function updateSound() {
  const label = volumeOn ? L('关闭环境音', 'Mute ambience') : L('开启环境音', 'Enable ambience');
  $('#sound').title = label;
  $('#sound').setAttribute('aria-label', label);
  $('#sound').setAttribute('aria-pressed', volumeOn);
}
function synth() {
  const ac = new AudioContext(),
    amp = ac.createGain();
  amp.gain.value = 0;
  amp.connect(ac.destination);
  const voices = [0.09, 0.06, 0.042, 0.021, 0.012].map((level, i) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      lfo = ac.createOscillator(),
      depth = ac.createGain();
    o.connect(g).connect(amp);
    g.gain.value = level;
    depth.gain.value = level * 0.72;
    lfo.frequency.value = 0.06 + 0.027 * i;
    lfo.connect(depth).connect(g.gain);
    lfo.start();
    o.start();
    return o;
  });
  return {
    tune(i) {
      const base = [110, 98, 130.81][i];
      voices.forEach((o, n) =>
        o.frequency.setTargetAtTime(base * [1, 1.5, 2, 2.25, 3][n], ac.currentTime, 0.37),
      );
    },
    set(on) {
      if (on) ac.resume();
      amp.gain.setTargetAtTime(on ? 0.53 : 0, ac.currentTime, 0.18);
      if (!on)
        setTimeout(() => {
          if (!volumeOn || document.hidden) ac.suspend();
        }, 1150);
    },
  };
}
$('#sound').onclick = () => {
  player ??= synth();
  volumeOn = !volumeOn;
  player.tune(shape);
  player.set(volumeOn);
  updateSound();
};
document.addEventListener('visibilitychange', () => {
  if (player) player.set(!document.hidden && volumeOn);
});

// A deterministic local case. Both the plotted values and the decomposition
// come from the same four records. No network, generated SQL or external API.
const base = [
  [
    { n: 9000, b: 90 },
    { n: 1000, b: 80 },
  ],
  [
    { n: 7500, b: 90 },
    { n: 2500, b: 200 },
  ],
];
const rate = (o) => o.b / o.n;
const total = (rows) => rows.reduce((a, r) => ({ n: a.n + r.n, b: a.b + r.b }), { n: 0, b: 0 });
const [old, now] = base.map(total);
const whatIf = base[1].reduce((sum, o, i) => sum + o.n * rate(base[0][i]), 0);
const mix = whatIf / now.n - rate(old),
  within = rate(now) - whatIf / now.n;
const pct = (x, d = 2) => (100 * x).toFixed(d) + '%';
const pp = (x) => (x >= 0 ? '+' : '') + (x * 100).toFixed(2) + L(' 个百分点', ' pp');
const format = (x) => Math.round(x).toLocaleString('en-US');
let share = 25;
function renderLab() {
  const names = [L('核对口径', 'Definition'), L('拆解变化', 'Attribution'), L('情景模拟', 'Scenario')];
  $('.lab-steps').innerHTML = names
    .map(
      (name, i) =>
        '<button aria-pressed="' +
        (i === step) +
        '"><span class="micro">' +
        micro(i) +
        '</span>' +
        name +
        '</button>',
    )
    .join('');
  $$('.lab-steps button').forEach(
    (b, j) =>
      (b.onclick = () => {
        step = j;
        renderLab();
        $$('.lab-steps button')[j].focus({ preventScroll: true });
      }),
  );
  const rows = [
    ...base[0].map((r, i) => [
      L(['常用设备', '新设备'][i], ['Known device', 'New device'][i]),
      r,
      base[1][i],
    ]),
    [L('合计', 'Total'), old, now],
  ];
  let figure, body, meta;
  if (step === 0) {
    figure =
      '<div class="table-wrap"><table><thead><tr><th>' +
      L('交易分组', 'Segment') +
      '</th><th>' +
      L('上周', 'Last week') +
      '</th><th>' +
      L('本周', 'This week') +
      '</th></tr></thead><tbody>' +
      rows
        .map(
          ([label, ...cells]) =>
            '<tr><td>' +
            label +
            '</td>' +
            cells
              .map(
                (c) => '<td><b>' + pct(rate(c)) + '</b><small>' + c.b + ' / ' + format(c.n) + '</small></td>',
              )
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table><small>' +
      L(
        '单元格显示拦截率和拦截笔数 / 交易总笔数。',
        'Each cell shows the rate and flagged / total transactions.',
      ) +
      '</small></div>';
    meta = L('两周各 10,000 笔交易', '10,000 payments each week');
    body =
      '<h4>' +
      pct(rate(old)) +
      ' <span>→</span> ' +
      pct(rate(now)) +
      '</h4><p>' +
      L(
        '本周多拦截了 120 笔。新设备的拦截率保持在 8%，但它在交易中的占比从 10% 变成了 25%。如果设备结构不变，结果会怎样？',
        'There were 120 more flags. The new-device flag rate held at 8%, but its share of traffic rose from 10% to 25%. How much of the increase came from that shift?',
      ) +
      '</p>';
  } else if (step === 1) {
    const b = [rate(old), mix, within, rate(now)],
      offset = [0, b[0], b[0] + b[1], 0];
    figure =
      '<div class="waterfall" role="img" aria-label="' +
      L(
        '拦截率变动分解，分组结构贡献 1.05 个百分点，组内变化贡献 0.15 个百分点',
        'Mix adds 1.05 percentage points and within-group rates add 0.15',
      ) +
      '">' +
      b
        .map(
          (n, i) =>
            '<div><span style="bottom:' +
            offset[i] * 2800 +
            '%;height:' +
            n * 2800 +
            '%"><b>' +
            (i === 0 || i === 3 ? pct(n) : '+' + (100 * n).toFixed(2)) +
            '</b></span><small>' +
            [L('上周', 'Prior'), L('结构', 'Mix'), L('组内', 'Rate'), L('本周', 'Now')][i] +
            '</small></div>',
        )
        .join('') +
      '</div><small>' +
      L(
        '增量的单位为百分点。先替换分组占比，再更新组内拦截率。',
        'Changes in percentage points. Mix first, then rates.',
      ) +
      '</small>';
    meta = L('结构变化贡献了本次增量的', 'Share of increase explained by mix');
    body =
      '<h4>' +
      pct(mix / (mix + within), 1) +
      '</h4><p>' +
      L(
        '沿用上周各组的拦截率，按本周交易量计算，预计拦截 275 笔。交易结构变化贡献 105 笔，常用设备组拦截率从 1% 升至 1.2%，再增加 15 笔。',
        'Applying last week’s group rates to this week’s traffic gives 275 flags. The mix explains 105 additional flags. The known-device rate rose from 1% to 1.2%, adding 15 more.',
      ) +
      '</p>';
  } else {
    meta = L('模拟拦截率', 'Simulated flag rate');
    body =
      '<h4 id="projected"></h4><p id="impact"></p><p>' +
      L(
        '拦截率不能单独说明风险变高。下一步应核对新设备识别规则和渠道变化，再比较已完成人工复核的样本。',
        'The flag rate alone cannot establish higher risk. Check device definitions, traffic sources and reviewed outcomes before changing policy.',
      ) +
      '</p>';
    figure =
      '<div class="sliderPanel"><label for="share">' +
      L('新设备交易占比', 'New-device share') +
      '<output for="share"></output></label><input type="range" min="0" max="60" value="' +
      share +
      '" id="share"><div class="extents"><span>0%</span><span>60%</span></div><div class="split"><i></i></div><div class="extents"><span id="known"></span><span id="new"></span></div><small>' +
      L(
        '固定本周各组拦截率和 10,000 笔总量，仅改变分组占比。',
        'Hold this week’s rates and volume fixed. Only the mix changes.',
      ) +
      '</small></div>';
  }
  const evidence = [
    L(
      '模拟指标目录 M-07 · 拦截率 = 拦截笔数 ÷ 全部交易笔数。样本内每笔交易有唯一编号，按设备是否首次出现分组。',
      'Demo catalog M-07 · Flagged transactions divided by all transactions. Each ID is unique and split by first device appearance.',
    ),
    L(
      '结构贡献 = (25% − 10%) × (8% − 1%) = 1.05 个百分点。组内贡献 = 75% × (1.2% − 1%) = 0.15 个百分点。分解顺序会影响归属。',
      'Mix = (25% − 10%) × (8% − 1%) = 1.05 pp. Rate = 75% × (1.2% − 1%) = 0.15 pp. Attribution depends on the order of substitution.',
    ),
    L(
      '情景计算 = 新设备占比 × 8% + 常用设备占比 × 1.2%。这里只做条件计算，不能推断实际欺诈率。',
      'Scenario = new-device share × 8% + known-device share × 1.2%. This calculation cannot estimate actual fraud incidence.',
    ),
  ];
  $('#experiment').innerHTML =
    '<div class="result enter"><div><small class="tagline">' +
    meta +
    '</small>' +
    body +
    '</div><div class="data">' +
    figure +
    '</div></div>' +
    '<div class="lab-footer"><details><summary>' +
    L('查看计算依据', 'Inspect calculation') +
    '</summary><p>' +
    evidence[step] +
    '</p></details><button id="advance">' +
    (step === 2 ? L('重新实验', 'Restart') : names[step + 1]) +
    icon('arrow') +
    '</button></div>';
  $('#advance').onclick = () => {
    step = (step + 1) % 3;
    if (!step) share = 25;
    renderLab();
    $('#advance').focus({ preventScroll: true });
  };
  if ($('#receipt')) receipt();
  if (step === 2) {
    const slider = $('#share');
    slider.oninput = () => {
      share = +slider.value;
      const r = share / 100,
        o = (1 - r) * rate(base[1][0]) + r * rate(base[1][1]);
      $('#experiment output').textContent = share + '%';
      $('#projected').textContent = pct(o);
      $('#impact').textContent = L(
        '预计拦截约 ' + Math.round(now.n * o) + ' 笔，相对本周观察值变化 ' + pp(o - rate(now)) + '。',
        'About ' + Math.round(now.n * o) + ' flags, a change of ' + pp(o - rate(now)) + ' from this week.',
      );
      $('#known').textContent = L('常用设备 ', 'Known ') + format((1 - r) * now.n);
      $('#new').textContent = L('新设备 ', 'New ') + format(r * now.n);
      $('.split i').style.width = share + '%';
    };
    slider.oninput();
  }
}

// Perspective reading rail. The time-step spring settles on an article after a drag.
const arc = $('#arc'),
  TAU = 2 * Math.PI;
let cardPos = 0,
  goal = 0,
  velocity = 0,
  drag = null,
  ignoreClick = false,
  arcRise = 1,
  tilt = 0,
  targetTilt = 0,
  railFrame = 0,
  last = 0;
function mod(n, size) {
  return ((n % size) + size) % size;
}
function arrange() {
  const cards = $$('.poster', arc);
  if (!cards.length) return;
  const size = cards[0].offsetWidth + Math.max(14, innerWidth * 0.014);
  const gap = innerWidth > 760 ? 0.39 : 0.51;
  const selected = mod(Math.round(cardPos), notes.length);
  $('#noteCount').textContent = micro(selected) + ' / 06';
  for (const [i, el] of cards.entries()) {
    const diff = mod(i - cardPos + 3, 6) - 3;
    const ang = diff * gap,
      rad = size / Math.sin(gap),
      depth = rad * (1 - Math.cos(ang));
    const x = rad * Math.sin(ang),
      r = 1 - arcRise;
    el.style.transform =
      'translate(-50%,-50%) translate3d(' +
      x * (1 - r * 0.55) +
      'px,' +
      r * (48 + 50 * Math.abs(diff)) +
      'px,' +
      (-depth * 0.63 - r * 240) +
      'px) rotateY(' +
      -ang * 42 +
      'deg) rotateX(' +
      (tilt * (1 - Math.abs(diff) * 0.14) + r * 12) +
      'deg) rotate(' +
      -diff * r * 14 +
      'deg)';
    el.style.zIndex = 10 - Math.round(Math.abs(diff) * 2);
    el.style.opacity = clamp((2.99 - Math.abs(diff)) * 3) * (0.34 + 0.66 * arcRise);
    el.tabIndex = selected === i ? 0 : -1;
    el.setAttribute('aria-current', selected === i ? 'true' : 'false');
  }
}
function railTick(stamp) {
  railFrame = 0;
  const dt = clamp((stamp - last) / 1000, 1 / 180, 0.034);
  last = stamp;
  if (!drag) {
    velocity += (goal - cardPos) * 158 * dt;
    velocity *= Math.exp(-18 * dt);
    cardPos += velocity * dt;
  }
  tilt += (targetTilt - tilt) * 0.14;
  if (reduced.matches) {
    cardPos = goal;
    velocity = 0;
    tilt = 0;
  }
  if (!drag && Math.abs(goal - cardPos) < 0.0005 && Math.abs(velocity) < 0.01) {
    cardPos = goal;
    velocity = 0;
  }
  arrange();
  if (!reduced.matches && ((!drag && cardPos !== goal) || Math.abs(targetTilt - tilt) > 0.01)) wake();
}
function wake() {
  if (!railFrame) railFrame = requestAnimationFrame(railTick);
}
function advanceRail(d) {
  goal = Math.round(goal) + d;
  wake();
}
$('#prev-note').onclick = () => advanceRail(-1);
$('#next-note').onclick = () => advanceRail(1);
arc.onpointerdown = (e) => {
  if (e.button !== 0) return;
  drag = { start: e.clientX, last: e.clientX, t: performance.now(), pos: cardPos, id: e.pointerId };
  ignoreClick = false;
  velocity = 0;
};
arc.onpointermove = (e) => {
  if (!drag) {
    targetTilt =
      clamp((e.clientY - arc.getBoundingClientRect().top) / arc.clientHeight - 0.5, -0.5, 0.5) * -10;
    wake();
    return;
  }
  const dist = e.clientX - drag.start;
  if (Math.abs(dist) > 6) {
    ignoreClick = true;
    arc.setPointerCapture(e.pointerId);
  }
  if (ignoreClick) {
    const w = $('.poster').offsetWidth;
    const now = performance.now();
    velocity = clamp(((drag.last - e.clientX) * 1000) / Math.max(10, now - drag.t) / w, -6, 6);
    cardPos = drag.pos - dist / w;
    goal = cardPos;
    drag.last = e.clientX;
    drag.t = now;
    arrange();
  }
};
function endDrag() {
  if (!drag) return;
  if (ignoreClick) {
    if (performance.now() - drag.t > 100) velocity = 0;
    goal = Math.round(cardPos + velocity * 0.15);
  } else goal = Math.round(cardPos);
  drag = null;
  wake();
}
arc.onpointerup = arc.onpointercancel = endDrag;
arc.onpointerleave = () => {
  targetTilt = 0;
  if (drag && !arc.hasPointerCapture(drag.id)) endDrag();
  wake();
};
arc.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  advanceRail(e.key === 'ArrowLeft' ? -1 : 1);
  $$('.poster')[mod(goal, 6)].focus({ preventScroll: true });
});
function renderStories() {
  arc.innerHTML = notes
    .map(
      (o, i) =>
        '<button class="poster" aria-haspopup="dialog"><span class="poster-id micro">N° ' +
        micro(i) +
        ' / ' +
        o.key +
        '</span><canvas aria-hidden="true"></canvas><span class="poster-text"><strong>' +
        o.title[lang] +
        '</strong>' +
        arrow +
        '</span><span class="sub">' +
        o.subtitle[lang] +
        '</span></button>',
    )
    .join('');
  $$('.poster').forEach(
    (b, i) =>
      (b.onclick = (e) => {
        if (!ignoreClick || e.detail === 0) {
          goal = Math.round(cardPos) + mod(i - Math.round(cardPos) + 3, 6) - 3;
          wake();
          read('note', i);
        }
        ignoreClick = false;
      }),
  );
  studio();
  arrange();
  redraw();
}
let group = 'note',
  item = 0;
const groups = { note: notes, work: projects, system: systems };
function read(g, i) {
  group = g;
  item = i;
  const o = groups[g][i];
  dialog.classList.toggle('sandbox', g === 'work');
  $('#sheet').innerHTML =
    '<div class="eyebrow micro"><i></i>' +
    micro(i) +
    ' / ' +
    o.key +
    '</div><h2 id="title">' +
    o.title[lang] +
    '</h2>' +
    (o.subtitle ? '<p class="dek">' + o.subtitle[lang] + '</p>' : '') +
    (g === 'note' && i >= 4 ? '<div id="mini"></div>' : '') +
    (o.flow
      ? '<div class="pipeline">' +
        o.flow.map((s, j) => '<span>' + s + '</span>').join(icon('arrow')) +
        '</div>'
      : '') +
    o.parts.map((t) => '<h3>' + t[lang] + '</h3><p>' + t[2 + lang] + '</p>').join('') +
    '<button id="pageNext" class="text-link">' +
    (g === 'note'
      ? L('下一篇', 'Next note')
      : g === 'work'
        ? L('下一个项目', 'Next project')
        : L('下一层', 'Next layer')) +
    icon('arrow') +
    '</button>';
  if (g === 'work') prototypeView(i);
  else if ($('#mini')) mini(i);
  $('#pageNext').onclick = () => page(1);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#close').focus({ preventScroll: true });
}
function page(d) {
  read(group, mod(item + d, groups[group].length));
  if (group === 'note') advanceRail(d);
}
$('#close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close();
};
dialog.onclose = () => {
  if (group === 'note') $$('.poster')[item].focus({ preventScroll: true });
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
    menu(false);
    $('#menu').focus();
    return;
  }
  if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.target.matches('input,select')) return;
  const direction = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (!direction) return;
  if (dialog.open) page(direction);
  else if (progress < 0.1) changeShape(direction);
  else if (progress > 1.6 && scrollY < home.offsetHeight - innerHeight * 0.68)
    goToChapter(mod(chapter + direction, 3));
});

// Six procedurally drawn covers. No raster artwork or fonts from a CDN.
const ocean = $('#ocean'),
  vortex = $('#vortex');
let activeVortex = false,
  tunnel = 0,
  dxMouse = 0,
  dyMouse = 0;
$('#principle').onpointermove = (e) => {
  const r = vortex.getBoundingClientRect();
  dxMouse = (e.clientX / r.width - 0.5) * 0.13;
  dyMouse = ((e.clientY - r.top) / r.height - 0.5) * 0.14;
};
$('#principle').onpointerleave = () => {
  dxMouse = dyMouse = 0;
};
function drawVortex(t) {
  const c = vortex.getContext('2d'),
    w = vortex.clientWidth,
    h = vortex.clientHeight;
  if (!w || !h) return;
  const n = w > 700 ? 66 : 36,
    m = w > 700 ? 38 : 24;
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w * (0.5 + dxMouse), h * (0.5 + dyMouse));
  const p = reduced.matches ? 0 : tunnel;
  c.fillStyle = '#acd8ff';
  const chars = '01#%*+·<>:[]{}';
  c.textAlign = 'center';
  for (let v = 0; v < m; v++) {
    const z = (v / m + t * 0.043 + p * 0.88) % 1;
    const r = 0.13 + z * z * 0.65;
    const a0 = 0.42 * Math.sin(z * 4 + p * 5) + p * 1.25 + t * 0.097;
    c.font = Math.round(7 + z * 9) + 'px Mono,monospace';
    for (let u = 0; u < n; u++) {
      const a = (u / n) * TAU + a0;
      const scale = r * (1 + 0.105 * Math.sin(a * 5 + z * 5 - t * 0.33));
      const x = scale * Math.cos(a) * w,
        y = scale * Math.sin(a) * h;
      c.globalAlpha = 0.08 + 0.55 * z * (0.53 + 0.47 * Math.cos(a * 4 - z * 8 + t * 0.31));
      if (u % 4 || v % 2) c.fillRect(x, y, 0.9 + 1.7 * z, 0.9 + 1.7 * z);
      else c.fillText(chars[(u + v + Math.floor(t)) % chars.length], x, y);
    }
  }
  c.restore();
}
let footerProgress = 0,
  posters = [],
  artTime = 0,
  drawTime = 0,
  activeRail = false,
  activeOcean = false,
  paintFrame = 0;
function fit(c) {
  const d = Math.min(2, devicePixelRatio),
    w = c.clientWidth,
    h = c.clientHeight;
  if (!w || !h) return;
  c.width = Math.round(w * d);
  c.height = Math.round(h * d);
  c.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
}
function redraw() {
  posters = $$('.poster canvas');
  posters.forEach((c, i) => {
    fit(c);
    cover(c, i, artTime);
  });
  fit(ocean);
  drawOcean(artTime);
  fit(vortex);
  drawVortex(artTime);
  paint();
}
function cover(canvas, i, t) {
  const c = canvas.getContext('2d'),
    s = canvas.clientWidth,
    h = canvas.clientHeight;
  const { cos, sin, PI, pow } = Math;
  c.clearRect(0, 0, s, h);
  c.save();
  c.translate(s * 0.5, h * 0.5);
  let unit = Math.min(s, h) / 260;
  c.scale(unit, unit);
  c.strokeStyle = c.fillStyle = ['#0755ff', '#b9ecff', '#ffffff', '#1b52ff', '#649eff', '#0039e9'][i];
  c.lineWidth = 1.1;
  if (i === 0) {
    c.scale(1, 0.5);
    c.rotate(PI / 4);
    for (let j = 0; j < 16; j++) {
      const z = j - 7.5,
        a = sin(t + j * 0.14) * 0.19;
      c.save();
      c.translate(z * 9.6, z * 9.6);
      c.rotate(a);
      c.globalAlpha = 0.42 + j * 0.035;
      c.strokeRect(-70, -70, 140, 140);
      for (let k = 0; k < 14; k++) c.fillRect(k * 10 - 70, -70, 1.4, 2);
      c.restore();
    }
  } else if (i === 1) {
    c.font = '11px Mono,monospace';
    const chars = '.:!+=01#%';
    for (let y = -10; y <= 10; y++)
      for (let x = -11; x <= 11; x++) {
        const d = Math.hypot(x, y);
        if (d > 11) continue;
        const f = cos(d * 0.92 + t + x * 0.39) * sin(y * 0.58 - t * 0.37);
        c.globalAlpha = 0.35 + 0.65 * (f * 0.5 + 0.5);
        c.fillText(chars[Math.round((f + 1) * 4)], 10 * x - 3, y * 10 + 4);
      }
  } else if (i === 2) {
    for (let j = 0; j < 50; j++) {
      const a = (j / 50) * TAU + 0.14 * t;
      c.beginPath();
      c.ellipse(53 * cos(a), 53 * sin(a), 55, 22 + 14 * sin(3 * a + t), a + 0.5 * t, 0, TAU);
      c.stroke();
    }
  } else if (i === 3) {
    for (let j = 0; j < 33; j++) {
      const v = j / 33;
      c.beginPath();
      for (let x = -120; x <= 120; x += 2)
        c.lineTo(
          x,
          Math.sin(x * 0.034 + v * 3 + t) * 53 + Math.sin(x * 0.088 - v * 2 + t * 0.47) * 23 + (v - 0.5) * 76,
        );
      c.stroke();
    }
  } else if (i === 4) {
    for (let j = 0; j < 560; j++) {
      let a = 2.4 * j + t * 0.17,
        r = 4.6 * Math.sqrt(j);
      const x = r * cos(a),
        y = r * sin(a);
      c.globalAlpha = 0.58 + 0.42 * sin(0.07 * x + t);
      c.fillRect(x, y, 4 + 1.8 * cos(a * 2), 4 + 1.8 * cos(a * 2));
    }
  } else {
    for (let j = 0; j < 52; j++) {
      const a = (j / 52) * PI;
      c.beginPath();
      c.ellipse(0, 0, 107, 48 + 37 * sin(2 * a + t), a + 0.36 * sin(5 * a + t), 0, TAU);
      c.stroke();
    }
  }
  c.restore();
}
function drawOcean(t) {
  const w = ocean.clientWidth,
    h = ocean.clientHeight,
    c = ocean.getContext('2d');
  if (!w || !h) return;
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#cbe9ff';
  c.font = '12px Mono,monospace';
  const cols = Math.ceil(w / 10),
    rows = 29;
  for (let j = 0; j < rows; j++) {
    const v = j / rows;
    for (let col = 0; col < cols; col++) {
      const u = col / cols,
        x = col * 10;
      const z = Math.sin(u * 7 + v * 2 + t * 0.48) + 0.38 * Math.sin(u * 13 - v * 4 - t * 0.35);
      const y = (0.47 + 0.69 * v + 0.13 * z + 0.17 * (1 - footerProgress)) * h;
      c.globalAlpha = 0.11 + 0.5 * v + 0.13 * Math.cos(t + col * 0.069 + j * 0.26);
      if (j % 5 === 0) c.fillText('01+·:'[(j + col + Math.floor(t)) % 5], x, y);
      else c.fillRect(x, y, 1.5 + v, 1.5 + v);
    }
  }
}
function paint() {
  if (!paintFrame && !reduced.matches && !document.hidden && (activeRail || activeOcean || activeVortex))
    paintFrame = requestAnimationFrame(render);
}
function render(stamp) {
  paintFrame = 0;
  if (stamp - drawTime > 40) {
    artTime += Math.min(0.09, (stamp - drawTime) / 1000);
    drawTime = stamp;
    if (activeRail)
      posters.forEach((c, i) => {
        if (Math.abs(mod(i - cardPos + 3, 6) - 3) < 2.48) cover(c, i, artTime);
      });
    if (activeOcean) drawOcean(artTime);
    if (activeVortex) drawVortex(artTime);
  }
  paint();
}
const observe = new IntersectionObserver((entries) => {
  for (const e of entries)
    if (e.target === arc) activeRail = e.isIntersecting;
    else if (e.target === vortex) activeVortex = e.isIntersecting;
    else activeOcean = e.isIntersecting;
  paint();
});
observe.observe(arc);
observe.observe(ocean);
observe.observe(vortex);
document.addEventListener('visibilitychange', paint);
reduced.addEventListener('change', redraw);
labels();
syncScroll();
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        e.target.classList.add('enter');
        revealObserver.unobserve(e.target);
      }
  },
  { threshold: 0.1 },
);
$$('.sectionHead,.workbench,.ticket').forEach((el) => revealObserver.observe(el));

// Small, transparent teaching models. Values and labels are illustrative.
function mini(i) {
  const ml = i === 4;
  const explanation = ml
    ? L(
        '12 笔模拟交易按模型分数排序。实心格为已确认风险，蓝色区域为送审范围。',
        '12 synthetic payments ordered by score. Solid dots mark known risks. Blue cells are sent to review.',
      )
    : L(
        '对“不允许提前赎回”做一次单头注意力演示。固定另外三个分数，改变“不”的相关性分数，看看 Softmax 如何重新分配权重。',
        'A toy attention head reads “No early redemption allowed”. Change the score for “No” and watch softmax redistribute weight across all four words.',
      );
  $('#mini').innerHTML =
    '<div class="micro">INTERACTIVE / ' +
    (ml ? 'CLASSIFICATION' : 'ATTENTION') +
    '</div><p>' +
    explanation +
    '</p><div id="modelGraph"></div><label for="tune">' +
    (ml ? L('送审阈值', 'Review threshold') : L('“不”的相关性分数', 'Score for “No”')) +
    '<output for="tune" id="weight"></output></label><input type="range" id="tune" value="65" min="' +
    (ml ? 0 : -300) +
    '" max="' +
    (ml ? 95 : 400) +
    '"><div id="outcome" aria-live="polite"></div>';
  const knob = $('#tune');
  knob.oninput = () => {
    const value = knob.value / 100;
    $('#weight').textContent = value.toFixed(2);
    if (ml) {
      const scores = [0.97, 0.93, 0.84, 0.78, 0.72, 0.69, 0.6, 0.52, 0.43, 0.34, 0.2, 0.08],
        risk = [0, 1, 3, 6, 9];
      let sent = 0,
        found = 0;
      $('#modelGraph').innerHTML =
        '<div class="pred">' +
        scores
          .map((n, i) => {
            const yes = n >= value,
              positive = risk.includes(i);
            if (yes) {
              sent++;
              if (positive) found++;
            }
            return (
              '<i class="' + (yes ? 'flagged' : '') + '" title="' + n + '">' + (positive ? '●' : '○') + '</i>'
            );
          })
          .join('') +
        '</div>';
      $('#outcome').textContent = L(
        '送审 ' +
          sent +
          ' 笔，其中 ' +
          found +
          ' 笔是真实风险。精确率 ' +
          pct(found / sent, 0) +
          '，召回率 ' +
          pct(found / risk.length, 0) +
          '。',
        sent +
          ' reviewed, ' +
          found +
          ' confirmed. Precision ' +
          pct(found / sent, 0) +
          ', recall ' +
          pct(found / risk.length, 0) +
          '.',
      );
    } else {
      const logits = [value, 1.2, 1, 1.4],
        normalizer = logits.reduce((z, v) => z + Math.exp(v), 0);
      const rows = L(['不', '允许', '提前', '赎回'], ['No', 'early', 'redemption', 'allowed']).map(
        (word, j) => [word, (100 * Math.exp(logits[j])) / normalizer],
      );
      $('#modelGraph').innerHTML = rows
        .map(
          ([name, n]) =>
            '<div class="score"><span style="width:' +
            n +
            '%"></span><b>' +
            name +
            '</b><code>' +
            n.toFixed(1) +
            '%' +
            '</code></div>',
        )
        .join('');
      $('#outcome').textContent = L(
        '权重 = exp(分数) ÷ 所有 exp(分数) 之和。分数为教学设定，单个注意力头的权重不能直接代表模型的结论。',
        'Weight = exp(score) divided by the sum of all exponentials. Scores are illustrative. The weights of one head cannot establish what a model concluded.',
      );
    }
  };
  knob.oninput();
}
