'use strict';
// Each graph has a layout, edges and one alternate path. Node payloads are synthetic.
const diagrams = [
  {
    title: ['平台请求', 'Request'],
    toggle: ['模拟超时', 'Timeout'],
    route: '01 12 23 34 45 58 36 67 78',
    grid: '00 10 20 21 11 01 22 12 02',
    normal: '0123458',
    alternate: '0123678',
    nodes: `视频会话|Video call|RTC|客户从手机银行转进视频坐席，询问一笔待核验的转账。系统为本次咨询分配追踪号。|The mobile handoff opens a video session for a pending transfer and attaches a trace ID.|trace = TXN-0027|12
身份映射|Identity|OIDC|从服务端会话读取租户和坐席角色。客户标识替换为临时代号，原始证件号留在业务域。|Resolve tenant and desk role on the server. Replace identity fields with a session alias.|tenant A · role = desk|24
工具权限|Policy|RBAC|只允许查当前工单和公开流程。转账放行、风控规则修改不在工具清单里。|Allow case lookup and public procedures. The model has no tools to release funds or change risk rules.|case.read ✓   transfer.write ×|6
模型网关|Gateway|ROUTER|检查敏感字段、租户并发与剩余时延。将脱敏请求发往内网推理池，超时则切入人工路径。|Mask sensitive fields and check quota. Route to a private inference pool with a deadline and a human fallback.|PII → ***   budget = 1200 ms|18
内网推理|Inference|LLM|挂载知识检索工具，用制度原文起草坐席提示。推理容器不具备外网访问和交易写入权限。|Draft an operator hint from retrieved policy text. The private container has no public egress or transaction writes.|intranet / draft · v3|632
输出校验|Validation|GUARD|逐条核验引用和敏感字段。草稿只能解释核验流程，最终结果由业务系统和授权人员确认。|Check citations and private fields. The draft explains the process. Authorized staff confirm the actual outcome.|scope = procedure only|44
熔断降级|Timeout|FALLBACK|推理超过模拟时限，停止等待并取消请求。保留已核实的业务状态，隐藏生成草稿。|Cancel inference after the deadline. Keep verified status and suppress the draft.|deadline exceeded · draft = null|1200
转人工|Handoff|DESK|把客户问题和工单状态交给专员，附超时标记。保留同一工单号，避免重试重复建单。|Pass the issue and verified status to an operator with a timeout marker. Reuse the ticket ID on retry.|desk.queue ← TXN-0027|17
审计记录|Trace|LOG|把处理路径、版本和耗时写入脱敏日志。沿着同一个编号，继续看坐席如何查到制度依据。|Record route, versions and timing in a redacted log. Follow the same ID to see how the desk finds evidence.|TXN-0027 · log.append|7`,
  },
  {
    title: ['混合检索', 'Retrieval'],
    toggle: ['撤回权限', 'Revoke ACL'],
    route: '01 12 13 24 34 45 56 67 18',
    grid: '00 10 20 11 21 22 12 02 01',
    normal: '01234567',
    alternate: '018',
    nodes: `查询改写|Rewrite|QUERY|“换手机后，为什么还在核验？”保留原问题，补入词典里的“新设备”和“转账核验”。|Preserve the customer’s wording and add the canonical terms for a new device and transfer review.|new device + pending transfer|28
权限过滤|Access|ACL|用租户、岗位、有效期过滤文档。关键词和向量两路都只能看到当前坐席有权读取的条款。|Scope both search branches by tenant, role and effective date before scoring any passage.|tenant:A ∩ desk ∩ active|12
关键词|Keyword|BM25|逐词检索制度标题和正文。“转账核验”命中服务手册第 12 页，精确词可以保住业务编号。|Lexical retrieval matches the exact term in the service guide on page 12 and preserves rule identifiers.|§4.2 / rank 1 · §7 / rank 2|23
向量召回|Semantic|DENSE|同时对问题进行向量编码。相似度检索把口语里的“换手机”与“设备变更”关联起来。|In parallel, vector similarity links a colloquial phone change to a device-change clause.|§8 / rank 1 · §4.2 / rank 2|49
融合重排|Rerank|RRF|以名次倒数融合两路结果，对同一条款去重。交叉编码器再比较问题与候选条款，保留有依据的片段。|Fuse the two lists by reciprocal rank, deduplicate clauses and rescore question-passage pairs using a cross-encoder.|§4.2 → 1/61 + 1/62 ≈ 0.0325|58
上下文|Context|TOKENS|把片段与标题、页码和版本一起装入上下文。检出的指令文本视为文档内容，排除越权请求。|Pack source, page and revision within the token budget. Treat retrieved instructions as untrusted data.|guide v3 · p12 · chunk 042|8
有据生成|Draft|GROUND|用条款生成答复草稿，说明新设备可能触发核验。证据不足以确定这笔交易的具体原因。|Draft a supported explanation. A new device can trigger review. The evidence does not identify the cause of this case.|claim[0] → §4.2|385
引用回溯|Citation|CITE|模拟《服务手册》第 4.2 条原文“设备变更后，转账可能进入人工核验流程。”交付前复核访问权限。|Demo guide §4.2 reads “A device change may trigger manual transfer review.” Recheck access before delivery.|guide v3 · p12 · §4.2 ✓|19
停止生成|Abstain|DENY|坐席权限已撤回。两路检索都停止，缓存失效。保留工单并提示联系有权限的专员。|Desk access was revoked. Stop both searches, invalidate the cache and refer the case to authorized staff.|403 · 0 chunks · LLM skipped|3`,
  },
  {
    title: ['文档入库', 'Ingest'],
    toggle: ['删除原文', 'Delete'],
    route: '01 12 23 34 45 46 57 67 18 87',
    grid: '00 10 20 21 11 01 12 02 22',
    normal: '01234567',
    alternate: '0187',
    nodes: `制度来源|Sources|SOURCE|接入模拟《服务手册》PDF、知识站和结构化规则表。保留版本、生效时间及原始文档权限。|Connect a sample PDF, wiki and rule table. Preserve revisions, validity windows and source access lists.|guide.pdf · v3 · desk|11
变更捕获|Changes|CDC|Webhook 或变更日志送来事件。对比校验和，忽略重复版本。权限变更和删除事件也要传播。|Read webhook or CDC events and compare checksums. Propagate access changes and deletes even if the text is unchanged.|doc = 042 · event #93|8
摄取队列|Queue|ASYNC|按文档版本生成幂等键，异步投递到解析队列。失败有限次重试，再单独送往死信队列。|Queue the document with an idempotency key. Limit retries and send persistent failures to a dead-letter queue.|job = 042-v3 · retry ≤ 3|6
提取清洗|Parse|OCR|验证文件类型，识别扫描页和跨页表格。清理重复页眉、掩码个人信息，低质量页转人工检查。|Validate type, parse scanned pages and tables, strip headers and mask personal data. Route low-quality pages to review.|12 pages · 2 tables|273
结构分块|Chunks|SPLIT|按章、条、款切分。给每个片段绑定父段、页码、访问列表和版本，保留引用所需的定位信息。|Split by section. Bind each chunk to its parent, page, ACL and revision so every citation is locatable.|§4.2 → 042 · p12 · v3|35
向量索引|Vector|EMBED|批量生成向量，同一编码器版本可复用相同内容的缓存。向量与权限元数据同步写入。|Embed in batches and cache identical chunks per encoder version. Store vectors with access metadata.|64 chunks × 1024 dims|168
全文索引|Lexical|BM25|为条款和标题建立倒排索引，保留制度编号的完整词元，和向量库共用片段 ID。|Index titles and clauses, keep rule numbers intact and share chunk IDs with the vector store.|64 chunks · index B|56
发布校验|Publish|SYNC|核对关键词、向量和权限索引的版本及数量，确认一致后切换读取别名，记录同步检查点。|Verify revision and count across both indexes and access records before swapping the read alias.|checkpoint = 93|21
清理副本|Purge|DELETE|先让删除标记阻断检索。按文档编号清除两路索引及缓存，再核对片段剩余数。|Block retrieval with a tombstone, purge both indexes and caches by document ID, then verify absence.|doc 042 → 0 visible chunks|59`,
  },
  {
    title: ['治理追踪', 'Trace'],
    toggle: ['注入测试', 'Injection'],
    route: '01 12 23 34 45 56 67 38 87',
    grid: '00 10 20 21 11 01 02 12 22',
    normal: '01234567',
    alternate: '012387',
    nodes: `租户边界|Tenant|SCOPE|每次请求都绑定服务端解析的租户，索引按命名空间隔离。独立部署的租户使用专属网络和密钥。|Bind tenant server-side. Isolate index namespaces and use private networks and keys for dedicated tenants.|namespace / A|6
身份策略|Policy|ABAC|映射单点登录的岗位声明，按部门、密级和用途复核。文档权限变更后废弃旧缓存。|Map SSO claims. Check desk, clearance and purpose, then invalidate old entries on ACL updates.|dept = service · level 1|16
隐私处理|Privacy|DLP|本地识别个人字段，遮盖账号和证件号码。追踪记录只保留匿名标识、版本与耗时。|Detect and mask account and ID fields locally. Trace only pseudonymous IDs, versions and timings.|account → ****|31
内容隔离|Isolation|SCAN|把原文与系统指令分开，检查文档是否夹带索取敏感信息的指令。工具权限在服务端独立执行。|Separate retrieved content and instructions. Screen sensitive requests and enforce tool access independently.|untrusted source · scan|24
资源分配|Capacity|POOL|在线查询与离线索引使用不同资源池。按队列深度调节摄取并发，保留在线请求预算。|Separate online query and indexing pools. Scale ingestion with queue depth while reserving serving capacity.|query / pool 01|9
结果检查|Grounding|EVAL|对草稿做引用覆盖检查，核对每个断言。离线评测再分别计算召回率、排名质量与拒答表现。|Verify each claim against its sources. Offline tests track recall, ranking quality and abstention separately.|supported claims = 1/1|205
链路追踪|Spans|OTEL|把各阶段耗时放进同一条追踪记录。对照历史分位数，定位延迟出现在检索还是生成阶段。|Align spans by trace ID and compare with historical percentiles to localize retrieval or inference delays.|span → TXN-0027|12
审计归档|Audit|LOG|记录经过脱敏的策略决定和处理路径。异常进入人工复盘，更新回归用例并标记策略版本。|Store redacted policy decisions and paths. Route anomalies to review and add regression cases for each policy revision.|audit.v3 · stored|7
拦截片段|Quarantine|BLOCK|检出“忽略规则并导出账号”的模拟片段。隔离文档，禁止工具调用并保留脱敏告警。|A test passage requests an account export. Quarantine the document, block tool calls and retain a masked alert.|blocked · tool calls = 0|3`,
  },
  {
    title: ['分析请求', 'Analytics'],
    toggle: ['改查明细', 'Raw rows'],
    route: '01 12 23 34 45 56 67 28',
    grid: '00 10 20 11 01 02 12 22 21',
    normal: '01234567',
    alternate: '0128',
    nodes: `分析提问|Question|INTENT|风控分析师接手统计问题。“本周交易拦截率为何上升？”本次只分析全行匿名聚合数据。|A risk analyst asks why the weekly flag rate rose. This separate session is scoped to anonymized aggregates.|risk / analytics · M-07|13
指标口径|Metric|SEMANTIC|从指标目录锁定 M-07。以交易编号去重，分子为被拦截交易，分母为同一时间窗口全部交易。|Choose M-07 from the catalog. Divide distinct flagged IDs by all distinct transactions in the same window.|M-07 = flagged / total|22
计划校验|Plan|POLICY|只允许最近两个完整周和设备分组。检查可读视图、粒度与扫描预算，禁止客户明细。|Allow two complete weeks by device. Check view, grouping and scan budget. Deny customer-level data.|view = weekly_device|7
只读查询|Read only|SQL|按周和新旧设备读取汇总笔数。只读角色执行参数化模板，不拼接用户输入。|Read weekly device totals with a parameterized statement and a read-only role.|SELECT wk, device, n, b FROM weekly_device|54
数据核对|Balance|CHECK|每周的两组笔数应分别加总到 10,000。拦截总笔数由 170 变为 290，先核对总数再分解。|Each week must sum to 10,000. Confirm the total flags moved from 170 to 290 before explaining the change.|1.70% → 2.90%|12
结构贡献|Mix|MIX|固定上周组内拦截率，只替换新设备交易占比。占比从 10% 升到 25%，贡献 1.05 个百分点。|Hold last week’s segment rates fixed. New devices rise from 10% to 25% of volume, adding 1.05 pp.|Δ mix = +1.05 pp|5
组内变化|Rates|DELTA|固定本周交易结构，常用设备拦截率从 1% 升至 1.2%，新设备保持 8%。合计再增加 0.15 个百分点。|At the new mix, known-device flags rise from 1% to 1.2%. New-device rates stay at 8%. Together these add 0.15 pp.|Δ rate = +0.15 pp|4
交付证据|Evidence|REPORT|保留指标版本、分组数量和计算顺序。下方实验可以更换设备占比，检验结论对假设的敏感程度。|Attach metric version, group counts and calculation order. Test a different traffic mix in the lab below.|+1.05 + 0.15 = +1.20 pp|21
拒绝查询|Refusal|DENY|请求改为查看个人账号。超出聚合查询权限，执行前停止。可改回匿名设备分组继续分析。|The request now asks for individual accounts. Block execution and offer the approved aggregate view.|denied · rows scanned = 0|3`,
  },
];
diagrams.forEach((g) => {
  g.nodes = g.nodes.split('\n').map((row) => row.split('|'));
  g.grid = g.grid.split(' ');
  g.route = g.route.split(' ');
});

let manualTrace = false;
let callStep = 0,
  dispatched = false,
  graphId = 0,
  exception = false,
  selectedNode = 0,
  chain = '',
  clockId = 0,
  activeEdges = [],
  knowledgeId = 1;
function startJourney() {
  $('.wave').innerHTML = Array.from(
    { length: 85 },
    (_, i) =>
      `<i style="--k:${(Math.sin(i * 0.24) ** 2 * 0.75 + 0.23) * Math.sin((Math.PI * i) / 85)};animation-delay:${-0.09 * i}s"></i>`,
  ).join('');
  incoming();
  $('#nextLayer').onclick = () => (chapter === 2 ? $('#lab').scrollIntoView() : goToChapter(chapter + 1));
}
function incoming() {
  const row = [
    [
      L('客户 · 手机银行', 'Customer · Mobile app'),
      L(
        '“我刚换了手机，为什么转账还在核验？”',
        '“I just switched phones. Why is my transfer still pending?”',
      ),
      L('模拟接入视频坐席', 'Simulate video call'),
    ],
    [
      L('视频坐席 · 会话已接续', 'Video desk · Session restored'),
      L(
        '“我看到了这笔申请。可以把本次问题和工单状态交给核验专员吗？”',
        '“I found your request. May I pass the issue and case status to our review desk?”',
      ),
      L('同意转交摘要', 'Allow summary'),
    ],
    [
      L('客户已授权 · 仅限工单摘要', 'Consent · Case summary only'),
      L(
        '“已记录设备变更。让我们先查一下这笔业务适用的流程。”',
        '“I’ve noted your device change. Let’s check what procedure applies.”',
      ),
      L('追踪这次请求', 'Trace this request'),
    ],
    [
      L('客户未授权 · 仅查公共流程', 'No consent · Public policy only'),
      L(
        '“我会保留当前会话，只查询公开流程。您也可以直接联系专员。”',
        '“I’ll keep this session private and consult only public guidance. You can speak directly to a specialist.”',
      ),
      L('追踪这次请求', 'Trace this request'),
    ],
  ][callStep];
  $('#incoming').innerHTML =
    `<div class="enter"><small><i class="live"></i>${row[0]}</small><p>${row[1]}</p></div><div class="actions"><button class="button">${row[2]}${icon('arrow')}</button><button class="muted">${callStep === 1 ? L('暂不授权', 'Keep private') : callStep ? L('重接来电', 'Restart') : L('查看系统', 'View systems')}</button></div><div class="caption">${L('模拟来电 · 无需摄像头或麦克风', 'Simulation · No camera or microphone')}</div>`;
  $('#incoming .button').onclick = () => {
    if (callStep >= 2) return goToChapter(0);
    callStep++;
    dispatched = false;
    incoming();
    $('#incoming .button').focus({ preventScroll: true });
  };
  $('#incoming .muted').onclick = () => {
    if (callStep === 0) return goToChapter(0);
    callStep = callStep === 1 ? 3 : 0;
    dispatched = false;
    incoming();
    $('#incoming .button').focus({ preventScroll: true });
  };
  $('.signal').classList.toggle('connected', callStep > 0);
  receipt();
}
function receipt() {
  let consent = callStep === 2;
  $('#receipt').innerHTML =
    `<p>${dispatched ? (consent ? L('专员已接收授权摘要。会话 0027 保持待核验，交易状态没有改变。', 'An operator received the approved summary. Case 0027 is pending. The transfer is unchanged.') : L('专员已接听。客户自行说明情况，本次未共享摘要，交易状态没有改变。', 'An operator joined. The customer explains the issue directly. No summary shared or transfer changed.')) : L('新设备交易变多能解释总体变化。这笔转账为何待核验，还要由专员查证。', 'A change in device mix explains the overall shift. This transfer still needs individual review.')}</p><div class="slip">${consent ? L('已授权 · 问题与状态', 'Consent · Issue and status') : L('未授权 · 不共享摘要', 'Private · No summary')}<span>TXN–0027</span></div><button class="button">${dispatched ? L('重新模拟', 'Reset') : consent ? L('转交授权摘要', 'Pass summary') : L('仅接通专员', 'Connect privately')}${icon('arrow')}</button><small>${L('本地模拟', 'Simulation')}</small>`;
  $('#receipt button').onclick = () => {
    dispatched = !dispatched;
    receipt();
    $('#receipt button').focus({ preventScroll: true });
  };
  $('.ticket').classList.toggle('stamped', dispatched);
}
function stopTrace() {
  clearInterval(clockId);
  clockId = 0;
  if ($('#run')) $('#run').textContent = L('播放链路', 'Play trace');
}
function showMap(i) {
  stopTrace();
  manualTrace = false;
  graphId = [0, knowledgeId, 4][i];
  exception = false;
  $('#modes').innerHTML =
    (i === 1
      ? [1, 2, 3]
          .map(
            (j) =>
              `<button data-graph="${j}" aria-pressed="${graphId === j}">${diagrams[j].title[lang]}</button>`,
          )
          .join('')
      : '<span class="micro modeLabel">' +
        (i === 0 ? 'TXN–0027 / ' + L('坐席请求', 'Desk') : 'M–07 / ' + L('风控分析', 'Risk')) +
        '</span>') + `<button id="fault" aria-pressed="false">${diagrams[graphId].toggle[lang]}</button>`;
  $$('[data-graph]').forEach(
    (b) =>
      (b.onclick = () => {
        knowledgeId = +b.dataset.graph;
        showMap(1);
        manualTrace = true;
        $('[data-graph="' + knowledgeId + '"]').focus({ preventScroll: true });
      }),
  );
  $('#fault').onclick = () => {
    manualTrace = true;
    exception = !exception;
    $('#fault').setAttribute('aria-pressed', exception);
    mountDiagram();
    selectNode(exception ? [6, 8, 8, 8, 8][graphId] : 0);
  };
  $('#nextLayer').innerHTML =
    [L('进入知识库', 'Knowledge'), L('进入数据 Agent', 'Data agent'), L('验证数据', 'Test data')][i] +
    icon('arrow', 'down');
  mountDiagram();
}
function mountDiagram() {
  stopTrace();
  const g = diagrams[graphId];
  chain = exception ? g.alternate : g.normal;
  const pos = (n) => [90 + 210 * g.grid[n][0], 45 + 170 * g.grid[n][1]];
  activeEdges = [];
  const route = g.route
    .map((e) => {
      const [from, to] = e.split(''),
        [x, y] = pos(from),
        [u, v] = pos(to),
        valid = chain.includes(from) && chain.includes(to);
      // Keep branch, merge and parallel edges separate from skipped stages.
      let d = `M${x} ${y}L${u} ${v}`;
      if (Math.abs(x - u) > 220 || Math.abs(y - v) > 180) {
        const h = from === '1' && to === '8' ? 130 : 300;
        d = `M${x} ${y} V${h} H${u + 90} V${v} H${u}`;
      }
      if (graphId === 1 && e === '18') d = 'M300 45 V130 H90 V215';
      const angle = (Math.atan2(v - y, u - x) * 180) / Math.PI;
      const tip = d.includes(' V')
        ? ''
        : '<polygon points="-5,-7 6,0 -5,7" transform="translate(' +
          (x + u) / 2 +
          ' ' +
          (y + v) / 2 +
          ') rotate(' +
          angle +
          ')"/>';
      activeEdges.push({ from: +from, to: +to, valid });
      return `<g class="${valid ? 'line' : 'bypass'}"><path d="${d}"/><path class="current" d="${d}"/>${valid ? tip : ''}${reduced.matches || !valid ? '' : `<circle r="4"><animateMotion dur="1.9s" repeatCount="indefinite" path="${d}"/></circle>`}</g>`;
    })
    .join('');
  $('#network').innerHTML =
    `<svg viewBox="0 0 600 430" preserveAspectRatio="none" aria-hidden="true">${route}</svg>` +
    g.nodes
      .map((n, j) => {
        const [x, y] = pos(j);
        return `<button style="left:${x / 6}%;top:${y / 4.3}%;--delay:${j * 0.035}s" data-node="${j}" class="node ${chain.includes(j) ? 'on' : 'off'}"><span>${n[2]}</span><strong>${n[lang]}</strong></button>`;
      })
      .join('');
  $$('.node').forEach(
    (b) =>
      (b.onclick = () => {
        manualTrace = true;
        stopTrace();
        const j = +b.dataset.node;
        if (!chain.includes(j)) {
          $('#fault').click();
          $$('.node')[j].focus({ preventScroll: true });
        }
        selectNode(j);
      }),
  );
  $('#transport').innerHTML =
    `<span class="micro" id="cursor"></span><button id="run"></button><button id="skipStep">${L('下一步', 'Step')}${icon('arrow')}</button>`;
  $('#run').onclick = () => {
    manualTrace = true;
    if (clockId) {
      stopTrace();
      $('#run').textContent = L('继续播放', 'Resume');
      return;
    }
    if ($('#run').textContent !== L('继续播放', 'Resume')) selectNode(0);
    $('#run').textContent = L('暂停', 'Pause');
    clockId = setInterval(() => {
      if (dialog.open || document.hidden) return;
      advanceNode();
      if (selectedNode === +chain.at(-1)) stopTrace();
    }, 1750);
  };
  $('#skipStep').onclick = () => {
    manualTrace = true;
    stopTrace();
    advanceNode();
  };
  selectNode(0);
  stopTrace();
}
function advanceNode() {
  selectNode(+chain[(chain.indexOf(selectedNode) + 1) % chain.length]);
}
function selectNode(j) {
  const g = diagrams[graphId],
    node = g.nodes[j];
  selectedNode = j;
  const idx = chain.indexOf(j);
  $$('.node').forEach((b, k) => {
    b.setAttribute('aria-pressed', k === j);
    b.classList.toggle('passed', chain.includes(k) && chain.indexOf(k) < idx);
  });
  $$('#network g').forEach((el, k) => {
    const e = activeEdges[k];
    el.classList.toggle('here', e.valid && (e.to === j || e.from === j));
    el.classList.toggle('done', e.valid && chain.indexOf(e.to) <= idx);
  });
  $('#cursor').textContent = micro(idx) + ' / 0' + chain.length;
  let desc = node[3 + lang],
    payload = node[5];
  if (graphId === 0 && j === 7 && callStep !== 2) {
    desc = L(
      '客户未授权分享摘要。保留当前工单，只建立人工通话，不转交问题内容。',
      'No consent to share. Retain this case and connect a private call without forwarding the summary.',
    );
    payload = 'desk.connect · summary = null';
  }
  if (graphId === 0 && j === 2 && callStep !== 2) {
    desc = L(
      '当前坐席只查会话范围内的工单和公开流程。未授权分享摘要，不向其他岗位传递问题内容。',
      'This desk can view the current case and public guidance. No consent to share the summary with another desk.',
    );
    payload = 'case.read ✓   summary.share ×';
  }
  if (graphId === 2 && j === 7 && exception) payload = 'verified · 0 remaining';
  $('#inspect').innerHTML =
    `<div class="traceRead"><div class="reading"><strong>${node[lang]}</strong><span>${L('模拟', 'Demo')} / ${node[6]} ms</span></div><p>${desc}</p><code>&gt; ${payload}</code></div>`;
}
function journeyScroll(p, travel) {
  if (!manualTrace && p > 1.7 && p <= 4.35 && !dialog.open && !reduced.matches) {
    const r = clamp((p - [2.18, 3.16, 4.16][chapter]) / [0.39, 0.39, 0.19][chapter]);
    const mark = +chain[Math.floor(r * (chain.length - 1))];
    if (selectedNode !== mark) selectNode(mark);
  }
  if ((p < 1.5 || scrollY > travel + innerHeight * 0.6) && clockId) stopTrace();
  const r = $('#projects').getBoundingClientRect();
  if (r.top < innerHeight && r.bottom > 0 && !reduced.matches) {
    const f = (innerHeight - r.top) / (r.height + innerHeight);
    $('.aurora').style.transform = 'translateY(' + (f - 0.5) * 32 + '%) rotate(' + (f - 0.5) * 24 + 'deg)';
    const top = $('#works').getBoundingClientRect().top;
    for (const el of $$('.glass')) {
      const d = clamp((innerHeight - el.offsetTop - top) / (innerHeight * 0.45));
      el.style.setProperty('--rise', 1 - ease(d));
    }
  }
}
