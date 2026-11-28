/* ==========================================================================
   view-pulse.js — 02 市场动向
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, pct } = UI;

  const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

  function render() {
    const ind = App.industry();
    const cr3 = ind.competitorsShare.slice(0, 3).reduce((a, c) => a + c.share, 0);
    const senti = ind.sentiment;

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">02 / MARKET PULSE</span>
        <h2>市场动向</h2>
        <p class="sec-sub">${esc(ind.name)}赛道的需求温度、渠道迁移、竞争格局与情绪水位。<b>信号不是结论</b>——每条都配了可直接执行的动作。</p>
      </div>
      <span class="sec-head__en">TREND · CHANNEL · SHARE</span>
    </div>

    <div class="kpi-row reveal" style="margin-bottom: var(--s5)">
      <div class="kpi"><div class="kpi__label">市场规模<span class="tip" tabindex="0" role="note" data-tip="该品类年度市场规模，为可编辑的推演基准值。">i</span></div><div class="kpi__val" data-count="${ind.size}" data-dec="0">0<small>亿元</small></div><div class="kpi__foot">${esc(ind.short)}· 全渠道</div></div>
      <div class="kpi"><div class="kpi__label">年复合增速<span class="tip" tabindex="0" role="note" data-tip="未来 3 年年复合增速（推演基准值）。">i</span></div><div class="kpi__val" data-count="${ind.cagr}" data-dec="1">0<small>%</small></div><div class="kpi__foot"><b>↑</b> 仍在扩张区间</div></div>
      <div class="kpi"><div class="kpi__label">CR3 集中度<span class="tip" tabindex="0" role="note" data-tip="前三大品牌份额之和；超过 60% 视为高度集中。">i</span></div><div class="kpi__val">${cr3}<small>%</small></div><div class="kpi__foot">${cr3 > 60 ? '寡头格局，需差异化切入' : '格局分散，仍有空位'}</div></div>
      <div class="kpi"><div class="kpi__label">正向情绪<span class="tip" tabindex="0" role="note" data-tip="口碑提及中正面内容占比，模拟口径，用于演示情绪结构。">i</span></div><div class="kpi__val">${senti.pos}<small>%</small></div><div class="kpi__foot">负面 ${senti.neg}% · 需关注口碑</div></div>
    </div>

    <section class="pulse-top reveal">
      <div class="panel corner">
        <div class="panel__head">
          <span class="panel__title">需求热度 / SEARCH INDEX<span class="tip" tabindex="0" role="note" data-tip="搜索指数以基期 = 100 的相对热度表示，全部为模拟推演数据，仅用于演示趋势形态。">i</span></span>
          <div class="segmented" id="range-seg">
            <button type="button" data-r="12" class="is-on">12 个月</button>
            <button type="button" data-r="6">6 个月</button>
            <button type="button" data-r="3">3 个月</button>
          </div>
        </div>
        <div class="chart chart-tall" id="trend-chart">
          ${Charts.line({ labels: MONTHS, series: [{ data: ind.search, color: Charts.COLORS.accent }], height: 290, aria: '搜索指数趋势' })}
        </div>
        <div class="chart-legend">
          <span><i style="background:#E97845"></i>搜索指数</span>
          <span class="dim">峰值出现在 12 月，与礼赠/囤货季重合</span>
          <span class="disclaimer"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 1.8l6.4 11.7H1.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.2v3.4M8 11.4v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>全部为模拟推演演示数据，不可直接作为真实商业依据</span>
        </div>
      </div>

      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">口碑情绪</span><span class="panel__note">SENTIMENT</span></div>
        <div class="chart" style="max-width:260px;margin:0 auto">
          ${Charts.donut({
            parts: [
              { v: senti.pos, color: Charts.COLORS.ok },
              { v: senti.neu, color: '#4A4238' },
              { v: senti.neg, color: Charts.COLORS.bad }
            ],
            center: { v: senti.pos + '%', k: '正向提及' },
            aria: '用户情绪分布'
          })}
        </div>
        <div class="chart-legend" style="justify-content:center">
          <span><i style="background:#8FCB9A"></i>正向 ${senti.pos}%</span>
          <span><i style="background:#4A4238"></i>中性 ${senti.neu}%</span>
          <span><i style="background:#D98072"></i>负向 ${senti.neg}%</span>
        </div>
        <div class="hr"></div>
        <p class="small muted">负向提及集中在「${senti.neg > 15 ? '价格偏高与口味不稳定' : '包装与物流体验'}」，属于可控范围，建议在详情页前置解释。</p>
      </div>
    </section>

    <section class="grid g-3 reveal" style="margin-top: var(--s4)">
      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">渠道结构</span><span class="panel__note">% OF SALES</span></div>
        <div class="chart">
          ${Charts.bars({ items: ind.channels.map(c => ({ name: c.name, v: c.v, label: c.v + '%' })), height: 210, aria: '渠道销售占比' })}
        </div>
        <p class="xs dim mono" style="margin-top:10px">内容种草仍是认知入口，即时零售负责临门一脚。</p>
      </div>

      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">竞争格局</span><span class="panel__note">SHARE</span></div>
        <div class="compbar">
          ${ind.competitorsShare.map(c => `<i style="width:${c.share}%;background:${c.color}">${c.share > 9 ? c.share + '%' : ''}</i>`).join('')}
        </div>
        <div class="complist">
          ${ind.competitorsShare.map(c => `<div><em style="background:${c.color}"></em><span>${esc(c.name)}</span><b>${c.share}%</b><span class="xs dim mono">${c.share > 20 ? '领先' : c.share > 12 ? '跟随' : '长尾'}</span></div>`).join('')}
        </div>
        <div class="hr"></div>
        <p class="xs dim mono">CR3 = ${cr3}% · ${cr3 > 60 ? '高度集中' : '相对分散'}</p>
      </div>

      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">关键词热度</span><span class="panel__note">SEARCH TERMS</span></div>
        <div class="heatlist">
          ${ind.keywords.map(k => `<div class="heatrow">
            <span class="heatrow__name">${esc(k.name)}</span>
            <span class="heatrow__track"><i style="--v:${k.v}%"></i></span>
            <span class="heatrow__val">${k.v}</span>
          </div>`).join('')}
        </div>
        <div class="hr"></div>
        <p class="xs dim mono">「${esc(ind.keywords[0].name)}」是当前最强需求入口，建议放进标题前 12 个字。</p>
      </div>
    </section>

    <section class="reveal" style="margin-top: var(--s5)">
      <div class="panel corner panel--pad-lg">
        <div class="panel__head">
          <span class="panel__title">信号 → 动作 / SIGNAL TO ACTION</span>
          <span class="panel__note">5 条 · 按置信度排序</span>
        </div>
        <div style="display:grid;gap:0">
          ${ind.signals.map(sg => `
            <div class="signal" style="grid-template-columns:64px minmax(0,1fr) 200px 70px">
              <span class="signal__type ${sg.type}">${sg.type === 'o' ? '机会' : sg.type === 'r' ? '风险' : '观察'}</span>
              <div class="signal__body">
                <strong>${esc(sg.title)}</strong>
                <p>${esc(sg.desc)}</p>
                <p style="color:var(--accent);margin-top:5px;font-family:var(--font-mono);font-size:10.5px">→ ${esc(sg.act)}</p>
              </div>
              <div class="xs muted" style="line-height:1.5">${esc(sg.act)}</div>
              <span class="signal__conf">${sg.conf}%</span>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <div class="bar reveal" style="margin-top: var(--s5)">
      <span class="xs dim mono">想把这些信号变成份额？</span>
      <span class="spacer"></span>
      <a class="btn btn--sm" href="#segment">下一步：市场细分 →</a>
    </div>`;
  }

  function mount(root) {
    const ind = App.industry();
    const seg = root.querySelector('#range-seg');
    const chart = root.querySelector('#trend-chart');
    if (!seg) return;
    seg.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      seg.querySelectorAll('button').forEach(b => b.classList.remove('is-on'));
      btn.classList.add('is-on');
      const n = Number(btn.dataset.r);
      const data = ind.search.slice(-n);
      const labels = MONTHS.slice(-n);
      chart.innerHTML = Charts.line({ labels, series: [{ data, color: Charts.COLORS.accent }], height: 290, aria: '搜索指数趋势' });
    });
  }

  global.Views.pulse = { id: 'pulse', render, mount };
})(window);
