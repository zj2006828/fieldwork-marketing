/* ==========================================================================
   view-segment.js — 03 市场细分
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, pct } = UI;

  let filter = 'all';
  let sort = 'fit';

  function filtered() {
    let list = App.segments().slice();
    if (filter === 'growth') list = list.filter(s => s.growth >= 20);
    if (filter === 'margin') list = list.filter(s => s.margin >= 50);
    if (filter === 'lowcomp') list = list.filter(s => s.comp <= 2);
    if (sort === 'size') list.sort((a, b) => b.size - a.size);
    else if (sort === 'growth') list.sort((a, b) => b.growth - a.growth);
    else if (sort === 'fit') list.sort((a, b) => b.fit - a.fit);
    else if (sort === 'margin') list.sort((a, b) => b.margin - a.margin);
    return list;
  }

  function card(s, selected) {
    const on = selected.includes(s.id);
    return `<article class="segcard ${on ? 'is-on' : ''}" data-id="${s.id}" role="checkbox" aria-checked="${on}" tabindex="0">
      <span class="segcard__check" aria-hidden="true">
        <svg viewBox="0 0 12 12"><path d="M2 6.2l2.6 2.6L10 3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      </span>
      <div>
        <h3 class="segcard__name">${esc(s.name)}<small>${s.code}</small></h3>
        <p class="segcard__desc">${esc(s.desc)}</p>
        <div class="segcard__tags">
          ${s.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}
          <span class="tag tag--accent">匹配度 ${s.fit}</span>
        </div>
        <p class="xs dim mono" style="margin-top:10px">${esc(s.age)} · ${esc(s.city)} · ${esc(s.job)} · ${esc(s.scene)}</p>
      </div>
      <div class="segcard__stats">
        <div><div class="segstat__k">规模</div><div class="segstat__v">${s.size}<small> 亿</small></div></div>
        <div><div class="segstat__k">增速</div><div class="segstat__v" style="color:var(--ok)">+${s.growth}%</div></div>
        <div><div class="segstat__k">毛利</div><div class="segstat__v">${s.margin}%</div></div>
        <div><div class="segstat__k">竞争</div><div class="segstat__v" style="color:${s.comp >= 4 ? 'var(--bad)' : s.comp >= 3 ? 'var(--warn)' : 'var(--ok)'}">${s.comp}<small>/5</small></div></div>
      </div>
    </article>`;
  }

  function asideHTML() {
    const s = Store.state;
    const sel = s.segments.selected.map(App.segById).filter(Boolean);
    const ind = App.industry();
    const total = sel.reduce((a, x) => a + x.size, 0);
    const share = ind.size ? total / ind.size * 100 : 0;
    const avgGrowth = sel.length ? sel.reduce((a, x) => a + x.growth, 0) / sel.length : 0;

    return `<div class="panel corner">
      <div class="panel__head"><span class="panel__title">已选组合</span><span class="panel__note">${sel.length} SEGMENTS</span></div>
      <div class="kpi" style="border-top:0;padding-top:0">
        <div class="kpi__label">可服务规模合计</div>
        <div class="kpi__val">${total}<small>亿元</small></div>
        <div class="kpi__foot">占品类 ${pct(share, 1)} · 平均增速 +${avgGrowth.toFixed(1)}%</div>
      </div>
      <div class="hr"></div>
      ${sel.length ? sel.map(x => `<div class="bar" style="margin-bottom:8px">
        <span class="dot" style="width:6px;height:6px;background:var(--accent);display:inline-block"></span>
        <span class="small">${esc(x.name)}</span>
        <span class="spacer"></span>
        <span class="xs mono muted">${x.size} 亿</span>
      </div>`).join('') : `<p class="small muted">尚未选择。建议先勾选 2–3 个，再进入目标市场打分。</p>`}
    </div>

    <div class="panel" style="background:transparent;margin-top:12px">
      <div class="panel__head"><span class="panel__title">细分四原则</span></div>
      <ol class="small muted" style="display:grid;gap:10px;line-height:1.6">
        <li><b style="color:var(--text)">可衡量</b>　规模、增速有数可查，不靠感觉。</li>
        <li><b style="color:var(--text)">可进入</b>　有明确的渠道能触达，不是「全网」。</li>
        <li><b style="color:var(--text)">有规模</b>　足够养活一条产品线或一个团队。</li>
        <li><b style="color:var(--text)">有差异</b>　需求真的不同，而不是同一批人换称呼。</li>
      </ol>
    </div>

    <div class="reco" style="margin-top:12px">
      <h4>判断提示</h4>
      <p>规模最大 ≠ 最该做。看「匹配度 × 增速」：匹配度低于 60 的细分，获客成本通常是匹配度 85 以上的 2–3 倍。</p>
    </div>

    <a class="btn btn--primary btn--block" href="#target" style="margin-top:16px">
      进入目标市场打分
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
    </a>`;
  }

  function render() {
    const s = Store.state;
    const ind = App.industry();
    const list = filtered();

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">03 / SEGMENTATION</span>
        <h2>市场细分</h2>
        <p class="sec-sub">把「所有人」拆成可以被单独服务的几群人。${esc(ind.name)}赛道已按需求动机切出 ${ind.segments.length} 个细分，勾选你愿意为之做产品的那些。</p>
      </div>
      <span class="sec-head__en">WHO · WHY · HOW MANY</span>
    </div>

    <div class="bar reveal" style="margin-bottom:var(--s4)">
      <div class="segmented" id="filter-seg">
        <button type="button" data-f="all" class="${filter === 'all' ? 'is-on' : ''}">全部</button>
        <button type="button" data-f="growth" class="${filter === 'growth' ? 'is-on' : ''}">高增速 ≥20%</button>
        <button type="button" data-f="margin" class="${filter === 'margin' ? 'is-on' : ''}">高毛利 ≥50%</button>
        <button type="button" data-f="lowcomp" class="${filter === 'lowcomp' ? 'is-on' : ''}">低竞争 ≤2</button>
      </div>
      <span class="spacer"></span>
      <label class="xs dim mono" for="sort-sel">排序</label>
      <select class="select" id="sort-sel" style="width:150px;min-height:38px">
        <option value="fit" ${sort === 'fit' ? 'selected' : ''}>匹配度优先</option>
        <option value="size" ${sort === 'size' ? 'selected' : ''}>规模优先</option>
        <option value="growth" ${sort === 'growth' ? 'selected' : ''}>增速优先</option>
        <option value="margin" ${sort === 'margin' ? 'selected' : ''}>毛利优先</option>
      </select>
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1fr) 320px;gap:var(--s5);align-items:start">
      <div class="seglist" id="seg-list">
        ${list.length ? list.map(x => card(x, s.segments.selected)).join('') : `<div class="empty"><strong>该筛选条件下没有细分</strong><p>换个条件试试，或回到「全部」。</p></div>`}
      </div>
      <aside style="position:sticky;top:calc(var(--top-h) + 24px)" id="seg-aside">
        ${asideHTML()}
      </aside>
    </div>`;
  }

  function mount(root) {
    const s = Store.state;
    const listEl = root.querySelector('#seg-list');
    const asideEl = root.querySelector('#seg-aside');

    function repaint() {
      listEl.innerHTML = filtered().map(x => card(x, s.segments.selected)).join('') ||
        `<div class="empty"><strong>该筛选条件下没有细分</strong><p>换个条件试试。</p></div>`;
      asideEl.innerHTML = asideHTML();
      bind();
      App.paintProgress();
    }

    function toggle(id) {
      const arr = s.segments.selected;
      const i = arr.indexOf(id);
      if (i >= 0) arr.splice(i, 1); else arr.push(id);
      s.segments.touched = true;
      Store.save();
      repaint();
    }

    function bind() {
      listEl.querySelectorAll('.segcard').forEach(el => {
        el.addEventListener('click', () => toggle(el.dataset.id));
        el.addEventListener('keydown', e => {
          if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(el.dataset.id); }
        });
      });
    }

    root.querySelector('#filter-seg').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      root.querySelectorAll('#filter-seg button').forEach(x => x.classList.remove('is-on'));
      b.classList.add('is-on');
      filter = b.dataset.f;
      repaint();
    });

    root.querySelector('#sort-sel').addEventListener('change', e => {
      sort = e.target.value;
      repaint();
    });

    bind();
  }

  global.Views.segment = { id: 'segment', render, mount };
})(window);
