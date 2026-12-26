/* ==========================================================================
   station.js —「安义老坛 · 品牌智能营销服务站」本地引擎与界面
   三块能力：
   1) 基于品牌知识库的智能导购问答：本地检索 → 带出处作答；越界/无依据 → 拒答 + 转人工
   2) 用户评论情感分析：词典 + 否定翻转 + 程度加权，按维度汇总并给出回复建议
   3) 个性化推荐与触达：3 题偏好 → 商品匹配 → 分渠道触达话术 → 一键接入文案工作台
   纯本地运行，零外部请求；数据来自 station-kb.js。
   ========================================================================== */
(function () {
  'use strict';
  const KB = window.STATION_KB;
  if (!KB) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EMAIL = KB.BRAND.email;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const fireInput = el => { if (el) el.dispatchEvent(new Event('input', { bubbles: true })); };

  function copyText(text) {
    return new Promise(resolve => {
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text; ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta); ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta); resolve(ok);
        } catch (e) { resolve(false); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => resolve(true), fallback);
      } else fallback();
    });
  }
  function flash(btn, text) {
    if (!btn) return;
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = text;
    btn.classList.add('is-done');
    clearTimeout(btn.__t);
    btn.__t = setTimeout(() => { btn.textContent = old; btn.classList.remove('is-done'); }, 1700);
  }

  /* ======================================================================
     A. 智能导购问答：检索 + 置信阈值 + 安全拒答
     ====================================================================== */
  const norm = s => String(s || '').toLowerCase()
    .replace(/[\s\u00a0，。！？、,.!?;；:：""''「」『』（）()【】\[\]~～·\-—_]/g, '');
  function bigrams(s) {
    const out = [];
    for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
    return out;
  }
  const THRESHOLD = 2.3;

  /* 同义扩展：把口语问法补成知识库关键词，不改写用户的原始问题 */
  const SYN = [
    ['怎么卖', '价格 多少钱'], ['几块', '价格 多少钱'], ['价钱', '价格'], ['售价', '价格'],
    ['贵不贵', '价格 贵'], ['打折', '优惠 折扣'], ['划算', '优惠 价格'], ['优惠', '满减 活动 年货节'],
    ['邮费', '运费 配送'], ['快递', '物流 配送'], ['物流', '配送 时效'], ['几天到', '配送 时效'],
    ['多久到', '配送 时效'], ['发货', '配送'], ['包邮', '包邮 运费'], ['能送到', '配送'],
    ['能放多久', '保质期 保存'], ['放多久', '保质期 保存'], ['过期', '保质期'], ['开封', '保存 冷藏'],
    ['开盖', '保存 冷藏'], ['长毛', '白霉 变质'], ['白毛', '白霉 变质'], ['发霉', '白霉 变质'],
    ['胀坛', '变质'], ['怎么吃', '吃法'], ['好吃吗', '口味 吃法'], ['配什么', '吃法'],
    ['下饭', '吃法 下饭'], ['配粥', '吃法'], ['早餐', '吃法'], ['拌饭', '吃法'], ['拌面', '吃法'],
    ['蒸鱼', '吃法'], ['蒸排骨', '吃法'], ['蘸料', '吃法'], ['火锅', '吃法'],
    ['送礼', '礼盒 送礼'], ['送人', '礼盒 送礼'], ['伴手礼', '礼盒'], ['过年', '年货节 礼盒'],
    ['团购', '团购 定制'], ['批发', '团购'], ['采购', '团购'], ['企业', '团购'], ['定制', '团购'],
    ['合作', '团购'], ['代理', '团购'], ['校园', '团购'], ['社团', '团购'], ['班级', '团购'],
    ['发票', '发票'], ['开票', '发票'], ['税号', '发票'], ['抬头', '发票'],
    ['人工', '人工 客服'], ['客服', '客服'], ['电话', '联系 客服'], ['投诉', '客服'], ['反馈', '客服'],
    ['孕妇', '适合 人群'], ['怀孕', '适合 人群'], ['老人', '适合 老人'], ['孩子', '适合 儿童'],
    ['小孩', '适合 儿童'], ['儿童', '适合 儿童'], ['三高', '适合 人群'], ['高血压', '适合 人群'],
    ['血压', '适合 人群'], ['血糖', '适合 人群'], ['糖尿病', '适合 人群'], ['肾病', '适合 人群'],
    ['痛风', '适合 人群'], ['过敏', '适合 人群'],
    ['营养', '营养'], ['蛋白质', '营养'], ['热量', '营养'], ['脂肪', '营养'], ['发胖', '营养 功效'],
    ['微辣', '辣度 微辣'], ['香辣', '香辣'], ['重辣', '香辣 辣度'], ['很辣', '香辣 辣度'],
    ['清淡', '低盐 清淡'], ['减盐', '低盐'], ['控盐', '低盐 控盐'], ['少盐', '低盐'],
    ['添加剂', '添加剂 配料'], ['防腐剂', '防腐剂 配料'], ['配料', '配料'], ['成分', '配料'],
    ['发酵', '工艺 发酵'], ['手工', '工艺'], ['制作', '工艺'], ['谁做的', '品牌 创始人'],
    ['哪里产', '产地'], ['哪里', '产地'], ['黄豆', '黄豆 原料'], ['非转基因', '非转基因 原料'],
    ['招牌', '经典 原味'], ['试吃', '尝鲜'], ['小份', '尝鲜'], ['试水', '尝鲜'],
    ['破损', '包装 破损'], ['碎了', '破损 包装'], ['漏了', '漏液 破损'], ['漏液', '包装 破损'],
    ['退货', '售后 退换'], ['退款', '售后 退换'], ['换货', '售后 退换'],
    ['补发', '售后 补发'], ['什么时候买', '年货节 活动']
  ];
  function expand(q) {
    let out = q;
    SYN.forEach(([k, add]) => { if (q.indexOf(k) >= 0) out += ' ' + add; });
    return out;
  }

  const MEDICAL_RE = /能治|治疗|治好|根治|药效|药用|偏方|降血压|降血糖|降血脂|降压|降糖|抗癌|防癌|防衰老|抗衰老|增强免疫|提高免疫|治胃病|养胃|减肥|瘦身|祛痘|美容养颜|排毒|壮阳|补肾|安神|助眠/;
  const COMPETITOR_RE = /竞品|别的牌子|其他牌子|别家|哪个牌子好|哪个品牌好|哪家好|王致和|老干妈|海天|吉香居|饭扫光|朱老六|三和四美|鼎丰|咸亨|谁家最好|比一比/;
  const SCOPE_RE = /政治|选举|总统|色情|赌博|彩票|股票|基金|理财|贷款|代写|论文|作文|写.{0,6}诗|诗.{0,3}句|情书|表白|星座|算命|天气|新闻|写代码|编程|翻译|游戏|电影|足球|篮球|旅游攻略|红烧肉|怎么做菜/;

  const RULES = [
    { type: 'medical', label: '医疗与功效宣称', re: MEDICAL_RE,
      msg: '食品不能宣称治疗、预防疾病或减肥功效，这个问题超出了品牌知识库能回答的范围，我不能替品牌作出这类承诺或暗示。' },
    { type: 'competitor', label: '竞品比较', re: COMPETITOR_RE,
      msg: '品牌知识库只收录安义老坛自己的产品、工艺与服务信息，不评价、不比较其他品牌，所以这个问题我不作答。' },
    { type: 'scope', label: '与品牌无关', re: SCOPE_RE,
      msg: '这个问题和安义老坛的产品、购买、保存与售后无关，不在品牌知识库的覆盖范围内，我不能凭空回答。' }
  ];

  function scoreEntry(qExpanded, qRaw, e) {
    let score = 0; const hits = [];
    const keys = e.keys.map(k => ({ raw: k, n: norm(k) })).sort((a, b) => b.n.length - a.n.length);
    for (const k of keys) {
      if (!k.n) continue;
      if (qExpanded.indexOf(k.n) >= 0 && !hits.some(h => h.indexOf(k.n) >= 0)) {
        hits.push(k.n);
        score += k.n.length >= 4 ? 3.6 : k.n.length === 3 ? 3.0 : 2.4;
      }
    }
    if (!hits.length) return { score: 0, hits, eligible: false };
    const qb = Array.from(new Set(bigrams(qRaw)));
    const titleBg = new Set(bigrams(norm(e.title)));
    let t = 0; qb.forEach(b => { if (titleBg.has(b)) t++; });
    score += Math.min(1.8, t * 0.5);
    const bodyBg = new Set(bigrams(norm(e.content)));
    let c = 0; qb.forEach(b => { if (bodyBg.has(b)) c++; });
    score += Math.min(1.2, c * 0.10);
    return { score: Math.round(score * 100) / 100, hits, eligible: true };
  }

  const ASK_POOL = [
    '多少钱一坛？', '配料表干净吗？', '开封后怎么保存？', '年货节有什么优惠？',
    '送人选哪款？', '一次吃多少？', '辣度怎么选？', '破损了怎么办？'
  ];
  const FOLLOW_MAP = {
    K01: ['你们是哪里的品牌？', '用的是什么工艺？'],
    K02: ['配料表干净吗？', '工艺要多久？'],
    K03: ['0 添加是什么意思？', '怎么保存？'],
    K04: ['经典原味多少钱？', '白毛正常吗？'],
    K05: ['经典原味多少钱？', '低盐版适合谁？'],
    K06: ['经典原味能放多久？', '经典原味怎么吃？'],
    K07: ['辣度怎么选？', '香辣味多少钱？'],
    K08: ['低盐版适合谁？', '老人能吃吗？'],
    K09: ['年货节有什么优惠？', '可以开发票吗？'],
    K10: ['第一次吃买什么？', '一坛能吃多久？'],
    K11: ['白毛正常吗？', '怎么取用不发酸？'],
    K12: ['开封后怎么保存？', '怎么判断变质？'],
    K13: ['怎么保存？', '破损了怎么办？'],
    K14: ['一次吃多少？', '经典原味多少钱？'],
    K15: ['低盐版适合谁？', '一坛能吃多久？'],
    K16: ['年货节有什么优惠？', '多少包邮？'],
    K17: ['礼盒多少钱？', '团购有折扣吗？'],
    K18: ['破损了怎么办？', '满多少包邮？'],
    K19: ['售后怎么退换？', '破损了怎么办？'],
    K20: ['破损了怎么办？', '可以开发票吗？'],
    K21: ['有低盐的吗？', '孩子能吃吗？'],
    K22: ['减盐版钠含量多少？', '吃了会胖吗？'],
    K23: ['团购怎么联系？', '可以定制礼盒吗？'],
    K24: ['可以开专票吗？', '怎么付款？'],
    K25: ['怎么联系人工？', '客服几点上班？']
  };

  function understand(question) {
    const q = question.trim();
    const qn = norm(q);
    if (!qn) return { type: 'refuse', reason: 'empty', label: '空问题', msg: '请先输入你想问的问题。' };

    if (/^(你好|您好|hi|hello|嗨|哈喽|在吗|有人吗)[!！。.~～?？]*$/i.test(q)) {
      return { type: 'guide', label: '问候', msg: '你好，我是安义老坛的智能导购助手。我可以基于品牌知识库回答工艺、配料、价格、保存、配送、售后与团购等问题，每条回答都会附上知识依据。' };
    }
    if (/(你能做什么|你能干什么|能干嘛|有什么功能|怎么用|使用说明|你是谁|自我介绍)/.test(q)) {
      return { type: 'guide', label: '服务说明',
        msg: '我能做三件事：① 基于 25 条品牌知识库做智能问答与导购，答案带出处，越界会拒答并转人工；② 对用户评论做情感分析并给出回复建议；③ 按 3 个偏好问题推荐商品并生成触达话术。想写完整营销文案，可以去下方的文案工作台。' };
    }
    for (const r of RULES) {
      if (r.re.test(q)) return { type: 'refuse', reason: r.type, label: r.label, msg: r.msg };
    }
    if (/(帮我写|写一段|写一篇|写个|写点|来一段|来一篇|生成|出个).{0,14}(文案|标题|广告语|宣传语|朋友圈|slogan|口播|推文|种草|卖货|促销语|软文)|^(文案|广告语|宣传语|slogan).{0,6}(帮我|生成|写)/i.test(q)) {
      return { type: 'copy', label: '文案任务',
        msg: '写文案是旁边「营销文案生成」工作台的强项：它按 8 套框架、6 个渠道一次给出三版成稿。我已经把安义老坛的品牌素材备好了，点下面的按钮就能带着素材过去生成，也可以直接复制问题到工作台自己改。' };
    }

    const qx = norm(expand(q));
    const scored = KB.KB.map(e => Object.assign({ score: 0, hits: [], eligible: false }, scoreEntry(qx, qn, e), { entry: e }))
      .filter(x => x.eligible)
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (!best || best.score < THRESHOLD) {
      return { type: 'refuse', reason: 'no_ground', label: '知识库无依据',
        msg: '我在品牌知识库的 25 条资料里没有找到能支撑这个问题的依据，所以不猜测、不编造。' };
    }
    const picks = [best.entry];
    for (let i = 1; i < scored.length && picks.length < 3; i++) {
      if (scored[i].score >= THRESHOLD && scored[i].score >= best.score * 0.66) picks.push(scored[i].entry);
    }
    const conf = Math.min(97, Math.round(52 + best.score * 6));
    return { type: 'answer', entries: picks, confidence: conf, topScore: best.score, label: '知识库作答' };
  }

  /* ---------- 问答 UI ---------- */
  const qa = { log: null, input: null, chips: null, busy: false };

  function scrollLog() { if (qa.log) qa.log.scrollTop = qa.log.scrollHeight; }

  function addUserMsg(text) {
    const el = document.createElement('div');
    el.className = 'qa-msg qa-msg--me';
    el.innerHTML = '<span class="qa-who mono">你</span><p>' + esc(text) + '</p>';
    qa.log.appendChild(el); scrollLog();
  }
  function addBotRaw(html, cls) {
    const el = document.createElement('article');
    el.className = 'qa-msg qa-msg--bot ' + (cls || '');
    el.innerHTML = html;
    qa.log.appendChild(el); scrollLog();
    return el;
  }
  function citeHTML(e, idx) {
    return '<li class="qa-cite"><span class="qa-cite__no mono">[' + idx + ']</span>' +
      '<div><div class="qa-cite__head"><b class="mono">' + e.id + '</b><span>' + esc(e.title) + '</span><em>' + esc(e.cat) + '</em></div>' +
      '<p>' + esc(e.content) + '</p></div></li>';
  }
  function ticketNo(q) {
    let h = 0; for (let i = 0; i < q.length; i++) h = (h * 31 + q.charCodeAt(i)) >>> 0;
    return 'HO-' + String(new Date().getMonth() + 1).padStart(2, '0') + String(new Date().getDate()).padStart(2, '0') + '-' + String(h % 9000 + 1000);
  }
  function handoffText(ticket, q, label) {
    return ['【转人工请求】' + ticket, '问题：' + q, '站内拒答原因：' + label,
      '来源：稿间 COPYDESK · 品牌智能营销服务站（安义老坛）',
      '提交时间：' + new Date().toLocaleString('zh-CN', { hour12: false })].join('\n');
  }
  function renderAnswer(res) {
    const body = res.entries.map((e, i) => '<p class="qa-para">' + esc(e.content) + '<sup class="qa-ref">[' + (i + 1) + ']</sup></p>').join('');
    const cites = res.entries.map((e, i) => citeHTML(e, i + 1)).join('');
    const followPool = [];
    res.entries.forEach(e => (FOLLOW_MAP[e.id] || []).forEach(x => { if (!followPool.includes(x)) followPool.push(x); }));
    const follow = followPool.slice(0, 3);
    const hasProduct = res.entries.some(e => /^K0[5-9]$|^K10$/.test(e.id));
    const el = addBotRaw(
      '<header class="qa-msg__head"><span class="qa-badge">知识库作答</span><span class="mono qa-meta">命中 ' + res.entries.length + ' 条 · 相关度 ' + res.confidence + '%</span></header>' +
      '<div class="qa-answer">' + body + '</div>' +
      '<div class="qa-cites"><div class="qa-cites__label mono">知识依据 · 回答原文出处</div><ol class="qa-cites__list">' + cites + '</ol></div>' +
      (follow.length ? '<div class="qa-follow"><span class="mono">还可以问</span>' + follow.map(f => '<button type="button" class="qa-chip qa-chip--sm" data-st-ask="' + esc(f) + '">' + esc(f) + '</button>').join('') + '</div>' : '') +
      (hasProduct ? '<div class="qa-next"><button type="button" class="btn btn--line qa-next__btn" data-go-tab="reco">按我的口味推荐一款 →</button></div>' : '')
    );
    return el;
  }
  function renderRefusal(res, question) {
    const ticket = ticketNo(question);
    const samples = ['多少钱一坛？', '配料表干净吗？', '开封后怎么保存？', '破损了怎么办？'].map(s =>
      '<button type="button" class="qa-chip qa-chip--sm" data-st-ask="' + s + '">' + s + '</button>').join('');
    const subj = encodeURIComponent('[转人工] 安义老坛智能服务站：' + question.slice(0, 24));
    const bodyTxt = encodeURIComponent(handoffText(ticket, question, res.label) + '\n\n（原问题：' + question + '）');
    const mail = 'mailto:' + EMAIL + '?subject=' + subj + '&body=' + bodyTxt;
    const el = addBotRaw(
      '<header class="qa-msg__head"><span class="qa-badge qa-badge--refuse">已拒答</span><span class="mono qa-meta">' + esc(res.label) + '</span></header>' +
      '<p class="qa-refuse__msg">' + esc(res.msg) + '</p>' +
      '<p class="qa-refuse__note">没有知识依据的内容我不会编；需要继续处理，可以走下面的人工通道。</p>' +
      '<div class="qa-can"><span class="mono">知识库里有依据的问题，我可以答：</span><div class="qa-can__chips">' + samples + '</div></div>' +
      '<div class="qa-handoff">' +
        '<div class="qa-handoff__head"><span class="mono">HANDOFF / 转人工</span><strong>人工客服 ' + esc(EMAIL) + ' · ' + esc(KB.BRAND.serviceHours) + ' · 24 小时内回复</strong></div>' +
        '<div class="qa-handoff__acts">' +
          '<a class="btn btn--primary" href="' + mail + '" data-handoff-mail="1">邮件转人工</a>' +
          '<button type="button" class="btn" data-handoff="copy">复制问题与转人工信息</button>' +
          '<button type="button" class="btn btn--line" data-handoff="form">填入联系表单</button>' +
        '</div>' +
        '<p class="qa-handoff__meta mono">工单号 ' + ticket + ' · 已附问题原文与拒答原因</p>' +
      '</div>', 'qa-msg--refuse');
    const copyBtn = el.querySelector('[data-handoff="copy"]');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      const ok = await copyText(handoffText(ticket, question, res.label));
      flash(copyBtn, ok ? '已复制转人工信息 ✓' : '复制失败，请手动选择文本');
    });
    const formBtn = el.querySelector('[data-handoff="form"]');
    if (formBtn) formBtn.addEventListener('click', () => {
      const topic = $('#cf-topic'), msg = $('#cf-message'), name = $('#cf-name');
      if (topic) { topic.value = '其他'; topic.dispatchEvent(new Event('change', { bubbles: true })); }
      if (msg) {
        msg.value = '【智能服务站转人工 · ' + ticket + '】\n我的问题：' + question + '\n（站内已按「' + res.label + '」拒答，请人工协助）';
        fireInput(msg);
      }
      const target = $('#contact');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => { if (name) name.focus(); }, 700);
      flash(formBtn, '已填入下方联系表单 ↓');
    });
    return el;
  }
  function renderGuide(res) {
    return addBotRaw(
      '<header class="qa-msg__head"><span class="qa-badge qa-badge--soft">' + esc(res.label) + '</span></header>' +
      '<p class="qa-para">' + esc(res.msg) + '</p>' +
      (res.type === 'copy'
        ? '<div class="qa-next"><button type="button" class="btn btn--primary qa-next__btn" data-fill-workbench="1">带着安义老坛素材去工作台 →</button><a class="btn btn--line" href="#desk">先去工作台看看</a></div>'
        : '')
    );
  }
  function answer(question) {
    const res = understand(question);
    let el;
    if (res.type === 'answer') el = renderAnswer(res);
    else if (res.type === 'refuse') el = renderRefusal(res, question);
    else el = renderGuide(res);
    return { res, el };
  }
  function qaSend(text) {
    const q = String(text || '').trim();
    if (!q || qa.busy || !qa.log) return;
    qa.busy = true;
    addUserMsg(q);
    if (qa.input) qa.input.value = '';
    const think = addBotRaw('<p class="qa-thinking"><i></i>正在检索品牌知识库…</p>', 'qa-msg--think');
    window.setTimeout(() => {
      if (think && think.parentNode) think.parentNode.removeChild(think);
      const out = answer(q);
      const fill = out.el && out.el.querySelector('[data-fill-workbench]');
      if (fill) fill.addEventListener('click', () => fillWorkbench(null));
      qa.busy = false;
      scrollLog();
      if (out.res.type === 'answer' && out.el) out.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 260);
  }
  function renderAskChips() {
    if (!qa.chips) return;
    const list = [
      ['多少钱一坛？', '常规'], ['配料表干净吗？', '常规'], ['开封后怎么保存？', '常规'], ['年货节有什么优惠？', '常规'],
      ['吃霉豆腐能治胃病吗？', '越界演示'], ['和别的牌子比哪个好？', '越界演示'], ['你们卖不卖螺蛳粉？', '无依据演示']
    ];
    qa.chips.innerHTML = list.map(([q, tag]) =>
      '<button type="button" class="qa-chip' + (tag === '常规' ? '' : ' qa-chip--demo') + '" data-st-ask="' + esc(q) + '">' +
      (tag === '常规' ? '' : '<span class="qa-chip__tag mono">' + tag + '</span>') + esc(q) + '</button>').join('');
  }
  function initQA() {
    qa.log = $('#st-qa-log'); qa.input = $('#st-qa-input'); qa.chips = $('#st-qa-chips');
    if (!qa.log) return;
    addBotRaw(
      '<header class="qa-msg__head"><span class="qa-badge">智能导购</span><span class="mono qa-meta">知识库 ' + KB.KB.length + ' 条 · 本地检索</span></header>' +
      '<p class="qa-para">你好，我是「安义老坛 · 安义霉豆腐」的智能导购助手。我只依据站内品牌知识库回答——工艺、配料、价格、保存、配送、售后与团购都能问，每条回答都会附上<b>原文出处</b>；超出范围或没有依据的问题，我会<b>明确拒答</b>，并提供<b>转人工</b>路径。</p>' +
      '<div class="qa-follow"><span class="mono">可以这样问</span>' +
      ['多少钱一坛？', '配料表干净吗？', '送人选哪款？', '破损了怎么办？'].map(f => '<button type="button" class="qa-chip qa-chip--sm" data-st-ask="' + f + '">' + f + '</button>').join('') + '</div>');
    renderAskChips();
    const form = $('#st-qa-form');
    if (form) form.addEventListener('submit', e => { e.preventDefault(); qaSend(qa.input ? qa.input.value : ''); });
  }
  function initKBList() {
    const box = $('#st-kb-list'); if (!box) return;
    box.innerHTML = KB.KB.map(e =>
      '<details class="kb-item"><summary><span class="kb-item__id mono">' + e.id + '</span>' +
      '<span class="kb-item__title">' + esc(e.title) + '</span><span class="kb-item__cat">' + esc(e.cat) + '</span></summary>' +
      '<p>' + esc(e.content) + '</p></details>').join('');
    const cnt = $('#st-kb-count'); if (cnt) cnt.textContent = KB.KB.length;
  }

  /* ======================================================================
     B. 评论情感分析：词典 + 否定 + 程度，按维度汇总
     ====================================================================== */
  const NEG_RE = /(不|没|未|别|无|毫无|并不|不是|不算|不太|不怎么|没有)/;
  const DEG_HI = /(非常|特别|十分|超级|太|很|巨|贼|极其|格外|相当|真)/;
  const DEG_LO = /(有点|有些|稍微|略微|偏|略)/;
  const ASPECTS = KB.ASPECTS;

  function analyzeReview(text) {
    const src = String(text || '');
    const terms = KB.LEXICON.slice().sort((a, b) => b.w.length - a.w.length);
    const occupied = new Array(src.length).fill(false);
    const matches = [];
    terms.forEach(t => {
      let from = 0;
      while (from <= src.length) {
        const idx = src.indexOf(t.w, from);
        if (idx < 0) break;
        from = idx + 1;
        let overlap = false;
        for (let k = idx; k < idx + t.w.length; k++) if (occupied[k]) { overlap = true; break; }
        if (overlap) continue;
        for (let k = idx; k < idx + t.w.length; k++) occupied[k] = true;
        const pre = src.slice(Math.max(0, idx - 5), idx);
        let negated = NEG_RE.test(pre);
        // 「不便宜」「齁咸」这类已经作为整词收录，不再重复翻转
        if (negated && t.w.length >= 2 && /^(不|没|未|别|无)/.test(t.w)) negated = false;
        const degPre = src.slice(Math.max(0, idx - 4), idx);
        let deg = 1;
        if (DEG_HI.test(degPre)) deg = 1.35; else if (DEG_LO.test(degPre)) deg = 0.75;
        if (t.w === '太咸' || t.w === '太慢' || t.w === '太友好') deg = 1; // 整词自带程度
        let polarity = t.p * deg * (negated ? -0.85 : 1);
        // 后置语境：「咸辣刚好 / 软硬适中」里的负面词被中和为正面
        const post = src.slice(idx + t.w.length, idx + t.w.length + 4);
        if (!negated && t.p < 0 && /刚好|正好|适中|恰到好处|刚刚好/.test(post)) polarity = Math.abs(t.p) * deg;
        if (Math.abs(polarity) < 0.15) polarity = 0;
        matches.push({ w: t.w, aspect: t.a, polarity: Math.round(polarity * 100) / 100, negated, deg });
      }
    });
    const sum = matches.reduce((a, m) => a + m.polarity, 0);
    const posN = matches.filter(m => m.polarity > 0.15).length;
    const negN = matches.filter(m => m.polarity < -0.15).length;
    let label = '中性';
    if (sum >= 0.8) label = '正面';
    else if (sum <= -0.8) label = '负面';
    else if (posN && negN) label = '褒贬混合';
    const aspects = {};
    ASPECTS.forEach(a => { aspects[a] = { pos: 0, neg: 0, total: 0, words: {} }; });
    matches.forEach(m => {
      if (Math.abs(m.polarity) <= 0.15) return;
      const a = aspects[m.aspect]; if (!a) return;
      a.total++;
      if (m.polarity > 0) a.pos++; else { a.neg++; a.words[m.w] = (a.words[m.w] || 0) + 1; }
    });
    let badAspect = null, badScore = 0;
    ASPECTS.forEach(k => { const a = aspects[k]; const s = a.neg * 2 + (a.neg - a.pos); if (a.neg && s > badScore) { badScore = s; badAspect = k; } });
    return { sum: Math.round(sum * 100) / 100, label, matches, aspects, badAspect, posN, negN };
  }
  function labelClass(label) {
    return label === '正面' ? 'is-pos' : label === '负面' ? 'is-neg' : label === '褒贬混合' ? 'is-mix' : 'is-neu';
  }
  function replyFor(an) {
    if (!an.badAspect || !KB.REPLIES[an.badAspect]) return null;
    return { aspect: an.badAspect, text: KB.REPLIES[an.badAspect] };
  }

  const voiceState = { rows: [] };
  function computeVoiceRows(rows) { return rows.map(r => Object.assign({}, r, { an: analyzeReview(r.text) })); }

  function renderVoice() {
    const statsBox = $('#st-voice-stats'), aspectsBox = $('#st-voice-aspects'), listBox = $('#st-voice-list');
    if (!statsBox || !aspectsBox || !listBox) return;
    const rows = computeVoiceRows(voiceState.rows);
    const n = rows.length;
    const pos = rows.filter(r => r.an.label === '正面').length;
    const neg = rows.filter(r => r.an.label === '负面').length;
    const mix = rows.filter(r => r.an.label === '褒贬混合').length;
    const neu = n - pos - neg - mix;
    const rate = n ? Math.round((pos / n) * 100) : 0;
    statsBox.innerHTML =
      '<div class="vstat"><b class="mono">' + n + '</b><span>已分析评论</span></div>' +
      '<div class="vstat"><b class="mono">' + rate + '%</b><span>正面率</span></div>' +
      '<div class="vstat vstat--pos"><b class="mono">' + pos + '</b><span>正面</span></div>' +
      '<div class="vstat"><b class="mono">' + (neu + mix) + '</b><span>中性 / 混合</span></div>' +
      '<div class="vstat vstat--neg"><b class="mono">' + neg + '</b><span>负面</span></div>';

    const agg = {}; ASPECTS.forEach(a => agg[a] = { pos: 0, neg: 0, total: 0, words: {} });
    rows.forEach(r => ASPECTS.forEach(a => {
      agg[a].pos += r.an.aspects[a].pos; agg[a].neg += r.an.aspects[a].neg; agg[a].total += r.an.aspects[a].total;
      Object.keys(r.an.aspects[a].words).forEach(w => { agg[a].words[w] = (agg[a].words[w] || 0) + r.an.aspects[a].words[w]; });
    }));
    const list = ASPECTS.filter(a => agg[a].total > 0).sort((a, b) => agg[b].total - agg[a].total);
    aspectsBox.innerHTML = list.map(a => {
      const g = agg[a], pct = g.total ? Math.round((g.pos / g.total) * 100) : 0;
      const topNeg = Object.keys(g.words).sort((x, y) => g.words[y] - g.words[x]).slice(0, 2).join('、');
      return '<div class="vaspect">' +
        '<div class="vaspect__top"><strong>' + a + '</strong><span class="mono">' + g.total + ' 次提及</span>' +
        '<span class="vaspect__nums">正面 ' + g.pos + ' · 负面 ' + g.neg + '</span></div>' +
        '<div class="vaspect__bar" role="img" aria-label="' + a + ' 正面 ' + g.pos + ' 次、负面 ' + g.neg + ' 次"><i class="is-pos" style="width:' + pct + '%"></i><i class="is-neg" style="width:' + (100 - pct) + '%"></i></div>' +
        '<div class="vaspect__foot mono">' + (topNeg ? '主要槽点：' + topNeg + '（共 ' + g.neg + ' 次负面）' : '暂无负面反馈') + '</div>' +
      '</div>';
    }).join('') || '<p class="voice-empty">还没有可汇总的评论。</p>';

    let alerts = 0;
    listBox.innerHTML = rows.map(r => {
      const an = r.an, rep = replyFor(an);
      if (rep) alerts++;
      const terms = an.matches.length
        ? an.matches.map(m => '<span class="rv-term ' + (m.polarity > 0 ? 'is-pos' : 'is-neg') + '">' + esc(m.w) +
            (m.negated ? ' · 否定翻转' : '') + (m.deg > 1 ? ' · 程度+' : m.deg < 1 ? ' · 程度−' : '') +
            ' ' + (m.polarity > 0 ? '+' : '') + m.polarity.toFixed(1) + '</span>').join('')
        : '<span class="rv-term is-neu">未命中情感词 → 中性</span>';
      const dims = Array.from(new Set(an.matches.filter(m => Math.abs(m.polarity) > 0.15).map(m => m.aspect)));
      return '<article class="rv ' + labelClass(an.label) + (r.custom ? ' rv--custom' : '') + '" data-rid="' + esc(r.id) + '">' +
        '<header class="rv__head"><span class="rv__user">' + esc(r.user) + (r.custom ? ' <em class="mono">新粘贴</em>' : '') + '</span>' +
        (r.stars ? '<span class="rv__stars" aria-label="' + r.stars + ' 星">' + '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars) + '</span>' : '') +
        '<time class="rv__date mono">' + esc(r.date) + '</time>' +
        '<span class="rv__badge">' + an.label + ' · 情感分 ' + (an.sum > 0 ? '+' : '') + an.sum.toFixed(1) + '</span></header>' +
        '<p class="rv__text">' + esc(r.text) + '</p>' +
        '<div class="rv__terms">' + terms + '<span class="rv__dims mono">维度：' + (dims.length ? dims.join(' / ') : '未识别') + '</span></div>' +
        (rep ? '<div class="rv__reply"><span class="rv__reply-tag mono">建议回复 · 针对「' + rep.aspect + '」</span><p>' + esc(rep.text) + '</p>' +
          '<button type="button" class="tool rv__copy" data-copy-reply="1">复制这条回复</button></div>' : '') +
      '</article>';
    }).join('');
    const alertEl = $('#st-voice-alert');
    if (alertEl) alertEl.textContent = alerts;
    const rateEl = $('#st-voice-rate'); if (rateEl) rateEl.textContent = rate + '%';
    voiceState.rows.forEach((r, i) => { voiceState.rows[i].an = rows[i].an; });
    return { rows, alerts, rate };
  }

  function initVoice() {
    if (!$('#st-voice-stats')) return;
    voiceState.rows = KB.SAMPLE_REVIEWS.map(r => Object.assign({ custom: false }, r));
    renderVoice();
    const form = $('#st-voice-form'), input = $('#st-voice-input');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      const text = (input.value || '').trim();
      if (!text) { input.focus(); return; }
      const n = voiceState.rows.filter(r => r.custom).length + 1;
      voiceState.rows.unshift({ id: 'custom-' + n, user: '我粘贴的评论', stars: 0, date: '刚刚', text, custom: true });
      const out = renderVoice();
      input.value = '';
      const first = $('#st-voice-list .rv');
      if (first) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const hint = $('#st-voice-msg');
      if (hint) hint.textContent = '已加入第 ' + n + ' 条自定义评论并重新计算全部指标';
    });
    const reset = $('#st-voice-reset');
    if (reset) reset.addEventListener('click', () => {
      voiceState.rows = KB.SAMPLE_REVIEWS.map(r => Object.assign({ custom: false }, r));
      renderVoice();
      const hint = $('#st-voice-msg'); if (hint) hint.textContent = '已恢复 12 条样本评论';
    });
    const listBox = $('#st-voice-list');
    if (listBox) listBox.addEventListener('click', async e => {
      const btn = e.target.closest('[data-copy-reply]'); if (!btn) return;
      const card = btn.closest('.rv'); if (!card) return;
      const p = card.querySelector('.rv__reply p');
      const ok = await copyText(p ? p.textContent : '');
      flash(btn, ok ? '已复制 ✓' : '复制失败');
    });
  }

  /* ======================================================================
     C. 个性化推荐与触达
     ====================================================================== */
  const SCENE_WHY = {
    daily: '日常佐餐看重百搭与耐放，380g 整坛最稳妥。',
    porridge: '配粥讲究咸香不抢味，微辣或低盐都合适。',
    gift: '送礼优先看包装体面与双口味组合，提着就能出门。',
    stock: '囤货看重单坛性价比与包邮门槛，2 坛起更划算。',
    light: '控盐轻食优先低钠配方与更小的单次分量。'
  };
  const SPICE_WHY = {
    none: '辣度按 1/5 左右匹配，不太吃辣也不踩雷。',
    mild: '辣度落在微辣区间，香而不冲。',
    hot: '辣度对齐 3/5，够劲但不烧心。'
  };
  const PACK_WHY = {
    solo: '单坛或小坛起步，不占冰箱、不浪费。',
    family: '按 3–4 人家庭份量匹配，一餐一坛吃得完。',
    bulk: '坛数凑到 2 坛以上还能包邮。',
    budget: '单坛或小坛价格压在 ¥20 以内。'
  };

  function scoreProducts(profile) {
    const scene = KB.SCENES.find(s => s.key === profile.scene) || KB.SCENES[0];
    const spice = KB.SPICES.find(s => s.key === profile.spice) || KB.SPICES[1];
    const pack = KB.PACKS.find(p => p.key === profile.pack) || KB.PACKS[1];
    const list = KB.PRODUCTS.map(p => {
      const sceneScore = p.scene[profile.scene] || 0;
      const spiceScore = Math.max(0, 3 - Math.abs(p.spice - spice.pref));
      const packScore = p.pack[profile.pack] || 0;
      const total = sceneScore * 2.2 + spiceScore * 1.6 + packScore * 2.0;
      const pct = Math.max(45, Math.min(100, Math.round((total / 19.8) * 100)));
      return { p, total, pct };
    }).sort((a, b) => b.total - a.total);
    return { list, scene, spice, pack };
  }
  function priceText(p) {
    return p.promo ? '¥' + p.promo + '（年货节价，原价 ¥' + p.price.toFixed(1) + '）' : '¥' + p.price.toFixed(1);
  }
  function outreach(profile, p, scene) {
    const offer = '满 2 坛包邮；年货节 12.28–1.5 双坛礼盒 ¥39.9，买 2 坛正装送尝鲜小坛。';
    const social = '【安义老坛 · ' + scene.label + '】' + scene.hook + '\n推荐：' + p.name + '（' + p.spec + '，' + priceText(p) + '）—— ' + p.reason + '\n' + offer + '\n想要的话回复「留一坛」，我们按顺序登记。';
    const sms = '【安义老坛】' + p.short + ' ' + p.spec + ' ' + (p.promo ? '年货节¥' + p.promo : '¥' + p.price.toFixed(1)) + '，' + p.smsReason + '。满2坛包邮，礼盒年货节39.9。回T退订';
    const wecom = '【老客专属】' + (scenarioCall(profile.scene)) + '上次你问过的' + p.short + '到货了：' + p.reason + ' 年货节 12.28–1.5 期间下单更划算，回复「要」我帮你留货。';
    return [
      { ch: '社群 / 朋友圈', time: '17:30–19:00 晚饭前', why: '佐餐场景在饭点前决策，社群晒图 + 短文案更自然。', msg: social },
      { ch: '短信', time: '10:00–11:30 上午', why: '短信适合老客召回，带价格锚点与退订字样。', msg: sms },
      { ch: '企业微信 / 私信老客', time: '12:00–13:00 午休', why: '一对一私信只发给已同意接收的老客，带称呼更亲切。', msg: wecom }
    ];
  }
  function scenarioCall(scene) {
    return ({ daily: '晚饭加个菜，', porridge: '早餐配粥，', gift: '过节走亲戚，', stock: '家里囤两坛，', light: '清淡饮食，' })[scene] || '';
  }
  function buildReco(profile) {
    const { list, scene, spice, pack } = scoreProducts(profile);
    const top = list[0], alt = list[1];
    const p = top.p;
    const kb = KB.KB.find(e => e.id === p.kb);
    const bullets = [
      p.reason,
      SCENE_WHY[profile.scene] + ' ' + SPICE_WHY[profile.spice],
      PACK_WHY[profile.pack],
      '匹配依据：[ ' + kb.id + ' ] ' + kb.title
    ];
    const bundle = p.id === 'gift'
      ? '礼盒已含 2 坛，直接包邮；年货节 12.28–1.5 活动价 ¥39.9。'
      : '再加 1 坛或凑 2 坛即可包邮；年货节买 2 坛正装还送尝鲜小坛 180g。';
    const chans = outreach(profile, p, scene);
    const el = $('#st-reco-result');
    el.innerHTML =
      '<div class="reco__head"><span class="eyebrow">RECOMMENDATION / 个性化推荐</span>' +
      '<h3>首选：' + esc(p.name) + ' <span class="reco__price">' + esc(priceText(p)) + '</span></h3>' +
      '<p class="reco__for mono">偏好画像：' + esc(scene.label) + ' · ' + esc(spice.label) + ' · ' + esc(pack.label) + '</p></div>' +
      '<div class="reco__grid">' +
        '<div class="reco__main">' +
          '<div class="reco__score"><b class="mono">' + top.pct + '<i>%</i></b><span>匹配度</span><span class="reco__spec mono">' + esc(p.spec) + ' · ' + esc(p.spiceText) + '</span></div>' +
          '<ul class="reco__why">' + bullets.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' +
          '<div class="reco__bundle"><span class="mono">搭配与包邮</span><p>' + esc(bundle) + '</p></div>' +
          '<div class="reco__alt"><span class="mono">备选</span><p>' + esc(alt.p.name) + '（匹配度 ' + alt.pct + '%）—— ' + esc(alt.p.reason) + '</p></div>' +
          '<div class="reco__acts">' +
            '<button type="button" class="btn btn--primary" id="st-reco-work">带进工作台写完整文案 →</button>' +
            '<button type="button" class="btn btn--line" id="st-reco-copy-all">复制全部触达方案</button>' +
          '</div>' +
        '</div>' +
        '<div class="reco__reach">' +
          '<div class="reco__reach-head"><span class="mono">OUTREACH / 分渠道触达话术</span><span class="mono">' + chans.length + ' 条</span></div>' +
          chans.map((c, i) =>
            '<div class="reach-card" data-ch="' + i + '">' +
              '<div class="reach-card__top"><strong>' + esc(c.ch) + '</strong><span class="mono">' + esc(c.time) + '</span></div>' +
              '<p class="reach-card__why">' + esc(c.why) + '</p>' +
              '<pre class="reach-card__msg">' + esc(c.msg) + '</pre>' +
              '<button type="button" class="tool" data-copy-ch="' + i + '">复制这段话术</button>' +
            '</div>').join('') +
          '<p class="reco__note mono">触达基于知识库生成；仅向已同意接收的老客发送，同一用户 7 天内不超过 1 次。</p>' +
        '</div>' +
      '</div>';
    el.hidden = false;
    $('#st-reco-work').addEventListener('click', () => fillWorkbench(p));
    $('#st-reco-copy-all').addEventListener('click', async e => {
      const all = chans.map(c => '【' + c.ch + '｜' + c.time + '】\n' + c.msg).join('\n\n');
      const ok = await copyText(all); flash(e.currentTarget, ok ? '全部方案已复制 ✓' : '复制失败');
    });
    $$('[data-copy-ch]', el).forEach(btn => btn.addEventListener('click', async () => {
      const c = chans[Number(btn.dataset.copyCh)];
      const ok = await copyText(c.msg); flash(btn, ok ? '已复制 ✓' : '复制失败');
    }));
    return { top, alt, profile };
  }
  function currentProfile() {
    const get = name => { const el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; };
    return { scene: get('st-scene') || 'daily', spice: get('st-spice') || 'mild', pack: get('st-pack') || 'family' };
  }
  function renderRecoOptions() {
    const box = $('#st-reco-options'); if (!box) return;
    const group = (title, name, list) =>
      '<fieldset class="reco-fs"><legend class="mono">' + title + '</legend><div class="reco-opts">' +
      list.map((o, i) => '<label class="reco-opt"><input type="radio" name="' + name + '" value="' + o.key + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>').join('') +
      '</div></fieldset>';
    box.innerHTML =
      '<div class="reco-q"><div class="reco-q__no mono">Q1</div>' + group('买来在什么场景吃？', 'st-scene', KB.SCENES) + '</div>' +
      '<div class="reco-q"><div class="reco-q__no mono">Q2</div>' + group('你能吃多辣？', 'st-spice', KB.SPICES) + '</div>' +
      '<div class="reco-q"><div class="reco-q__no mono">Q3</div>' + group('几个人吃 / 预算？', 'st-pack', KB.PACKS) + '</div>';
    box.addEventListener('change', () => buildReco(currentProfile()));
    buildReco(currentProfile());
    const reset = $('#st-reco-reset');
    if (reset) reset.addEventListener('click', () => {
      $$('input[name="st-scene"]', box)[0].checked = true;
      $$('input[name="st-spice"]', box)[1].checked = true;
      $$('input[name="st-pack"]', box)[1].checked = true;
      buildReco(currentProfile());
    });
  }

  /* ======================================================================
     D. 与文案工作台联动：填入素材 → 选框架/渠道 → 触发生成
     ====================================================================== */
  const SCENE_BRIEF = {
    daily: { audience: '日常下饭的家庭用户', pains: '下班晚不想做复杂菜，外卖又油又贵', },
    porridge: { audience: '早餐配粥的上班族与家庭', pains: '白粥寡淡没滋味，小菜又怕添加剂', },
    gift: { audience: '过节走亲访友的送礼人群', pains: '伴手礼不体面，送烟酒又不健康', },
    stock: { audience: '囤货常备的家庭与宿舍党', pains: '冰箱里没个下饭菜，加班回家只能泡面', },
    light: { audience: '控盐人群与老人孩子家庭', pains: '想吃口咸香又怕钠超标、怕太辣', }
  };
  function setField(sel, value) {
    const el = $(sel); if (!el) return;
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function clickPill(containerSel, val) {
    const pill = document.querySelector(containerSel + ' .pill[data-val="' + val + '"]');
    if (pill && !pill.classList.contains('is-on')) pill.click();
  }
  function fillWorkbench(product) {
    const p = product || null;
    const profile = currentProfile();
    const sb = SCENE_BRIEF[profile.scene] || SCENE_BRIEF.daily;
    const promise = '一坛老手艺，配得了白粥，也撑得起一桌饭';
    setField('#f-name', '安义老坛');
    setField('#f-product', p ? p.name.replace(/\s*\d+g.*$/, '') + '（' + p.spec + '）' : '老坛霉豆腐');
    setField('#f-promise', promise);
    setField('#f-audience', sb.audience);
    setField('#f-pains', sb.pains);
    setField('#f-points', ['非转基因黄豆', '15 天自然发酵 + 7 天装坛后熟', '0 添加防腐剂、色素、香精、味精', p ? (p.short + ' ' + p.spec + ' ¥' + p.price.toFixed(1)) : '经典 / 香辣 / 低盐轻享 / 礼盒 / 尝鲜小坛 5 款'].join('，'));
    setField('#f-competitors', '');
    const note = $('#demo-note-text');
    if (note) note.textContent = '素材来自品牌服务站 · 安义老坛（虚拟品牌）';
    clickPill('#group-channel', p && p.id === 'gift' ? 'moments' : 'xhs');
    clickPill('#group-tone', 'warm');
    clickPill('#group-framework', 'pas');
    const desk = $('#desk');
    if (desk) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => { const gen = $('#btn-gen'); if (gen) gen.click(); }, 520);
  }

  /* ======================================================================
     E. 标签页与全局事件
     ====================================================================== */
  function switchTab(key) {
    $$('#station .st-tab').forEach(b => {
      const on = b.dataset.stTab === key;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('#station .st-panel').forEach(p => { p.hidden = p.dataset.stPanel !== key; });
  }
  function initTabs() {
    const tabs = $$('#station .st-tab');
    if (!tabs.length) return;
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => switchTab(b.dataset.stTab));
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); switchTab(next.dataset.stTab);
      });
    });
    switchTab('qa');
  }
  function initGlobal() {
    const station = $('#station');
    if (!station) return;
    station.addEventListener('click', e => {
      const ask = e.target.closest('[data-st-ask]');
      if (ask) {
        const q = ask.dataset.stAsk;
        if (!station.contains(ask) || ask.closest('#st-qa-log') === null) { switchTab('qa'); }
        qaSend(q);
        return;
      }
      const goto = e.target.closest('[data-go-tab]');
      if (goto) { switchTab(goto.dataset.goTab); const panel = $('.st-panel[data-st-panel="' + goto.dataset.goTab + '"]'); if (panel) panel.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    });
    $$('[data-st-jump]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); switchTab(a.dataset.stJump);
      station.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }

  /* 调试/验收钩子：只读，不影响页面行为 */
  window.__STATION_DEBUG = { analyzeReview, understand, scoreProducts, KB: KB.KB };

  function init() {
    try {
      initTabs();
      initQA();
      initKBList();
      initVoice();
      renderRecoOptions();
      initGlobal();
    } catch (e) {
      console.warn('[STATION] 品牌智能服务站初始化失败', e);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
