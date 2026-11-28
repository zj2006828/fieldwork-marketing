/* ==========================================================================
   view-strategy.js — 07 市场战略
   ========================================================================== */
(function (global) {
  'use strict';
  const { esc, money, pct, clamp } = UI;

  function normalizeBudget(b, key, val) {
    const keys = Object.keys(b);
    const others = keys.filter(k => k !== key);
    const rest = 100 - val;
    const otherSum = others.reduce((a, k) => a + b[k], 0) || 1;
    const out = { [key]: val };
    let acc = 0;
    others.forEach((k, i) => {
      if (i === others.length - 1) out[k] = Math.max(0, 100 - val - acc);
      else { out[k] = Math.round(rest * b[k] / otherSum); acc += out[k]; }
    });
    return out;
  }

  function funnelData() {
    const f = Store.state.strategy.funnel;
    const visits = Math.round(f.imp * f.ctr / 100);
    const adds = Math.round(visits * f.addCart / 100);
    const orders = Math.round(adds * f.pay / 100);
    const reps = Math.round(orders * f.rep / 100);
    const total = orders + reps;
    const aov = Store.state.strategy.aov || Store.state.supply.price;
    const revenue = total * aov;
    const budget = Store.state.budget;
    const cost = Store.state.supply.nodes.reduce((a, n) => a + Number(n.cost || 0), 0);
    const price = Store.state.supply.price;
    const marginRate = price ? Math.max(0, 1 - cost / price) : 0;
    return {
      visits, adds, orders, reps, total, revenue, budget,
      aov, marginRate,
      cac: orders ? budget / orders : 0,
      roas: budget ? revenue / budget : 0,
      grossPool: revenue * marginRate,
      net: revenue * marginRate - budget
    };
  }

  function ansoffDetailHTML() {
    const key = Store.state.strategy.ansoff;
    const a = DATA.ANSOFF[key];
    return `<div class="grid g-2" style="gap:var(--s5)">
      <div>
        <div class="bar" style="margin-bottom:10px">
          <span class="tag tag--accent">${esc(a.name)}</span>
          <span class="tag">风险 ${a.risk}</span>
          <span class="tag">${a.horizon}</span>
        </div>
        <p class="small muted" style="line-height:1.8">${esc(a.desc)}</p>
        <p class="xs dim mono" style="margin-top:10px">${esc(a.axis)}</p>
      </div>
      <div>
        <span class="xs dim mono" style="display:block;margin-bottom:8px">建议动作</span>
        <ol class="small" style="display:grid;gap:8px;counter-reset:s">
          ${a.plays.map((p, i) => `<li style="display:flex;gap:9px;color:var(--muted);line-height:1.65">
            <span class="mono xs" style="color:var(--accent)">0${i + 1}</span><span>${esc(p)}</span></li>`).join('')}
        </ol>
      </div>
    </div>`;
  }

  function budgetHTML() {
    const b = Store.state.strategy.budget;
    const total = Store.state.budget;
    return DATA.BUDGET_CHANNELS.map(c => `
      <div class="budgetrow">
        <span class="budgetrow__n">${esc(c.name)}</span>
        <input type="range" min="0" max="60" step="1" value="${b[c.key]}" data-b="${c.key}" aria-label="${esc(c.name)}预算占比">
        <span class="budgetrow__v">${b[c.key]}% · ${money(total * b[c.key] / 100)}</span>
        <span class="budgetrow__r" title="历史 ROAS">×${c.roas}</span>
      </div>`).join('');
  }

  function budgetSummaryHTML() {
    const b = Store.state.strategy.budget;
    const total = Store.state.budget;
    let gmv = 0;
    DATA.BUDGET_CHANNELS.forEach(c => { gmv += total * b[c.key] / 100 * c.roas; });
    const blended = total ? gmv / total : 0;
    return `<div class="grid g-3" style="gap:12px;margin-top:16px">
      <div class="kpi"><div class="kpi__label">预算合计</div><div class="kpi__val" style="font-size:22px">¥${money(total)}</div></div>
      <div class="kpi"><div class="kpi__label">预估 GMV</div><div class="kpi__val" style="font-size:22px">¥${money(gmv)}</div></div>
      <div class="kpi"><div class="kpi__label">综合 ROAS</div><div class="kpi__val" style="font-size:22px;color:${blended >= 3 ? 'var(--ok)' : 'var(--warn)'}">${blended.toFixed(2)}</div></div>
    </div>`;
  }

  function funnelHTML() {
    const f = funnelData();
    return Charts.funnel({
      steps: [
        { name: '曝光', v: f.visits, label: money(Store.state.strategy.funnel.imp) + ' 次曝光', note: `CTR ${Store.state.strategy.funnel.ctr}%` },
        { name: '点击', v: f.visits, label: money(f.visits) + ' 次访问', note: '落地页承接' },
        { name: '加购', v: f.adds, label: money(f.adds) + ' 次加购', note: `${Store.state.strategy.funnel.addCart}% 加购率` },
        { name: '成交', v: f.orders, label: money(f.orders) + ' 单', note: `${Store.state.strategy.funnel.pay}% 支付率` },
        { name: '复购', v: f.reps, label: money(f.reps) + ' 单', note: `${Store.state.strategy.funnel.rep}% 复购率` }
      ],
      aria: '转化漏斗'
    });
  }

  function funnelKPI() {
    const f = funnelData();
    return `<div class="grid g-2" style="gap:12px">
      <div class="kpi"><div class="kpi__label">预估成交额</div><div class="kpi__val" style="font-size:24px">¥${money(f.revenue)}</div><div class="kpi__foot">${money(f.total)} 单 × 客单 ¥${f.aov}</div></div>
      <div class="kpi"><div class="kpi__label">获客成本 CAC</div><div class="kpi__val" style="font-size:24px;color:${f.cac < Store.state.supply.price * 0.6 ? 'var(--ok)' : 'var(--warn)'}">¥${f.cac.toFixed(1)}</div><div class="kpi__foot">预算 / 首单数</div></div>
      <div class="kpi"><div class="kpi__label">毛利池</div><div class="kpi__val" style="font-size:24px">¥${money(f.grossPool)}</div><div class="kpi__foot">含复购订单</div></div>
      <div class="kpi"><div class="kpi__label">投放净结果</div><div class="kpi__val" style="font-size:24px;color:${f.net >= 0 ? 'var(--ok)' : 'var(--bad)'}">${f.net >= 0 ? '+' : '−'}¥${money(Math.abs(f.net))}</div><div class="kpi__foot">毛利池 − 预算</div></div>
    </div>`;
  }

  function render() {
    const s = Store.state;
    const a = DATA.ANSOFF[s.strategy.ansoff];
    const top = App.scoreSegments()[0];
    const f = funnelData();

    const cells = [
      { key: 'penetration', row: '现有产品', col: '现有市场' },
      { key: 'development', row: '现有产品', col: '新市场' },
      { key: 'product', row: '新产品', col: '现有市场' },
      { key: 'diversify', row: '新产品', col: '新市场' }
    ];

    return `
    <div class="sec-head reveal">
      <div>
        <span class="sec-head__no">07 / STRATEGY</span>
        <h2>市场战略</h2>
        <p class="sec-sub">战略是取舍。先选一条增长路径，再把它拆成 4P 动作，最后用预算与漏斗验证「这套打法在钱上是否成立」。</p>
      </div>
      <span class="sec-head__en">ANSOFF · 4P · BUDGET · 90 DAYS</span>
    </div>

    <section class="reveal">
      <div class="panel__head">
        <span class="panel__title">增长路径 / ANSOFF MATRIX</span>
        <span class="panel__note">点选切换</span>
      </div>
      <div class="ansoff" id="ansoff">
        <div class="ansoff__corner"></div>
        <div class="ansoff__axis">现有市场</div>
        <div class="ansoff__axis">新市场</div>
        <div class="ansoff__axis" style="writing-mode:vertical-rl">现有产品</div>
        ${cells.slice(0, 2).map(c => cellHTML(c, s.strategy.ansoff)).join('')}
        <div class="ansoff__axis" style="writing-mode:vertical-rl">新产品</div>
        ${cells.slice(2).map(c => cellHTML(c, s.strategy.ansoff)).join('')}
      </div>
      <div class="panel corner" id="ansoff-detail" style="margin-top:12px">${ansoffDetailHTML()}</div>
    </section>

    <section class="reveal" style="margin-top:var(--s6)">
      <div class="panel__head"><span class="panel__title">4P 战术画布</span><span class="panel__note">基于「${esc(a.name)}」生成</span></div>
      <div class="p4">
        ${[['product', 'Product', '产品'], ['price', 'Price', '价格'], ['place', 'Place', '渠道'], ['promotion', 'Promotion', '推广']].map(([k, en, zh]) => `
          <div class="p4col">
            <h4>${en}</h4>
            <strong>${zh}</strong>
            <ul>${(DATA.P4[k] || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          </div>`).join('')}
      </div>
    </section>

    <section class="grid g-side reveal" style="margin-top:var(--s6);align-items:start">
      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">预算分配 / 占比</span><span class="panel__note">拖动即重算</span></div>
        <div class="budget" id="budget">${budgetHTML()}</div>
        <div id="budget-summary">${budgetSummaryHTML()}</div>
      </div>

      <div class="panel corner">
        <div class="panel__head"><span class="panel__title">转化漏斗</span><span class="panel__note">LIVE</span></div>
        <div class="chart" id="funnel">${funnelHTML()}</div>
        <div class="hr"></div>
        <div id="funnel-kpi">${funnelKPI()}</div>
      </div>
    </section>

    <section class="grid g-3 reveal" style="margin-top:var(--s4)">
      <div class="field">
        <label for="fn-imp">曝光量</label>
        <input class="input input--num" id="fn-imp" type="number" min="1000" step="1000" value="${s.strategy.funnel.imp}">
      </div>
      <div class="field">
        <label for="fn-ctr">点击率 %</label>
        <input class="input input--num" id="fn-ctr" type="number" min="0.1" max="20" step="0.1" value="${s.strategy.funnel.ctr}">
      </div>
      <div class="field">
        <label for="fn-cart">加购率 %</label>
        <input class="input input--num" id="fn-cart" type="number" min="1" max="80" step="1" value="${s.strategy.funnel.addCart}">
      </div>
      <div class="field">
        <label for="fn-pay">支付率 %</label>
        <input class="input input--num" id="fn-pay" type="number" min="1" max="95" step="1" value="${s.strategy.funnel.pay}">
      </div>
      <div class="field">
        <label for="fn-rep">复购率 %</label>
        <input class="input input--num" id="fn-rep" type="number" min="0" max="80" step="1" value="${s.strategy.funnel.rep}">
      </div>
      <div class="field">
        <label for="fn-aov">客单价（元）</label>
        <input class="input input--num" id="fn-aov" type="number" min="1" step="1" value="${s.strategy.aov || s.supply.price}">
      </div>
      <div class="field">
        <label for="fn-budget">预算总额（元）</label>
        <input class="input input--num" id="fn-budget" type="number" min="10000" step="10000" value="${s.budget}">
      </div>
    </section>

    <section class="reveal" style="margin-top:var(--s6)">
      <div class="panel__head">
        <span class="panel__title">90 天作战计划 / ROLLOUT</span>
        <span class="panel__note">主攻：${top ? esc(top.name) : '待定'}</span>
      </div>
      <div class="plan panel corner" style="padding:0 var(--s5)">
        ${DATA.PLAN.map(p => p.tasks.map((t, i) => `
          <div class="planrow">
            <span class="planrow__w">${i === 0 ? p.weeks : ''}</span>
            <span class="planrow__p">${i === 0 ? p.phase : ''}</span>
            <span class="planrow__t">${esc(t.t.replace('1 个主攻细分', (top ? top.name : '主攻细分')))}<small>${esc(t.d)}</small></span>
          </div>`).join('')).join('')}
      </div>
    </section>

    <div class="bar reveal" style="margin-top:var(--s5)">
      <span class="xs dim mono">打法定了，把它整理成一页可交付的决策备忘。</span>
      <span class="spacer"></span>
      <a class="btn btn--sm" href="#report">下一步：生成报告 →</a>
    </div>`;
  }

  function cellHTML(c, active) {
    const a = DATA.ANSOFF[c.key];
    return `<div class="ansoff__cell ${active === c.key ? 'is-on' : ''}" data-a="${c.key}" role="button" tabindex="0">
      <em>${esc(a.en)}</em>
      <h4>${esc(a.name)}</h4>
      <p>${esc(a.desc.split('：')[0])}</p>
    </div>`;
  }

  function mount(root) {
    const s = Store.state;
    const detail = root.querySelector('#ansoff-detail');

    function bindAnsoff() {
      root.querySelectorAll('.ansoff__cell').forEach(cell => {
        const activate = () => {
          s.strategy.ansoff = cell.dataset.a;
          s.strategy.touched = true;
          Store.save();
          root.querySelectorAll('.ansoff__cell').forEach(c => c.classList.toggle('is-on', c === cell));
          detail.innerHTML = ansoffDetailHTML();
          App.paintProgress();
        };
        cell.addEventListener('click', activate);
        cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      });
    }

    function refreshBudget() {
      root.querySelector('#budget').innerHTML = budgetHTML();
      root.querySelector('#budget-summary').innerHTML = budgetSummaryHTML();
      bindBudget();
    }
    function bindBudget() {
      root.querySelectorAll('[data-b]').forEach(inp => {
        inp.addEventListener('input', () => {
          s.strategy.budget = normalizeBudget(s.strategy.budget, inp.dataset.b, Number(inp.value));
          s.strategy.touched = true;
          Store.save();
          refreshBudget();
        });
      });
    }

    function refreshFunnel() {
      root.querySelector('#funnel').innerHTML = funnelHTML();
      root.querySelector('#funnel-kpi').innerHTML = funnelKPI();
    }

    ['fn-imp', 'fn-ctr', 'fn-cart', 'fn-pay', 'fn-rep'].forEach(id => {
      const el = root.querySelector('#' + id);
      el.addEventListener('input', () => {
        const key = { 'fn-imp': 'imp', 'fn-ctr': 'ctr', 'fn-cart': 'addCart', 'fn-pay': 'pay', 'fn-rep': 'rep' }[id];
        const v = parseFloat(el.value);
        if (!isNaN(v)) {
          s.strategy.funnel[key] = v;
          s.strategy.touched = true;
          Store.save();
          refreshFunnel();
        }
      });
    });

    root.querySelector('#fn-aov').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v)) {
        s.strategy.aov = v;
        s.strategy.touched = true;
        Store.save();
        refreshFunnel();
      }
    });

    root.querySelector('#fn-budget').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v)) {
        s.budget = Math.max(10000, v);
        Store.save();
        refreshBudget();
        refreshFunnel();
      }
    });

    bindAnsoff();
    bindBudget();
  }

  global.Views.strategy = { id: 'strategy', render, mount };
})(window);
