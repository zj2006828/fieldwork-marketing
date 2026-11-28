/* ==========================================================================
   view-position.js — 05 市场定位（可拖拽感知地图 + 定位声明）
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, clamp, pct } = UI;

  const PAD = { l: 62, r: 34, t: 28, b: 58 };
  const W = 760, H = 460;

  const px = x => PAD.l + (x / 100) * (W - PAD.l - PAD.r);
  const py = y => PAD.t + (H - PAD.t - PAD.b) - (y / 100) * (H - PAD.t - PAD.b);

  function axes() {
    return DATA.AXES.find(a => a.key === Store.state.positioning.axes) || DATA.AXES[0];
  }

  function mapSVG() {
    const s = Store.state.positioning;
    const ax = axes();
    const own = s.own;
    const comps = Object.keys(s.comp).map(name => ({ name, ...s.comp[name] }));

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const gx = PAD.l + (W - PAD.l - PAD.r) * i / 4;
      const gy = PAD.t + (H - PAD.t - PAD.b) * i / 4;
      grid += `<line x1="${gx}" y1="${PAD.t}" x2="${gx}" y2="${H - PAD.b}" stroke="rgba(241,232,217,.05)"/>`;
      grid += `<line x1="${PAD.l}" y1="${gy}" x2="${W - PAD.r}" y2="${gy}" stroke="rgba(241,232,217,.05)"/>`;
    }
    grid += `<line x1="${PAD.l}" y1="${py(50)}" x2="${W - PAD.r}" y2="${py(50)}" stroke="rgba(241,232,217,.14)" stroke-dasharray="3 5"/>`;
    grid += `<line x1="${px(50)}" y1="${PAD.t}" x2="${px(50)}" y2="${H - PAD.b}" stroke="rgba(241,232,217,.14)" stroke-dasharray="3 5"/>`;
    grid += `<line x1="${PAD.l}" y1="${H - PAD.b}" x2="${W - PAD.r}" y2="${H - PAD.b}" stroke="rgba(241,232,217,.16)"/>`;
    grid += `<line x1="${PAD.l}" y1="${PAD.t}" x2="${PAD.l}" y2="${H - PAD.b}" stroke="rgba(241,232,217,.16)"/>`;

    grid += `<text x="${PAD.l}" y="${H - 26}" class="ct ct--axis">${esc(ax.x[0])}</text>`;
    grid += `<text x="${W - PAD.r}" y="${H - 26}" text-anchor="end" class="ct ct--axis">${esc(ax.x[1])}</text>`;
    grid += `<text x="${PAD.l - 12}" y="${H - PAD.b - 6}" text-anchor="end" class="ct ct--axis">${esc(ax.y[0])}</text>`;
    grid += `<text x="${PAD.l - 12}" y="${PAD.t + 8}" text-anchor="end" class="ct ct--axis">${esc(ax.y[1])}</text>`;
    grid += `<text x="${W - PAD.r}" y="${PAD.t + 14}" text-anchor="end" class="ct ct--q">${esc(ax.xLabel)} → / ↑ ${esc(ax.yLabel)}</text>`;

    // 空白区
    const gap = findWhitespace();
    grid += `<g id="gap-mark">
      <circle cx="${px(gap.x)}" cy="${py(gap.y)}" r="30" fill="none" stroke="rgba(143,203,154,.5)" stroke-dasharray="4 5"/>
      <text x="${px(gap.x)}" y="${py(gap.y) + 3.5}" text-anchor="middle" class="ct ct--x" fill="#8FCB9A">空位</text>
    </g>`;

    const compNodes = comps.map(c => {
      const cxp = px(c.x), cyp = py(c.y);
      const anchor = c.x > 80 ? 'end' : c.x < 20 ? 'start' : 'middle';
      const tx = anchor === 'end' ? cxp - 12 : anchor === 'start' ? cxp + 12 : cxp;
      const ty = anchor === 'middle' ? (c.y > 78 ? cyp + 22 : cyp - 14) : cyp + 3.5;
      return `<g>
        <circle cx="${cxp}" cy="${cyp}" r="7" fill="#2C2620" stroke="#8C8375" stroke-width="1.2"/>
        <circle cx="${cxp}" cy="${cyp}" r="2.4" fill="#8C8375"/>
        <text x="${tx}" y="${ty}" text-anchor="${anchor}" class="ct ct--label">${esc(c.name)}</text>
      </g>`;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" id="pmap" role="application" aria-label="品牌感知地图，可拖动自己的品牌点">
      ${grid}
      ${compNodes}
      <g id="own-point" style="cursor:grab" tabindex="0" role="slider" aria-label="你的品牌位置" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(own.x)},${Math.round(own.y)}">
        <circle cx="${px(own.x)}" cy="${py(own.y)}" r="26" fill="rgba(233,120,69,.10)"/>
        <circle cx="${px(own.x)}" cy="${py(own.y)}" r="11" fill="#E97845"/>
        <circle cx="${px(own.x)}" cy="${py(own.y)}" r="4" fill="#100D0A"/>
        <text id="own-label" x="${px(own.x)}" y="${py(own.y) - 36}" text-anchor="middle" class="ct ct--label" fill="#F0926A">${esc(Store.state.brand.name)} · 可拖动</text>
      </g>
    </svg>`;
  }

  /* 空白区：离所有竞品最远的网格点 */
  function findWhitespace() {
    const comps = Object.keys(Store.state.positioning.comp).map(n => Store.state.positioning.comp[n]);
    let best = { x: 50, y: 50, d: -1 };
    for (let x = 15; x <= 85; x += 10) {
      for (let y = 15; y <= 85; y += 10) {
        let d = Infinity;
        comps.forEach(c => { d = Math.min(d, Math.hypot(c.x - x, c.y - y)); });
        const ownD = Math.hypot(Store.state.positioning.own.x - x, Store.state.positioning.own.y - y);
        const score = d + Math.min(ownD, 30) * 0.25;
        if (score > best.d) best = { x, y, d: score, raw: d };
      }
    }
    return best;
  }

  function nearestComp() {
    const own = Store.state.positioning.own;
    let best = { name: '—', d: 999 };
    Object.keys(Store.state.positioning.comp).forEach(n => {
      const c = Store.state.positioning.comp[n];
      const d = Math.hypot(c.x - own.x, c.y - own.y);
      if (d < best.d) best = { name: n, d };
    });
    return best;
  }

  function statementText() {
    const s = Store.state;
    const segs = s.segments.selected.map(App.segById).filter(Boolean);
    const target = segs[0] ? segs[0].name : s.brand.audience;
    const st = s.positioning.statement;
    return `对于${target}，他们需要${st.benefit}；${s.brand.name} 是一款${st.frame}，能${st.benefit}。不同于${(s.brand.competitors || [])[0] || '同类产品'}，我们${st.diff}。`;
  }

  function checks() {
    const s = Store.state;
    const near = nearestComp();
    const segs = s.segments.selected.map(App.segById).filter(Boolean);
    const totalSize = segs.reduce((a, x) => a + x.size, 0);
    return [
      { k: '可区分性', v: near.d > 18 ? '通过' : '偏近', note: `距最近竞品 ${near.name} ${near.d.toFixed(0)} 个单位${near.d > 18 ? '，有辨识空间' : '，容易被混同'}`, ok: near.d > 18 },
      { k: '能力匹配', v: (segs[0] && segs[0].fit > 70) ? '通过' : '待验证', note: segs[0] ? `与「${segs[0].name}」匹配度 ${segs[0].fit}` : '尚未选择目标细分', ok: !!(segs[0] && segs[0].fit > 70) },
      { k: '可被验证', v: (s.brand.points || []).length >= 2 ? '通过' : '不足', note: `有 ${(s.brand.points || []).length} 个可量化支撑点`, ok: (s.brand.points || []).length >= 2 },
      { k: '人群足够', v: totalSize >= 50 ? '通过' : '偏小', note: `已选细分合计 ${totalSize} 亿元`, ok: totalSize >= 50 }
    ];
  }

  function render() {
    const s = Store.state;
    const ax = axes();
    const near = nearestComp();
    const totalSize = s.segments.selected.map(App.segById).filter(Boolean).reduce((a, x) => a + x.size, 0);

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">05 / POSITIONING</span>
        <h2>市场定位</h2>
        <p class="sec-sub">定位不是一句 slogan，是「在目标人群心里，你占据哪个坐标」。拖动橙色点，看它与竞品的距离如何改变结论。</p>
      </div>
      <span class="sec-head__en">PERCEPTUAL MAP · STATEMENT</span>
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(320px,.8fr);gap:var(--s5);align-items:start">
      <div class="panel corner reveal" style="padding:0;overflow:hidden">
        <div class="bar" style="padding:16px 20px;border-bottom:1px solid var(--line)">
          <span class="panel__title">感知地图</span>
          <span class="spacer"></span>
          <div class="segmented" id="axis-seg">
            ${DATA.AXES.map(a => `<button type="button" data-a="${a.key}" class="${s.positioning.axes === a.key ? 'is-on' : ''}">${a.xLabel}/${a.yLabel}</button>`).join('')}
          </div>
        </div>
        <div class="mapwrap" style="border:0;border-radius:0">
          ${mapSVG()}
          <span class="map-hint">拖拽橙点 · 键盘方向键微调</span>
        </div>
      </div>

      <div>
        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">坐标读数</span><span class="panel__note">0–100</span></div>
          <div class="grid g-2" style="gap:12px">
            <div class="kpi" style="border-top:0;padding-top:0">
              <div class="kpi__label">${esc(ax.xLabel)}</div>
              <div class="kpi__val" style="font-size:28px" id="val-x">${Math.round(s.positioning.own.x)}</div>
              <div class="kpi__foot">${s.positioning.own.x > 50 ? esc(ax.x[1]) : esc(ax.x[0])}</div>
            </div>
            <div class="kpi" style="border-top:0;padding-top:0">
              <div class="kpi__label">${esc(ax.yLabel)}</div>
              <div class="kpi__val" style="font-size:28px" id="val-y">${Math.round(s.positioning.own.y)}</div>
              <div class="kpi__foot">${s.positioning.own.y > 50 ? esc(ax.y[1]) : esc(ax.y[0])}</div>
            </div>
          </div>
          <div class="hr"></div>
          <p class="small muted">距最近竞品 <b style="color:var(--text)">${esc(near.name)}</b> <span class="num">${near.d.toFixed(0)}</span> 个单位。
          ${near.d < 18 ? '距离过近，用户很难说出你和他有什么不同。' : '有可辨识空间，适合放大差异点。'}</p>
        </div>

        <div class="panel corner reveal" style="margin-top:12px">
          <div class="panel__head"><span class="panel__title">定位体检</span><span class="panel__note">4 CHECKS</span></div>
          ${checks().map(c => `<div class="bar" style="padding:9px 0;border-bottom:1px solid var(--line);align-items:flex-start">
            <span class="tag ${c.ok ? 'tag--ok' : 'tag--warn'}">${c.v}</span>
            <div style="flex:1;min-width:0">
              <span class="small" style="display:block">${esc(c.k)}</span>
              <span class="xs dim">${esc(c.note)}</span>
            </div>
          </div>`).join('')}
        </div>
      </div>
    </div>

    <section class="panel corner panel--pad-lg reveal" style="margin-top:var(--s4)">
      <div class="panel__head">
        <span class="panel__title">定位声明 / POSITIONING STATEMENT</span>
        <button class="btn btn--sm" type="button" id="btn-copy-stmt">复制这句话</button>
      </div>
      <p class="statement" id="stmt">
        对于<mark>${esc(s.segments.selected.length ? App.segById(s.segments.selected[0]).name : s.brand.audience)}</mark>，他们需要<mark>${esc(s.positioning.statement.benefit)}</mark>；
        <span class="fill">${esc(s.brand.name)}</span> 是一款<mark>${esc(s.positioning.statement.frame)}</mark>，能${esc(s.positioning.statement.benefit)}。
        不同于<mark>${esc((s.brand.competitors || [])[0] || '同类产品')}</mark>，我们${esc(s.positioning.statement.diff)}。
      </p>
      <div class="grid g-3" style="margin-top:var(--s4)">
        <div class="field">
          <label for="st-frame">品类框架</label>
          <input class="input" id="st-frame" value="${esc(s.positioning.statement.frame)}" maxlength="24">
        </div>
        <div class="field">
          <label for="st-benefit">核心利益</label>
          <input class="input" id="st-benefit" value="${esc(s.positioning.statement.benefit)}" maxlength="24">
        </div>
        <div class="field">
          <label for="st-diff">差异点（我们 + 动词）</label>
          <input class="input" id="st-diff" value="${esc(s.positioning.statement.diff)}" maxlength="30">
        </div>
      </div>
      <p class="xs dim mono" style="margin-top:12px">模板：对于 [目标] ，他们需要 [利益] ；[品牌] 是一款 [品类] ，能 [利益] 。不同于 [竞品] ，我们 [差异] 。</p>
    </section>

    <section class="grid g-3 reveal" style="margin-top:var(--s4)">
      ${(s.brand.points || []).slice(0, 3).map((p, i) => `
        <div class="pillar">
          <span class="pillar__no">PILLAR 0${i + 1}</span>
          <strong>${esc(p)}</strong>
          <p>${esc([
            `对${s.brand.audience}来说，这意味着「${(s.brand.pains || [])[i] || '问题'}」被真正解决了，而不只是被描述。`,
            `与${(s.brand.competitors || [])[i] || '同类产品'}的差别是：我们把它写进标准，而不是写进文案。`,
            `这一点必须在包装、详情页与客服话术里被重复，否则用户感受不到。`
          ][i])}</p>
        </div>`).join('')}
    </section>

    <div class="bar reveal" style="margin-top:var(--s5)">
      <span class="xs dim mono">定位之后，得算清楚「卖一单到底赚不赚」。</span>
      <span class="spacer"></span>
      <a class="btn btn--sm" href="#supply">下一步：供应链 →</a>
    </div>`;
  }

  function mount(root) {
    const s = Store.state;
    const svg = root.querySelector('#pmap');
    const own = root.querySelector('#own-point');
    const label = root.querySelector('#own-label');
    let dragging = false;

    function toLocal(e) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      return {
        x: clamp((loc.x - PAD.l) / (W - PAD.l - PAD.r) * 100, 3, 97),
        y: clamp((H - PAD.b - loc.y) / (H - PAD.t - PAD.b) * 100, 3, 97)
      };
    }

    function paintOwn() {
      const p = s.positioning.own;
      const circles = own.querySelectorAll('circle');
      const xs = px(p.x), ys = py(p.y);
      circles.forEach((c, i) => { c.setAttribute('cx', xs); c.setAttribute('cy', ys); });
      label.setAttribute('x', xs);
      label.setAttribute('y', ys - 36);
      label.textContent = s.brand.name + ' · 可拖动';
      own.setAttribute('aria-valuenow', `${Math.round(p.x)},${Math.round(p.y)}`);
      const vx = root.querySelector('#val-x'), vy = root.querySelector('#val-y');
      if (vx) vx.textContent = Math.round(p.x);
      if (vy) vy.textContent = Math.round(p.y);
      // 空白区重算
      const gap = findWhitespace();
      const gm = root.querySelector('#gap-mark');
      if (gm) {
        gm.querySelector('circle').setAttribute('cx', px(gap.x));
        gm.querySelector('circle').setAttribute('cy', py(gap.y));
        gm.querySelector('text').setAttribute('x', px(gap.x));
        gm.querySelector('text').setAttribute('y', py(gap.y) + 3.5);
      }
    }

    own.addEventListener('pointerdown', e => {
      dragging = true;
      own.style.cursor = 'grabbing';
      own.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    own.addEventListener('pointermove', e => {
      if (!dragging) return;
      const p = toLocal(e);
      s.positioning.own = p;
      paintOwn();
    });
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      own.style.cursor = 'grab';
      s.positioning.touched = true;
      Store.save();
      App.paintProgress();
      // 刷新体检与结论
      const panel = root.querySelector('.grid > div:last-child');
      if (panel) {
        const near = nearestComp();
        const p = panel.querySelector('.small.muted');
        if (p) p.innerHTML = `距最近竞品 <b style="color:var(--text)">${esc(near.name)}</b> <span class="num">${near.d.toFixed(0)}</span> 个单位。${near.d < 18 ? '距离过近，用户很难说出你和他有什么不同。' : '有可辨识空间，适合放大差异点。'}`;
      }
      root.querySelector('#stmt').innerHTML = stmtHTML();
    };
    own.addEventListener('pointerup', finish);
    own.addEventListener('pointercancel', finish);

    // 键盘微调
    own.addEventListener('keydown', e => {
      const step = e.shiftKey ? 5 : 1;
      const p = s.positioning.own;
      if (e.key === 'ArrowLeft') p.x = clamp(p.x - step, 3, 97);
      else if (e.key === 'ArrowRight') p.x = clamp(p.x + step, 3, 97);
      else if (e.key === 'ArrowUp') p.y = clamp(p.y + step, 3, 97);
      else if (e.key === 'ArrowDown') p.y = clamp(p.y - step, 3, 97);
      else return;
      e.preventDefault();
      s.positioning.touched = true;
      Store.save();
      paintOwn();
    });

    root.querySelector('#axis-seg').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      root.querySelectorAll('#axis-seg button').forEach(x => x.classList.remove('is-on'));
      b.classList.add('is-on');
      s.positioning.axes = b.dataset.a;
      Store.save();
      App.route();
    });

    function stmtHTML() {
      const seg = s.segments.selected.length ? App.segById(s.segments.selected[0]) : null;
      return `对于<mark>${esc(seg ? seg.name : s.brand.audience)}</mark>，他们需要<mark>${esc(s.positioning.statement.benefit)}</mark>；
        <span class="fill">${esc(s.brand.name)}</span> 是一款<mark>${esc(s.positioning.statement.frame)}</mark>，能${esc(s.positioning.statement.benefit)}。
        不同于<mark>${esc((s.brand.competitors || [])[0] || '同类产品')}</mark>，我们${esc(s.positioning.statement.diff)}。`;
    }

    [['#st-frame', 'frame'], ['#st-benefit', 'benefit'], ['#st-diff', 'diff']].forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      el.addEventListener('input', () => {
        s.positioning.statement[key] = el.value;
        s.positioning.touched = true;
        Store.save();
        root.querySelector('#stmt').innerHTML = stmtHTML();
      });
    });

    root.querySelector('#btn-copy-stmt').addEventListener('click', () => {
      UI.copy(statementText());
    });

    paintOwn();
  }

  global.Views.position = { id: 'position', render, mount };
})(window);
