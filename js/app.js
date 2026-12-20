/* ==========================================================================
   app.js — 稿间 COPYDESK：状态 / 文案生成 / 交互
   生成链：素材 → 钩子 × 证据 × 对比 × 行动 → 按框架重组 → 按渠道排版
   三版之间共享「已用元素池」，避免重复话术。
   ========================================================================== */
(function () {
  'use strict';

  const D = window.CD;
  const KEY = 'copydesk.state.v2';
  const LEGACY_KEYS = ['copydesk.state.v1', 'fieldwork.state.v1'];

  /* ---------- 小工具 ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clone = o => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const fill = (tpl, dict) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => dict[k] != null ? dict[k] : '');
  const splitList = v => String(v || '').split(/[,，、;；\n]/).map(x => x.trim()).filter(Boolean).slice(0, 5);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const nameOf = (list, key, fallback) => (list.find(x => x.key === key) || {}).name || fallback || key || '';
  const industryName = k => { const p = D.PRESETS.find(x => x.key === k); return p ? p.name : '自定义'; };
  const bullets = arr => arr.map(x => '· ' + x).join('\n');

  /* ---------- 状态 ---------- */
  function defaultState() {
    const p = D.PRESETS[0];
    return {
      industry: p.key,
      brand: clone(p.demo),
      channel: 'xhs', tone: 'sharp', framework: 'pas',
      favorites: [], templates: [],
      favGroups: D.FAV_GROUPS_DEFAULT.slice(),
      favGroup: 'all',
      view: 'stack',
      briefTouched: false,
      last: null
    };
  }

  function normalize(s) {
    const base = defaultState();
    const out = Object.assign(base, s || {});
    const b = Object.assign({}, base.brand, (s && s.brand) || {});
    ['pains', 'points', 'competitors'].forEach(k => {
      if (!Array.isArray(b[k])) b[k] = splitList(b[k]);
    });
    out.brand = b;

    if (!Array.isArray(out.favorites)) out.favorites = [];
    out.favorites = out.favorites.filter(f => f && typeof f.text === 'string').slice(0, 60)
      .map(f => Object.assign({ id: uid(), group: '未分组' }, f));

    if (!Array.isArray(out.templates)) out.templates = [];
    out.templates = out.templates.filter(t => t && t.brand && typeof t.name === 'string').slice(0, 24)
      .map(t => Object.assign({ id: uid(), ts: Date.now() }, t));

    if (!Array.isArray(out.favGroups)) out.favGroups = [];
    out.favGroups = out.favGroups.filter(g => typeof g === 'string' && g.trim()).slice(0, 12);
    D.FAV_GROUPS_DEFAULT.forEach(g => { if (out.favGroups.indexOf(g) < 0) out.favGroups.push(g); });

    if (['stack', 'grid'].indexOf(out.view) < 0) out.view = 'stack';
    if (typeof out.favGroup !== 'string') out.favGroup = 'all';
    out.briefTouched = !!out.briefTouched;
    if (!D.CHANNELS.some(c => c.key === out.channel)) out.channel = base.channel;
    if (!D.TONES.some(t => t.key === out.tone)) out.tone = base.tone;
    if (!D.FRAMEWORKS.some(f => f.key === out.framework)) out.framework = base.framework;
    if (!D.PRESETS.some(p => p.key === out.industry)) out.industry = base.industry;

    if (!out.last || !Array.isArray(out.last.variants) || !out.last.variants.length) out.last = null;
    else out.last.variants = out.last.variants.map(v => Object.assign({
      fw: out.framework, channel: out.channel, tone: out.tone,
      industry: out.industry, ts: Date.now(), scores: { action: 60, clarity: 60, memo: 60 }
    }, v));
    return out;
  }

  function load() {
    for (const k of [KEY].concat(LEGACY_KEYS)) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const s = JSON.parse(raw) || {};
        if (k === 'fieldwork.state.v1') {
          const c = s.copy || {};
          const preset = D.PRESETS.find(p => p.key === s.industry);
          s.brand = s.brand || (preset ? clone(preset.demo) : undefined);
          s.channel = c.channel; s.tone = c.tone; s.framework = c.framework;
          s.favorites = c.favorites; s.last = c.last;
        }
        const migrated = normalize(s);
        try { localStorage.setItem(KEY, JSON.stringify(migrated)); } catch (e) { /* ignore */ }
        return migrated;
      } catch (e) { /* 脏数据：继续找下一份 */ }
    }
    return defaultState();
  }

  const S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 隐私模式静默降级 */ }
  }

  let busy = false, genTimer = null, toastTimer = null, tipTimer = null, saveTimer = null;
  let dialogState = null;
  const selectedFavs = new Set();

  /* ---------- 提示 / 复制 / 下载 ---------- */
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2400);
  }
  function copyText(text, msg) {
    const done = () => toast(msg || '已复制到剪贴板');
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请手动选择文字'); }
    document.body.removeChild(ta);
  }
  function download(name, content, mime) {
    const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    toast('已开始下载 ' + name);
  }

  /* ---------- 通用确认 / 输入对话框 ---------- */
  function openDialog(opts) {
    const el = $('#dialog');
    if (!el) return;
    hideTip();
    dialogState = { opts, input: $('#dialog-input') };
    $('#dialog-title').textContent = opts.title || '';
    const body = $('#dialog-body');
    body.textContent = opts.body || '';
    body.hidden = !opts.body;
    $('#dialog-ok').textContent = opts.confirmText || '确认';
    const field = $('#dialog-field'), input = $('#dialog-input');
    if (opts.input) {
      field.hidden = false;
      $('#dialog-field-label').textContent = opts.input.label || '名称';
      input.placeholder = opts.input.placeholder || '';
      input.value = opts.input.value || '';
    } else { field.hidden = true; input.value = ''; }
    $('#dialog-err').textContent = '';
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => { (opts.input ? input : $('#dialog-ok')).focus(); }, 30);
  }
  function closeDialog() {
    const el = $('#dialog');
    if (!el) return;
    el.hidden = true;
    dialogState = null;
    document.body.style.overflow = '';
  }
  function confirmDialog() {
    if (!dialogState) return;
    const { opts, input } = dialogState;
    let val;
    if (opts.input) {
      val = input.value.trim();
      if (!val) { $('#dialog-err').textContent = '名称不能为空'; input.focus(); return; }
    }
    const cb = opts.onConfirm;
    closeDialog();
    if (cb) cb(val);
  }

  /* ---------- 选项释义浮层（hover / focus / 触屏点击） ---------- */
  function showTip(btn) {
    const raw = btn.dataset.tip;
    const el = $('#tip');
    if (!raw || !el) return;
    const parts = raw.split('||');
    el.innerHTML = `<strong>${esc(parts[0] || '')}</strong>` +
      (parts[1] ? `<em>${esc(parts[1])}</em>` : '') +
      `<p>${esc(parts[2] || '')}</p>` +
      (parts[3] ? `<p class="tip__use">${esc(parts[3])}</p>` : '');
    el.classList.add('is-on');
    el.setAttribute('aria-hidden', 'false');
    const r = btn.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
    let top = r.bottom + 10;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }
  function hideTip() {
    const el = $('#tip');
    if (!el) return;
    el.classList.remove('is-on');
    el.setAttribute('aria-hidden', 'true');
  }
  function bindTips() {
    document.addEventListener('mouseover', e => {
      const b = e.target.closest('[data-tip]'); if (b) showTip(b);
    });
    document.addEventListener('mouseout', e => {
      const b = e.target.closest('[data-tip]');
      if (b && !b.contains(e.relatedTarget)) hideTip();
    });
    document.addEventListener('focusin', e => {
      const b = e.target.closest('[data-tip]'); if (b) showTip(b);
    });
    document.addEventListener('focusout', e => {
      const b = e.target.closest('[data-tip]'); if (b) hideTip();
    });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-tip]');
      if (b) { showTip(b); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 2800); }
      else hideTip();
    }, true);
    window.addEventListener('scroll', hideTip, { passive: true });
    window.addEventListener('resize', hideTip);
  }

  /* ---------- 表单：同步 / 校验 / 软提示 ---------- */
  function syncForm() {
    const val = k => { const el = $('#f-' + k); return el ? el.value.trim() : ''; };
    S.brand = {
      name: val('name'), product: val('product'), audience: val('audience'),
      promise: val('promise'), pains: splitList(val('pains')),
      points: splitList(val('points')), competitors: splitList(val('competitors'))
    };
    save();
  }
  function clearErrors() {
    $$('.input--warn').forEach(el => el.classList.remove('input--warn'));
    const note = $('#form-note');
    if (note) { note.className = 'form-note'; note.textContent = ''; }
  }
  function setNote(msg, kind) {
    const note = $('#form-note');
    if (!note) return;
    note.className = 'form-note' + (kind ? ' is-' + kind : '');
    note.textContent = msg;
  }
  function validateBrief() {
    syncForm();
    clearErrors();
    if (!S.brand.name) {
      const el = $('#f-name');
      if (el) {
        el.classList.add('input--warn');
        el.focus();
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      setNote('品牌名是必填项，填好再生成。', 'error');
      toast('请先填品牌名');
      return false;
    }
    const soft = [];
    if (!S.brand.product) soft.push('产品 / 服务');
    if (!S.brand.points.length) soft.push('卖点');
    if (soft.length) setNote('建议补充' + soft.join('、') + '，成稿会更贴切。', 'warn');
    else setNote('素材已就绪 · 点「生成 3 版文案」刷新成稿');
    return true;
  }
  function fillForm() {
    const b = S.brand;
    const map = {
      name: b.name || '', product: b.product || '', audience: b.audience || '',
      promise: b.promise || '', pains: (b.pains || []).join('，'),
      points: (b.points || []).join('，'), competitors: (b.competitors || []).join('，')
    };
    Object.keys(map).forEach(k => { const el = $('#f-' + k); if (el) el.value = map[k]; });
    clearErrors();
  }

  /* ---------- 文案生成：三版共享「已用元素池」以减少重复 ---------- */
  function takeUnique(list, used) {
    const pool = shuffle(list.slice());
    let v = pool.find(x => used.indexOf(x) < 0);
    if (v == null) v = pool[0];
    used.push(v);
    return v;
  }
  function makeUsed() {
    return { hooks: [], openers: [], proofs: [], contrasts: [], ctas: [], tags: [] };
  }
  function dict(i) {
    const b = S.brand;
    const pains = b.pains.length ? b.pains : ['这个问题一直没被解决'];
    const points = b.points.length ? b.points : ['把该做的做到位'];
    const comps = b.competitors.length ? b.competitors : ['同类产品'];
    const pn = shuffle(pains.slice()), pt = shuffle(points.slice());
    return {
      brand: b.name || '我们', product: b.product || '这款产品',
      promise: b.promise || b.product || '把事情做好', audience: b.audience || '你',
      pain: pn[i % pn.length], pain2: pn[(i + 1) % pn.length],
      point: pt[i % pt.length], point2: pt[(i + 1) % pt.length], point3: pt[(i + 2) % pt.length],
      competitor: comps[i % comps.length]
    };
  }
  function sceneLine(d) {
    const p = S.brand.pains;
    const patterns = [
      `${p[0] || '这个问题'}，${p[1] || '同类产品'}，${p[2] || '换了几次都不对'}——这些事每天都在发生。`,
      `你可能也试过：${p[0] || '忍着'}、${p[1] || '换品牌'}，最后还是回到原点。`,
      `${d.audience}的一天里，至少有三次会被「${p[0] || '这件事'}」打断。`,
      `不是没得选，是选来选去都差不多——${p[0] || '问题'}还在那儿。`
    ];
    return pick(patterns);
  }
  function proofLines(n, used, pts) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const pat = takeUnique(D.PROOF_PATTERNS, used.proofs);
      out.push(fill(pat, { point: pts[k % pts.length] }));
    }
    return out;
  }
  function ctasFor(channel) {
    // B2B 的官网 / 公众号不能出现「立即下单」这类错配动作
    if (S.industry === 'b2b' && (channel === 'web' || channel === 'wechat')) return D.CTAS_B2B;
    return D.CTAS[channel] || D.CTAS.web;
  }

  function blocks(fw, d, i, used) {
    const hook = fill(takeUnique(D.HOOKS[S.tone] || D.HOOKS.sharp, used.hooks), d);
    const opener = takeUnique(D.TONE_OPENERS[S.tone] || D.TONE_OPENERS.sharp, used.openers);
    const pts = S.brand.points.length ? S.brand.points : ['核心体验'];
    const proofs = proofLines(3, used, shuffle(pts.slice()));
    const contrast = fill(takeUnique(D.CONTRAST, used.contrasts), d);
    const cta = fill(takeUnique(ctasFor(S.channel), used.ctas), d);
    const scene = sceneLine(d);
    const tagGroup = takeUnique(D.HASHTAGS, used.tags);
    let body = [];

    switch (fw) {
      case 'aida':
        body = [
          `${opener}${scene}`,
          `先给你三个理由：\n${bullets(proofs)}`,
          contrast
        ];
        break;
      case 'pas':
        body = [
          `${d.audience}的日常里，「${d.pain}」几乎是默认设置。`,
          `麻烦的是，市面上的${d.product}大多只解决一半：要么有效但贵，要么便宜但没感觉。你将就一次，就要将就一整年。`,
          `所以我们把「${pts[0]}」当成硬指标来做：\n${bullets(proofs)}`,
          contrast
        ];
        break;
      case 'fab':
        body = [
          `${S.brand.name || '我们'} ${d.product}，只在三件事上较真：\n${pts.slice(0, 3).map(x => '· ' + x).join('\n')}`,
          `这三件事合起来，意味着「${d.pain}」不再需要你额外花心思。`,
          `${proofs[0]}\n${proofs[1]}`,
          contrast
        ];
        break;
      case 'scqa':
        body = [
          `情境：你是${d.audience}，对${d.product}不算挑剔，但也不想再将就。`,
          `冲突：${scene}`,
          `疑问：有没有一种${d.product}，能同时做到「${pts[0]}」和「${pts[1] || pts[0]}」？`,
          `答案：${S.brand.name || '我们'}。\n${bullets(proofs)}`,
          contrast
        ];
        break;
      case 'bab':
        body = [
          `之前：${d.audience}的一天里，「${d.pain}」总要把节奏打断一次。`,
          `之后：${fill(pick(D.AFTER_LINES), d)}`,
          `${fill(pick(D.BAB_BRIDGES), d)}\n${bullets(proofs)}`,
          contrast
        ];
        break;
      case 'aisas':
        body = [
          `${opener}${scene}`,
          `先别急着信我说的。${fill(pick(D.SEARCH_LINES), d)}`,
          `值得记下来的三点：\n${bullets(proofs)}`,
          fill(pick(D.SHARE_LINES), d),
          contrast
        ];
        break;
      case '4u':
        body = [
          `有用：${d.promise}。`,
          `独特：${fill(pick(D.UNIQUE_LINES), d)}`,
          `具体：\n${pts.slice(0, 3).map(x => '· ' + x).join('\n')}`,
          `紧迫：${fill(pick(D.URGENCY_LINES), d)}`,
          contrast
        ];
        break;
      case 'pastor':
        body = [
          `问题：${d.audience}绕不开「${d.pain}」。`,
          `放大：${scene}忍一次不难，难的是它每周都来。`,
          `故事：${fill(pick(D.STORY_LINES), d)}`,
          `见证：${fill(pick(D.WITNESS_LINES), d)}`,
          `方案：${S.brand.name || '我们'} ${d.product}\n${bullets(proofs)}`,
          `回应：${fill(pick(D.RESPONSE_LINES), d)}`
        ];
        break;
      default:
        body = [`${opener}${scene}`, `先给你三个理由：\n${bullets(proofs)}`, contrast];
    }
    return { hook, body, proofs, contrast, cta, pts, tags: shuffle(tagGroup).join(' ') };
  }

  function compose(fw, i, used) {
    const d = dict(i);
    const ch = S.channel;
    const bl = blocks(fw, d, i, used);
    let text = '';

    if (ch === 'xhs') {
      text = `${bl.hook}\n\n${bl.body.join('\n\n')}\n\n${bl.cta}\n\n${bl.tags}`;
    } else if (ch === 'douyin') {
      text = `【0–3 秒 · 钩子】\n${bl.hook}\n画面：手持${d.product}，桌面自然光，先给问题场景\n\n` +
        `【3–14 秒 · 说清问题】\n${bl.body[0]}\n画面：连续三个快切，呈现真实使用场景\n\n` +
        `【14–30 秒 · 给证据】\n${bl.body.slice(1).join('\n\n')}\n画面：产品特写 + 参数字幕，逐条打出\n\n` +
        `【30–40 秒 · 行动】\n${bl.cta}\n画面：价格与赠品同屏，指向购物车`;
    } else if (ch === 'ecom') {
      const mods = bl.pts.slice(0, 3).map((p, k) => `▍${p}\n${fill(D.PROOF_PATTERNS[k % D.PROOF_PATTERNS.length], { point: p })}`).join('\n\n');
      text = `【主标题】\n${bl.hook}\n\n【副标题】\n${d.promise}\n\n${mods}\n\n【对比】\n${bl.contrast}\n\n【行动】\n${bl.cta}`;
    } else if (ch === 'wechat') {
      text = `${bl.hook}\n\n${bl.body.slice(0, 2).join('\n\n')}\n\n` +
        bl.body.slice(2).map((para, k) =>
          `${['一', '二', '三', '四'][k] || (k + 1)}、${para.replace(/^(情境|冲突|疑问|答案|问题|放大|故事|见证|方案|回应|之前|之后|有用|独特|具体|紧迫)：/, '')}`
        ).join('\n\n') + `\n\n${bl.cta}`;
    } else if (ch === 'moments') {
      text = `${bl.hook}\n${bl.body[0].split('\n')[0]}\n${bl.cta}`;
    } else {
      text = `${bl.hook}\n\n${d.promise}\n\n${bl.pts.join('   /   ')}\n\n[ ${bl.cta} ]`;
    }

    return {
      text: text.trim(), fw, channel: ch, tone: S.tone, industry: S.industry,
      ts: Date.now(), scores: scoreText(text)
    };
  }

  /* 启发式体检：不是质量承诺，只是帮你在三版里快速做选择 */
  function scoreText(text) {
    const actionWords = ['现在', '立即', '试试', '开始', '领', '下单', '点击', '预约', '加入', '收藏', '评论', '私我', '去看', '换'];
    const sentences = text.split(/[。！？!?\n]+/).map(s => s.trim()).filter(Boolean);
    const avg = sentences.reduce((a, s) => a + s.length, 0) / (sentences.length || 1);
    const name = S.brand.name || '';
    const action = clamp(46 + actionWords.filter(w => text.includes(w)).length * 9 +
      (text.match(/[！!]/g) || []).length * 4 + (text.includes('？') ? 3 : 0), 20, 98);
    const clarity = clamp(100 - Math.abs(avg - 19) * 2.6 - Math.max(0, sentences.length - 16) * 1.5, 25, 97);
    const memo = clamp(40 + (name ? (text.split(name).length - 1) * 12 : 0) +
      (text.match(/\d+/g) || []).length * 4 + sentences.filter(s => s.length <= 12).length * 3, 22, 96);
    return { action: Math.round(action), clarity: Math.round(clarity), memo: Math.round(memo) };
  }

  /* 配置参数：让每一版可追溯（卡片 / 导出 / 收藏都带） */
  function metaOf(v) {
    return [
      nameOf(D.CHANNELS, v.channel, '渠道'),
      nameOf(D.TONES, v.tone, '语气'),
      nameOf(D.FRAMEWORKS, v.fw, '文案'),
      industryName(v.industry)
    ].join('｜');
  }
  function stampOf(v) {
    return new Date(v.ts || Date.now()).toLocaleString('zh-CN',
      { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  /* 保留生成时的分段结构，只清理编辑产生的多余空白 —— 复制/导出不丢平台排版 */
  function platformText(text) {
    return String(text || '')
      .replace(/[ \t]+$/gm, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* ---------- 渲染 ---------- */
  function paintPills() {
    const groups = [
      { el: '#group-channel', list: D.CHANNELS, cur: S.channel, kind: 'channel' },
      { el: '#group-tone', list: D.TONES, cur: S.tone, kind: 'tone' },
      { el: '#group-framework', list: D.FRAMEWORKS, cur: S.framework, kind: 'framework' }
    ];
    groups.forEach(g => {
      const root = $(g.el);
      if (!root) return;
      root.innerHTML = g.list.map(x => {
        let tip;
        if (g.kind === 'framework') {
          tip = [x.name + ' · ' + x.steps, '文案框架', x.explain, '适合：' + x.use].join('||');
        } else if (g.kind === 'channel') {
          tip = [x.name, x.len, x.note + '。' + x.explain, '排版：' + x.note].join('||');
        } else {
          tip = [x.name, x.desc, x.explain, ''].join('||');
        }
        return `<button class="pill ${x.key === g.cur ? 'is-on' : ''}" type="button"
          data-val="${x.key}" data-tip="${esc(tip)}" aria-pressed="${x.key === g.cur}">${esc(x.name)}${
          g.kind === 'framework' ? '<span class="pill__dot" aria-hidden="true"></span>' : ''}</button>`;
      }).join('');
    });
  }
  function paintPresets() {
    const root = $('#preset-row');
    if (!root) return;
    root.innerHTML = D.PRESETS.map(p => `
      <button class="preset ${p.key === S.industry ? 'is-on' : ''}" type="button"
        data-key="${p.key}" aria-pressed="${p.key === S.industry}">${esc(p.name)}</button>`).join('');
  }
  function paintTemplates() {
    const root = $('#tpl-row'), cnt = $('#tpl-count');
    if (!root) return;
    if (cnt) cnt.textContent = S.templates.length;
    if (!S.templates.length) {
      root.innerHTML = '<p class="tpl-empty">还没有模板。填好素材后点「存为模板」。</p>';
      return;
    }
    root.innerHTML = S.templates.map(t => `
      <span class="tpl">
        <button class="tpl__load" type="button" data-act="load" data-id="${esc(t.id)}">${esc(t.name)}</button>
        <button class="tpl__del" type="button" data-act="del" data-id="${esc(t.id)}" aria-label="删除模板 ${esc(t.name)}">×</button>
      </span>`).join('');
  }
  function paintSetupNote() {
    const el = $('#setup-note');
    if (!el) return;
    const ch = D.CHANNELS.find(c => c.key === S.channel) || D.CHANNELS[0];
    const tone = D.TONES.find(t => t.key === S.tone) || D.TONES[0];
    const fw = D.FRAMEWORKS.find(f => f.key === S.framework) || D.FRAMEWORKS[0];
    el.textContent = `已选：${ch.name} / ${tone.name} / ${fw.name}　·　${ch.note}　·　${fw.use}`;
  }

  const scoreBar = (label, v) =>
    `<span class="score"><span>${label}</span><i style="--v:${v}%"></i><b>${v}</b></span>`;
  const isFav = text => S.favorites.some(f => f.text === text);

  function draftHTML(v, i) {
    const pressed = isFav(v.text);
    return `<article class="draft" data-idx="${i}">
      <div class="draft__head">
        <span class="draft__no">0${i + 1}</span>
        <span class="draft__tag">${esc(nameOf(D.FRAMEWORKS, v.fw, '文案'))} · ${esc(nameOf(D.CHANNELS, v.channel, '渠道'))}</span>
        <span class="draft__len">${v.text.length} 字</span>
      </div>
      <div class="draft__meta">
        <b>配置参数</b>
        <span>${esc(nameOf(D.CHANNELS, v.channel, '渠道'))}</span><i>/</i>
        <span>${esc(nameOf(D.TONES, v.tone, '语气'))}</span><i>/</i>
        <span>${esc(nameOf(D.FRAMEWORKS, v.fw, '文案'))}</span><i>/</i>
        <span>${esc(industryName(v.industry))}</span><i>/</i>
        <span>${esc(stampOf(v))}</span>
      </div>
      <div class="draft__paper">
        <div class="draft__body" contenteditable="true" spellcheck="false" data-role="body"
          aria-label="第 ${i + 1} 版文案，可直接编辑">${esc(v.text)}</div>
      </div>
      <div class="draft__foot">
        <div class="scores">
          ${scoreBar('行动力', v.scores.action)}
          ${scoreBar('清晰度', v.scores.clarity)}
          ${scoreBar('记忆度', v.scores.memo)}
        </div>
        <div class="draft__acts">
          <button class="act" type="button" data-act="copy" data-idx="${i}">复制</button>
          <button class="act" type="button" data-act="export" data-idx="${i}">单篇导出</button>
          <button class="act ${pressed ? 'is-on' : ''}" type="button" data-act="fav" data-idx="${i}">${pressed ? '已收藏' : '收藏'}</button>
        </div>
      </div>
    </article>`;
  }
  function applyView() {
    const root = $('#results');
    if (root) root.classList.toggle('is-grid', S.view === 'grid');
    $$('#view-switch .seg__btn').forEach(b => {
      const on = b.dataset.view === S.view;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function paintResults() {
    const root = $('#results');
    if (!root) return;
    const last = S.last;
    if (!last || !last.variants || !last.variants.length) {
      root.innerHTML = '<div class="empty"><strong>还没有成稿</strong><p>左侧填好素材，点「生成 3 版文案」，这里会出现三版可以直接改的文字。</p></div>';
    } else {
      root.innerHTML = last.variants.map(draftHTML).join('');
    }
    applyView();
  }

  function groupNames() { return ['未分组'].concat(S.favGroups); }
  function favsInView() {
    return S.favorites.filter(f => S.favGroup === 'all' || (f.group || '未分组') === S.favGroup);
  }
  function savedItemHTML(f, index) {
    const opts = groupNames().map(g =>
      `<option value="${esc(g)}" ${g === (f.group || '未分组') ? 'selected' : ''}>${esc(g)}</option>`).join('');
    return `<div class="saved-item" data-i="${index}">
      <input class="saved-item__check" type="checkbox" data-act="check" data-i="${index}"
        ${selectedFavs.has(f.id) ? 'checked' : ''} aria-label="选中第 ${index + 1} 条收藏">
      <div class="saved-item__body">
        <span class="saved-item__tag">${esc(f.fwName || nameOf(D.FRAMEWORKS, f.fw, '文案'))} · ${esc(f.chName || '')}</span>
        <span class="saved-item__meta">${esc(f.meta || metaOf(f))} · ${esc(new Date(f.ts || Date.now()).toLocaleDateString('zh-CN'))}</span>
        <p class="saved-item__text">${esc(f.text)}</p>
      </div>
      <div class="saved-item__side">
        <select class="fav-group-select" data-act="group" data-i="${index}" aria-label="所属分组">${opts}</select>
        <div class="saved-item__acts">
          <button class="act" type="button" data-act="copyfav" data-i="${index}">复制</button>
          <button class="act" type="button" data-act="delfav" data-i="${index}">删除</button>
        </div>
      </div>
    </div>`;
  }
  function paintGroups() {
    const root = $('#fav-groups');
    if (!root) return;
    const chips = [`<button class="fav-chip ${S.favGroup === 'all' ? 'is-on' : ''}" type="button"
      data-group="all">全部 ${S.favorites.length}</button>`];
    groupNames().forEach(g => {
      const n = S.favorites.filter(f => (f.group || '未分组') === g).length;
      chips.push(`<button class="fav-chip ${S.favGroup === g ? 'is-on' : ''}" type="button"
        data-group="${esc(g)}">${esc(g)} ${n}</button>`);
    });
    chips.push('<button class="fav-chip fav-chip--new" type="button" data-group="__new">＋ 新建组</button>');
    root.innerHTML = chips.join('');
  }
  function paintCounts() {
    const n = S.favorites.length;
    const a = $('#head-count'), b = $('#saved-num');
    if (a) a.textContent = '收藏 ' + n;
    if (b) b.textContent = n + ' 条';
  }
  function paintSaved() {
    const root = $('#saved-list');
    if (!root) return;
    const list = S.favorites.map((f, index) => ({ f, index }))
      .filter(x => S.favGroup === 'all' || (x.f.group || '未分组') === S.favGroup);
    if (!S.favorites.length) {
      root.innerHTML = '<p class="saved-empty">还没有收藏。看到顺眼的一版，点卡片右下角「收藏」，定稿就存到这里。</p>';
    } else if (!list.length) {
      root.innerHTML = '<p class="saved-empty">这个分组还没有收藏。切到「全部」看看，或在卡片上收藏一版。</p>';
    } else {
      root.innerHTML = list.map(x => savedItemHTML(x.f, x.index)).join('');
    }
    paintGroups();
    paintCounts();
  }

  /* ---------- 生成 / 导出 ---------- */
  function setBusy(v) {
    busy = v;
    const b = $('#btn-gen'), r = $('#btn-regen'), root = $('#results');
    if (b) {
      b.disabled = v;
      b.classList.toggle('is-loading', v);
      b.innerHTML = v
        ? '<span class="spinner" aria-hidden="true"></span><span class="btn__label">正在生成…</span>'
        : '<span class="btn__label">生成 3 版文案</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (r) r.disabled = v;
    if (root) root.setAttribute('aria-busy', String(v));
  }
  function generate() {
    if (busy) return;                       // 防重复点击
    if (!validateBrief()) return;           // 必填校验
    const root = $('#results');
    if (!root) return;
    setBusy(true);
    root.innerHTML = '<div class="skeleton" aria-label="正在生成"><i></i><i></i><i></i></div>';
    clearTimeout(genTimer);
    genTimer = setTimeout(() => {
      const fws = [S.framework].concat(D.FRAMEWORKS.map(f => f.key).filter(k => k !== S.framework)).slice(0, 3);
      const used = makeUsed();
      S.last = { variants: fws.map((fw, i) => compose(fw, i, used)), ts: Date.now() };
      save();
      setBusy(false);
      paintResults();
    }, 420);
  }

  /* 复制 / 导出始终读页面上的当前文字，包含用户手改的部分 */
  function currentDrafts() {
    return $$('#results .draft').map((card, i) => {
      const body = card.querySelector('[data-role="body"]');
      const v = (S.last && S.last.variants && S.last.variants[i]) || {};
      return { text: body ? body.innerText.trim() : '', v, i };
    });
  }
  function exportBody() {
    return currentDrafts().map(({ text, v, i }) =>
      `版本 ${i + 1}｜${metaOf(v)}｜${stampOf(v)}\n\n${platformText(text)}`
    ).join('\n\n' + '-'.repeat(40) + '\n\n');
  }
  function exportOne(i) {
    const list = currentDrafts();
    const d = list[i];
    if (!d) return toast('先生成文案');
    const name = (S.brand.name || '文案').replace(/[\\/:*?"<>|]/g, '');
    const tag = nameOf(D.FRAMEWORKS, d.v.fw, '文案') + '-' + nameOf(D.CHANNELS, d.v.channel, '渠道');
    download(`${name}-${tag}-${new Date().toISOString().slice(0, 10)}.txt`,
      `版本 ${i + 1}｜${metaOf(d.v)}｜${stampOf(d.v)}\n\n${platformText(d.text)}`);
  }
  function exportFavs() {
    const checked = S.favorites.filter(f => selectedFavs.has(f.id));
    const list = checked.length ? checked : favsInView();
    if (!list.length) return toast('没有可导出的收藏');
    const body = list.map((f, i) =>
      `收藏 ${i + 1}｜${f.group || '未分组'}｜${f.meta || metaOf(f)}｜${new Date(f.ts || Date.now()).toLocaleDateString('zh-CN')}\n\n${platformText(f.text)}`
    ).join('\n\n' + '-'.repeat(40) + '\n\n');
    download(`收藏文案-${new Date().toISOString().slice(0, 10)}.txt`, body);
    toast(`已导出 ${list.length} 条收藏`);
  }

  /* ---------- 本设备数据：单个 JSON 备份 / 恢复 ---------- */
  function exportAll() {
    syncForm();
    const payload = {
      app: 'COPYDESK', kind: 'full-backup', version: 3,
      exportedAt: new Date().toISOString(),
      note: '素材 + 模板 + 收藏 + 设置，仅在浏览器本地整理，不含任何上传。',
      state: clone(S)
    };
    download(`稿间-全部数据-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2), 'application/json');
    toast('已导出全部数据（素材 / 模板 / 收藏）');
  }
  function repaintAll() {
    paintPills(); paintPresets(); paintTemplates(); fillForm();
    paintSetupNote(); paintSaved(); applyView();
    if (S.last) paintResults(); else generate();
  }
  function importAll(obj, label) {
    const next = normalize(obj.state);
    const doIt = () => {
      Object.keys(S).forEach(k => { delete S[k]; });
      Object.assign(S, next);
      selectedFavs.clear();
      save();
      repaintAll();
      document.dispatchEvent(new CustomEvent('copydesk:data-changed'));
      toast('已从' + label + '恢复全部数据');
    };
    openDialog({
      title: '导入会覆盖本设备现有数据',
      body: '当前素材、模板与收藏会被「' + label + '」里的内容替换。想留一份现状，可以先点「一键导出全部」。',
      confirmText: '覆盖并恢复', onConfirm: doIt
    });
  }

  /* ---------- Brief / 模板 / 示例 ---------- */
  function exportBrief() {
    syncForm();
    const payload = {
      app: 'COPYDESK', version: 2, exportedAt: new Date().toISOString(),
      brand: S.brand, industry: S.industry,
      channel: S.channel, tone: S.tone, framework: S.framework
    };
    const name = (S.brand.name || 'brief').replace(/[\\/:*?"<>|]/g, '');
    download(`${name}-brief.json`, JSON.stringify(payload, null, 2), 'application/json');
    toast('Brief 已导出为 JSON');
  }
  function applyBrief(obj, label) {
    const doIt = () => {
      if (obj.brand && typeof obj.brand === 'object') {
        const b = Object.assign({}, obj.brand);
        ['pains', 'points', 'competitors'].forEach(k => { if (!Array.isArray(b[k])) b[k] = splitList(b[k]); });
        S.brand = Object.assign({ name: '', product: '', audience: '', promise: '', pains: [], points: [], competitors: [] }, b);
        S.briefTouched = true;
      }
      if (D.CHANNELS.some(c => c.key === obj.channel)) S.channel = obj.channel;
      if (D.TONES.some(t => t.key === obj.tone)) S.tone = obj.tone;
      if (D.FRAMEWORKS.some(f => f.key === obj.framework)) S.framework = obj.framework;
      if (D.PRESETS.some(p => p.key === obj.industry)) S.industry = obj.industry;
      save();
      fillForm(); paintPills(); paintPresets(); paintSetupNote();
      generate();
      toast('已载入' + label);
    };
    if (S.briefTouched) {
      openDialog({
        title: '载入' + label + '会覆盖当前素材',
        body: '左栏现在填的内容会被替换。想保留的话，可以先点「导出 Brief」或「存为模板」。',
        confirmText: '覆盖并载入', onConfirm: doIt
      });
    } else doIt();
  }
  function applyPreset(key) {
    const p = D.PRESETS.find(x => x.key === key);
    if (!p) return;
    const doIt = () => {
      S.industry = p.key;
      S.brand = clone(p.demo);
      S.briefTouched = false;
      save();
      fillForm(); paintPresets(); paintSetupNote();
      generate();
      toast('已载入「' + p.name + '」示例素材');
    };
    if (S.briefTouched) {
      openDialog({
        title: '载入示例会覆盖当前素材',
        body: '你现在填的内容会被「' + p.name + '」的示例替换。想保留，先点「导出 Brief」或「存为模板」。',
        confirmText: '覆盖并载入', onConfirm: doIt
      });
    } else doIt();
  }

  /* ---------- 事件 ---------- */
  function bind() {
    // 三组配置：点一下即换，并立刻出新的三版
    [['#group-channel', 'channel'], ['#group-tone', 'tone'], ['#group-framework', 'framework']].forEach(([sel, key]) => {
      const root = $(sel);
      if (!root) return;
      root.addEventListener('click', e => {
        const btn = e.target.closest('.pill');
        if (!btn || btn.dataset.val === S[key]) return;
        S[key] = btn.dataset.val;
        save();
        paintPills();
        paintSetupNote();
        generate();
      });
    });

    $('#view-switch') && $('#view-switch').addEventListener('click', e => {
      const btn = e.target.closest('.seg__btn');
      if (!btn || btn.dataset.view === S.view) return;
      S.view = btn.dataset.view;
      save();
      applyView();
      toast(S.view === 'grid' ? '已切到并排对比' : '已切回堆叠视图');
    });

    $('#btn-gen') && $('#btn-gen').addEventListener('click', generate);
    $('#btn-regen') && $('#btn-regen').addEventListener('click', () => { generate(); toast('换了一批'); });
    $('#btn-copyall') && $('#btn-copyall').addEventListener('click', () => {
      const list = currentDrafts();
      if (!list.length) return toast('先生成文案');
      copyText(list.map((d, i) => `— 版本 ${i + 1}｜${metaOf(d.v)} —\n${platformText(d.text)}`).join('\n\n'),
        '已复制全部 ' + list.length + ' 版（保留各自排版）');
    });
    $('#btn-txt') && $('#btn-txt').addEventListener('click', () => {
      if (!currentDrafts().length) return toast('先生成文案');
      const name = (S.brand.name || '文案').replace(/[\\/:*?"<>|]/g, '');
      download(`${name}-文案-${new Date().toISOString().slice(0, 10)}.txt`, exportBody());
    });
    $('#btn-print') && $('#btn-print').addEventListener('click', () => window.print());
    $('#btn-jump-saved') && $('#btn-jump-saved').addEventListener('click', () => {
      const el = $('#saved');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Brief 导入 / 导出 / 模板
    $('#btn-brief-export') && $('#btn-brief-export').addEventListener('click', exportBrief);
    $('#btn-brief-import') && $('#btn-brief-import').addEventListener('click', () => $('#file-brief').click());
    $('#file-brief') && $('#file-brief').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let obj;
        try { obj = JSON.parse(String(reader.result)); } catch (err) { toast('文件不是有效的 JSON'); return; }
        if (!obj || typeof obj !== 'object' || !obj.brand || typeof obj.brand.name !== 'string') {
          toast('缺少 brand 信息，无法导入'); return;
        }
        applyBrief(obj, '「' + file.name.replace(/\.json$/i, '') + '」');
      };
      reader.onerror = () => toast('读取文件失败');
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });
    // 本设备完整备份：一键导出 / 导入恢复
    $('#btn-export-all') && $('#btn-export-all').addEventListener('click', exportAll);
    $('#btn-import-all') && $('#btn-import-all').addEventListener('click', () => $('#file-all').click());
    $('#file-all') && $('#file-all').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let obj;
        try { obj = JSON.parse(String(reader.result)); } catch (err) { toast('文件不是有效的 JSON'); return; }
        if (!obj || typeof obj !== 'object' || !obj.state || typeof obj.state !== 'object'
          || !Array.isArray(obj.state.favorites) || !Array.isArray(obj.state.templates)) {
          toast('这不是稿间的完整备份文件'); return;
        }
        importAll(obj, '「' + file.name.replace(/\.json$/i, '') + '」');
      };
      reader.onerror = () => toast('读取文件失败');
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });

    $('#btn-tpl-save') && $('#btn-tpl-save').addEventListener('click', () => {
      syncForm();
      if (!S.brand.name) return toast('先填品牌名，再存为模板');
      openDialog({
        title: '存为我的模板',
        body: '把当前素材卡（含渠道 / 语气 / 框架）存成一个可反复调用的模板。',
        input: { label: '模板名称', placeholder: '例：山茶野 · 小红书种草', value: S.brand.name + ' · ' + nameOf(D.CHANNELS, S.channel) },
        confirmText: '保存模板',
        onConfirm: name => {
          S.templates.unshift({
            id: uid(), name: name.slice(0, 24), brand: clone(S.brand),
            industry: S.industry, channel: S.channel, tone: S.tone, framework: S.framework, ts: Date.now()
          });
          S.templates = S.templates.slice(0, 24);
          save(); paintTemplates(); toast('模板已保存');
        }
      });
    });
    $('#tpl-row') && $('#tpl-row').addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const t = S.templates.find(x => x.id === btn.dataset.id);
      if (!t) return;
      if (btn.dataset.act === 'load') { applyBrief(t, '模板「' + t.name + '」'); return; }
      openDialog({
        title: '删除模板',
        body: '「' + t.name + '」将被移除，成稿与收藏不受影响。',
        confirmText: '删除', danger: true,
        onConfirm: () => {
          S.templates = S.templates.filter(x => x.id !== t.id);
          save(); paintTemplates(); toast('模板已删除');
        }
      });
    });

    // 示例素材：整组覆盖，载入前确认
    $('#preset-row') && $('#preset-row').addEventListener('click', e => {
      const btn = e.target.closest('.preset');
      if (btn) applyPreset(btn.dataset.key);
    });

    // 素材输入：即时保存（静默），不打断打字
    const form = $('#brief-form');
    if (form) {
      form.addEventListener('input', e => {
        S.briefTouched = true;
        if (e.target && e.target.name === 'name' && e.target.value.trim()) {
          e.target.classList.remove('input--warn');
          const note = $('#form-note');
          if (note && note.classList.contains('is-error')) setNote('');
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(syncForm, 260);
      });
      form.addEventListener('submit', e => e.preventDefault());
    }

    // 稿纸：复制 / 单篇导出 / 收藏 / 编辑后实时更新字数与体检
    const results = $('#results');
    if (results) {
      results.addEventListener('click', e => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const i = Number(btn.dataset.idx);
        const card = btn.closest('.draft');
        const body = card && card.querySelector('[data-role="body"]');
        if (!body) return;
        const text = body.innerText.trim();
        const v = (S.last && S.last.variants && S.last.variants[i]) || {};

        if (btn.dataset.act === 'copy') {
          copyText(platformText(text), '已按「' + nameOf(D.CHANNELS, v.channel, '该渠道') + '」排版复制');
          return;
        }
        if (btn.dataset.act === 'export') { exportOne(i); return; }
        if (btn.dataset.act === 'fav') {
          const at = S.favorites.findIndex(f => f.text === text);
          if (at >= 0) {
            selectedFavs.delete(S.favorites[at].id);
            S.favorites.splice(at, 1);
            toast('已取消收藏');
          } else {
            const group = (S.favGroup !== 'all' && S.favGroup !== '__new') ? S.favGroup : '未分组';
            S.favorites.unshift({
              id: uid(), text, fw: v.fw, channel: v.channel, tone: v.tone, industry: v.industry,
              fwName: nameOf(D.FRAMEWORKS, v.fw, '文案'), chName: nameOf(D.CHANNELS, v.channel, ''),
              meta: metaOf(v), scores: scoreText(text), ts: Date.now(), group
            });
            S.favorites = S.favorites.slice(0, 60);
            toast('已存进收藏夹 · ' + group);
          }
          save();
          paintSaved();
          paintResults();
        }
      });

      results.addEventListener('input', e => {
        const body = e.target.closest('[data-role="body"]');
        if (!body) return;
        const card = body.closest('.draft');
        if (!card) return;
        const i = Number(card.dataset.idx);
        const text = body.innerText.trim();
        const len = card.querySelector('.draft__len');
        if (len) len.textContent = text.length + ' 字';
        const scores = scoreText(text);
        const wrap = card.querySelector('.scores');
        if (wrap) wrap.innerHTML = scoreBar('行动力', scores.action) + scoreBar('清晰度', scores.clarity) + scoreBar('记忆度', scores.memo);
        if (S.last && S.last.variants[i]) {
          S.last.variants[i].text = text;
          S.last.variants[i].scores = scores;
          save();
        }
      });
    }

    // 收藏夹：勾选 / 改分组 / 复制 / 删除
    const savedList = $('#saved-list');
    if (savedList) {
      savedList.addEventListener('click', e => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'check' || act === 'group') return;   // 交给 change
        const i = Number(btn.dataset.i);
        if (act === 'copyfav' && S.favorites[i]) copyText(platformText(S.favorites[i].text));
        if (act === 'delfav') {
          if (S.favorites[i]) selectedFavs.delete(S.favorites[i].id);
          S.favorites.splice(i, 1);
          save(); paintSaved(); paintResults(); toast('已移除');
        }
      });
      savedList.addEventListener('change', e => {
        const el = e.target;
        const i = Number(el.dataset.i);
        const f = S.favorites[i];
        if (!f) return;
        if (el.dataset.act === 'check') {
          if (el.checked) selectedFavs.add(f.id); else selectedFavs.delete(f.id);
        }
        if (el.dataset.act === 'group') {
          f.group = el.value;
          save(); paintSaved(); toast('已移到「' + el.value + '」');
        }
      });
    }

    $('#fav-groups') && $('#fav-groups').addEventListener('click', e => {
      const btn = e.target.closest('[data-group]');
      if (!btn) return;
      const g = btn.dataset.group;
      if (g === '__new') {
        openDialog({
          title: '新建收藏分组',
          body: '给同类文案一个名字，方便筛选与批量导出。',
          input: { label: '分组名称', placeholder: '例：双十一主推' },
          confirmText: '创建分组',
          onConfirm: raw => {
            const name = raw.slice(0, 12);
            if (S.favGroups.indexOf(name) < 0) S.favGroups.push(name);
            S.favGroup = name;
            save(); paintSaved(); toast('分组「' + name + '」已创建');
          }
        });
        return;
      }
      S.favGroup = g;
      save(); paintSaved();
    });
    $('#btn-fav-selectall') && $('#btn-fav-selectall').addEventListener('click', () => {
      const list = favsInView();
      if (!list.length) return toast('当前分组没有收藏');
      const all = list.every(f => selectedFavs.has(f.id));
      list.forEach(f => { if (all) selectedFavs.delete(f.id); else selectedFavs.add(f.id); });
      paintSaved();
      toast(all ? '已取消全选' : '已全选当前分组 ' + list.length + ' 条');
    });
    $('#btn-fav-export') && $('#btn-fav-export').addEventListener('click', exportFavs);

    // 对话框
    $('#dialog-ok') && $('#dialog-ok').addEventListener('click', confirmDialog);
    $('#dialog-cancel') && $('#dialog-cancel').addEventListener('click', closeDialog);
    $('#dialog .dialog__veil') && $('#dialog .dialog__veil').addEventListener('click', closeDialog);
    $('#dialog-input') && $('#dialog-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); confirmDialog(); }
    });

    // 快捷键：Ctrl / ⌘ + Enter 生成；Esc 关对话框
    document.addEventListener('keydown', e => {
      const dlg = $('#dialog');
      const open = dlg && !dlg.hidden;
      if (e.key === 'Escape' && open) { e.preventDefault(); closeDialog(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (open) return;
        e.preventDefault();
        generate();
      }
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    try {
      paintPills();
      paintPresets();
      paintTemplates();
      fillForm();
      paintSetupNote();
      paintSaved();
      bind();
      bindTips();
      if (S.last) paintResults(); else generate();
    } catch (err) {
      console.error('[COPYDESK] 启动失败', err);
      const root = $('#results');
      if (root) root.innerHTML = '<div class="empty"><strong>界面加载失败</strong><p>' +
        esc(err && err.message || err) + '</p><p>请刷新页面重试；若仍无法显示，请清除此站点的缓存数据。</p></div>';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
