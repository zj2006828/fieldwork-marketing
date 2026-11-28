/* ==========================================================================
   charts.js — 轻量 SVG 图表（零依赖）
   每个函数返回 SVG 字符串；颜色从 CSS 变量读取，避免硬编码主题色。
   ========================================================================== */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    line: 'rgba(241,232,217,.12)',
    grid: 'rgba(241,232,217,.06)',
    text: '#A69D8E',
    dim: '#7D7466',
    accent: '#E97845',
    ok: '#8FCB9A',
    warn: '#D9B76A',
    bad: '#D98072',
    cool: '#9AA8B7'
  };

  const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function uid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 8); }

  function smoothPath(pts) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const mx = (p0[0] + p1[0]) / 2;
      d += ` C${mx},${p0[1]} ${mx},${p1[1]} ${p1[0]},${p1[1]}`;
    }
    return d;
  }

  /* ---------- 折线 / 面积 ---------- */
  function line(opts) {
    const W = 760, H = opts.height || 280;
    const pad = { l: 58, r: 24, t: 18, b: 38 };
    const labels = opts.labels || [];
    const series = opts.series || [];
    const all = series.reduce((a, s) => a.concat(s.data), []);
    let min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    const span = (max - min) || 1;
    min = Math.max(0, min - span * 0.25);
    max = max + span * 0.18;

    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const x = i => pad.l + (labels.length <= 1 ? 0 : i * iw / (labels.length - 1));
    const y = v => pad.t + ih - ((v - min) / (max - min)) * ih;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const gy = pad.t + (ih / 4) * i;
      const val = Math.round(max - (max - min) * i / 4);
      grid += `<line x1="${pad.l}" y1="${gy}" x2="${W - pad.r}" y2="${gy}" stroke="${C.grid}"/>`;
      grid += `<text x="${pad.l - 12}" y="${gy + 3.5}" text-anchor="end" class="ct ct--y" data-axis="y">${val}</text>`;
    }

    let xlabels = '';
    labels.forEach((l, i) => {
      // 12 个月时隔一个显示，不额外塞入末月，避免 11 月 / 12 月相挤。
      if (labels.length > 8 && i % 2 !== 0) return;
      xlabels += `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="ct ct--x" data-axis="x">${esc(l)}</text>`;
    });

    let body = '';
    series.forEach((s, si) => {
      const pts = s.data.map((v, i) => [x(i), y(v)]);
      const d = smoothPath(pts);
      const gid = uid('g');
      if (s.fill !== false) {
        body += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${s.color}" stop-opacity=".28"/>
          <stop offset="100%" stop-color="${s.color}" stop-opacity="0"/>
        </linearGradient></defs>`;
        body += `<path d="${d} L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z" fill="url(#${gid})" opacity="0"/>`;
        body += `<path d="${d} L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z" fill="url(#${gid})">
          <animate attributeName="opacity" from="0" to="1" dur=".9s" begin="${si * 0.12}s" fill="freeze"/>
        </path>`;
      }
      body += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
        pathLength="1" ${reduce ? '' : 'stroke-dasharray="1" stroke-dashoffset="1"'}
        ${reduce ? '' : `<animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.1s" begin="${si * 0.12}s" fill="freeze"/>`}/>`;
      const last = pts[pts.length - 1];
      body += `<circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${s.color}"/>`;
      body += `<circle cx="${last[0]}" cy="${last[1]}" r="7" fill="${s.color}" opacity=".18"/>`;
    });

    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || '趋势折线图')}">
      ${grid}${xlabels}${body}
    </svg>`;
  }

  /* ---------- 柱状 ---------- */
  function bars(opts) {
    const W = 760, H = opts.height || 220;
    const pad = { l: 8, r: 8, t: 16, b: 26 };
    const items = opts.items || [];
    const max = Math.max.apply(null, items.map(i => i.v)) || 1;
    const iw = W - pad.l - pad.r;
    const bw = Math.min(56, iw / items.length * 0.56);
    let out = '';
    items.forEach((it, i) => {
      const cx = pad.l + iw / items.length * (i + 0.5);
      const h = (it.v / max) * (H - pad.t - pad.b);
      const yy = H - pad.b - h;
      out += `<rect x="${cx - bw / 2}" y="${H - pad.b}" width="${bw}" height="0" fill="${it.color || C.accent}" opacity="${it.dim ? .45 : .9}" rx="1">
        <animate attributeName="height" from="0" to="${h}" dur=".7s" begin="${i * 0.08}s" fill="freeze" calcMode="spline" keySplines="0.16 1 0.3 1" keyTimes="0;1"/>
        <animate attributeName="y" from="${H - pad.b}" to="${yy}" dur=".7s" begin="${i * 0.08}s" fill="freeze" calcMode="spline" keySplines="0.16 1 0.3 1" keyTimes="0;1"/>
      </rect>`;
      out += `<text x="${cx}" y="${yy - 8}" text-anchor="middle" class="ct ct--v">${esc(it.label != null ? it.label : it.v)}</text>`;
      out += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ct ct--x">${esc(it.name)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || '柱状图')}">${out}</svg>`;
  }

  /* ---------- 环形 ---------- */
  function donut(opts) {
    const size = 240, cx = 120, cy = 120, r = 82, sw = 20;
    const parts = opts.parts || [];
    const total = parts.reduce((a, p) => a + p.v, 0) || 1;
    let acc = 0, out = '';
    parts.forEach((p, i) => {
      const len = (p.v / total) * Math.PI * 2 * r;
      out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${sw}"
        stroke-dasharray="${len} ${Math.PI * 2 * r - len}" stroke-dashoffset="${-acc}"
        transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt" opacity="${i === 0 ? 1 : .88}">
        ${reduce ? '' : `<animate attributeName="stroke-dasharray" from="0 ${Math.PI * 2 * r}" to="${len} ${Math.PI * 2 * r - len}" dur=".85s" begin="${i * 0.1}s" fill="freeze"/>`}
      </circle>`;
      acc += len;
    });
    const center = opts.center || {};
    return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(opts.aria || '占比环形图')}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(241,232,217,.06)" stroke-width="${sw}"/>
      ${out}
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="ct ct--big">${esc(center.v || '')}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="ct ct--x">${esc(center.k || '')}</text>
    </svg>`;
  }

  /* ---------- 气泡矩阵（GE / 感知） ---------- */
  function bubble(opts) {
    const W = 760, H = opts.height || 440;
    const pad = { l: 56, r: 28, t: 28, b: 48 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const px = v => pad.l + (v / 100) * iw;
    const py = v => pad.t + ih - (v / 100) * ih;
    const pts = opts.points || [];

    let s = '';
    // 象限底纹
    if (opts.quadrants) {
      s += `<rect x="${pad.l}" y="${pad.t}" width="${iw / 2}" height="${ih / 2}" fill="rgba(233,120,69,.05)"/>`;
      s += `<rect x="${pad.l + iw / 2}" y="${pad.t}" width="${iw / 2}" height="${ih / 2}" fill="rgba(233,120,69,.02)"/>`;
      const q = [
        [pad.l + 12, pad.t + 20, '主攻 · 加码投入'],
        [pad.l + iw - 12, pad.t + 20, '选择性投入'],
        [pad.l + 12, pad.t + ih - 12, '维持 · 收割'],
        [pad.l + iw - 12, pad.t + ih - 12, '退出 · 不投入']
      ];
      q.forEach(([qx, qy, label], i) => {
        s += `<text x="${qx}" y="${qy}" text-anchor="${i % 2 === 0 ? 'start' : 'end'}" class="ct ct--q">${label}</text>`;
      });
    }
    // 网格
    for (let i = 0; i <= 4; i++) {
      const gx = pad.l + iw / 4 * i, gy = pad.t + ih / 4 * i;
      s += `<line x1="${gx}" y1="${pad.t}" x2="${gx}" y2="${pad.t + ih}" stroke="${C.grid}"/>`;
      s += `<line x1="${pad.l}" y1="${gy}" x2="${pad.l + iw}" y2="${gy}" stroke="${C.grid}"/>`;
    }
    s += `<line x1="${pad.l + iw / 2}" y1="${pad.t}" x2="${pad.l + iw / 2}" y2="${pad.t + ih}" stroke="${C.line}" stroke-dasharray="3 4"/>`;
    s += `<line x1="${pad.l}" y1="${pad.t + ih / 2}" x2="${pad.l + iw}" y2="${pad.t + ih / 2}" stroke="${C.line}" stroke-dasharray="3 4"/>`;
    // 轴
    s += `<line x1="${pad.l}" y1="${pad.t + ih}" x2="${pad.l + iw}" y2="${pad.t + ih}" stroke="${C.line}"/>`;
    s += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + ih}" stroke="${C.line}"/>`;
    s += `<text x="${pad.l + iw}" y="${H - 12}" text-anchor="end" class="ct ct--axis">${esc(opts.xLabel || '')} →</text>`;
    s += `<text x="${pad.l - 34}" y="${pad.t + 4}" text-anchor="middle" transform="rotate(-90 ${pad.l - 34} ${pad.t + 40})" class="ct ct--axis">${esc(opts.yLabel || '')} →</text>`;

    const maxSize = Math.max.apply(null, pts.map(p => p.size || 30)) || 1;
    pts.forEach((p, i) => {
      const r = 11 + (p.size || 30) / maxSize * 26;
      const cxp = px(p.x), cyp = py(p.y);
      const active = p.active;
      // 标签上下交替，避免相邻气泡文字重叠
      const above = i % 2 === 0;
      const ly = above ? cyp - r - 9 : cyp + r + 15;
      s += `<g class="bp">
        <circle cx="${cxp}" cy="${cyp}" r="${r}" fill="${p.color || C.accent}" opacity="${active ? .26 : .13}"
          stroke="${p.color || C.accent}" stroke-width="${active ? 1.6 : 1}" stroke-opacity="${active ? .9 : .4}"/>
        <circle cx="${cxp}" cy="${cyp}" r="3" fill="${p.color || C.accent}"/>
        <text x="${cxp}" y="${ly}" text-anchor="middle" class="ct ct--label ${active ? 'is-on' : ''}">${esc(p.name)}</text>
      </g>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || '气泡矩阵图')}">${s}</svg>`;
  }

  /* ---------- 雷达 ---------- */
  function radar(opts) {
    const W = 340, H = 300, cx = 170, cy = 148, R = 104;
    const dims = opts.dims || [];
    const series = opts.series || [];
    const n = dims.length;
    const ang = i => (Math.PI * 2 * i / n) - Math.PI / 2;
    let s = '';
    for (let ring = 1; ring <= 4; ring++) {
      const rr = R * ring / 4;
      const pts = dims.map((_, i) => [cx + Math.cos(ang(i)) * rr, cy + Math.sin(ang(i)) * rr]);
      s += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${C.grid}"/>`;
    }
    dims.forEach((d, i) => {
      s += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(ang(i)) * R}" y2="${cy + Math.sin(ang(i)) * R}" stroke="${C.grid}"/>`;
      const lx = cx + Math.cos(ang(i)) * (R + 20), ly = cy + Math.sin(ang(i)) * (R + 20);
      s += `<text x="${lx}" y="${ly + 3}" text-anchor="middle" class="ct ct--x">${esc(d)}</text>`;
    });
    series.forEach((se, si) => {
      const pts = se.values.map((v, i) => [cx + Math.cos(ang(i)) * R * v / 100, cy + Math.sin(ang(i)) * R * v / 100]);
      s += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${se.color}" fill-opacity=".14" stroke="${se.color}" stroke-width="1.4">
        ${reduce ? '' : `<animate attributeName="opacity" from="0" to="1" dur=".7s" begin="${si * 0.1}s" fill="freeze"/>`}
      </polygon>`;
      pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="2.4" fill="${se.color}"/>`; });
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || '雷达图')}">${s}</svg>`;
  }

  /* ---------- 漏斗 ---------- */
  function funnel(opts) {
    const steps = opts.steps || [];
    const W = 760, rowH = 54, H = steps.length * rowH + 10;
    const max = steps[0] ? steps[0].v : 1;
    let s = '';
    steps.forEach((st, i) => {
      const w = Math.max(6, (st.v / max) * (W - 200));
      const yy = i * rowH + 6;
      s += `<rect x="150" y="${yy}" width="${W - 190}" height="${rowH - 14}" fill="rgba(241,232,217,.025)" rx="2"/>`;
      s += `<rect x="150" y="${yy}" width="0" height="${rowH - 14}" fill="${st.color || C.accent}" opacity="${1 - i * 0.12}" rx="2">
        <animate attributeName="width" from="0" to="${w}" dur=".7s" begin="${i * 0.07}s" fill="freeze" calcMode="spline" keySplines="0.16 1 0.3 1" keyTimes="0;1"/>
      </rect>`;
      s += `<text x="0" y="${yy + 24}" class="ct ct--label">${esc(st.name)}</text>`;
      s += `<text x="${W - 30}" y="${yy + 16}" text-anchor="end" class="ct ct--v">${esc(st.label)}</text>`;
      s += `<text x="${W - 30}" y="${yy + 32}" text-anchor="end" class="ct ct--x">${esc(st.note || '')}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || '转化漏斗图')}">${s}</svg>`;
  }

  /* ---------- 迷你折线 ---------- */
  function spark(values, color, w, h) {
    w = w || 120; h = h || 32;
    const min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    const pts = values.map((v, i) => [i * w / (values.length - 1), h - 2 - ((v - min) / ((max - min) || 1)) * (h - 4)]);
    return `<svg viewBox="0 0 ${w} ${h}" class="spark" aria-hidden="true">
      <path d="${smoothPath(pts)}" fill="none" stroke="${color || C.accent}" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  }

  global.Charts = { line, bars, donut, bubble, radar, funnel, spark, COLORS: C, esc };
})(window);
