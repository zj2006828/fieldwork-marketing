/* ==========================================================================
   showcase.js — 稿间 COPYDESK 首屏体验增量层（2026-12-20）
   独立 IIFE：只做「搬吉祥物 / 打字机演示 / 点按钮进工作台 / 成稿卡渠道锚点」。
   不读不写 app.js 的状态，不覆盖任何生成函数；真实生成仍由 app.js 的
   #btn-gen 完成（这里只是填好表单并点一下它）。
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* ---------- 1. 把进入页的 CSS 3D 纸片人降级为首屏角落吉祥物 ---------- */
  function mountMascot() {
    const mascot = $('#mascot'), stage = $('#stage'), panel = $('#mascot-panel');
    const toggle = $('#mascot-toggle');
    const consoleEl = $('.console');
    if (!mascot || !stage) return;
    // DOM 搬运而非复制：保留 36 个面片与 portal.js 已绑定的 ID / 事件
    mascot.insertBefore(stage, mascot.firstChild);
    if (panel && consoleEl) panel.appendChild(consoleEl);
    if (toggle && panel) {
      toggle.addEventListener('click', () => {
        const open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        mascot.classList.toggle('is-open', open);
      });
      document.addEventListener('click', e => {
        if (!panel.hidden && !mascot.contains(e.target)) {
          panel.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          mascot.classList.remove('is-open');
        }
      });
    }
  }

  /* ---------- 2. 打字机 / 墨水晕染：三版成稿实时演示 ---------- */
  const LINES = [
    '下午三点，会议还有半小时，脑子已经开始糊了。\n不是不够自律，是那瓶甜饮料让你先垮掉。山茶野原叶冷萃茶，0 糖 0 脂，12 小时低温慢萃，苦得干净、醒得利落。',
    '先别划走，这支茶只有三秒。\n第一眼是琥珀色，第二口是回甘，第三秒你会想把它放进通勤包。山茶野原叶冷萃，今天带一瓶去上班。',
    '我们为什么不再往茶里加糖？\n所有人都习惯用一瓶甜的撑过下午，但通勤族的困，不该用一次血糖过山车来换。12 小时冷萃，把茶本身的清醒还给你。'
  ];
  let liveIdx = 0, livePos = 0, liveTimer = 0, livePaused = false;

  function initLive() {
    const box = $('#live-demo'); if (!box) return;
    const cards = $$('.live__card', box);
    const status = $('#live-status');
    // 三版始终保持完整可读正文：只有当前活跃版重新逐字书写，其余两版不变灰、不清空
    cards.forEach((c, i) => {
      const t = $('[data-live-text]', c);
      if (t) t.textContent = LINES[i] || '';
      c.classList.add('is-done');
    });
    if (reduced()) {
      if (status) status.textContent = '三版已成稿 · 点左侧换成你的品牌';
      return;
    }
    const ink = c => {
      c.classList.add('is-inking');
      setTimeout(() => c.classList.remove('is-inking'), 880);
    };
    function begin(i) {
      cards.forEach(c => c.classList.remove('is-active'));
      liveIdx = i; livePos = 0;
      const card = cards[i]; if (!card) return;
      const el = $('[data-live-text]', card);
      if (el) el.textContent = '';
      card.classList.add('is-active'); ink(card);
      if (status) status.textContent = '正在写第 ' + (i + 1) + ' 版…';
      step();
    }
    function step() {
      if (livePaused) return;
      const card = cards[liveIdx];
      if (!card) return;
      const el = $('[data-live-text]', card);
      const line = LINES[liveIdx] || '';
      if (livePos <= line.length) {
        if (el) el.textContent = line.slice(0, livePos);
        livePos += 2;
        liveTimer = setTimeout(step, 34);
        return;
      }
      card.classList.remove('is-active');
      card.classList.add('is-done');
      if (status) status.textContent = '三版已成稿 · 点左侧换成你的品牌';
      liveTimer = setTimeout(() => begin((liveIdx + 1) % cards.length), 600);
    }
    begin(0);
    document.addEventListener('visibilitychange', () => {
      livePaused = document.hidden;
      clearTimeout(liveTimer);
      if (!livePaused) step();
    });
  }

  /* ---------- 2b. 示例品牌一键切换 chips ---------- */
  function initSamples() {
    const input = $('#hero-input'); if (!input) return;
    $$('.sample-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-sample') || '';
        input.value = v;
        $$('.sample-chip').forEach(c => c.classList.toggle('is-on', c === chip));
        input.focus();
      });
    });
  }

  /* ---------- 3. 左侧输入 → 填好工作台表单 → 交给原有生成按钮 ---------- */
  function initHeroGen() {
    const btn = $('#hero-gen'), input = $('#hero-input');
    if (!btn || !input) return;
    const go = () => {
      const raw = input.value.trim();
      const parts = raw.split(/[\/／|｜,，、]+/).map(s => s.trim()).filter(Boolean);
      const name = parts[0] || raw;
      const product = parts.slice(1).join(' / ');
      const fn = $('#f-name'), fp = $('#f-product');
      if (fn) { fn.value = name; fn.dispatchEvent(new Event('input', { bubbles: true })); }
      if (fp && product) { fp.value = product; fp.dispatchEvent(new Event('input', { bubbles: true })); }
      const noteText = $('#demo-note-text');
      if (noteText) noteText.textContent = '已换成你的品牌 · 点「生成 3 版文案」随时重来';
      const desk = $('#desk');
      if (desk) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const gen = $('#btn-gen');
      if (gen) setTimeout(() => gen.click(), reduced() ? 0 : 480);
    };
    btn.addEventListener('click', go);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  }

  /* ---------- 4. 成稿卡：渠道视觉锚点 ---------- */
  const CHAN = [
    ['小红书', 'chan--xhs', '🍠 小红书'],
    ['抖音', 'chan--douyin', '♪ 抖音'],
    ['公众号', 'chan--wechat', '✆ 公众号'],
    ['电商', 'chan--xhs', '▦ 电商详情'],
    ['朋友圈', 'chan--wechat', '◌ 朋友圈'],
    ['官网', 'chan--douyin', '▤ 官网首屏']
  ];
  function tagDrafts() {
    $$('#results .draft').forEach(card => {
      if (card.querySelector('.draft__chan')) return;
      const head = card.querySelector('.draft__head'), tag = card.querySelector('.draft__tag');
      if (!head || !tag) return;
      const hit = CHAN.find(c => tag.textContent.indexOf(c[0]) >= 0);
      if (!hit) return;
      const el = document.createElement('span');
      el.className = 'draft__chan ' + hit[1];
      el.textContent = hit[2];
      head.appendChild(el);
    });
  }
  function initDraftTags() {
    const root = $('#results'); if (!root) return;
    tagDrafts();
    if (window.MutationObserver) {
      new MutationObserver(tagDrafts).observe(root, { childList: true });
    }
  }

  function init() {
    try {
      mountMascot();
      initLive();
      initSamples();
      initHeroGen();
      initDraftTags();
    } catch (e) {
      // 首屏增强失败不能影响主站：静默降级，app.js / portal.js 照常工作
      console.warn('[COPYDESK] 首屏增强不可用', e);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
