/* ==========================================================================
   view-overview.js — 00 总览
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, money, pct, clamp } = UI;

  /* 状态图标：就绪绿 / 待生成灰 / 待定位黄 */
  const ST_ICON = {
    ok: '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 6.4l2.7 2.7L10 3.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wait: '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.7 3.6h.7v2.7l1.8 1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    warn: '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1.7l4.7 8.3H1.3z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 5.1v2.2M6 8.8v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/></svg>'
  };
  const ST_TITLE = { ok: '已就绪', wait: '待生成', warn: '待处理' };

  /* 权重归一：改一个，其余按比例补足 100 */
  function normalizeWeights(weights, changedKey, changedVal) {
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

  const FACTORS = [
    { k: 'size', name: '市场规模', hint: '候选内最大规模 = 100 分' },
    { k: 'growth', name: '增长潜力', hint: '候选内最高增速 = 100 分' },
    { k: 'comp', name: '竞争强度', hint: '反向计分：越拥挤得分越低' },
    { k: 'fit', name: '战略匹配', hint: '与现有产品 / 渠道的契合度' }
  ];

  function factorVals(t) {
    return { size: Math.round(t.nSize), growth: Math.round(t.nGrowth), comp: Math.round(t.nComp), fit: t.fit };
  }
  function factorRaws(t) {
    return { size: `规模 ${t.size} 亿元`, growth: `增速 ${t.growth}%`, comp: `竞争 ${t.comp}/5 · 反向`, fit: `匹配度 ${t.fit}` };
  }
  function factorRows(t, w) {
    const vals = factorVals(t);
    const raws = factorRaws(t);
    return FACTORS.map(f => `
      <div class="srow" data-f="${f.k}" title="${f.hint}">
        <span class="srow__name">${f.name}<em class="srow__raw">${raws[f.k]}</em></span>
        <span class="srow__bar"><i style="--v:${clamp(vals[f.k], 0, 100)}%"></i></span>
        <span class="srow__val">${vals[f.k]}</span>
        <span class="srow__w">
          <input type="range" data-w="${f.k}" min="0" max="60" step="5" value="${w[f.k]}" aria-label="${f.name}权重">
          <output>${w[f.k]}%</output>
        </span>
      </div>`).join('');
  }

  function stepStatus(id, ctx) {
    const s = Store.state;
    switch (id) {
      case 'copy': return (s.copy.favorites || []).length ? `${s.copy.favorites.length} 条已收藏` : '待生成';
      case 'pulse': return '5 条信号已就绪';
      case 'segment': return `${s.segments.selected.length} 个细分已勾选`;
      case 'target': return ctx.top ? `建议 ${ctx.top.name}` : '待选择';
      case 'position': return s.positioning.touched ? '坐标已锁定' : '待定位';
      case 'supply': return `单件成本 ¥${ctx.cost.toFixed(1)}`;
      case 'strategy': return DATA.ANSOFF[s.strategy.ansoff].name;
      case 'report': return '可导出 PDF';
      default: return '';
    }
  }

  const TIP = {
    size: '该品类年度可服务市场规模，为可编辑的推演基准值，用于估算细分天花板。',
    cagr: '品类未来 3 年年复合增速（推演基准值），作为与 GDP 增速（约 5%）的对照。',
    seg: '已进入打分模型的细分数 / 该行业全部候选细分。',
    margin: '单件毛利 = 售价 − 单件成本；毛利率 = 毛利 ÷ 售价。',
    index: '搜索指数以基期 = 100 的相对热度表示，全部为模拟推演数据，仅用于演示趋势形态。',
    comp: '5 分制：数值越高代表竞争越拥挤；打分时反向计分（竞争 4 → 该项仅得 25 分）。'
  };

  function render() {
    const s = Store.state;
    const ind = App.industry();
    const scored = App.scoreSegments();
    const top = scored[0];
    const cost = s.supply.nodes.reduce((a, n) => a + Number(n.cost || 0), 0);
    const lead = s.supply.nodes.reduce((a, n) => a + Number(n.lead || 0), 0);
    const margin = s.supply.price > 0 ? ((s.supply.price - cost) / s.supply.price) * 100 : 0;
    const ctx = { top, cost };
    const prog = App.computeProgress();
    // 行业下拉：按 key 与名称双重去重，防止脏数据导致重复选项
    const indList = Object.values(DATA.INDUSTRIES)
      .filter((i, idx, arr) => arr.findIndex(x => x.key === i.key || x.name === i.name) === idx);

    // ⑫ CTA 主次：未看市场动向时优先引导「先看市场动向」
    const pulseFirst = !prog.flags.pulse;

    // ⑬ 项目速览：核心机会 / 核心风险 / 推荐人群 / 当前卡点
    const opp = ind.signals.filter(x => x.type === 'o').sort((a, b) => b.conf - a.conf)[0] || ind.signals[0];
    const risk = ind.signals.filter(x => x.type === 'r').sort((a, b) => b.conf - a.conf)[0];
    const STEP_NAMES = { copy: '文案工坊', pulse: '市场动向', segment: '市场细分', target: '目标市场', position: '市场定位', supply: '供应链', strategy: '市场战略' };
    const missSteps = Object.keys(STEP_NAMES).filter(k => !prog.flags[k]);

    const steps = App.NAV.slice(1).map(n => {
      const done = prog.flags[n.id];
      const state = done ? 'ok' : ((n.id === 'position' || (n.id === 'target' && !ctx.top)) ? 'warn' : 'wait');
      const isCur = n.id === (location.hash || '#overview').replace('#', '');
      return `<li class="step ${done ? 'is-done' : ''} ${isCur ? 'is-current' : ''}">
        <span class="step__no">${n.no}</span>
        <a class="step__name" href="#${n.id}">${n.name}<em>${n.en}</em></a>
        <span class="step__status"><i class="st st--${state}" title="${ST_TITLE[state]}">${ST_ICON[state]}</i><span class="step__val">${esc(stepStatus(n.id, ctx))}</span></span>
      </li>`;
    }).join('');

    return `
    <section class="hero">
      <div class="hero__top">
        <span class="hero__eyebrow">Marketing Ops Room · 营销作战台</span>
        <span class="hero__edition">${new Date().getFullYear()} / 演示口径 v1.0</span>
      </div>

      <h1 class="hero__title">
        <span class="line"><span>不做提案，</span></span>
        <span class="line"><span>直接<em>推演</em>。</span></span>
      </h1>

      <div class="hero__grid">
        <div>
          <p class="hero__lead">
            输入一个品牌，<strong>六步推演</strong>出可用的文案、市场细分、目标市场、定位坐标、
            供应链成本与增长预算。所有数字都能改，所有结论都能被推翻——
            这正是它比一份 PPT 更有用的地方。
          </p>
          <div class="hero__cta">
            <a class="btn ${pulseFirst ? '' : 'btn--primary'}" href="#copy">
              开始写第一条文案
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </a>
            <a class="btn ${pulseFirst ? 'btn--primary' : ''}" href="#pulse">先看市场动向</a>
          </div>
        </div>
        <dl class="hero__meta">
          <div><dt>Brand</dt><dd>${esc(s.brand.name)} / ${esc(s.brand.latin)}</dd></div>
          <div><dt>Category</dt><dd>${esc(ind.name)} · ${esc(s.brand.product)}</dd></div>
          <div><dt>Budget</dt><dd>¥ ${money(s.budget)}</dd></div>
          <div><dt>Lead Time</dt><dd>${lead} 天</dd></div>
          <div><dt>Progress</dt><dd>${prog.pct}%</dd></div>
        </dl>
      </div>
    </section>

    <section class="snapshot reveal" aria-label="项目速览" style="margin-top: var(--s5)">
      <div class="snap snap--opp">
        <span class="snap__label">核心机会</span>
        <strong>${esc(opp.title)}</strong>
        <p>${esc(opp.desc)}</p>
        <span class="snap__meta mono">置信度 ${opp.conf}%</span>
      </div>
      <div class="snap snap--risk">
        <span class="snap__label">核心风险</span>
        <strong>${esc(risk ? risk.title : '暂无高风险信号')}</strong>
        <p>${esc(risk ? risk.desc : '当前信号集中在中低风险区间。')}</p>
        ${risk ? `<span class="snap__meta mono">置信度 ${risk.conf}%</span>` : ''}
      </div>
      <div class="snap snap--seg">
        <span class="snap__label">推荐人群</span>
        <strong>${top ? esc(top.name) : '待勾选细分'}</strong>
        <p>${top ? `综合得分 ${top.total} · 规模 ${top.size} 亿元 · 增速 ${top.growth}%` : '前往市场细分勾选候选人群。'}</p>
        ${top ? `<span class="snap__meta mono">竞争 ${top.comp}/5 · 匹配 ${top.fit}</span>` : ''}
      </div>
      <div class="snap snap--block">
        <span class="snap__label">当前卡点</span>
        <strong>${missSteps.length ? `${STEP_NAMES[missSteps[0]]} 未完成` : '无卡点'}</strong>
        <p>${missSteps.length > 1 ? `另有 ${missSteps.length - 1} 个模块待补全，完成后可导出完整报告。` : missSteps.length ? '完成该模块后即可推进下一步。' : '八步推演已齐，可导出决策报告。'}</p>
        <a class="snap__meta mono" href="#${missSteps.length ? missSteps[0] : 'report'}">去处理 →</a>
      </div>
    </section>

    <section style="margin-top: var(--s7)">
      <div class="kpi-row reveal">
        <div class="kpi">
          <div class="kpi__label">品类市场规模<span class="tip" tabindex="0" role="note" data-tip="${TIP.size}">i</span></div>
          <div class="kpi__val" data-count="${ind.size}" data-dec="0">0<small>亿元</small></div>
          <div class="kpi__foot">${esc(ind.name)} · 可服务市场</div>
        </div>
        <div class="kpi">
          <div class="kpi__label">年复合增速<span class="tip" tabindex="0" role="note" data-tip="${TIP.cagr}">i</span></div>
          <div class="kpi__val" data-count="${ind.cagr}" data-dec="1">0<small>%</small></div>
          <div class="kpi__foot"><b>↑</b> 高于 GDP 增速约 ${(ind.cagr - 5).toFixed(1)} 个点</div>
        </div>
        <div class="kpi">
          <div class="kpi__label">已勾选细分<span class="tip" tabindex="0" role="note" data-tip="${TIP.seg}">i</span></div>
          <div class="kpi__val">${s.segments.selected.length}<small>/ ${ind.segments.length}</small></div>
          <div class="kpi__foot">${top ? '当前最优：' + esc(top.name) : '尚未勾选'}</div>
        </div>
        <div class="kpi">
          <div class="kpi__label">单件毛利<span class="tip" tabindex="0" role="note" data-tip="${TIP.margin}">i</span></div>
          <div class="kpi__val">¥${(s.supply.price - cost).toFixed(2)}<small class="kpi__rate">毛利率 ${pct(margin, 0)}</small></div>
          <div class="kpi__foot">售价 ¥${s.supply.price} · 成本 ¥${cost.toFixed(1)}</div>
        </div>
      </div>
    </section>

    <section class="overview-grid reveal" style="margin-top: var(--s5)">
      <div class="panel corner">
        <div class="panel__head">
          <span class="panel__title">作战流程 / Workflow</span>
          <span class="panel__note">${prog.pct}% COMPLETE</span>
        </div>
        <ol class="steps">${steps}</ol>
        <div class="bar" style="margin-top: var(--s4)">
          <span class="xs dim mono">快捷键 G + 数字 跳转模块</span>
          <span class="spacer"></span>
          <a class="btn btn--sm" href="#report">直接生成报告</a>
        </div>
      </div>

      <div class="panel corner" id="brand-panel">
        <div class="panel__head">
          <span class="panel__title">项目参数 / Brand Brief</span>
          <span class="panel__note">LOCAL</span>
        </div>
        <form id="brand-form" class="brandform" novalidate>
          <div class="field">
            <label for="f-name">品牌名</label>
            <input class="input" id="f-name" name="name" value="${esc(s.brand.name)}" maxlength="20" required>
          </div>
          <div class="field">
            <label for="f-industry">行业赛道</label>
            <select class="select" id="f-industry" name="industry">
              ${indList.map(i => `<option value="${i.key}" ${i.key === s.industry ? 'selected' : ''}>${i.name}</option>`).join('')}
            </select>
          </div>
          <div class="field span2">
            <label for="f-product">产品 / 服务</label>
            <input class="input" id="f-product" name="product" value="${esc(s.brand.product)}" maxlength="30">
          </div>
          <div class="field span2">
            <label for="f-promise">一句话主张</label>
            <input class="input" id="f-promise" name="promise" value="${esc(s.brand.promise)}" maxlength="40">
          </div>
          <div class="field span2">
            <label for="f-points">核心卖点（用逗号或顿号分隔，建议 3 个）</label>
            <input class="input" id="f-points" name="points" value="${esc((s.brand.points || []).join('、'))}">
          </div>
          <div class="field span2">
            <label for="f-pains">用户痛点（同上）</label>
            <input class="input" id="f-pains" name="pains" value="${esc((s.brand.pains || []).join('、'))}">
          </div>
          <div class="field span2">
            <label for="f-audience">目标人群</label>
            <input class="input" id="f-audience" name="audience" value="${esc(s.brand.audience)}">
          </div>
          <div class="field">
            <label for="f-price">客单价（元）</label>
            <input class="input input--num" id="f-price" name="price" type="number" min="0" step="0.1" value="${s.supply.price}">
          </div>
          <div class="field">
            <label for="f-budget">季度预算（元）</label>
            <input class="input input--num" id="f-budget" name="budget" type="number" min="0" step="10000" value="${s.budget}">
          </div>
          <div class="span2 bar" style="padding-top: 4px">
            <button class="btn btn--primary" type="submit">应用参数</button>
            <button class="btn" type="button" id="btn-sample">载入示例</button>
            <span class="spacer"></span>
            <span class="xs dim mono">自动保存至本机</span>
          </div>
        </form>
      </div>
    </section>

    <section class="grid g-side reveal" style="margin-top: var(--s5)">
      <div class="panel corner">
        <div class="panel__head">
          <span class="panel__title">品类搜索热度 / 12 个月</span>
          <span class="panel__note">INDEX 100 = 基期<span class="tip" tabindex="0" role="note" data-tip="${TIP.index}">i</span></span>
        </div>
        <div class="chart chart-tall">
          ${Charts.line({
            labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
            series: [{ data: ind.search, color: Charts.COLORS.accent }],
            height: 280,
            aria: ind.name + '品类搜索热度趋势'
          })}
        </div>
        <div class="chart-legend"><span><i style="background:#E97845"></i>搜索指数</span><span class="disclaimer"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 1.8l6.4 11.7H1.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.2v3.4M8 11.4v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>全部为模拟推演演示数据，不可直接作为真实商业依据</span></div>
      </div>

      <div class="panel corner">
        <div class="panel__head">
          <span class="panel__title">今日信号 / Signals</span>
          <a class="panel__note" href="#pulse">全部 →</a>
        </div>
        ${ind.signals.slice(0, 4).map(sg => `
          <div class="signal">
            <span class="signal__type ${sg.type}">${sg.type === 'o' ? '机会' : sg.type === 'r' ? '风险' : '观察'}</span>
            <div class="signal__body"><strong>${esc(sg.title)}</strong><p>${esc(sg.desc)}</p></div>
            <span class="signal__conf">${sg.conf}%</span>
          </div>`).join('')}
      </div>
    </section>

    ${top ? `
    <section class="reveal" style="margin-top: var(--s5)">
      <div class="reco">
        <h4>系统建议 / 下一步</h4>
        <p>按当前权重，<b id="reco-name">${esc(top.name)}</b> 综合得分
          <button type="button" class="score-btn" id="score-toggle" aria-expanded="false" title="点击展开打分来源">
            <span class="num" id="reco-score">${top.total}</span><span class="score-btn__i" aria-hidden="true">▾</span>
          </button>，是现阶段最值得投入的细分。
          规模 ${top.size} 亿元、增速 ${top.growth}%、竞争强度 ${top.comp}/5<span class="tip" tabindex="0" role="note" data-tip="${TIP.comp}">i</span>。</p>
        <p class="small dim">建议先做「${esc(top.tags[0])}」相关的三条内容验证，再决定是否铺渠道。前往 <a href="#target" style="color:var(--accent)">目标市场</a> 调整权重。</p>
        <div class="score-panel" id="score-panel" hidden>
          <div class="score-panel__head">
            <span class="score-panel__title">打分溯源 / ${esc(top.name)}</span>
            <span class="xs dim mono">拖动权重实时重算 · 再点分数收起</span>
          </div>
          <div class="score-factors" id="score-factors">${factorRows(top, s.segments.weights)}</div>
          <div class="score-total">
            <span class="mono xs dim">综合得分</span>
            <span class="num" id="score-total-v">${top.total}</span>
            <span class="xs dim mono">= 规模 / 增速 / 竞争（反向）/ 匹配 四维加权</span>
          </div>
        </div>
      </div>
    </section>` : ''}
    `;
  }

  function mount(root) {
    const s = Store.state;
    const form = root.querySelector('#brand-form');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const nextInd = fd.get('industry');
      const splitList = v => String(v || '').split(/[,，、]/).map(x => x.trim()).filter(Boolean).slice(0, 5);

      if (nextInd !== s.industry) {
        const ind = DATA.INDUSTRIES[nextInd];
        s.industry = nextInd;
        s.brand = UI.clone(ind.demo);
        s.segments.selected = ind.segments.slice(0, 2).map(x => x.id);
        s.segments.touched = false;
        s.supply.price = ind.demo.price || 12;
        s.supply.nodes = App.buildSupply(nextInd, s.supply.price);
        s.supply.touched = false;
        s.strategy.funnel = UI.clone(ind.funnel);
        s.strategy.aov = Math.round(s.supply.price * (ind.aovMult || 1) * 10) / 10;
        // 竞品坐标重置
        const coords = [[73, 88], [56, 62], [41, 49]];
        s.positioning.comp = {};
        s.brand.competitors.forEach((c, i) => { s.positioning.comp[c] = { x: coords[i][0], y: coords[i][1] }; });
        s.positioning.own = { x: 63, y: 78 };
        s.positioning.touched = false;
        s.strategy.touched = false;
        UI.toast('已切换到「' + ind.name + '」，示例品牌已载入');
      } else {
        s.brand.name = String(fd.get('name') || '').trim() || s.brand.name;
        s.brand.product = String(fd.get('product') || '').trim();
        s.brand.promise = String(fd.get('promise') || '').trim();
        s.brand.points = splitList(fd.get('points'));
        s.brand.pains = splitList(fd.get('pains'));
        s.brand.audience = String(fd.get('audience') || '').trim();
        UI.toast('项目参数已更新');
      }
      s.supply.price = Math.max(1, Number(fd.get('price')) || s.supply.price);
      s.budget = Math.max(10000, Number(fd.get('budget')) || s.budget);
      Store.save();
      App.paintChip();
      App.paintProgress();
      App.route();

      // ⑪ 必填业务字段为空：在重渲染后的表单上标黄提醒，不拦截保存
      const warnEmpty = ['name', 'points'].filter(nm => !String(fd.get(nm) || '').trim());
      if (warnEmpty.length) {
        warnEmpty.forEach(nm => {
          const el = document.querySelector('#brand-form [name="' + nm + '"]');
          if (el) el.classList.add('input--warn');
        });
        UI.toast('「品牌名 / 核心卖点」为空，已标黄提醒；为空字段沿用先前值');
      }
    });

    // ⑪ 输入即时校验：数字字段 ≥ 0；必填字段填写后解除标黄
    form.querySelectorAll('.input').forEach(el => {
      el.addEventListener('input', () => {
        if (el.type === 'number') {
          const v = Number(el.value);
          el.classList.toggle('input--warn', el.value !== '' && (isNaN(v) || v < 0));
        } else if ((el.name === 'name' || el.name === 'points') && el.value.trim()) {
          el.classList.remove('input--warn');
        }
      });
      if (el.type === 'number') {
        el.addEventListener('blur', () => {
          const v = Number(el.value);
          if (!isNaN(v) && v < 0) { el.value = 0; el.classList.remove('input--warn'); }
        });
      }
    });

    root.querySelector('#btn-sample').addEventListener('click', () => {
      const ind = DATA.INDUSTRIES[s.industry];
      s.brand = UI.clone(ind.demo);
      s.supply.price = ind.demo.price || s.supply.price;
      s.supply.nodes = App.buildSupply(s.industry, s.supply.price);
      s.supply.touched = false;
      s.strategy.funnel = UI.clone(ind.funnel);
      s.strategy.aov = Math.round(s.supply.price * (ind.aovMult || 1) * 10) / 10;
      Store.save();
      App.paintChip();
      App.route();
      UI.toast('已恢复示例品牌');
    });

    // ⑨ 打分溯源：点击分数展开 / 收起；拖动权重实时重算
    const toggle = root.querySelector('#score-toggle');
    const panel = root.querySelector('#score-panel');
    if (toggle && panel) {
      toggle.addEventListener('click', () => {
        const open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        const caret = toggle.querySelector('.score-btn__i');
        if (caret) caret.textContent = open ? '▴' : '▾';
      });

      panel.addEventListener('input', e => {
        const inp = e.target;
        if (!inp.matches('input[data-w]')) return;
        const k = inp.dataset.w;
        s.segments.weights = normalizeWeights(s.segments.weights, k, Number(inp.value));
        Store.save();

        const t = App.scoreSegments(s.segments.weights)[0];
        if (!t) return;

        // 同步滑杆 / 输出 / 因子得分
        panel.querySelectorAll('input[data-w]').forEach(el => {
          el.value = s.segments.weights[el.dataset.w];
          const out = el.closest('.srow').querySelector('output');
          if (out) out.textContent = s.segments.weights[el.dataset.w] + '%';
        });
        const vals = factorVals(t);
        const raws = factorRaws(t);
        panel.querySelectorAll('.srow').forEach(row => {
          const f = row.dataset.f;
          const vEl = row.querySelector('.srow__val');
          const bEl = row.querySelector('.srow__bar i');
          const rEl = row.querySelector('.srow__raw');
          if (vEl) vEl.textContent = vals[f];
          if (bEl) bEl.style.setProperty('--v', clamp(vals[f], 0, 100) + '%');
          if (rEl) rEl.textContent = raws[f];
        });

        // 同步结论区数字
        const scoreEl = root.querySelector('#reco-score');
        const totalEl = root.querySelector('#score-total-v');
        const nameEl = root.querySelector('#reco-name');
        if (scoreEl) scoreEl.textContent = t.total;
        if (totalEl) totalEl.textContent = t.total;
        if (nameEl) nameEl.textContent = t.name;
        const headTitle = panel.querySelector('.score-panel__title');
        if (headTitle) headTitle.textContent = '打分溯源 / ' + t.name;
      });
    }
  }

  global.Views.overview = { id: 'overview', render, mount };
})(window);
