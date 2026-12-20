/* ==========================================================================
   portal.js — 稿间 COPYDESK：进入页 / CSS 3D 人物配置 / 过渡 / 主站功能
   独立 IIFE，不触碰 data.js 与 app.js 的任何状态与 DOM 绑定。
   设计意图：所有参数只写 CSS 变量 → 只触发 transform 合成，不触发布局。
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'copydesk.portal.v1';
  const VISITED_KEY = 'copydesk.visited.v1';
  const APP_KEY = 'copydesk.state.v2';          // app.js 的本设备数据，只读用于搜索索引
  // 联系表单 mailto 的收件人：改成你自己的邮箱即可；仅预填，不经服务端、不自动发送
  const CONTACT_TO = 'editor@aihub-marketing.cc.cd';
  const CD = window.CD || {};

  /* 案例：同一份品牌素材在不同渠道 / 框架下的成稿节选，纯本地演示文案 */
  const WORK = [
    { no: '01', tag: '小红书 · PAS', title: '把「下午三点犯困」，从你的日常里删掉',
      text: '不是你不够自律，是那瓶甜饮料让你在会议开始前 twenty minutes 就垮掉。原叶 12 小时冷萃，0 糖 0 脂，苦得干净、醒得利落。',
      meta: '钩子 = 具体时刻 · 证据 = 冷萃工艺', wide: true },
    { no: '02', tag: '抖音口播 · AIDA', title: '先别划走，这支茶只有三秒',
      text: '第一眼是琥珀色，第二口是回甘，第三秒你会想把它放进通勤包。',
      meta: '短句 / 口播节奏', wide: false },
    { no: '03', tag: '电商详情 · FAB', title: '12 小时冷萃，到底改变了什么',
      text: '低温慢萃让茶多酚释放更缓，涩感更低；0 糖 0 脂配方把负担留在货架上。',
      meta: '属性 → 优势 → 利益', wide: false },
    { no: '04', tag: '公众号 · SCQA', title: '我们为什么不再往茶里加糖',
      text: '所有人都习惯了一瓶甜的提神饮料。但通勤族的困，不该用一次血糖过山车来换。',
      meta: '情景 → 冲突 → 疑问 → 回答', wide: false },
    { no: '05', tag: '朋友圈 · 4U', title: '有些事不需要说太多',
      text: '有用：0 糖； Urgent：今天下午三点； Unique：原叶冷萃； 需要的私我，给你留一份。',
      meta: '短排版 / 单一 CTA', wide: false },
    { no: '06', tag: '官网首屏 · BAB', title: '从「将就一瓶」，到「认准这一瓶」',
      text: '之前：甜、腻、喝完更困。之后：干净、利落、下午还剩半程。中间只差一次冷萃。',
      meta: 'Before → After → Bridge', full: true }
  ];

  const PRESETS = {
    front:    { x: 0, y: 0, scale: 1, rx: -6, ry: 0, rz: 0, anim: 'float', speed: 1 },
    side:     { x: 10, y: 0, scale: 1, rx: -4, ry: -78, rz: 0, anim: 'none', speed: 1 },
    top:      { x: 0, y: 18, scale: .92, rx: -62, ry: -18, rz: 0, anim: 'breathe', speed: 1.2 },
    dramatic: { x: -24, y: -12, scale: 1.22, rx: -18, ry: -42, rz: -8, anim: 'spin', speed: 1.6 }
  };
  const DEFAULTS = { x: 0, y: 0, scale: 1, rx: -6, ry: -22, rz: 0, anim: 'float', speed: 1 };

  let cfg = Object.assign({}, DEFAULTS);
  let phase = 'gate';
  let raf = 0;

  /* ---------- 配置读写 ---------- */
  function loadCfg() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      const out = Object.assign({}, DEFAULTS);
      Object.keys(DEFAULTS).forEach(k => {
        const v = s[k];
        if (k === 'anim') { if (['none', 'float', 'spin', 'breathe'].indexOf(v) >= 0) out[k] = v; }
        else if (typeof v === 'number' && isFinite(v)) {
          const lim = { x: [-120, 120], y: [-100, 100], scale: [.6, 1.6], rx: [-180, 180], ry: [-180, 180], rz: [-180, 180], speed: [.6, 2.4] }[k];
          out[k] = lim ? clamp(v, lim[0], lim[1]) : DEFAULTS[k];
        }
      });
      return out;
    } catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function saveCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* 隐私模式忽略 */ } }
  function hasVisited() { try { return localStorage.getItem(VISITED_KEY) === '1'; } catch (e) { return false; } }
  function markVisited() { try { localStorage.setItem(VISITED_KEY, '1'); } catch (e) { /* 隐私模式忽略 */ } }

  /* ---------- 把配置映射到 CSS 变量与读数 ---------- */
  function paint() {
    const fig = $('#figure'), anim = $('#fig-anim');
    if (!fig || !anim) return;
    fig.style.setProperty('--px', cfg.x + 'px');
    fig.style.setProperty('--py', cfg.y + 'px');
    fig.style.setProperty('--scale', cfg.scale);
    fig.style.setProperty('--rx', cfg.rx + 'deg');
    fig.style.setProperty('--ry', cfg.ry + 'deg');
    fig.style.setProperty('--rz', cfg.rz + 'deg');
    anim.dataset.anim = cfg.anim;
    anim.style.setProperty('--dur', (3.2 / cfg.speed).toFixed(2) + 's');
    setText('#hud-pos', cfg.x + ' · ' + cfg.y);
    setText('#hud-scale', cfg.scale.toFixed(2));
    setText('#hud-rot', cfg.rx + ' · ' + cfg.ry + ' · ' + cfg.rz);
    const map = { x: 'out-x', y: 'out-y', scale: 'out-scale', rx: 'out-rx', ry: 'out-ry', rz: 'out-rz', speed: 'out-speed' };
    Object.keys(map).forEach(k => {
      const el = $('#' + map[k]); if (el) el.textContent = k === 'scale' ? cfg.scale.toFixed(2)
        : k === 'speed' ? cfg.speed.toFixed(1) + '×'
        : ['rx', 'ry', 'rz'].indexOf(k) >= 0 ? cfg[k] + '°' : String(cfg[k]);
      const input = $('#cfg-' + k); if (input && Number(input.value) !== cfg[k]) input.value = cfg[k];
    });
    $$('#cfg-anim button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.anim === cfg.anim)));
  }
  function setText(sel, v) { const el = $(sel); if (el) el.textContent = v; }
  function schedule() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; paint(); saveCfg(); }); }

  function bindConsole() {
    ['x', 'y', 'scale', 'rx', 'ry', 'rz', 'speed'].forEach(k => {
      const el = $('#cfg-' + k);
      if (el) el.addEventListener('input', () => { cfg[k] = Number(el.value); schedule(); });
    });
    const animBox = $('#cfg-anim');
    if (animBox) animBox.addEventListener('click', e => {
      const b = e.target.closest('button[data-anim]'); if (!b) return;
      cfg.anim = b.dataset.anim; schedule();
    });
    const presetBox = $('#cfg-presets');
    if (presetBox) presetBox.addEventListener('click', e => {
      const b = e.target.closest('button[data-preset]'); if (!b) return;
      cfg = Object.assign({}, DEFAULTS, PRESETS[b.dataset.preset]);
      paint(); saveCfg();
    });
    const reset = $('#cfg-reset');
    if (reset) reset.addEventListener('click', () => { cfg = Object.assign({}, DEFAULTS); paint(); saveCfg(); });
  }

  /* ---------- 状态机：进入页 → 主站 ---------- */
  function enter(instant) {
    if (phase !== 'gate') return;
    phase = 'leaving';
    document.body.dataset.phase = 'leaving';
    const site = $('#site'), gate = $('#gate');
    const done = () => {
      site.hidden = false;
      site.classList.add('is-entering');
      document.body.dataset.phase = 'site';
      phase = 'site';
      gate.hidden = true;
      markVisited();
      const main = $('#main');
      if (main) { main.focus({ preventScroll: true }); }
      scrollToHash();
      setTimeout(() => site.classList.remove('is-entering'), 1400);
      observeReveals();
      updateNav();
    };
    if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) done();
    else setTimeout(done, 620);
  }
  function backToGate() {
    if (phase !== 'site') return;
    phase = 'gate';
    document.body.dataset.phase = 'gate';
    const site = $('#site'), gate = $('#gate');
    gate.hidden = false;
    site.hidden = true;
    window.scrollTo(0, 0);
    paint();
  }
  function scrollToHash() {
    const h = location.hash.replace('#', '');
    if (!h || ['top', 'gate'].indexOf(h) >= 0) return;
    const el = document.getElementById(h);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
  }
  function bindPhase() {
    const enterBtn = $('#gate-enter'), skip = $('#gate-skip');
    if (enterBtn) enterBtn.addEventListener('click', () => enter(false));
    if (skip) skip.addEventListener('click', () => enter(false));
    document.addEventListener('keydown', e => {
      if (phase === 'gate' && e.key === 'Enter' && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); enter(false);
      }
      if (phase === 'gate' && e.key === 'Escape') { /* 进入页不响应 Esc，留给浮层 */ }
    });
    // 减摩擦：带 hash 的访客、以及本机已「进过站」的回头访客，直接进主站跳过姿态页
    const h = location.hash.replace('#', '');
    const deep = !!(h && h !== 'top' && document.getElementById(h));
    if (deep || hasVisited()) enter(true);
  }

  /* ---------- 主站：案例渲染 ---------- */
  function paintWork() {
    const root = $('#work-grid'); if (!root) return;
    root.innerHTML = WORK.map(w => `
      <article class="work-card${w.wide ? ' work-card--wide' : ''}${w.full ? ' work-card--full' : ''}">
        <div class="work-card__top"><span class="work-card__no">${w.no}</span><span class="work-card__tag">${esc(w.tag)}</span></div>
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.text)}</p>
        <span class="work-card__meta">${esc(w.meta)}</span>
      </article>`).join('');
  }

  /* ---------- 主站：导航高亮 / 移动菜单 ---------- */
  function updateNav() {
    const links = $$('.nav__link');
    const ids = links.map(a => a.dataset.nav);
    const y = window.scrollY + 140;
    let cur = ids[0];
    ids.forEach(id => { const el = document.getElementById(id); if (el && el.offsetTop <= y) cur = id; });
    links.forEach(a => a.classList.toggle('is-current', a.dataset.nav === cur));
  }
  function bindNav() {
    const btn = $('#btn-menu'), nav = $('#nav');
    if (btn && nav) btn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    });
    if (nav) nav.addEventListener('click', e => {
      if (e.target.closest('a')) { nav.classList.remove('is-open'); btn && btn.setAttribute('aria-expanded', 'false'); }
    });
    window.addEventListener('scroll', updateNav, { passive: true });
    window.addEventListener('resize', updateNav);
    const top = $('#foot-top');
    if (top) top.addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    const back = $('#foot-back-gate');
    if (back) back.addEventListener('click', backToGate);
  }

  /* ---------- 主站：滚动揭示 ---------- */
  let revealObs = null;
  function observeReveals() {
    if (revealObs || !('IntersectionObserver' in window)) {
      if (!('IntersectionObserver' in window)) $$('.reveal').forEach(el => el.classList.add('in'));
      return;
    }
    revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    $$('.reveal').forEach(el => revealObs.observe(el));
  }

  /* ---------- 主站：搜索面板 ---------- */
  const SEARCH_ITEMS = [];
  let SEARCH_ALL = [];
  function buildIndex() {
    const add = (title, desc, kind, target) => SEARCH_ITEMS.push({ title, desc, kind, target });
    add('首页', '写好一句，胜过堆满一页', '区块', '#top');
    add('工作台', '素材卡 / 成稿设置 / 三版成稿 / 收藏夹', '区块', '#desk');
    add('案例', '同一套素材，六种说法', '区块', '#work');
    add('关于 · 编辑室说明', '把写作拆回四个动作', '区块', '#about');
    add('联系编辑室', '整理成邮件正文', '区块', '#contact');
    (CD.FRAMEWORKS || []).forEach(f => add(f.name, (f.steps || '') + ' · ' + (f.use || ''), '框架', 'fw:' + f.key));
    (CD.CHANNELS || []).forEach(c => add(c.name, (c.len || '') + ' · ' + (c.note || ''), '渠道', 'ch:' + c.key));
    WORK.forEach(w => add(w.title, w.tag + ' · ' + w.meta, '案例', '#work'));
  }
  /* 动态索引：直接读 app.js 的本设备数据，收藏与模板随时可被搜到 */
  function dynamicItems() {
    const out = [];
    let st = {};
    try { st = JSON.parse(localStorage.getItem(APP_KEY) || '{}') || {}; } catch (e) { return out; }
    (Array.isArray(st.favorites) ? st.favorites : []).forEach((f, i) => {
      if (!f || typeof f.text !== 'string') return;
      const head = (f.text.split('\n')[0] || f.text).trim().slice(0, 30) || '未命名收藏';
      out.push({
        title: head,
        desc: [f.fwName || '', f.chName || '', f.group || '未分组', f.text].filter(Boolean).join(' · ').slice(0, 160),
        kind: '收藏', target: 'fav:' + i
      });
    });
    (Array.isArray(st.templates) ? st.templates : []).forEach(t => {
      if (!t || typeof t.name !== 'string') return;
      out.push({
        title: t.name,
        desc: [t.brand && t.brand.name, t.brand && t.brand.product, t.brand && t.brand.audience,
          CD.CHANNELS && (CD.CHANNELS.find(c => c.key === t.channel) || {}).name,
          CD.FRAMEWORKS && (CD.FRAMEWORKS.find(f => f.key === t.framework) || {}).name]
          .filter(Boolean).join(' · ').slice(0, 160),
        kind: '模板', target: 'tpl:' + t.id
      });
    });
    return out;
  }
  function refreshIndex() { SEARCH_ALL = SEARCH_ITEMS.concat(dynamicItems()); }
  let srActive = 0, srResults = [];
  function openSearch() {
    const box = $('#search'); if (!box) return;
    refreshIndex();
    box.hidden = false;
    const input = $('#search-input'); input.value = '';
    renderResults('');
    setTimeout(() => input.focus(), 20);
  }
  function closeSearch() { const box = $('#search'); if (box) box.hidden = true; }
  function matchScore(it, q) {
    const hay = (it.title + ' ' + it.desc + ' ' + it.kind).toLowerCase();
    const i = hay.indexOf(q);
    return i < 0 ? -1 : i + (it.title.toLowerCase().indexOf(q) === 0 ? 0 : 40);
  }
  function renderResults(q) {
    const list = $('#search-list'); if (!list) return;
    q = q.trim().toLowerCase();
    srResults = (q ? SEARCH_ALL.filter(it => matchScore(it, q) >= 0)
      .sort((a, b) => matchScore(a, q) - matchScore(b, q)) : SEARCH_ALL).slice(0, 12);
    srActive = 0;
    if (!srResults.length) {
      list.innerHTML = '<div class="sr-empty">没有找到相关内容，换个词试试。</div>';
      return;
    }
    list.innerHTML = srResults.map((it, i) => `
      <div class="sr-item${i === 0 ? ' is-active' : ''}" role="option" aria-selected="${i === 0}" data-i="${i}">
        <span class="sr-item__no">${String(i + 1).padStart(2, '0')}</span>
        <span class="sr-item__body"><strong>${esc(it.title)}</strong><span>${esc(it.desc)}</span></span>
        <span class="sr-item__kind">${esc(it.kind)}</span>
      </div>`).join('');
  }
  function moveActive(d) {
    if (!srResults.length) return;
    srActive = (srActive + d + srResults.length) % srResults.length;
    $$('.sr-item').forEach((el, i) => {
      el.classList.toggle('is-active', i === srActive);
      el.setAttribute('aria-selected', String(i === srActive));
    });
    const el = $('.sr-item.is-active'); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function goResult(i) {
    const it = srResults[i]; if (!it) return;
    closeSearch();
    const t = it.target;
    if (t.indexOf(':') > 0) {
      const [type, key] = t.split(':');
      if (type === 'fw' || type === 'ch') {
        const sel = (type === 'fw' ? '#group-framework' : '#group-channel') + ' [data-val="' + key + '"]';
        const pill = $(sel);
        const desk = $('#desk'); if (desk) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (pill) setTimeout(() => pill.click(), 300);
        return;
      }
      // 收藏 / 模板：落到对应区块，不改动任何数据
      const anchor = type === 'fav' ? '#saved' : type === 'tpl' ? '#templates' : null;
      if (anchor) {
        const el = $(anchor); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', '#desk');
      }
      return;
    }
    const el = $(t); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', t);
  }
  function bindSearch() {
    const btn = $('#btn-search'), box = $('#search'), input = $('#search-input'), list = $('#search-list');
    if (!btn || !box || !input || !list) return;
    if (document.documentElement.classList.contains('is-touch')) btn.title = '搜索';
    btn.addEventListener('click', openSearch);
    // 导入恢复 / 收藏 / 模板变动后，立即让搜索索引跟上
    document.addEventListener('copydesk:data-changed', () => { refreshIndex(); if (!box.hidden) renderResults(input.value); });
    $('.search__veil').addEventListener('click', closeSearch);
    input.addEventListener('input', () => renderResults(input.value));
    list.addEventListener('click', e => { const it = e.target.closest('.sr-item'); if (it) goResult(Number(it.dataset.i)); });
    list.addEventListener('mousemove', e => {
      const it = e.target.closest('.sr-item'); if (!it) return;
      const i = Number(it.dataset.i);
      if (i !== srActive) { srActive = i; $$('.sr-item').forEach((el, n) => el.classList.toggle('is-active', n === i)); }
    });
    document.addEventListener('keydown', e => {
      const dlg = $('#dialog'), dlgOpen = dlg && !dlg.hidden;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
      if (box.hidden) {
        if (e.key === '/' && !dlgOpen && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
          e.preventDefault(); openSearch();
        }
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); goResult(srActive); }
    });
  }

  /* ---------- 主站：联系表单 ---------- */
  function bindContact() {
    const form = $('#contact-form'); if (!form) return;
    const err = $('#cf-error'), result = $('#cf-result'), out = $('#cf-output');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#cf-name').value.trim(), email = $('#cf-email').value.trim();
      const topic = $('#cf-topic').value, msg = $('#cf-message').value.trim();
      let bad = '';
      if (!name) bad = '请填一下称呼。';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad = '邮箱格式看起来不太对，检查一下。';
      else if (msg.length < 4) bad = '再多说一句吧，至少写清楚想聊什么。';
      if (bad) {
        err.textContent = bad; err.hidden = false; result.hidden = true;
        const target = !name ? $('#cf-name') : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? $('#cf-email') : $('#cf-message');
        target.focus(); return;
      }
      err.hidden = true;
      const subject = '[' + topic + '] 来自 ' + name;
      const mailLines = [
        '称呼：' + name, '回信至：' + email, '', '想聊的事：', msg, '',
        '—— 本段由稿间站内表单在本地整理，未发送、未保存。'
      ];
      const body = ['收件人：稿间编辑室', '主题：' + subject, ''].concat(mailLines).join('\n');
      out.textContent = body;
      // 预填收件人 / 主题 / 正文，仅生成链接；点一下才唤起邮件客户端，不自动发送
      const link = $('#cf-mailto');
      if (link) {
        link.href = 'mailto:' + CONTACT_TO + '?subject=' + encodeURIComponent(subject)
          + '&body=' + encodeURIComponent(mailLines.join('\n'));
        link.setAttribute('aria-label', '唤起邮件客户端，收件人 ' + CONTACT_TO);
      }
      const note = $('#cf-mailto-note');
      if (note) note.textContent = '收件人 ' + CONTACT_TO + ' · 主题与正文已预填 · 点一下唤起邮件客户端，仍不会自动发送';
      result.hidden = false;
      $('#cf-hint').textContent = '已整理 · 不自动发送';
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    const copy = $('#cf-copy');
    if (copy) copy.addEventListener('click', async () => {
      const text = out.textContent;
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
        ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove();
      }
      copy.textContent = '已复制 ✓';
      setTimeout(() => { copy.textContent = '复制这段正文'; }, 1800);
    });
  }

  /* ---------- 触屏设备：隐藏键盘快捷键提示，回到按钮操作 ---------- */
  function detectTouch() {
    let coarse = false;
    try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
    const touchPoints = navigator.maxTouchPoints || navigator.msMaxTouchPoints || 0;
    let fine = false;
    try { fine = window.matchMedia('(pointer: fine)').matches; } catch (e) {}
    // 主输入是粗指针，或存在多点触控且没有精确指针（触屏笔记本不误判）
    if (coarse || (touchPoints > 0 && !fine)) document.documentElement.classList.add('is-touch');
  }

  /* ---------- 启动 ---------- */
  function init() {
    detectTouch();
    cfg = loadCfg();
    bindConsole(); paint();
    bindPhase();
    paintWork();
    bindNav();
    bindSearch();
    bindContact();
    buildIndex(); refreshIndex();
    // 进入页阶段主站不渲染；深链或点击进入后再启动揭示与主站观察
    if (phase === 'site') { observeReveals(); updateNav(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
