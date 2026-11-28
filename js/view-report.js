/* ==========================================================================
   view-report.js — 08 决策报告
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, money, pct } = UI;

  function funnelData() {
    const f = Store.state.strategy.funnel;
    const visits = Math.round(f.imp * f.ctr / 100);
    const adds = Math.round(visits * f.addCart / 100);
    const orders = Math.round(adds * f.pay / 100);
    const reps = Math.round(orders * f.rep / 100);
    const total = orders + reps;
    const price = Store.state.supply.price;
    const aov = Store.state.strategy.aov || price;
    const budget = Store.state.budget;
    const cost = Store.state.supply.nodes.reduce((a, n) => a + Number(n.cost || 0), 0);
    const marginRate = price ? Math.max(0, 1 - cost / price) : 0;
    return { visits, adds, orders, reps, total, aov, marginRate, revenue: total * aov, budget, cost, cac: orders ? budget / orders : 0, roas: total * aov / budget };
  }

  function pickCopy() {
    const s = Store.state.copy;
    if (s.favorites && s.favorites.length) return s.favorites[0];
    if (s.last && s.last.variants && s.last.variants.length) {
      const v = s.last.variants[0];
      return { text: v.text, fwName: (DATA.FRAMEWORKS.find(f => f.key === v.fw) || {}).name || v.fw };
    }
    return null;
  }

  function md() {
    const s = Store.state, ind = App.industry();
    const scored = App.scoreSegments();
    const top = scored[0];
    const f = funnelData();
    const cp = pickCopy();
    const st = s.positioning.statement;
    const segs = s.segments.selected.map(App.segById).filter(Boolean);

    return `# ${s.brand.name} 上市决策备忘

> ${ind.name} · ${s.brand.product} · ${new Date().toLocaleDateString('zh-CN')} · 内部推演稿

## 一、市场判断

- 品类规模 ${ind.size} 亿元，年复合增速 ${ind.cagr}%，格局 ${ind.competitorsShare.slice(0, 3).reduce((a, c) => a + c.share, 0)}% CR3。
${ind.signals.slice(0, 3).map(sg => `- [${sg.type === 'o' ? '机会' : sg.type === 'r' ? '风险' : '观察'}] ${sg.title}（置信度 ${sg.conf}%）→ ${sg.act}`).join('\n')}

## 二、目标市场

${segs.map(x => `- ${x.name}：规模 ${x.size} 亿元，增速 ${x.growth}%，毛利 ${x.margin}%，竞争 ${x.comp}/5，匹配度 ${x.fit}`).join('\n')}

结论：主攻 **${top ? top.name : '待定'}**（综合得分 ${top ? top.total : '—'}）。

## 三、市场定位

> 对于${segs[0] ? segs[0].name : s.brand.audience}，他们需要${st.benefit}；${s.brand.name} 是一款${st.frame}，能${st.benefit}。不同于${(s.brand.competitors || [])[0] || '同类产品'}，我们${st.diff}。

## 四、内容表达

${cp ? cp.text : '（尚未生成文案）'}

## 五、单位经济学

- 售价 ¥${s.supply.price}，单件成本 ¥${f.cost.toFixed(1)}，毛利率 ${pct((s.supply.price - f.cost) / s.supply.price * 100, 1)}，客单价 ¥${f.aov}
- 累计交期 ${s.supply.nodes.reduce((a, n) => a + Number(n.lead), 0)} 天，风险指数 ${(s.supply.nodes.reduce((a, n) => a + n.risk, 0) / s.supply.nodes.length).toFixed(1)}/5

## 六、增长预算

- 预算 ¥${money(s.budget)}，预估成交额 ¥${money(f.revenue)}，综合 ROAS ${f.roas.toFixed(2)}
- CAC ¥${f.cac.toFixed(1)}，成交 ${f.total} 单（含复购 ${f.reps} 单）
- 渠道分配：${DATA.BUDGET_CHANNELS.map(c => `${c.name} ${s.strategy.budget[c.key]}%`).join(' · ')}

## 七、90 天计划

${DATA.PLAN.map(p => `### ${p.phase}（${p.weeks}）\n${p.tasks.map(t => `- ${t.t}：${t.d}`).join('\n')}`).join('\n\n')}

${s.report.note ? `## 决策备注\n\n${s.report.note}\n` : ''}
---
场域 FIELDWORK · 所有指标为可编辑推演值，不构成市场预测。
`;
  }

  function render() {
    const s = Store.state;
    const ind = App.industry();
    const scored = App.scoreSegments();
    const top = scored[0];
    const f = funnelData();
    const cp = pickCopy();
    const st = s.positioning.statement;
    const segs = s.segments.selected.map(App.segById).filter(Boolean);
    const prog = App.computeProgress();
    const date = new Date();
    const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

    const missing = [];
    if (!segs.length) missing.push('未选择目标细分');
    if (!(s.copy.favorites || []).length) missing.push('未收藏定稿文案');
    if (!s.positioning.touched) missing.push('定位尚未调整');

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">08 / THE MEMO</span>
        <h2>决策报告</h2>
        <p class="sec-sub">把前面七步压成一页纸：判断、取舍、定位、表达、成本、预算、计划。可直接打印为 PDF 带进会议室。</p>
      </div>
      <span class="sec-head__en">ONE PAGE · PRINT READY</span>
    </div>

    <div class="bar no-print reveal" style="margin-bottom:var(--s4)">
      <span class="mono xs dim">完成度 ${prog.pct}%</span>
      ${missing.length ? `<span class="tag tag--warn">${missing.join(' · ')}</span>` : `<span class="tag tag--ok">材料齐全</span>`}
      <span class="spacer"></span>
      <button class="btn btn--sm" type="button" id="btn-md">导出 Markdown</button>
      <button class="btn btn--sm" type="button" id="btn-json">导出数据 JSON</button>
      <button class="btn btn--primary btn--sm" type="button" id="btn-print">打印 / 存为 PDF</button>
    </div>

    <article class="memo reveal" id="memo">
      <div class="memo__head">
        <div>
          <div class="mono" style="font-size:9px;letter-spacing:.22em;color:#6B6459;margin-bottom:10px">FIELDWORK / STRATEGY MEMO</div>
          <h2 class="memo__title">${esc(s.brand.name)}<br>上市决策备忘</h2>
        </div>
        <div class="memo__meta">
          ${esc(ind.name)} · ${esc(s.brand.product)}<br>
          ${dateStr} · 内部推演稿<br>
          版本 1.0 / 本地生成
        </div>
      </div>

      <p class="memo__lead">
        本备忘基于「${esc(s.brand.name)}」当前的产品与预算参数推演：${esc(ind.name)}赛道规模 ${ind.size} 亿元、增速 ${ind.cagr}%；
        我们建议把资源集中到 <b>${top ? esc(top.name) : '待定细分'}</b>，用「${esc(st.benefit)}」建立可辨识的位置，
        并以 ${money(s.budget)} 的季度预算换取约 ${money(f.revenue)} 的成交额。以下为推导过程与关键假设。
      </p>

      <div class="memo__grid">
        <div class="memo__cell"><dt>目标市场</dt><dd>${top ? esc(top.name) : '待定'}　<span class="num-hl">${top ? top.total : '—'} 分</span></dd></div>
        <div class="memo__cell"><dt>定位坐标</dt><dd>${esc(DATA.AXES.find(a => a.key === s.positioning.axes).xLabel)} ${Math.round(s.positioning.own.x)} / ${esc(DATA.AXES.find(a => a.key === s.positioning.axes).yLabel)} ${Math.round(s.positioning.own.y)}</dd></div>
        <div class="memo__cell"><dt>单件毛利</dt><dd>¥${(s.supply.price - f.cost).toFixed(2)}　<span class="num-hl">毛利率 ${pct((s.supply.price - f.cost) / s.supply.price * 100, 0)}</span></dd></div>
        <div class="memo__cell"><dt>增长路径</dt><dd>${esc(DATA.ANSOFF[s.strategy.ansoff].name)} · 风险${esc(DATA.ANSOFF[s.strategy.ansoff].risk)}</dd></div>
      </div>

      <h3>01　市场判断</h3>
      <ul class="bullets">
        <li>品类规模 ${ind.size} 亿元，年复合增速 ${ind.cagr}%，CR3 为 ${ind.competitorsShare.slice(0, 3).reduce((a, c) => a + c.share, 0)}%，${ind.competitorsShare.slice(0, 3).reduce((a, c) => a + c.share, 0) > 60 ? '格局集中，需以差异点切入而非正面比价' : '格局仍分散，存在结构性空位'}。</li>
        ${ind.signals.slice(0, 2).map(sg => `<li><b>${esc(sg.title)}</b>（置信度 ${sg.conf}%）——${esc(sg.desc)} 对应动作：${esc(sg.act)}。</li>`).join('')}
      </ul>

      <h3>02　目标市场与取舍</h3>
      <ul class="bullets">
        ${segs.map(x => `<li><b>${esc(x.name)}</b>：规模 ${x.size} 亿元、增速 ${x.growth}%、毛利 ${x.margin}%、竞争 ${x.comp}/5、匹配度 ${x.fit}。${esc(x.motive)}。</li>`).join('') || '<li>尚未选择细分。</li>'}
        <li>四维加权（规模 / 增速 / 竞争 / 匹配）后，建议主攻 <b>${top ? esc(top.name) : '待定'}</b>${scored[1] ? `，次攻 ${esc(scored[1].name)}` : ''}；其余细分本阶段不投入。</li>
      </ul>

      <h3>03　市场定位</h3>
      <p style="font-size:14.5px">对于${segs[0] ? esc(segs[0].name) : esc(s.brand.audience)}，他们需要${esc(st.benefit)}；<b>${esc(s.brand.name)}</b> 是一款${esc(st.frame)}，能${esc(st.benefit)}。不同于${esc((s.brand.competitors || [])[0] || '同类产品')}，我们${esc(st.diff)}。</p>
      <ul class="bullets">
        ${(s.brand.points || []).slice(0, 3).map((p, i) => `<li><b>${esc(p)}</b>　${esc(['这是对用户的承诺，需在包装与详情页被重复验证。', '与竞品的差别在于标准，而不是形容词。', '支撑点必须可被第三方验证，否则只是口号。'][i])}</li>`).join('')}
      </ul>

      <h3>04　内容表达</h3>
      ${cp ? `<p style="white-space:pre-wrap;font-size:13px;background:rgba(20,17,13,.04);padding:16px;border-left:2px solid #B95F3E">${esc(cp.text)}</p>
        <p style="font-family:var(--font-mono);font-size:9.5px;letter-spacing:.1em;color:#6B6459;margin-top:8px">框架 ${esc(cp.fwName || '')} · 渠道 ${esc((DATA.CHANNELS.find(c => c.key === Store.state.copy.channel) || {}).name || '')}</p>`
        : '<p>尚未生成定稿文案，建议先在文案工坊产出 3 版并收藏其中之一。</p>'}

      <h3>05　单位经济学</h3>
      <ul class="bullets">
        <li>售价 ¥${s.supply.price}，单件成本 ¥${f.cost.toFixed(1)}，毛利率 ${pct((s.supply.price - f.cost) / s.supply.price * 100, 1)}；累计交期 ${s.supply.nodes.reduce((a, n) => a + Number(n.lead), 0)} 天。</li>
        <li>主要风险环节：${esc(s.supply.nodes.slice().sort((a, b) => b.risk - a.risk)[0].name)}（风险 ${s.supply.nodes.slice().sort((a, b) => b.risk - a.risk)[0].risk}/5），需在放量前锁定备选供应。</li>
      </ul>

      <h3>06　增长预算与预期</h3>
      <ul class="bullets">
        <li>季度预算 ¥${money(s.budget)}；预估成交额 ¥${money(f.revenue)}，综合 ROAS ${f.roas.toFixed(2)}，CAC ¥${f.cac.toFixed(1)}。</li>
        <li>渠道分配：${DATA.BUDGET_CHANNELS.map(c => `${c.name} ${s.strategy.budget[c.key]}%`).join(' · ')}。</li>
        <li>漏斗：曝光 ${money(Store.state.strategy.funnel.imp)} → 访问 ${money(f.visits)} → 加购 ${money(f.adds)} → 成交 ${money(f.orders)} → 复购 ${money(f.reps)}。</li>
      </ul>

      <h3>07　90 天计划</h3>
      <ul class="bullets">
        ${DATA.PLAN.map(p => `<li><b>${esc(p.phase)}（${p.weeks}）</b>　${esc(p.tasks[0].t)}；验收：${esc(p.tasks[0].d)}。</li>`).join('')}
      </ul>

      ${s.report.note ? `<h3>08　决策备注</h3><p style="white-space:pre-wrap">${esc(s.report.note)}</p>` : ''}

      <div class="memo__foot">
        <span>场域 FIELDWORK · 营销作战台</span>
        <span>指标为可编辑推演值，不构成市场预测</span>
      </div>
    </article>

    <section class="panel corner no-print reveal" style="margin-top:var(--s4)">
      <div class="panel__head"><span class="panel__title">决策备注</span><span class="panel__note">会写进报告</span></div>
      <textarea class="textarea" id="note" placeholder="例如：本次不跟价格战，若 4 周内 CAC 高于 45 元则暂停信息流，把预算转入私域。">${esc(s.report.note)}</textarea>
      <p class="xs dim mono" style="margin-top:8px">这段会出现在报告第 08 节，也会随 Markdown 一起导出。</p>
    </section>`;
  }

  function mount(root) {
    const s = Store.state;
    root.querySelector('#btn-print').addEventListener('click', () => App.confirmExport(() => window.print()));
    root.querySelector('#btn-md').addEventListener('click', () => {
      App.confirmExport(() => UI.download(`${s.brand.name}-决策备忘.md`, md(), 'text/markdown;charset=utf-8'));
    });
    root.querySelector('#btn-json').addEventListener('click', () => {
      UI.download(`${s.brand.name}-项目数据.json`, JSON.stringify(s, null, 2), 'application/json');
    });
    root.querySelector('#note').addEventListener('input', e => {
      s.report.note = e.target.value;
      Store.save();
    });
  }

  global.Views.report = { id: 'report', render, mount };
})(window);
