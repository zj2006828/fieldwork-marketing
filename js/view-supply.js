/* ==========================================================================
   view-supply.js — 06 供应链
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, pct, clamp } = UI;

  const PALETTE = ['#E97845', '#D9B76A', '#9AA8B7', '#8FCB9A', '#B3A7C4', '#8C8375'];

  function derived() {
    const s = Store.state.supply;
    const cost = s.nodes.reduce((a, n) => a + Number(n.cost || 0), 0);
    const lead = s.nodes.reduce((a, n) => a + Number(n.lead || 0), 0);
    const risk = s.nodes.reduce((a, n) => a + Number(n.risk || 0), 0) / (s.nodes.length || 1);
    const price = Number(s.price) || 1;
    const gross = price - cost;
    const margin = gross / price * 100;
    const cash = lead + 21 - 30;
    return { cost, lead, risk, price, gross, margin, cash };
  }

  function riskClass(r) { return r >= 4 ? 'l3' : r >= 3 ? 'l2' : 'l1'; }
  function riskText(r) { return r >= 4 ? '高' : r >= 3 ? '中' : '低'; }

  function flowHTML() {
    const nodes = Store.state.supply.nodes;
    return `<div class="flow">
      ${nodes.map((n, i) => `
        <div class="flow__node ${n.risk >= 4 ? 'is-risk' : ''}">
          <div class="flow__dot"><span>${String(i + 1).padStart(2, '0')}</span></div>
          <div class="flow__name">${esc(n.name)}</div>
          <div class="flow__meta">¥${Number(n.cost).toFixed(1)} · ${n.lead}d</div>
        </div>`).join('')}
    </div>`;
  }

  function tableHTML() {
    const nodes = Store.state.supply.nodes;
    return `<div class="supplyrow" style="border-bottom-color:var(--line-2);padding-bottom:8px">
      <span class="xs dim mono">环节</span>
      <span class="xs dim mono">成本 / 元</span>
      <span class="xs dim mono">交期 / 天</span>
      <span class="xs dim mono">风险</span>
      <span class="xs dim mono">备选</span>
    </div>
    ${nodes.map((n, i) => `
      <div class="supplyrow">
        <span>${esc(n.name)}<br><span class="xs dim">${esc(n.note)}</span></span>
        <input class="input input--num" type="number" min="0" step="0.1" value="${n.cost}" data-i="${i}" data-f="cost" aria-label="${esc(n.name)}成本">
        <input class="input input--num" type="number" min="0" step="1" value="${n.lead}" data-i="${i}" data-f="lead" aria-label="${esc(n.name)}交期">
        <select class="select" data-i="${i}" data-f="risk" aria-label="${esc(n.name)}风险" style="padding:6px 24px 6px 8px;min-height:34px;font-size:12px">
          ${[1, 2, 3, 4, 5].map(r => `<option value="${r}" ${n.risk === r ? 'selected' : ''}>${r} · ${riskText(r)}</option>`).join('')}
        </select>
        <input class="input input--num" type="number" min="0" max="9" step="1" value="${n.alt}" data-i="${i}" data-f="alt" aria-label="${esc(n.name)}备选供应商数量">
      </div>`).join('')}`;
  }

  function suggestions() {
    const s = Store.state.supply;
    const d = derived();
    const out = [];
    const maxLead = s.nodes.slice().sort((a, b) => b.lead - a.lead)[0];
    const single = s.nodes.filter(n => n.alt <= 1);
    const highRisk = s.nodes.filter(n => n.risk >= 4);
    const maxCost = s.nodes.slice().sort((a, b) => b.cost - a.cost)[0];

    out.push({ tag: '瓶颈', text: `「${maxLead.name}」交期 ${maxLead.lead} 天，占全链 ${pct(maxLead.lead / (d.lead || 1) * 100, 0)}，是承诺交付的最大变量。` });
    if (single.length) out.push({ tag: '单点', text: `${single.map(n => '「' + n.name + '」').join('、')}只有 ${single[0].alt} 家备选，一旦断供将直接停线。` });
    if (highRisk.length) out.push({ tag: '风险', text: `${highRisk.map(n => '「' + n.name + '」').join('、')}风险等级偏高，建议先签保供协议再放量。` });
    out.push({ tag: '成本', text: `「${maxCost.name}」是最大成本项（¥${Number(maxCost.cost).toFixed(1)}，占 ${pct(maxCost.cost / (d.cost || 1) * 100, 0)}），降本优先从这里谈。` });
    if (d.margin < 40) out.push({ tag: '毛利', text: `当前毛利率 ${pct(d.margin, 1)}，低于 40% 的安全线，建议上调终端价或压缩渠道分成。` });
    return out;
  }

  function donutHTML() {
    const nodes = Store.state.supply.nodes;
    return Charts.donut({
      parts: nodes.map((n, i) => ({ v: Number(n.cost), color: PALETTE[i % PALETTE.length] })),
      center: { v: '¥' + derived().cost.toFixed(1), k: '单件成本' },
      aria: '成本结构'
    });
  }

  function render() {
    const s = Store.state;
    const d = derived();
    const sup = DATA.SUPPLIERS[s.supply.supplier] || DATA.SUPPLIERS[0];

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">06 / SUPPLY CHAIN</span>
        <h2>供应链</h2>
        <p class="sec-sub">营销承诺的「随时买得到」，背后是成本、交期与风险的三角。改任一环节的数字，毛利与瓶颈会立即重算。</p>
      </div>
      <span class="sec-head__en">COST · LEAD TIME · RISK</span>
    </div>

    <div class="kpi-row reveal">
      <div class="kpi"><div class="kpi__label">单件成本</div><div class="kpi__val">¥<span id="k-cost">${d.cost.toFixed(1)}</span></div><div class="kpi__foot">售价 ¥${d.price} · 含包装与渠道</div></div>
      <div class="kpi"><div class="kpi__label">单件毛利</div><div class="kpi__val" style="color:${d.margin >= 40 ? 'var(--ok)' : 'var(--warn)'}">¥<span id="k-gross">${d.gross.toFixed(1)}</span><small id="k-margin">${pct(d.margin, 0)}</small></div><div class="kpi__foot">安全线 ≥ 40%</div></div>
      <div class="kpi"><div class="kpi__label">累计交期</div><div class="kpi__val"><span id="k-lead">${d.lead}</span><small>天</small></div><div class="kpi__foot">现金周期约 <span id="k-cash">${d.cash}</span> 天</div></div>
      <div class="kpi"><div class="kpi__label">风险指数</div><div class="kpi__val" style="color:${d.risk >= 3.5 ? 'var(--bad)' : d.risk >= 2.5 ? 'var(--warn)' : 'var(--ok)'}"><span id="k-risk">${d.risk.toFixed(1)}</span><small>/5</small></div><div class="kpi__foot">加权平均，≥4 需备选方案</div></div>
    </div>

    <section class="panel corner panel--pad-lg reveal" style="margin-top:var(--s5)">
      <div class="panel__head">
        <span class="panel__title">链路 / 从原料到你手上</span>
        <span class="panel__note">TOTAL ${d.lead} DAYS</span>
      </div>
      <div id="flow-wrap">${flowHTML()}</div>
    </section>

    <section class="grid" style="grid-template-columns:minmax(0,1.35fr) minmax(300px,.65fr);gap:var(--s4);margin-top:var(--s4)">
      <div class="panel corner reveal">
        <div class="panel__head">
          <span class="panel__title">环节参数 / 可编辑</span>
          <span class="panel__note">改完自动重算</span>
        </div>
        <div class="field" style="margin-bottom:12px">
          <label for="sup-price">终端售价（元）</label>
          <input class="input input--num" id="sup-price" type="number" min="1" step="0.1" value="${s.supply.price}" style="max-width:160px">
        </div>
        <div id="sup-table">${tableHTML()}</div>
      </div>

      <div>
        <div class="panel corner reveal">
          <div class="panel__head"><span class="panel__title">成本结构</span><span class="panel__note">/ 单件</span></div>
          <div class="chart" id="cost-donut">${donutHTML()}</div>
          <div class="chart-legend" style="display:grid;gap:6px">
            ${s.supply.nodes.map((n, i) => `<span><i style="background:${PALETTE[i % PALETTE.length]}"></i>${esc(n.name)} ¥${Number(n.cost).toFixed(1)}</span>`).join('')}
          </div>
        </div>

        <div class="panel corner reveal" style="margin-top:12px">
          <div class="panel__head"><span class="panel__title">供应商评分</span><span class="panel__note">/100</span></div>
          <div class="chart">${Charts.radar({
            dims: DATA.SUPPLIER_DIMS,
            series: [
              { values: DATA.SUPPLIERS[s.supply.supplier].dims, color: Charts.COLORS.accent },
              { values: DATA.SUPPLIERS[(s.supply.supplier + 1) % 3].dims, color: '#8C8375' }
            ],
            aria: '供应商能力雷达图'
          })}</div>
          <div class="pillgroup" style="margin-top:8px">
            ${DATA.SUPPLIERS.map((sp, i) => `<button class="pill ${i === s.supply.supplier ? 'is-on' : ''}" type="button" data-sup="${i}">${esc(sp.name)}</button>`).join('')}
          </div>
          <p class="xs dim mono" style="margin-top:10px">主力：${esc(sup.name)} · 综合 ${(sup.dims.reduce((a, b) => a + b, 0) / 5).toFixed(1)}</p>
        </div>
      </div>
    </section>

    <section class="panel corner reveal" style="margin-top:var(--s4)">
      <div class="panel__head"><span class="panel__title">供应链建议 / ACTIONS</span><span class="panel__note">${suggestions().length} 条</span></div>
      <div id="sup-advice">
        ${suggestions().map(a => `<div class="signal" style="grid-template-columns:64px 1fr">
          <span class="signal__type w">${esc(a.tag)}</span>
          <div class="signal__body"><p style="color:var(--text);font-size:13px">${esc(a.text)}</p></div>
        </div>`).join('')}
      </div>
    </section>

    <div class="bar reveal" style="margin-top:var(--s5)">
      <span class="xs dim mono">成本与交付清楚了，最后把钱花在能放大的地方。</span>
      <span class="spacer"></span>
      <a class="btn btn--sm" href="#strategy">下一步：市场战略 →</a>
    </div>`;
  }

  function mount(root) {
    const s = Store.state.supply;
    const costEl = root.querySelector('#k-cost');
    const grossEl = root.querySelector('#k-gross');
    const marginEl = root.querySelector('#k-margin');
    const leadEl = root.querySelector('#k-lead');
    const riskEl = root.querySelector('#k-risk');
    const cashEl = root.querySelector('#k-cash');

    function paint() {
      const d = derived();
      costEl.textContent = d.cost.toFixed(1);
      grossEl.textContent = d.gross.toFixed(1);
      marginEl.textContent = pct(d.margin, 0);
      leadEl.textContent = d.lead;
      riskEl.textContent = d.risk.toFixed(1);
      cashEl.textContent = d.cash;
      root.querySelector('#flow-wrap').innerHTML = flowHTML();
      root.querySelector('#cost-donut').innerHTML = donutHTML();
      root.querySelector('#sup-advice').innerHTML = suggestions().map(a => `<div class="signal" style="grid-template-columns:64px 1fr">
        <span class="signal__type w">${esc(a.tag)}</span>
        <div class="signal__body"><p style="color:var(--text);font-size:13px">${esc(a.text)}</p></div>
      </div>`).join('');
      App.paintProgress();
    }

    root.querySelectorAll('[data-f]').forEach(el => {
      el.addEventListener('input', () => {
        const i = Number(el.dataset.i), f = el.dataset.f;
        const val = f === 'risk' || f === 'alt' ? parseInt(el.value, 10) : parseFloat(el.value);
        s.nodes[i][f] = isNaN(val) ? 0 : val;
        s.touched = true;
        Store.save();
        paint();
      });
    });

    root.querySelector('#sup-price').addEventListener('input', e => {
      s.price = Math.max(1, parseFloat(e.target.value) || 1);
      s.touched = true;
      Store.save();
      paint();
    });

    root.querySelectorAll('[data-sup]').forEach(btn => {
      btn.addEventListener('click', () => {
        s.supplier = Number(btn.dataset.sup);
        s.touched = true;
        Store.save();
        App.route();
      });
    });
  }

  global.Views.supply = { id: 'supply', render, mount };
})(window);
