/* ==========================================================================
   view-target.js — 04 目标市场选择（GE 矩阵 + 加权打分）
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, pct, clamp } = UI;

  const LABELS = {
    size: { name: '市场规模', hint: '细分人群的钱包总量' },
    growth: { name: '增长潜力', hint: '未来 3 年复合增速' },
    comp: { name: '竞争强度', hint: '越高越拥挤，反向计分' },
    fit: { name: '战略匹配', hint: '与现有产品/渠道的契合' }
  };

  function normalize(weights, changedKey, changedVal) {
    const keys = Object.keys(weights);
    const others = keys.filter(k => k !== changedKey);
    const rest = 100 - changedVal;
    const otherSum = others.reduce((a, k) => a + weights[k], 0) || 1;
    const out = { [changedKey]: changedVal };
    let acc = 0;
    others.forEach((k, i) => {
      if (i === others.length - 1) out[k] = 100 - changedVal - acc;
      else { out[k] = Math.round(rest * weights[k] / otherSum); acc += out[k]; }
    });
    return out;
  }

  function recoHTML(scored) {
    if (!scored.length) return '';
    const top = scored[0];
    const second = scored[1];
    const last = scored[scored.length - 1];
    const gapNum = second ? top.total - second.total : 99;
    const tied = second && gapNum < 1.5;
    const strong = top.attract > 70 ? '市场吸引力高' : '吸引力中等';
    return `
      <div class="reco" style="margin-top:16px">
        <h4>结论 / ${tied ? '首选' : '主攻'} ${esc(top.name)}</h4>
        <p>综合得分 <span class="num">${top.total}</span>${tied
          ? `，与 <b>${esc(second.name)}</b> 几乎并列（差 ${gapNum.toFixed(1)} 分）。${strong}（${Math.round(top.attract)}），匹配度 ${top.fit}。`
          : `，领先第二名 <span class="num">${gapNum.toFixed(1)}</span> 分。${strong}（${Math.round(top.attract)}），与现有能力的匹配度 ${top.fit}。`}</p>
        <p>${tied
          ? '分差已经小于模型误差，继续调权重没有意义。用「渠道能否触达」做最终裁决：哪个人群现有渠道能低成本覆盖，就先打哪个。'
          : second ? `次攻建议 <b>${esc(second.name)}</b>（${second.total} 分），用同一套内容资产做人群包扩展，不额外开产品线。` : '建议先聚焦单点，跑通再扩。'}</p>
        ${scored.length >= 3 ? `<p class="xs dim mono">暂缓：${esc(last.name)}（${last.total} 分）· 竞争 ${last.comp}/5 · 匹配 ${last.fit}</p>` : ''}
      </div>`;
  }

  function matrixHTML(scored) {
    if (!scored.length) {
      return `<div class="empty"><strong>还没有候选细分</strong><p>先到 <a href="#segment" style="color:var(--accent)">市场细分</a> 勾选 1 个以上细分。</p></div>`;
    }
    return Charts.bubble({
      points: scored.map((s, i) => ({
        x: s.fit, y: s.attract, size: s.size, name: s.name,
        active: i === 0,
        color: i === 0 ? Charts.COLORS.accent : i === 1 ? '#D9B76A' : '#8C8375'
      })),
      xLabel: '战略匹配度（竞争力）',
      yLabel: '市场吸引力',
      height: 460,
      aria: '目标市场 GE 矩阵'
    });
  }

  function tableHTML(scored) {
    if (!scored.length) return '';
    return `<div class="ranklist">
      ${scored.map((s, i) => `<div class="rankrow ${i === 0 ? 'is-top' : ''}">
        <span class="rankrow__i">${String(i + 1).padStart(2, '0')}</span>
        <span class="rankrow__n">${esc(s.name)}</span>
        <span class="rankrow__b"><i style="--v:${clamp(s.total, 0, 100)}%"></i></span>
        <span class="rankrow__v">${s.total}</span>
      </div>`).join('')}
    </div>
    <div class="hr"></div>
    <div class="grid g-2" style="gap:8px">
      ${scored.map(s => `<div class="xs mono dim">${esc(s.name)}<br><span style="color:var(--muted)">规模 ${s.size} · 增速 ${s.growth}% · 竞争 ${s.comp}/5</span></div>`).join('')}
    </div>`;
  }

  function render() {
    const s = Store.state;
    const w = s.segments.weights;
    const scored = App.scoreSegments(w);
    const selCount = s.segments.selected.length;
    const sum = Object.values(w).reduce((a, b) => a + b, 0);

    const weightRows = Object.keys(LABELS).map(k => `
      <div class="weight">
        <label for="w-${k}" title="${LABELS[k].hint}">${LABELS[k].name}</label>
        <input type="range" id="w-${k}" min="0" max="60" step="5" value="${w[k]}" data-w="${k}" aria-label="${LABELS[k].name}权重">
        <output>${w[k]}%</output>
      </div>`).join('');

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">04 / TARGETING</span>
        <h2>目标市场</h2>
        <p class="sec-sub">选择不是投票，是资源配置。四个维度加权后，把候选细分放进 GE 矩阵——右上角才是值得压上预算的地方。</p>
      </div>
      <span class="sec-head__en">GE MATRIX · WEIGHTED SCORE</span>
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(330px,.8fr);gap:var(--s5);align-items:start">
      <div class="panel corner reveal">
        <div class="panel__head">
          <span class="panel__title">GE 矩阵 / 吸引力 × 竞争力</span>
          <span class="panel__note">${selCount} 个候选 · 气泡=规模</span>
        </div>
        <div class="matrix-wrap" id="matrix">${matrixHTML(scored)}</div>
        <p class="xs dim mono" style="margin-top:8px">气泡越大代表细分规模越大；橙色为当前首选。</p>
      </div>

      <div>
        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">权重设置</span><span class="panel__note">合计 ${sum}%</span></div>
          <div class="weights" id="weights">${weightRows}</div>
          <div class="bar" style="margin-top:16px">
            <button class="btn btn--sm" type="button" data-preset="even">均衡</button>
            <button class="btn btn--sm" type="button" data-preset="scale">规模优先</button>
            <button class="btn btn--sm" type="button" data-preset="growth">增长优先</button>
            <button class="btn btn--sm" type="button" data-preset="diff">差异化优先</button>
          </div>
          <p class="xs dim mono" style="margin-top:12px">竞争强度已反向计分：越拥挤得分越低。</p>
        </div>

        <div class="panel corner reveal" style="margin-top:12px">
          <div class="panel__head"><span class="panel__title">得分排序</span><span class="panel__note">/100</span></div>
          <div id="rank">${tableHTML(scored)}</div>
        </div>
      </div>
    </div>

    <div id="reco-wrap" class="reveal">${recoHTML(scored)}</div>

    <div class="bar reveal" style="margin-top:var(--s5)">
      <span class="xs dim mono">目标定了，接下来决定「在他们心里站哪个位置」。</span>
      <span class="spacer"></span>
      <a class="btn btn--sm" href="#position">下一步：市场定位 →</a>
    </div>`;
  }

  function mount(root) {
    const s = Store.state;
    const matrix = root.querySelector('#matrix');
    const rank = root.querySelector('#rank');
    const reco = root.querySelector('#reco-wrap');

    function repaint() {
      const scored = App.scoreSegments(s.segments.weights);
      matrix.innerHTML = matrixHTML(scored);
      rank.innerHTML = tableHTML(scored);
      reco.innerHTML = recoHTML(scored);
      root.querySelectorAll('.weight').forEach(row => {
        const k = row.querySelector('input').dataset.w;
        row.querySelector('output').textContent = s.segments.weights[k] + '%';
      });
      const note = root.querySelector('.panel__note');
      App.paintProgress();
    }

    root.querySelectorAll('input[type="range"][data-w]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.w;
        s.segments.weights = normalize(s.segments.weights, k, Number(inp.value));
        s.segments.touched = true;
        Store.save();
        repaint();
      });
    });

    root.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        s.segments.weights = p === 'even' ? { size: 25, growth: 25, comp: 25, fit: 25 }
          : p === 'scale' ? { size: 45, growth: 20, comp: 15, fit: 20 }
          : p === 'growth' ? { size: 20, growth: 45, comp: 15, fit: 20 }
          : { size: 15, growth: 20, comp: 20, fit: 45 };
        s.segments.touched = true;
        Store.save();
        root.querySelectorAll('input[type="range"][data-w]').forEach(inp => {
          inp.value = s.segments.weights[inp.dataset.w];
        });
        repaint();
      });
    });
  }

  global.Views.target = { id: 'target', render, mount };
})(window);
