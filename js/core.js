/* ==========================================================================
   core.js — 状态 / 路由 / 导航 / 通用交互
   ========================================================================== */
(function (global) {
  'use strict';

  const KEY = 'fieldwork.state.v1';
  const D = global.DATA;

  const NAV = [
    { id: 'overview', no: '00', name: '总览', en: 'OVERVIEW' },
    { id: 'copy', no: '01', name: '文案工坊', en: 'COPY STUDIO' },
    { id: 'pulse', no: '02', name: '市场动向', en: 'MARKET PULSE' },
    { id: 'segment', no: '03', name: '市场细分', en: 'SEGMENTATION' },
    { id: 'target', no: '04', name: '目标市场', en: 'TARGETING' },
    { id: 'position', no: '05', name: '市场定位', en: 'POSITIONING' },
    { id: 'supply', no: '06', name: '供应链', en: 'SUPPLY CHAIN' },
    { id: 'strategy', no: '07', name: '市场战略', en: 'STRATEGY' },
    { id: 'report', no: '08', name: '决策报告', en: 'THE MEMO' }
  ];

  /* ---------- 工具 ---------- */
  const clone = o => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const uid = () => Math.random().toString(36).slice(2, 9);

  function money(n) {
    n = Number(n) || 0;
    if (Math.abs(n) >= 100000000) return (n / 100000000).toFixed(2) + ' 亿';
    if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1) + ' 万';
    return n.toFixed(0);
  }
  function pct(n, d) { return (Number(n) || 0).toFixed(d == null ? 1 : d) + '%'; }

  /* ---------- 默认状态 ---------- */
  // 按行业价格与成本比例生成供应链节点
  function buildSupply(indKey, price) {
    const ind = D.INDUSTRIES[indKey] || D.INDUSTRIES.newtea;
    const ratios = ind.supplyRatios || [];
    return D.SUPPLY_DEFAULT.map((n, i) => Object.assign(clone(n), {
      cost: Math.round(price * (ratios[i] != null ? ratios[i] : 0.1) * 10) / 10
    }));
  }

  function defaultState() {
    const ind = D.INDUSTRIES.newtea;
    const demo = ind.demo;
    const basePrice = demo.price || 12;
    const comps = {};
    const coords = [[73, 88], [56, 62], [41, 49], [64, 34]];
    demo.competitors.forEach((c, i) => { comps[c] = { x: coords[i][0], y: coords[i][1] }; });

    return {
      version: 1,
      industry: 'newtea',
      brand: clone(demo),
      budget: 300000,
      segments: { selected: ['s1', 's3'], weights: { size: 30, growth: 25, comp: 20, fit: 25 }, touched: false },
      positioning: {
        axes: 'price-health',
        own: { x: 63, y: 78 },
        comp: comps,
        statement: { frame: '原叶冷萃茶', benefit: '下午三点的清醒', diff: '0 糖也依然好喝' },
        touched: false
      },
      supply: {
        price: basePrice,
        nodes: buildSupply('newtea', basePrice),
        supplier: 0,
        touched: false
      },
      strategy: {
        ansoff: 'penetration',
        budget: { content: 32, feed: 22, search: 18, private: 12, offline: 16 },
        funnel: clone(ind.funnel),
        aov: Math.round(basePrice * (ind.aovMult || 1) * 10) / 10,
        touched: false
      },
      copy: { favorites: [], last: null, tone: 'sharp', framework: 'pas', channel: 'xhs' },
      report: { note: '' },
      seen: {},
      updated: Date.now()
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const s = JSON.parse(raw);
      const base = defaultState();
      // 浅合并，保证新增字段不丢
      return Object.assign(base, s, {
        brand: Object.assign(base.brand, s.brand || {}),
        segments: Object.assign(base.segments, s.segments || {}),
        positioning: Object.assign(base.positioning, s.positioning || {}),
        supply: Object.assign(base.supply, s.supply || {}),
        strategy: Object.assign(base.strategy, s.strategy || {}),
        copy: Object.assign(base.copy, s.copy || {}),
        report: Object.assign(base.report, s.report || {}),
        seen: Object.assign(base.seen, s.seen || {})
      });
    } catch (e) { return defaultState(); }
  }

  const Store = {
    state: load(),
    save() {
      this.state.updated = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* 隐私模式静默降级 */ }
    },
    reset() {
      this.state = defaultState();
      this.save();
    }
  };

  /* ---------- 行业派生 ---------- */
  function industry() { return D.INDUSTRIES[Store.state.industry] || D.INDUSTRIES.newtea; }
  function segments() { return industry().segments; }
  function segById(id) { return segments().find(s => s.id === id) || null; }

  /* 四维加权打分：规模 / 增速 / 竞争（反向）/ 匹配度 */
  function scoreSegments(weights) {
    const w = weights || Store.state.segments.weights;
    const picked = (Store.state.segments.selected || []).map(segById).filter(Boolean);
    const pool = picked.length ? picked : segments().slice(0, 3);
    const maxSize = Math.max.apply(null, pool.map(s => s.size)) || 1;
    const maxGrowth = Math.max.apply(null, pool.map(s => s.growth)) || 1;

    return pool.map(s => {
      const nSize = s.size / maxSize * 100;
      const nGrowth = s.growth / maxGrowth * 100;
      const nComp = (5 - s.comp) / 4 * 100;
      const w3 = (w.size + w.growth + w.comp) || 1;
      const attract = (nSize * w.size + nGrowth * w.growth + nComp * w.comp) / w3;
      const total = attract * (w3 / 100) + s.fit * (w.fit / 100);
      return Object.assign({}, s, {
        nSize, nGrowth, nComp, attract,
        total: Math.round(total * 10) / 10
      });
    }).sort((a, b) => b.total - a.total);
  }

  /* ---------- UI 小工具 ---------- */
  let toastTimer = null;
  const UI = {
    esc, money, pct, clamp, pick, uid, clone,
    toast(msg) {
      const el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('is-on'), 2200);
    },
    copy(text) {
      const done = () => UI.toast('已复制到剪贴板');
      if (navigator.clipboard && global.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => UI.fallbackCopy(text, done));
      } else {
        UI.fallbackCopy(text, done);
      }
    },
    fallbackCopy(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { UI.toast('复制失败，请手动选择'); }
      document.body.removeChild(ta);
    },
    download(name, content, type) {
      const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      UI.toast('已开始下载 ' + name);
    },
    countUp(root) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      root.querySelectorAll('[data-count]').forEach(el => {
        const target = parseFloat(el.dataset.count);
        const dec = parseInt(el.dataset.dec || '0', 10);
        let valueNode = el.querySelector('[data-count-value]');
        if (!valueNode) {
          valueNode = document.createElement('span');
          valueNode.setAttribute('data-count-value', '');
          if (el.firstChild) el.replaceChild(valueNode, el.firstChild);
          else el.appendChild(valueNode);
        }
        // 只更新数值节点，保留 small 中的「亿元 / %」等单位。
        if (reduce) { valueNode.textContent = target.toFixed(dec); return; }
        const dur = 900;
        const t0 = performance.now();
        function tick(t) {
          const p = Math.max(0, Math.min(1, (t - t0) / dur));
          const eased = 1 - Math.pow(1 - p, 3);
          valueNode.textContent = (target * eased).toFixed(dec);
          if (p < 1) requestAnimationFrame(tick);
          else valueNode.textContent = target.toFixed(dec);
        }
        requestAnimationFrame(tick);
      });
    }
  };

  /* ---------- 进度 ---------- */
  function computeProgress() {
    const s = Store.state;
    const seen = s.seen || {};
    const flags = {
      overview: true,
      copy: (s.copy.favorites || []).length > 0 || !!s.copy.last,
      pulse: !!seen.pulse,
      segment: (s.segments.selected || []).length >= 2,
      target: !!seen.target && (s.segments.selected || []).length >= 1,
      position: !!s.positioning.touched,
      supply: !!s.supply.touched,
      strategy: !!s.strategy.touched,
      report: !!seen.report
    };
    const keys = ['copy', 'pulse', 'segment', 'target', 'position', 'supply', 'strategy', 'report'];
    const done = keys.filter(k => flags[k]).length;
    return { flags, pct: Math.round(done / keys.length * 100) };
  }

  function paintProgress() {
    const { flags, pct } = computeProgress();
    const bar = document.getElementById('progress-bar');
    const num = document.getElementById('progress-num');
    if (bar) bar.style.width = pct + '%';
    if (num) num.textContent = pct + '%';
    document.querySelectorAll('.navitem').forEach(el => {
      el.classList.toggle('is-done', !!flags[el.dataset.id]);
    });
  }

  /* ---------- 导航 ---------- */
  function buildNav() {
    const nav = document.getElementById('rail-nav');
    nav.innerHTML = NAV.map(n => `
      <a class="navitem" href="#${n.id}" data-id="${n.id}" aria-label="${n.name}">
        <span class="navitem__no">${n.no}</span>
        <span class="navitem__label">${n.name}</span>
      </a>`).join('');
  }

  /* ---------- 路由 ---------- */
  let current = null;

  function route() {
    const id = (location.hash || '#overview').replace('#', '');
    const view = global.Views[id] || global.Views.overview;
    if (!view) return;
    current = id;

    Store.state.seen = Store.state.seen || {};
    Store.state.seen[id] = true;
    Store.save();
    paintProgress();

    // 导航态
    document.querySelectorAll('.navitem').forEach(el => {
      const on = el.dataset.id === id;
      el.classList.toggle('is-active', on);
      if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
    const meta = NAV.find(n => n.id === id) || NAV[0];
    document.getElementById('crumb').textContent = `作业台 / ${meta.no} ${meta.name}`;
    document.title = `${meta.name} · 场域 FIELDWORK`;

    const root = document.getElementById('view-root');
    root.innerHTML = view.render();
    root.classList.remove('view-in');
    void root.offsetWidth;
    root.classList.add('view-in');

    if (typeof view.mount === 'function') view.mount(root);
    UI.countUp(root);
    observeReveal(root);
    window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    document.getElementById('main').focus({ preventScroll: true });
  }

  let io = null;
  function observeReveal(root) {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
      return;
    }
    io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    root.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  function go(id) {
    if (('#' + id) === location.hash) route();
    else location.hash = '#' + id;
  }

  /* ---------- 顶部时钟 ---------- */
  function startClock() {
    const t = document.getElementById('clock'), d = document.getElementById('clock-date');
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date();
      t.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      d.textContent = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- 品牌芯片 ---------- */
  function paintChip() {
    const s = Store.state;
    document.getElementById('chip-brand').textContent = s.brand.name || '未命名品牌';
    document.getElementById('chip-industry').textContent = industry().name;
  }

  /* ---------- 导出前校验 ---------- */
  // 需要完成才算「材料齐全」的推演步骤（不含总览与报告本身）
  const EXPORT_STEPS = [
    { id: 'copy', label: '文案工坊' },
    { id: 'pulse', label: '市场动向' },
    { id: 'segment', label: '市场细分' },
    { id: 'target', label: '目标市场' },
    { id: 'position', label: '市场定位' },
    { id: 'supply', label: '供应链' },
    { id: 'strategy', label: '市场战略' }
  ];

  function confirmExport(onProceed) {
    const { flags, pct } = computeProgress();
    const missing = EXPORT_STEPS.filter(st => !flags[st.id]);

    // 材料齐全：直接放行
    if (!missing.length) { onProceed(); return; }

    document.getElementById('export-modal') && document.getElementById('export-modal').remove();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'export-modal';
    mask.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <div class="modal__head">
          <span class="modal__title" id="export-modal-title">导出前校验</span>
          <span class="modal__pct">${pct}% COMPLETE</span>
        </div>
        <p class="modal__text">当前方案完成度 <b>${pct}%</b>，以下 ${missing.length} 个模块尚未完成，直接导出会出现大量空白：</p>
        <ul class="modal__list">
          ${missing.map(m => {
            const no = (NAV.find(n => n.id === m.id) || {}).no || '--';
            return `<li><span class="modal__no">${no}</span><span>${m.label}</span><span class="modal__todo">待补全</span></li>`;
          }).join('')}
        </ul>
        <div class="modal__actions">
          <button class="btn btn--primary" type="button" id="export-modal-fix">前往补全模块</button>
          <button class="btn" type="button" id="export-modal-anyway">仍然导出</button>
          <button class="btn btn--ghost" type="button" id="export-modal-cancel">取消</button>
        </div>
      </div>`;
    document.body.appendChild(mask);

    const onEsc = e => { if (e.key === 'Escape') close(); };
    function close() {
      mask.remove();
      document.removeEventListener('keydown', onEsc);
    }

    mask.addEventListener('click', e => { if (e.target === mask) close(); });
    document.addEventListener('keydown', onEsc);
    mask.querySelector('#export-modal-cancel').addEventListener('click', close);
    mask.querySelector('#export-modal-fix').addEventListener('click', () => {
      const first = missing[0];
      close();
      App.go(first.id);
      UI.toast('已跳转至「' + first.label + '」，补全后再回来导出');
    });
    mask.querySelector('#export-modal-anyway').addEventListener('click', () => {
      close();
      onProceed();
    });

    // 键盘可达：打开即聚焦主操作
    const focusBtn = mask.querySelector('#export-modal-fix');
    if (focusBtn) focusBtn.focus();
  }

  /* ---------- 初始化 ---------- */
  function init() {
    buildNav();
    startClock();
    paintChip();
    paintProgress();

    // 分享副本提示：URL 带 sharecode 时，顶部常驻只读提醒
    try {
      if (new URLSearchParams(location.search).has('sharecode')) {
        const note = document.createElement('div');
        note.className = 'share-note';
        note.setAttribute('role', 'note');
        note.innerHTML = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 1.8l6.4 11.7H1.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.2v3.4M8 11.4v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' +
          '<span>当前为分享只读副本，你的修改不会同步到原项目；如需编辑请复制为新项目</span>';
        const shell = document.querySelector('.shell');
        if (shell) shell.insertBefore(note, shell.firstChild);
        document.documentElement.style.setProperty('--share-h', '38px');
      }
    } catch (e) { /* ignore */ }

    window.addEventListener('hashchange', route);
    document.getElementById('btn-export').addEventListener('click', () => confirmExport(() => go('report')));

    // 键盘：g 前缀跳转（g 0..8）
    let pending = null;
    document.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey) return;
      if (e.key.toLowerCase() === 'g') { pending = Date.now(); return; }
      if (pending && Date.now() - pending < 900) {
        const idx = parseInt(e.key, 10);
        if (!isNaN(idx) && NAV[idx]) { go(NAV[idx].id); pending = null; }
      }
    });

    // 首次进入：若无 hash，默认总览
    if (!location.hash) location.replace('#overview');
    route();
  }

  /* 视图切场动画样式注入 */
  const style = document.createElement('style');
  style.textContent = `.view-in { animation: viewIn .5s cubic-bezier(.16,1,.3,1) both; }
    @keyframes viewIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .view-in { animation: none; } }`;
  document.head.appendChild(style);

  global.Store = Store;
  global.UI = UI;
  global.App = {
    NAV, industry, segments, segById, scoreSegments, computeProgress, paintProgress, paintChip,
    route, go, init, defaultState, buildSupply, confirmExport
  };
  global.Views = global.Views || {};
})(window);
