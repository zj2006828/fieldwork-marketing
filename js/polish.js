/* ==========================================================================
   polish.js — 稿间 COPYDESK 外观与布局精修增量层（2026-12-26）
   独立 IIFE：只做滚动进度条、示例提示上移、素材卡折叠、三段标签跳转、
   移动端底部生成按钮、案例卡渠道顶条与「用这版改」入口。
   不读不写 app.js 的生成状态，不碰 data.js；真实生成仍由 #btn-gen 完成。
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fireInput = el => { if (el) el.dispatchEvent(new Event('input', { bubbles: true })); };

  /* ---------- 1. 2px 朱红滚动进度条 ---------- */
  function initProgress() {
    const bar = $('#scroll-progress'); if (!bar) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      bar.style.width = pct.toFixed(2) + '%';
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    tick();
  }

  /* ---------- 2. 把「这是示例」提示移到工作台顶部工具条 ---------- */
  function liftDemoNote() {
    const note = $('#demo-note'), bar = $('#desk-topbar');
    if (note && bar && note.parentNode !== bar) bar.appendChild(note);
  }

  /* ---------- 3. 素材卡折叠：默认 3 核心字段 + 展开更多 ---------- */
  function initBriefMore() {
    const btn = $('#brief-more-toggle'), box = $('#brief-more');
    if (!btn || !box) return;
    btn.addEventListener('click', () => {
      const open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.innerHTML = open
        ? '收起更多字段 <span aria-hidden="true">−</span>'
        : '展开更多字段（4 项） <span aria-hidden="true">＋</span>';
    });
  }

  /* ---------- 4. 三段粘性标签：点击跳转 + 滚动高亮 ---------- */
  function initDeskTabs() {
    const tabs = $$('.desk-tabs a'); if (!tabs.length) return;
    const targets = {
      brief:   $('#desk-brief'),
      setup:   $('#desk-setup'),
      drafts:  $('#desk-outputs')
    };
    const setOn = key => tabs.forEach(a => a.classList.toggle('is-on', a.getAttribute('data-desk-tab') === key));
    tabs.forEach(a => a.addEventListener('click', () => setOn(a.getAttribute('data-desk-tab'))));
    setOn('drafts');
    let raf = 0;
    const sync = () => {
      raf = 0;
      const y = window.scrollY + 120;
      let key = 'drafts';
      for (const k of ['brief', 'setup', 'drafts']) {
        const el = targets[k];
        if (el && el.getBoundingClientRect().top + window.scrollY <= y) key = k;
      }
      setOn(key);
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
    sync();
  }

  /* ---------- 5. 移动端底部粘性生成按钮 ---------- */
  function initMobileGen() {
    const btn = $('#mobile-gen-btn'); if (!btn) return;
    btn.addEventListener('click', () => {
      const gen = $('#btn-gen');
      if (gen) gen.click();
    });
  }

  /* ---------- 6. 案例卡：渠道色顶条 + 「用这版改」入口 ---------- */
  function enhanceWorkCards() {
    const cards = $$('.work-card');
    cards.forEach(card => {
      const tag = card.querySelector('.work-card__tag');
      const t = tag ? tag.textContent : '';
      const chan = /小红书|电商/.test(t) ? 'xhs' : /抖音/.test(t) ? 'douyin' : 'wechat';
      card.setAttribute('data-chan', chan);
      if (card.querySelector('.work-card__use')) return;
      const btn = document.createElement('button');
      btn.className = 'work-card__use';
      btn.type = 'button';
      btn.textContent = '用这版改 →';
      btn.setAttribute('aria-label', '用这版示例换到工作台');
      btn.addEventListener('click', () => {
        const fn = $('#f-name'), fp = $('#f-product');
        if (fn) { fn.value = '山茶野'; fireInput(fn); }
        if (fp) { fp.value = '原叶冷萃茶'; fireInput(fp); }
        const note = $('#demo-note-text');
        if (note) note.textContent = '已换成示例品牌 · 点生成做成你自己的版本';
        const desk = $('#desk');
        if (desk) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const gen = $('#btn-gen');
        if (gen) setTimeout(() => gen.click(), 420);
      });
      card.appendChild(btn);
    });
  }
  function initWorkCards() {
    const grid = $('#work-grid'); if (!grid) return;
    enhanceWorkCards();
    if (window.MutationObserver) new MutationObserver(enhanceWorkCards).observe(grid, { childList: true });
  }

  function init() {
    try {
      liftDemoNote();
      initProgress();
      initBriefMore();
      initDeskTabs();
      initMobileGen();
      initWorkCards();
    } catch (e) {
      console.warn('[COPYDESK] 视觉精修不可用', e);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
