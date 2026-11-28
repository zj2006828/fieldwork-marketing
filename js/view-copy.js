/* ==========================================================================
   view-copy.js — 01 文案工坊
   生成逻辑：钩子 × 证据 × 对比 × 行动，再按框架重组、按渠道排版
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, pick, clamp } = UI;
  const D = DATA;

  const fill = (tpl, dict) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => dict[k] != null ? dict[k] : '');
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

  function dict() {
    const b = Store.state.brand;
    const pains = (b.pains && b.pains.length) ? b.pains : ['这个问题一直没被解决'];
    const points = (b.points && b.points.length) ? b.points : ['把该做的做到位'];
    return {
      brand: b.name, product: b.product, promise: b.promise || b.product,
      audience: b.audience, pain: pick(pains), pain2: pains[1] || pains[0],
      point: pick(points), point2: points[1] || points[0], point3: points[2] || points[0],
      competitor: pick(b.competitors || ['同类产品']), price: Store.state.supply.price
    };
  }

  function sceneLine(d) {
    const b = Store.state.brand;
    const p = b.pains || [];
    const patterns = [
      `${p[0] || '这个问题'}，${p[1] || '同类产品'}，${p[2] || '换了几次都不对'}——这些事每天都在发生。`,
      `你可能也试过：${p[0] || '忍着'}、${p[1] || '换品牌'}，最后还是回到原点。`,
      `${d.audience}的一天里，至少有三次会被「${p[0] || '这件事'}」打断。`,
      `不是没得选，是选来选去都差不多——${p[0] || '问题'}还在那儿。`
    ];
    return pick(patterns);
  }

  function proofFor(point, i) {
    return fill(D.PROOF_PATTERNS[i % D.PROOF_PATTERNS.length], { point });
  }

  function proofLines(d, n) {
    const pts = shuffle(Store.state.brand.points && Store.state.brand.points.length ? Store.state.brand.points : ['把细节做扎实']);
    const out = [];
    for (let i = 0; i < Math.min(n, Math.max(2, pts.length)); i++) {
      out.push(proofFor(pts[i % pts.length], i));
    }
    return out;
  }

  /* ---------- 按框架组织 ---------- */
  const bullets = arr => arr.map(x => '· ' + x).join('\n');

  function ctasFor(channel) {
    // B2B 的官网/公众号动作与消费品不同，避免出现「立即购买」这类错配
    if (Store.state.industry === 'b2b' && (channel === 'web' || channel === 'wechat')) {
      return ['预约一次 30 分钟演示', '领取 14 天试用账号', '下载完整方案白皮书'];
    }
    return D.CTAS[channel] || D.CTAS.web;
  }

  function blocks(fw, d) {
    const s = Store.state;
    const hook = fill(pick(D.HOOKS[s.copy.tone]), d);
    const opener = pick(D.TONE_OPENERS[s.copy.tone]);
    const proofs = proofLines(d, 3);
    const contrast = fill(pick(D.CONTRAST), d);
    const cta = fill(pick(ctasFor(s.copy.channel)), d);
    const scene = sceneLine(d);
    const pts = (s.brand.points && s.brand.points.length) ? s.brand.points : ['核心体验'];
    let body = [];

    if (fw === 'aida') {
      body = [
        `${opener}${scene}`,
        `先给你三个理由：\n${bullets(proofs)}`,
        contrast
      ];
    } else if (fw === 'pas') {
      body = [
        `${d.audience}的日常里，「${d.pain}」几乎是默认设置。`,
        `麻烦的是，市面上的${d.product}大多只解决一半：要么有效但贵，要么便宜但没感觉。你将就一次，就要将就一整年。`,
        `所以我们把「${pts[0]}」当成硬指标来做：\n${bullets(proofs)}`,
        contrast
      ];
    } else if (fw === 'fab') {
      body = [
        `${s.brand.name} ${d.product}，只在三件事上较真：\n${pts.slice(0, 3).map(x => '· ' + x).join('\n')}`,
        `这三件事合起来，意味着「${d.pain}」不再需要你额外花心思。`,
        contrast
      ];
    } else {
      body = [
        `情境：你是${d.audience}，对${d.product}不算挑剔，但也不想再将就。`,
        `冲突：${scene}`,
        `疑问：有没有一种${d.product}，能同时做到「${pts[0]}」和「${pts[1] || pts[0]}」？`,
        `答案：${s.brand.name}。\n${bullets(proofs)}`,
        contrast
      ];
    }

    return { hook, body, proofs, contrast, cta, pts };
  }

  /* ---------- 按渠道排版 ---------- */
  function compose(fw) {
    const d = dict();
    const ch = Store.state.copy.channel;
    const b = Store.state.brand;
    const bl = blocks(fw, d);
    const tags = shuffle(pick(D.HASHTAGS)).join(' ');
    let text = '';

    if (ch === 'xhs') {
      text = `${bl.hook}\n\n${bl.body.join('\n\n')}\n\n${bl.cta}\n\n${tags}`;
    } else if (ch === 'douyin') {
      text = `【0–3 秒 · 钩子】\n${bl.hook}\n画面：手持${b.product}，桌面自然光，先给问题场景\n\n` +
        `【3–14 秒 · 说清问题】\n${bl.body[0]}\n画面：连续三个快切，呈现真实使用场景\n\n` +
        `【14–30 秒 · 给证据】\n${bl.body.slice(1).join('\n\n')}\n画面：产品特写 + 参数字幕，逐条打出\n\n` +
        `【30–40 秒 · 行动】\n${bl.cta}\n画面：价格与赠品同屏，指向购物车`;
    } else if (ch === 'ecom') {
      const mods = bl.pts.slice(0, 3).map((p, i) => `▍${p}\n${proofFor(p, i)}`).join('\n\n');
      text = `【主标题】\n${bl.hook}\n\n【副标题】\n${b.promise}\n\n${mods}\n\n【对比】\n${bl.contrast}\n\n【行动】\n${bl.cta}`;
    } else if (ch === 'wechat') {
      text = `${bl.hook}\n\n${bl.body.slice(0, 2).join('\n\n')}\n\n` +
        bl.body.slice(2).map((para, i) => `${['一', '二', '三'][i] || (i + 1)}、${para.replace(/^(情境|冲突|疑问|答案)：/, '')}`).join('\n\n') +
        `\n\n${bl.cta}`;
    } else if (ch === 'moments') {
      text = `${bl.hook}\n${proofFor(bl.pts[0], 2)}\n${bl.cta}`;
    } else {
      text = `${bl.hook}\n\n${b.promise}\n\n${bl.pts.join('   /   ')}\n\n[ ${bl.cta} ]`;
    }

    return { text: text.trim(), fw, channel: ch, tone: Store.state.copy.tone, ts: Date.now(), scores: scoreText(text) };
  }

  /* ---------- 启发式评分 ---------- */
  function scoreText(text) {
    const actionWords = ['现在', '立即', '试试', '开始', '领', '下单', '点击', '预约', '加入', '收藏', '评论', '私我', '去看', '换'];
    const sentences = text.split(/[。！？!?\n]+/).map(s => s.trim()).filter(Boolean);
    const avg = sentences.reduce((a, s) => a + s.length, 0) / (sentences.length || 1);

    const action = clamp(
      46 + actionWords.filter(w => text.includes(w)).length * 9 + (text.match(/[！!]/g) || []).length * 4 + (text.includes('？') ? 3 : 0),
      20, 98
    );
    const clarity = clamp(100 - Math.abs(avg - 19) * 2.6 - Math.max(0, sentences.length - 16) * 1.5, 25, 97);
    const memo = clamp(
      40 + ((Store.state.brand.name || '').length ? (text.split(Store.state.brand.name).length - 1) * 12 : 0) +
      (text.match(/\d+/g) || []).length * 4 + sentences.filter(s => s.length <= 12).length * 3,
      22, 96
    );
    return {
      action: Math.round(action),
      clarity: Math.round(clarity),
      memo: Math.round(memo)
    };
  }

  /* ---------- 渲染 ---------- */
  function cardHTML(v, i) {
    const fw = D.FRAMEWORKS.find(f => f.key === v.fw) || { name: v.fw };
    const ch = D.CHANNELS.find(c => c.key === v.channel) || { name: v.channel };
    return `<article class="copycard" data-idx="${i}">
      <div class="copycard__head">
        <span class="copycard__tag">${esc(fw.name)} · ${esc(ch.name)}</span>
        <span class="xs dim mono">${v.text.length} 字</span>
      </div>
      <div class="copycard__body" contenteditable="true" spellcheck="false" data-role="body">${esc(v.text)}</div>
      <div class="copycard__foot">
        <div class="scorebars">
          ${scoreBar('行动力', v.scores.action)}
          ${scoreBar('清晰度', v.scores.clarity)}
          ${scoreBar('记忆度', v.scores.memo)}
        </div>
        <div class="copycard__acts">
          <button class="iconbtn" type="button" data-act="copy" data-idx="${i}" aria-label="复制这版文案" title="复制">
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 11V3h8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>
          </button>
          <button class="iconbtn ${isFav(v) ? 'is-on' : ''}" type="button" data-act="fav" data-idx="${i}" aria-label="收藏这版文案" title="收藏">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5l1.7 3.6 3.8.5-2.8 2.7.7 3.9L8 11.4 4.6 13.2l.7-3.9L2.5 6.6l3.8-.5z" fill="${isFav(v) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.2"/></svg>
          </button>
        </div>
      </div>
      <p class="xs dim mono" style="margin-top:8px">正文可直接编辑，评分随内容更新</p>
    </article>`;
  }

  const scoreBar = (label, v) => `<div class="scorebar"><span>${label}</span><i style="--v:${v}%"></i><b>${v}</b></div>`;

  function isFav(v) {
    return (Store.state.copy.favorites || []).some(f => f.text === v.text);
  }

  function favHTML() {
    const favs = Store.state.copy.favorites || [];
    if (!favs.length) return `<p class="small dim">还没有收藏。点卡片右下角的星标，把定稿存下来，报告里会引用。</p>`;
    return favs.map((f, i) => `
      <div class="panel" style="padding:16px; margin-bottom:8px">
        <div class="bar" style="margin-bottom:8px">
          <span class="tag tag--accent">${esc(f.fwName || f.fw)}</span>
          <span class="xs dim mono">${esc(f.chName || '')}</span>
          <span class="spacer"></span>
          <button class="iconbtn" type="button" data-act="copyfav" data-i="${i}" aria-label="复制收藏"><svg viewBox="0 0 16 16"><rect x="5" y="5" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 11V3h8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
          <button class="iconbtn" type="button" data-act="delfav" data-i="${i}" aria-label="删除收藏"><svg viewBox="0 0 16 16"><path d="M3 4h10M6 4V2.8h4V4M5 4l.6 9h4.8L11 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
        </div>
        <p class="small" style="color:var(--muted);white-space:pre-wrap;max-height:96px;overflow:hidden">${esc(f.text.slice(0, 160))}${f.text.length > 160 ? '…' : ''}</p>
      </div>`).join('');
  }

  function resultsHTML() {
    const last = Store.state.copy.last;
    if (!last || !last.variants || !last.variants.length) {
      return `<div class="empty"><strong>还没有生成结果</strong><p>左侧选定渠道、语气与框架，点「生成 3 版」开始。</p></div>`;
    }
    return last.variants.map(cardHTML).join('');
  }

  function render() {
    const s = Store.state;
    const b = s.brand;
    const ind = App.industry();

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">01 / COPY STUDIO</span>
        <h2>文案工坊</h2>
        <p class="sec-sub">不是随机拼词。先定渠道与语气，再用经典框架组织信息：钩子负责被看见，证据负责被相信，行动负责被点击。</p>
      </div>
      <span class="sec-head__en">AIDA / PAS / FAB / SCQA</span>
    </div>

    <div class="copy-layout">
      <div class="copy-controls">
        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">投放渠道</span><span class="panel__note">CHANNEL</span></div>
          <div class="pillgroup" data-group="channel">
            ${DATA.CHANNELS.map(c => `<button class="pill ${s.copy.channel === c.key ? 'is-on' : ''}" type="button" data-val="${c.key}">${c.name}</button>`).join('')}
          </div>
          <p class="xs dim mono" style="margin-top:12px" id="ch-note">${esc((DATA.CHANNELS.find(c => c.key === s.copy.channel) || {}).note || '')}</p>
        </div>

        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">语气</span><span class="panel__note">TONE</span></div>
          <div class="pillgroup" data-group="tone">
            ${DATA.TONES.map(t => `<button class="pill ${s.copy.tone === t.key ? 'is-on' : ''}" type="button" data-val="${t.key}" title="${esc(t.desc)}">${t.name}</button>`).join('')}
          </div>
          <p class="xs dim mono" style="margin-top:12px" id="tone-note">${esc((DATA.TONES.find(t => t.key === s.copy.tone) || {}).desc || '')}</p>
        </div>

        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">主框架</span><span class="panel__note">FRAMEWORK</span></div>
          <div class="pillgroup" data-group="framework">
            ${DATA.FRAMEWORKS.map(f => `<button class="pill ${s.copy.framework === f.key ? 'is-on' : ''}" type="button" data-val="${f.key}">${f.name}</button>`).join('')}
          </div>
          <p class="xs dim mono" style="margin-top:12px" id="fw-note">${esc((DATA.FRAMEWORKS.find(f => f.key === s.copy.framework) || {}).steps || '')}</p>
          <button class="btn btn--primary btn--block" type="button" id="btn-gen" style="margin-top:16px">
            生成 3 版文案
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          </button>
        </div>

        <div class="panel reveal" style="background:transparent">
          <div class="panel__head"><span class="panel__title">输入摘要</span><a class="panel__note" href="#overview">修改 →</a></div>
          <dl class="hero__meta" style="border:0;padding:0;gap:8px">
            <div><dt>品牌</dt><dd>${esc(b.name)}</dd></div>
            <div><dt>产品</dt><dd>${esc(b.product)}</dd></div>
            <div><dt>人群</dt><dd style="max-width:15ch;text-align:right">${esc(b.audience)}</dd></div>
            <div><dt>赛道</dt><dd>${esc(ind.name)}</dd></div>
          </dl>
          <p class="xs dim mono" style="margin-top:12px">卖点：${esc((b.points || []).join(' / '))}</p>
        </div>
      </div>

      <div>
        <div class="bar" style="margin-bottom:14px">
          <span class="mono xs dim">OUTPUT / ${(s.copy.last && s.copy.last.variants) ? s.copy.last.variants.length : 0} 版</span>
          <span class="spacer"></span>
          <button class="btn btn--sm" type="button" id="btn-copyall">复制全部</button>
          <button class="btn btn--sm" type="button" id="btn-txt">导出 TXT</button>
        </div>

        <div id="copy-results">${resultsHTML()}</div>

        <section style="margin-top: var(--s7)">
          <div class="panel__head">
            <span class="panel__title">收藏夹 / SAVED</span>
            <span class="panel__note">${(s.copy.favorites || []).length} 条</span>
          </div>
          <div id="fav-list">${favHTML()}</div>
        </section>
      </div>
    </div>`;
  }

  function mount(root) {
    const s = Store.state;
    const results = root.querySelector('#copy-results');
    const favList = root.querySelector('#fav-list');
    const gen = root.querySelector('#btn-gen');

    function paintResults() {
      results.innerHTML = resultsHTML();
      bindCards();
    }
    function paintFavs() {
      favList.innerHTML = favHTML();
      App.paintProgress();
    }

    function generate() {
      results.innerHTML = `<div class="skeleton"><div class="skel-line"></div><div class="skel-line"></div><div class="skel-line"></div></div>`;
      const fws = [s.copy.framework].concat(D.FRAMEWORKS.map(f => f.key).filter(k => k !== s.copy.framework)).slice(0, 3);
      setTimeout(() => {
        const variants = fws.map(k => compose(k));
        s.copy.last = { variants, ts: Date.now() };
        Store.save();
        paintResults();
        App.paintProgress();
      }, 420);
    }

    function bindCards() {
      results.querySelectorAll('[data-act="copy"]').forEach(btn => {
        btn.addEventListener('click', () => {
          const card = btn.closest('.copycard');
          UI.copy(card.querySelector('[data-role="body"]').innerText.trim());
        });
      });
      results.querySelectorAll('[data-act="fav"]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          const card = results.querySelector(`.copycard[data-idx="${idx}"]`);
          const text = card.querySelector('[data-role="body"]').innerText.trim();
          const v = s.copy.last.variants[idx];
          const exists = (s.copy.favorites || []).findIndex(f => f.text === text);
          if (exists >= 0) {
            s.copy.favorites.splice(exists, 1);
            btn.classList.remove('is-on');
            UI.toast('已取消收藏');
          } else {
            const fw = DATA.FRAMEWORKS.find(f => f.key === v.fw) || {};
            const ch = DATA.CHANNELS.find(c => c.key === v.channel) || {};
            s.copy.favorites.unshift({ text, fw: v.fw, fwName: fw.name, chName: ch.name, scores: scoreText(text), ts: Date.now() });
            btn.classList.add('is-on');
            UI.toast('已收藏，报告会引用这一版');
          }
          s.copy.favorites = s.copy.favorites.slice(0, 12);
          Store.save();
          paintFavs();
        });
      });
    }

    gen.addEventListener('click', generate);

    root.querySelectorAll('.pillgroup').forEach(group => {
      group.addEventListener('click', e => {
        const btn = e.target.closest('.pill');
        if (!btn) return;
        const g = group.dataset.group;
        group.querySelectorAll('.pill').forEach(p => p.classList.remove('is-on'));
        btn.classList.add('is-on');
        s.copy[g] = btn.dataset.val;
        if (g === 'channel') {
          const ch = DATA.CHANNELS.find(c => c.key === btn.dataset.val);
          root.querySelector('#ch-note').textContent = `${ch.len} · ${ch.note}`;
        }
        if (g === 'tone') root.querySelector('#tone-note').textContent = (DATA.TONES.find(t => t.key === btn.dataset.val) || {}).desc;
        if (g === 'framework') root.querySelector('#fw-note').textContent = (DATA.FRAMEWORKS.find(f => f.key === btn.dataset.val) || {}).steps;
        Store.save();
        generate();
      });
    });

    root.querySelector('#btn-copyall').addEventListener('click', () => {
      if (!s.copy.last) return UI.toast('先生成文案');
      UI.copy(s.copy.last.variants.map((v, i) => `— 版本 ${i + 1} · ${v.fw.toUpperCase()} —\n${v.text}`).join('\n\n'));
    });

    root.querySelector('#btn-txt').addEventListener('click', () => {
      if (!s.copy.last) return UI.toast('先生成文案');
      const body = s.copy.last.variants.map((v, i) => `版本 ${i + 1}｜${v.fw.toUpperCase()}｜${v.channel}\n${v.text}`).join('\n\n' + '-'.repeat(40) + '\n\n');
      UI.download(`${s.brand.name}-文案-${Date.now()}.txt`, body, 'text/plain;charset=utf-8');
    });

    favList.addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const i = Number(btn.dataset.i);
      if (btn.dataset.act === 'copyfav') UI.copy(s.copy.favorites[i].text);
      if (btn.dataset.act === 'delfav') {
        s.copy.favorites.splice(i, 1);
        Store.save();
        paintFavs();
        UI.toast('已移除');
      }
    });

    bindCards();
    if (!s.copy.last) generate();
  }

  global.Views.copy = { id: 'copy', render, mount };
})(window);
