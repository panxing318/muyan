'use strict';
const projects = [
  {
    key: 'AIR BANKING',
    title: ['空中银行', 'Air bank'],
    subtitle: ['把同一通服务接到不同渠道', 'Continue a case across channels'],
    parts: [
      [
        '给坐席留一张接力单',
        'Continuity across desks',
        '客户从手机银行进入远程服务时，先确认能否共享摘要。通话中断后，换一位坐席也能通过同一个业务编号找到待办。未授权的内容留在原会话。',
        'Confirm consent when moving from mobile to remote service. Reuse the case ID after a disconnect, keeping unapproved content in the original session.',
      ],
      [
        '怎么判断服务变好了',
        'Measuring service',
        '把同一问题七天内的重复来电和跨渠道重复描述次数放在一起看。单纯缩短通话时长，可能只是让客户多打了一通电话。',
        'Count seven-day repeat calls by issue alongside repeated explanations across channels. Shorter calls can mask extra contacts.',
      ],
    ],
  },
  {
    key: 'KNOWLEDGE / RAG',
    title: ['企业级知识库', 'Enterprise knowledge'],
    subtitle: ['让每一条回答回到原文', 'Follow an answer back to its source'],
    parts: [
      [
        '把权限放在召回之前',
        'Scope before retrieval',
        '在索引里保留文档的生效范围和访问标签。检索时只在当前可见集合中排序，引用返回前再校验一次。点开上方角色，可以比较同一句问题能得到的不同证据。',
        'Keep validity windows and access labels in the index. Rank only visible sources and recheck before returning citations. Compare the evidence across roles above.',
      ],
      [
        '让文档也能退场',
        'Retiring a document',
        '撤回版本时，先更新读取策略，再异步清理向量、倒排索引和回答缓存。用旧问题回放，检查答案里有没有残留的引用。',
        'Block a retired version on read, then purge its embeddings, keyword entries and cached answers. Replay old questions to catch stale citations.',
      ],
    ],
  },
  {
    key: 'AGENT WORKSPACE',
    title: ['企业级 AI 平台', 'Agent workspace'],
    subtitle: ['让 Agent 提方案，由人确认变更', 'Plan, inspect and approve a change'],
    parts: [
      [
        '让一线需求变成可审查的改动',
        'A reviewable change',
        '坐席希望摘要里能看到制度出处。规划助手读取模板，执行助手在隔离分支生成改动，只读审查助手检查差异。每次授权只对应一个工具和资源。',
        'A desk needs source citations in its summary. A planner reads the template, an executor edits a sandbox branch and a read-only reviewer checks the diff. Scope each grant to one tool and resource.',
      ],
      [
        '把运行过程留给下一位工程师',
        'Reproducibility',
        '保存模板版本、工具输入摘要和测试结果。用脱敏工单回归验证权限、缺失引用和超时路径，再交给发布流程。',
        'Store template revision, masked tool inputs and test results. Replay redacted cases for permission, citation and timeout paths before release.',
      ],
    ],
  },
  {
    key: 'AI METRICS',
    title: ['AI 数据指标体系', 'AI metrics'],
    subtitle: ['从一次调用算到一次有效解决', 'Measure cost per resolved case'],
    parts: [
      [
        '先定义“解决”',
        'Define resolution',
        '以工单为单位连接会话、工具调用与七日回访。统计满足质检、未转人工且七日内无同问题复联的工单，重复推理只增加成本，不增加解决数。',
        'Join sessions, tool calls and seven-day follow-up by ticket. Count QA-passed resolutions with no escalation or repeat contact. Retries add cost without adding resolutions.',
      ],
      [
        '同步看服务质量',
        'Read the guardrails',
        '比较模型版本时按业务难度和渠道分层。监测越权、无依据回答和长尾时延。遇到高风险请求，合规地转人工也有独立价值。',
        'Compare versions by case difficulty and channel. Watch access violations, unsupported answers and tail latency. Appropriate escalations have a separate value.',
      ],
    ],
  },
  {
    key: 'PRIVATE INFERENCE',
    title: ['开源模型内网部署', 'Private inference'],
    subtitle: ['估算显存，再做一次灰度演练', 'Size memory and rehearse a rollout'],
    parts: [
      [
        '从模型文件到内网服务',
        'From artifact to endpoint',
        '先核对模型许可、来源和校验值，离线导入制品。内网推理服务按版本注册，由网关统一鉴权、限流并记录脱敏追踪。',
        'Check license, provenance and checksums before offline import. Register versioned endpoints behind an authenticated gateway with quotas and redacted traces.',
      ],
      [
        '容量需要实测',
        'Validate under load',
        '上方只估算裸权重占用。还要为 KV 缓存、运行时、量化元数据和并发预留空间。用真实长度分布做压测，再看首个词元延迟和每秒吞吐。',
        'The estimate covers raw weights only. Reserve memory for KV cache, runtime, quantization metadata and concurrency. Test realistic lengths for first-token latency and throughput.',
      ],
    ],
  },
  {
    key: 'ML / DEEP LEARNING',
    title: ['银行机器学习与深度学习', 'ML in banking'],
    subtitle: ['比较交易分类与条款语义', 'Explore classification and attention'],
    parts: [
      [
        '预测和语言各自解决什么问题',
        'Two different tasks',
        '交易复核里，调高分数阈值会改变送审量和漏掉的风险。制度阅读里，一个否定词就可能改变条款的含义。两个实验分别展示分类阈值和注意力权重。',
        'A review threshold changes workload and missed risks. A single negation can reverse the meaning of a policy. The experiments illustrate classification and attention separately.',
      ],
      [
        '怎样验证',
        'Validation',
        '按时间划分训练集和验证集，控制事后信息泄漏。对语义模型加入否定、例外和跨版本用例，逐条验证答案与引文是否一致。',
        'Use chronological splits to avoid information leakage. For language models, check claims against citations on negations, exceptions and mixed revisions.',
      ],
    ],
  },
];

const visibleCards = new Set();
let cardFrame = 0,
  cardTime = 0;
const glassObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) visibleCards.add(e.target);
    else visibleCards.delete(e.target);
  });
  drawCards();
});
function studio() {
  glassObserver.disconnect();
  visibleCards.clear();
  $('#works').innerHTML = projects
    .map(
      (p, i) =>
        `<button class="glass" data-case="${i}" aria-haspopup="dialog"><span class="surface"><span class="micro">${micro(i)}　/　${p.key}</span><canvas aria-hidden="true"></canvas><span class="caseName"><strong>${p.title[lang]}</strong>${icon('plus')}</span><span>${p.subtitle[lang]}</span></span></button>`,
    )
    .join('');
  $$('.glass').forEach((el, i) => {
    el.onclick = () => read('work', i);
    el.onpointermove = (e) => {
      if (reduced.matches || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', x * 100 + '%');
      el.style.setProperty('--my', y * 100 + '%');
      $('.surface', el).style.transform =
        `rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 11}deg) translateZ(8px)`;
    };
    el.onpointerleave = () => ($('.surface', el).style.transform = '');
    glassObserver.observe(el);
  });
}
function drawCards(t = performance.now()) {
  if (cardFrame) cancelAnimationFrame(cardFrame);
  cardFrame = 0;
  if (!visibleCards.size || document.hidden) return;
  if (reduced.matches || t - cardTime >= 45) {
    cardTime = t;
    for (const el of visibleCards) motif($('canvas', el), +el.dataset.case, reduced.matches ? 0 : t * 0.001);
  }
  if (!reduced.matches) cardFrame = requestAnimationFrame(drawCards);
}
document.addEventListener('visibilitychange', () => drawCards());
window.addEventListener('resize', () => drawCards());
function motif(canvas, k, t) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.dataset.size !== w + ',' + h) {
    fit(canvas);
    canvas.dataset.size = w + ',' + h;
  }
  const c = canvas.getContext('2d'),
    { sin, cos, PI } = Math;
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  const a = Math.min(w / 290, h / 145);
  c.scale(a, a);
  c.lineWidth = 1.3;
  c.strokeStyle = c.fillStyle = '#063ecf';
  const line = (x, y, u, v) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  if (k === 0) {
    for (let i = -8; i <= 8; i++) {
      c.globalAlpha = 0.45 + 0.36 * cos(i * 0.32);
      c.beginPath();
      for (let x = -145; x <= 145; x += 2)
        c.lineTo(
          x,
          Math.pow(cos((x / 290) * PI), 2) *
            (sin(x * 0.045 + t * 1.8 + i * 0.16) * 44 + 2 * i + sin(x * 0.114 - t) * 7),
        );
      c.stroke();
    }
  } else if (k === 1) {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(0, 38 - i * 19 + sin(t * 1.6 + i) * 5);
      c.scale(1, 0.32);
      c.rotate(0.785 + 0.18 * sin(t + i * 0.2));
      c.fillStyle = `rgba(${25 + i * 40},${94 + i * 34},255,.79)`;
      c.fillRect(-68, -68, 136, 136);
      c.strokeRect(-68, -68, 136, 136);
      if (i === 4) for (let j = -40; j <= 39; j += 13) line(-42, j, j < 14 ? 40 : 10, j);
      c.restore();
    }
  } else if (k === 2) {
    c.font = '14px Mono';
    c.textAlign = 'center';
    for (let x = -11; x <= 11; x++)
      for (let y = -4; y <= 4; y++) {
        const z = Math.sin(t + x * 0.35 + y * 0.7);
        c.globalAlpha = 0.16 + 0.23 * (z + 1);
        c.fillText('01_+:'[Math.abs(x * 13 + y + Math.floor(t * 2)) % 5], x * 12, y * 15 + 4);
      }
    c.globalAlpha = 1;
    c.fillStyle = '#0734b5';
    c.beginPath();
    c.roundRect(-55, -35, 110, 70, 14);
    c.fill();
    c.strokeStyle = '#eefbff';
    c.lineWidth = 4;
    line(-27, -14, -11, 0);
    line(-11, 0, -27, 14);
    if (Math.floor(t * 2) % 2 === 0) line(2, 14, 26, 14);
  } else if (k === 3) {
    for (let j = 0; j < 27; j++) {
      const x = (j - 13) * 9,
        v = (0.5 + 0.5 * cos(t * 1.5 + j * 0.45)) * 34 + 18 + j * 2.1;
      const grad = c.createLinearGradient(0, 52 - v, 0, 54);
      grad.addColorStop(0, '#0234db');
      grad.addColorStop(1, '#2d82ff33');
      c.fillStyle = grad;
      c.fillRect(x - 3, 52 - v, 6, v);
      c.fillRect(x - 3, 42 - v, 6, 5);
    }
  } else if (k === 4) {
    const cube = (x, y, i) => {
      c.save();
      c.translate(x, y);
      c.globalAlpha = 0.72 + sin(t + i) * 0.26;
      c.fillStyle = '#3470f1';
      c.beginPath();
      c.moveTo(-30, -16);
      c.lineTo(0, -32);
      c.lineTo(30, -16);
      c.lineTo(30, 15);
      c.lineTo(0, 31);
      c.lineTo(-30, 15);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#abdeff';
      c.beginPath();
      c.moveTo(-30, -16);
      c.lineTo(0, -32);
      c.lineTo(30, -16);
      c.lineTo(0, 0);
      c.fill();
      line(0, 0, 0, 31);
      c.restore();
    };
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) cube((i - j) * 32, (i + j - 2) * 17 + 4 * sin(t * 1.8 + i + j), i - j);
  } else {
    const layers = [3, 6, 8, 5, 2].map((n, i) =>
      Array.from({ length: n }, (_, j) => [(i - 2) * 53, (j - (n - 1) * 0.5) * 16 + 5 * sin(t + i + j)]),
    );
    layers.forEach((rows, i) =>
      rows.forEach(([x, y], j) => {
        if (i)
          for (const [u, v] of layers[i - 1]) {
            c.globalAlpha = 0.23 + 0.2 * sin(t * 2 + y / 15 + v * 0.06);
            line(x, y, u, v);
          }
        c.globalAlpha = 1;
        c.beginPath();
        c.arc(x, y, 4 + 1.5 * cos(t * 3 - i + j), 0, 2 * PI);
        c.fill();
      }),
    );
  }
  c.restore();
}
function prototypeView(i) {
  $('.dek').insertAdjacentHTML(
    'afterend',
    `<section id="demo"><div class="micro">SANDBOX　/　${L('模拟数据', 'DEMO DATA')}</div><div class="demoBody"></div></section>`,
  );
  const body = $('.demoBody');
  function switches(labels, action, current = 0) {
    body.innerHTML = `<div class="switches">${labels.map((label) => `<button>${label}</button>`).join('')}</div><div id="display" aria-live="polite"></div>`;
    const buttons = $$('.switches button');
    const activate = (n) => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', n === j));
      action(n, $('#display'));
    };
    buttons.forEach((b, j) => (b.onclick = () => activate(j)));
    activate(current);
  }
  if (i === 0) {
    switches(L(['视频专席', '语音接续', '网点预约'], ['Video', 'Voice', 'Branch']), (n, d) => {
      const route = L(
        ['手机银行 → 视频专席', '视频中断 → 语音专席', '远程服务 → 网点预约台'],
        ['App → Video desk', 'Video dropped → Voice', 'Remote desk → Branch'],
      );
      const text = L(
        [
          '核对授权范围，坐席可以发起协同核验。',
          '复用服务编号，语音坐席接续咨询。涉及视频核验的步骤保持待办。',
          '生成待确认的到店预约，保留原工单，等客户选择时间。',
        ],
        [
          'Check consent and invite a specialist.',
          'Resume the consultation by voice with the same ID. Video checks remain pending.',
          'Keep this case and draft an appointment. A time still needs confirmation.',
        ],
      );
      d.innerHTML = `<b>${route[n]}</b><p>${text[n]}</p><code>TXN–0027 / ${callStep === 2 ? 'SUMMARY APPROVED' : 'NO SUMMARY'}</code><a href="#bank" class="text-link">${L('回到来电', 'Open call')}${arrow}</a>`;
      $('a', d).onclick = () => dialog.close();
    });
  } else if (i === 1) {
    switches(
      L(['访客', '坐席', '复核专员'], ['Guest', 'Desk', 'Reviewer']),
      (n, d) => {
        const docs = [
          [
            'v3 · §4.2 / p12',
            L(
              '设备变更后，转账可能进入人工核验流程。',
              'A device change may trigger manual transfer review.',
            ),
          ],
          [
            'v2 · §2 / p6',
            L(
              '进入人工队列后，复核专员应核对设备变更记录与工单时间。',
              'Reviewers compare the device event with the case timestamp.',
            ),
          ],
        ];
        d.innerHTML = `<b>${L('换了手机，转账为什么还在核验？', 'New phone. Why is my transfer pending?')}</b><p>${[L('没有可见的制度依据，停止生成。', 'No accessible evidence. Generation stopped.'), L('设备变更可能触发人工核验。具体原因仍需确认。', 'A device change can trigger review. The specific cause remains unconfirmed.'), L('设备变更可能触发核验。请对照变更记录和工单时间复查。', 'A device change can trigger review. Compare the event and case timestamps.')][n]}</p>${docs
          .slice(0, n)
          .map(
            ([ref, quote], j) =>
              `<details><summary>[${j + 1}] ${L(['服务手册', '复核规程'][j], ['Service guide', 'Review SOP'][j])} ${ref}</summary>${quote}</details>`,
          )
          .join('')}<code>ACL · ${n} / 2 ${L('条可见', 'visible')}</code>`;
      },
      1,
    );
  } else if (i === 2) {
    function prompt(stage) {
      const lines = L(
        [
          '读取坐席摘要模板，拟增加制度版本与引用页码。',
          '审查助手只读。是否允许执行助手修改沙箱模板一次？',
          '沙箱模板已更新。缺少可见来源时停止生成，等待人工处理。',
          '已拒绝写入。保留原模板，差异记录已归档。',
        ],
        [
          'Read the case template. Plan to include revision and page.',
          'Reviewer is read-only. Allow one sandbox edit by the build agent?',
          'Sandbox updated. Missing visible evidence now triggers manual review.',
          'Write denied. Original preserved and diff archived.',
        ],
      );
      body.innerHTML = `<div class="terminal"><code>$ ${['plan', 'review', 'build', 'cancel'][stage]} /desk/summary<br>${stage === 0 ? 'read ✓　edit ?' : stage === 1 ? '  case_id<br>+ source.revision<br>+ source.page' : stage === 2 ? 'edit × 1　tests 3/3 ✓' : 'edit × 0　grant = denied'}</code>${lines[stage]}</div><div class="switches"><button class="primary">${stage === 0 ? L('预览变更', 'Review diff') : stage === 1 ? L('允许一次', 'Allow once') : L('重试', 'Retry')}</button>${stage === 1 ? `<button>${L('拒绝', 'Deny')}</button>` : ''}</div>`;
      $('button', body).onclick = () => prompt(stage < 2 ? stage + 1 : 0);
      if (stage === 1) $$('button', body)[1].onclick = () => prompt(3);
    }
    prompt(0);
  } else if (i === 3) {
    body.innerHTML = `<b>${L('1,000 张工单 · 总推理成本 ¥360', '1,000 tickets · Inference cost ¥360')}</b><p>${L('其中 800 张通过质检且未转人工。改变七日内同一问题的复联数。', '800 passed QA without escalation. Vary seven-day repeat contacts within this group.')}</p><label for="repeatCount">${L('复联工单', 'Repeat tickets')} <output for="repeatCount"></output></label><input id="repeatCount" type="range" min="0" max="800" value="80" step="10"><div class="meter"><i></i></div><div id="display" aria-live="polite"></div>`;
    const r = $('input', body);
    r.oninput = () => {
      const n = 800 - r.value;
      $('output', body).textContent = r.value;
      $('.meter i').style.width = n / 10 + '%';
      $('#display').innerHTML =
        `<b>${L('有效解决率', 'Resolution rate')} ${pct(n / 1000, 0)}</b>　${L('每解决一单', 'Per resolution')} ${n ? '¥' + (360 / n).toFixed(2) : '—'}<code>${n} / 1,000 · ${n ? '¥360 / ' + n : L('暂无有效解决工单', 'No resolved tickets')}</code>`;
    };
    r.oninput();
  } else if (i === 4) {
    switches(['8B', '32B', '70B'], (n, d) => {
      d.innerHTML = `<label>${L('权重精度', 'Weight precision')} <select><option>BF16</option><option>INT8</option><option>INT4</option></select></label><div class="meter"><i></i></div><b></b><p></p><button class="text-link">${L('模拟 5% 灰度', 'Simulate 5% canary')}</button><code></code>`;
      const q = $('select', d),
        b = $('button', d),
        out = $('code', d);
      q.onchange = () => {
        const bits = [16, 8, 4][q.selectedIndex],
          mem = ([8, 32, 70][n] * 1e9 * bits) / 8 / 2 ** 30;
        $('.meter i', d).style.width = Math.min(100, (mem / 48) * 100) + '%';
        $('b', d).textContent = mem.toFixed(1) + ' GiB / 48 GiB';
        $('p', d).textContent =
          mem >= 48
            ? L(
                '仅权重已超出单卡容量，降低精度或更换规格。',
                'Weights exceed device memory. Reduce precision or change device.',
              )
            : L(
                '仅估算裸权重。实际部署还要验证缓存与并发开销。',
                'Weights only. Test cache and concurrency overhead separately.',
              );
        b.hidden = mem >= 48;
        b.style.display = b.hidden ? 'none' : '';
        b.textContent = L('模拟 5% 灰度', 'Simulate 5% canary');
        out.textContent = '';
        let rolling = false;
        b.onclick = () => {
          rolling = !rolling;
          out.textContent = rolling
            ? L(
                'v2 95% / v3 5% · 模拟 P95 超过预算，建议回滚',
                'v2 95% / v3 5% · simulated P95 over budget. Roll back.',
              )
            : L('v2 100% · 已回滚', 'v2 100% · Rolled back');
          b.textContent = rolling
            ? L('回滚到 v2', 'Roll back to v2')
            : L('模拟 5% 灰度', 'Simulate 5% canary');
        };
      };
      q.onchange();
    });
  } else
    switches(L(['交易分类', '条款注意力'], ['Classification', 'Attention']), (n, d) => {
      d.innerHTML = '<div id="mini"></div>';
      mini(4 + n);
    });
}
