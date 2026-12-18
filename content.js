'use strict';

// The short names stay legible on the mobile chapter switcher.
const systems = [
  {
    key: 'FOUNDATION',
    tab: ['智能底座', 'Platform'],
    title: ['企业级智能底座', 'The AI platform'],
    summary: [
      '同一个问题，从客服入口和风控入口发起，能看到的数据可能完全不同。我把身份、权限和调用记录放进每一次模型请求。',
      'The same question from support and risk teams may have different answers. Identity, permissions and a trace belong on every model request.',
    ],
    flow: ['Identity', 'Policy', 'Model router', 'Trace'],
    parts: [
      [
        '谁在问，决定能查什么',
        'Who can see what?',
        '以支付风控为例。客服可以查询当前工单的处理进度，分析师可以看分组后的拦截率。先在服务端解析身份、租户和用途，再给检索器与查询工具划定相同的访问范围。提示词无权扩大范围。',
        'Support can see the status of an assigned case. Analysts can see aggregate flag rates. Resolve tenant, identity and purpose on the server and scope retrieval and query tools to match. A prompt cannot grant additional access.',
      ],
      [
        '把一次回答拆成可回放的步骤',
        'Make a response replayable',
        '检索、重排、推理、校验分别记下耗时和版本，用一个追踪编号串起来。敏感字段先脱敏。某次答案变差时，可以分别回放检索和生成，区分资料缺失、路由变化与模型错误。',
        'Record timings and versions for retrieval, ranking, inference and validation under one trace ID. Redact sensitive fields first. Replay retrieval separately from generation to isolate missing sources, routing changes and model errors.',
      ],
      [
        '当模型不可用',
        'When inference fails',
        '设定时延和预算上限。超时后可以返回已经核验的指标和原文片段，标明哪些解释尚未生成。涉及写入时，保留人工确认与幂等校验，避免重试造成重复动作。',
        'Set budgets for latency and cost. On timeout, return verified metrics and source passages and mark the explanation unavailable. Actions that write data require human confirmation and an idempotency check.',
      ],
    ],
  },
  {
    key: 'KNOWLEDGE',
    tab: ['知识库', 'Knowledge'],
    title: ['企业级知识库', 'Enterprise knowledge'],
    summary: [
      '“拦截率”出现在十份文档里，只有一份定义适用于这周。检索需要同时回答三个问题，谁能看、何时生效、原文在哪里。',
      'Ten documents mention the flag rate. Only one definition applies this week. Retrieval must respect access, effective dates and original sources.',
    ],
    flow: ['Document', 'Access filter', 'Hybrid search', 'Citation'],
    parts: [
      [
        '让条款带着上下文进入索引',
        'Index the context',
        '按条款和表格拆分制度文件。每段携带文档编号、章节、版本、生效区间和权限。表格中的数值与列名一起保存，避免召回一个失去单位的数字。',
        'Split policies along clauses and tables. Store document ID, section, version, validity dates and access scope. Preserve column labels so values never lose their units.',
      ],
      [
        '精确编号与自然语言一起找',
        'Match both codes and meanings',
        '先过滤租户、权限与有效版本。关键字检索保住精确的规则编号，向量检索找回口语化的同义问题。合并排序后回到原文，核实条款是否真的支撑结论。',
        'Filter tenant, access and revision first. Keyword search preserves exact rule IDs, while embedding search finds paraphrases. Rerank the combined candidates and check the actual source passage before citing it.',
      ],
      [
        '把答不出来也测进去',
        'Evaluate abstention',
        '评测集同时收录正常问题、跨版本问题、越权问题和没有依据的问题。分开记录正确文档召回、引用是否支撑答案，以及该拒答时系统能否停下来。',
        'Test normal requests, outdated policies, unauthorized requests and questions without evidence. Measure retrieval, citation support and correct abstention separately.',
      ],
    ],
  },
  {
    key: 'DATA AGENT',
    tab: ['数据 Agent', 'Agent'],
    title: ['企业级数据 Agent', 'A data agent'],
    summary: [
      '让模型负责理解提问，让查询引擎负责计算。每个答案都能展开，看到指标定义、查询范围、分组数据和推断的边界。',
      'The model interprets the question. A query engine does the math. Unfold each answer to see definitions, scope, source groups and limits of inference.',
    ],
    flow: ['Question', 'Metric plan', 'Read-only SQL', 'Evidence'],
    parts: [
      [
        '先问清比较基准',
        'Agree on a comparison',
        '“最近拦截变多了”可能是笔数上涨，也可能是占比上涨。先把自然语言翻译成指标、时间窗口、维度和过滤条件。缺少基准时先追问，再执行。',
        'More flags could mean a larger count or a higher rate. Translate a prompt into a metric, a window, dimensions and filters. Ask for missing baselines before running a query.',
      ],
      [
        '给查询设定边界',
        'Constrain the query',
        '从审核过的指标目录选择字段，用参数化模板生成查询。执行前检查允许的表、扫描量与分组粒度，在只读环境中执行，并把总数与分组加总交叉核对。',
        'Select fields from a reviewed catalog. Use parameterized queries, check tables, scan cost and aggregation level, execute read-only and reconcile group totals with the overall count.',
      ],
      [
        '把事实和假设分开',
        'Separate facts from hypotheses',
        '交易结构的变化可以用分组数据计算。它为什么变化，往往需要渠道、活动或策略版本等额外证据。下面的实验用两周模拟数据展示这条界线。',
        'Group totals quantify the effect of a changing mix. Explaining the cause takes other evidence, such as channel, campaign or policy changes. The lab illustrates that distinction using two simulated weeks.',
      ],
    ],
  },
];

const notes = [
  {
    key: 'ARCHITECTURE',
    title: ['架构思维', 'Architecture'],
    subtitle: ['先画出故障边界', 'Draw the failure boundary first'],
    parts: [
      [
        '如果向量库停了五分钟',
        'Five minutes without an index',
        '我会先画一张故障图。指标查询仍然可以运行，制度依据暂时无法补齐，涉及制度解释的回答必须暂停。前端要让使用者看出哪部分数据已经核验。',
        'I start with a map of failures. Metrics may still work while policy evidence is unavailable. Stop policy interpretations and clearly separate verified numbers from missing context.',
      ],
      [
        '边界跟着责任走',
        'Follow ownership',
        '把指标口径放在语义层，把访问控制放在服务端，把模型选择放在网关。换一个模型时，业务定义和数据权限都应该保持不变。这是我检验边界是否合理的办法。',
        'Metrics belong in the semantic layer, access policies on the server and model choice at the gateway. I check the separation by asking whether replacing the model would change definitions or permissions.',
      ],
    ],
  },
  {
    key: 'ENGINEERING',
    title: ['工程思维', 'Engineering'],
    subtitle: ['写进相机之后，再读一遍', 'Read the settings back'],
    parts: [
      [
        '返回成功，照片却没变',
        'A successful call, an unchanged photo',
        '在 FujiVision 里，生成一套好看的配方只是开头。相机型号、当前模式、物理拨盘都会影响最终结果。我的完成条件是设备回读值与目标参数逐项一致。',
        'In FujiVision a good recipe is only the beginning. Camera model, current mode and physical dials affect the result. My completion criterion is a parameter-by-parameter match with the camera’s readback.',
      ],
      [
        '写之前先想恢复',
        'Plan the undo first',
        '保存原档位，校验可写范围，写入后重新读取。遇到不一致就指出具体字段，提供恢复路径。这个顺序也适用于企业 Agent 调用有副作用的工具。',
        'Save the original slot, validate supported settings, write and read again. On a mismatch, identify the exact setting and offer restoration. The same order helps when an enterprise agent uses a tool with side effects.',
      ],
    ],
  },
  {
    key: 'PRODUCT',
    title: ['产品思维', 'Product'],
    subtitle: ['从下一次点击倒推', 'Work back from the next click'],
    parts: [
      [
        '回答之后，人要做什么',
        'What happens after the answer?',
        '当分析师问“为什么变了”，他下一步可能要核对口径、拿出一张图，或联系某个渠道。把这三个动作放在证据旁边，比把所有信息都塞进一段回答更有用。',
        'An analyst may want to check a definition, share a chart or contact a channel owner. Place those actions by the evidence so the next move takes one step.',
      ],
      [
        '我会如何验证',
        'How I would test it',
        '给两组人同一个异常。观察他们能否定位贡献最大的分组、能否说出缺失的证据、会不会误把相关性当成原因。把首次做出可解释判断的时间作为辅助指标。',
        'Give two groups the same anomaly. Observe whether they find the largest contributor, identify missing evidence and avoid causal overreach. Track time to the first defensible judgment as a secondary measure.',
      ],
    ],
  },
  {
    key: 'FINTECH',
    title: ['金融科技', 'Fintech'],
    subtitle: ['一条曲线，两种代价', 'One curve, two costs'],
    parts: [
      [
        '拦得更多，未必更好',
        'Counting the cost of a flag',
        '在支付风控里，漏放风险交易有代价，误拦正常交易也有代价。观察拦截率时，要同时看复核标签、申诉结果与后续损失。只有拦截笔数，无法判断哪条策略更好。',
        'Missed fraud and blocked legitimate payments both have costs. Read flag rates alongside review labels, appeals and subsequent losses. Counts alone cannot rank policies.',
      ],
      [
        '先确认标签成熟度',
        'Wait for labels to mature',
        '刚发生的交易可能还未完成争议处理。比较两条策略前，给它们同样长的观察窗口，并按渠道和设备类型分组，避免把客群变化当成策略效果。',
        'Recent transactions may still be disputed. Give policies the same observation window and segment by channel and device type to separate a shift in traffic from a change in policy performance.',
      ],
    ],
  },
  {
    key: 'MACHINE LEARNING',
    title: ['机器学习', 'Machine learning'],
    subtitle: ['把时钟拨回预测那一刻', 'Rewind to prediction time'],
    parts: [
      [
        '这列数据当时存在吗',
        'Was the field available then?',
        '训练风险模型时，事后补录的审核结果可能伪装成很强的特征。针对每笔交易，我会分别保存事件时间和字段可用时间，确保训练样本只看到预测时刻以前的记录。',
        'A review result written after an event can look like an excellent predictor. Store both event time and field availability, then train on what was knowable at the prediction instant.',
      ],
      [
        '用未来检验过去',
        'Test forward in time',
        '按时间切分数据，先跑简单的逻辑回归，再比较树模型。除了排序效果，还要检查不同客群的概率校准和固定复核容量下的命中率。',
        'Split chronologically. Start with logistic regression and compare tree models. Check calibration by segment and precision at a fixed review budget alongside ranking quality.',
      ],
    ],
  },
  {
    key: 'DEEP LEARNING',
    title: ['深度学习', 'Deep learning'],
    subtitle: ['向量接近，含义就对吗', 'When nearby vectors disagree'],
    parts: [
      [
        '看似相近的两条制度',
        'Two nearly identical policies',
        '“允许提前赎回”和“不允许提前赎回”共享了大多数词，向量检索可能同时把两条找回来。检索阶段要找全，判断阶段则要比较主体、条件和否定词。',
        'Policies that allow and forbid early redemption share most of their vocabulary. A retriever may surface both. A second pass must compare subjects, conditions and negation.',
      ],
      [
        '把难题留在验证集',
        'Keep the hard cases',
        '把只差一个条件的条款做成困难负样本，单独评测召回和重排。若更大的模型仍旧混淆版本，先检查时间过滤和文档切分，再考虑微调。',
        'Use clauses that differ by one condition as hard negatives. Evaluate retrieval separately from reranking. If a larger model still mixes revisions, inspect date filters and chunking before tuning.',
      ],
    ],
  },
];

const projects = [
  {
    year: '2026',
    title: 'FujiVision',
    subtitle: ['富士相机配方与设备控制', 'Camera recipes & device control'],
    key: 'ANDROID / VISION / PTP',
    parts: [
      [
        '从一束光到一套配方',
        'From light to recipe',
        '用手机拍一张参考图，将场景分析转化为富士胶片模拟、色彩和白平衡参数。为 X-T50 校验可写范围，备份后通过 USB 写入自定义档位，再读回确认。',
        'Turn a phone reference into film simulation, color and white balance. Check the X-T50 profile, back up a custom slot, write via USB and confirm via readback.',
      ],
    ],
  },
  {
    year: '2026',
    title: 'Aether Motion',
    subtitle: ['可编辑的 SVG 动画', 'Editable SVG motion'],
    key: 'SVG / JAVASCRIPT / CLI',
    parts: [
      [
        '让动画文件记住它如何生成',
        'Files that remember their settings',
        '输入项目名，选择场景与节奏，导出可独立播放的 SVG 封面。参数和动画一起保存在文件里，把它重新拖进编辑器就能接着改。',
        'Enter a project name and choose a scene and tempo. The exported animated SVG contains its settings, so dropping it back into the editor restores the design.',
      ],
    ],
  },
  {
    year: '2026',
    title: 'AlphaView Pro',
    subtitle: ['多市场行情与复盘', 'Multi-market analysis'],
    key: 'TYPESCRIPT / REACT / SUPABASE',
    parts: [
      [
        '从市场全景到一根 K 线',
        'From a market to a single candle',
        '把股票、基金、ETF、黄金和指数放进同一个工作台。自选列表连接多周期行情图表、技术指标与提醒记录，方便从一次价格异动回看当时的市场。',
        'Bring stocks, funds, ETFs, gold and indices together. Watchlists lead to timeframe charts, indicators and alert history so a price change can be reviewed in context.',
      ],
    ],
  },
  {
    year: '2025',
    title: 'VocaVerse',
    subtitle: ['语音识别与情境对话', 'Speech & adaptive dialogue'],
    key: 'WHISPER / GPT / TTS',
    parts: [
      [
        '让下一句跟着回答走',
        'Let the answer shape the next question',
        '把语音识别、生成式对话和发音反馈连起来。练习者可以从日常情景或模拟面试开始，让上一句的实际表达决定下一次追问。',
        'Connect recognition, generated dialogue and pronunciation feedback. Practice an everyday conversation or a mock interview with follow-ups shaped by what was actually said.',
      ],
    ],
  },
];
