'use strict';

const Charts = (() => {
  const { yuan, brief, esc, percent, colors, short } = UI;
  const angle = a => Math.PI * a / 180;
  const polar = (r, a, center = 100) => [
    +(center + r * Math.sin(angle(a))).toFixed(3),
    +(center - r * Math.cos(angle(a))).toFixed(3)
  ];
  const scoreColor = s => s >= 75 ? '#04ad81' : s >= 50 ? '#efa235' : '#ef6a61';

  function dial(score) {
    const count = 42;
    const ticks = Array.from({ length: count }, (_, i) => {
      const a = -134 + i / (count - 1) * 268;
      const p1 = polar(48, a, 65), p2 = polar(60, a, 65);
      const on = i < Math.round(score / 100 * count);
      return `<path d="M${p1}L${p2}" stroke="${on ? scoreColor(score) : '#e6ebee'}" opacity="${on ? (0.68 + 0.32 * i / count) : 1}"/>`;
    }).join('');
    return `<svg class="score-dial" viewBox="0 0 130 114" aria-hidden="true">
      <g fill="none" stroke-linecap="round" stroke-width="4.1">${ticks}</g>
      <text x="65" y="70" text-anchor="middle" fill="currentColor" font-weight="720" font-size="39" letter-spacing="-1.4">${score}</text>
      <text x="65" y="94" text-anchor="middle" fill="#647386" font-size="15" font-weight="500">体检评分</text>
    </svg>`;
  }

  // 角度和圆角均按弧长限制，让占比很小的扇区仍能正常生成。
  function arc(a, b) {
    const r1 = 66, r2 = 96, span = b - a;
    const round = Math.min(2.6, span * 0.25);
    const delta1 = round / r1 * 57.296, delta2 = round / r2 * 57.296;
    return `M${polar(r2 - round, a)}
      Q${polar(r2, a)} ${polar(r2, a + delta2)}
      A${r2},${r2} 0 ${+(span - delta2 * 2 > 180)} 1 ${polar(r2, b - delta2)}
      Q${polar(r2, b)} ${polar(r2 - round, b)}
      L${polar(r1 + round, b)}
      Q${polar(r1, b)} ${polar(r1, b - delta1)}
      A${r1},${r1} 0 ${+(span - delta1 * 2 > 180)} 0 ${polar(r1, a + delta1)}
      Q${polar(r1, a)} ${polar(r1 + round, a)}Z`;
  }

  function groups(data) {
    const rows = data.breakdown;
    if (rows.length <= 5) return rows;
    const rest = rows.slice(4);
    return [...rows.slice(0, 4), { key: 'more', name: '其余类别', amount: Finance.sum(rest),
      items: rest.flatMap(r => r.items) }];
  }

  function donut(data, selected, hide) {
    const list = groups(data);
    const picked = list.find(r => r.key === selected);
    const display = n => hide ? '••••' : brief(n);
    let start = 0;
    let slices = '';
    if (!list.length) slices = '<circle cx="100" cy="100" r="81" stroke="#e7eef0" stroke-width="30" fill="none"/>';
    const legend = list.map((row, i) => {
      const active = row === picked, ratio = row.amount / data.expense;
      const span = ratio * 360, gap = Math.min(span * 0.1, 1.8);
      const attr = `data-action="category" data-key="${row.key}" aria-pressed="${active}"`;
      const label = esc(row.name + ' ' + (hide ? '' : yuan(row.amount)) + ' ' + percent(ratio));
      const shape = list.length === 1
        ? `<circle cx="100" cy="100" r="81" stroke="${colors[i]}" stroke-width="30" fill="none"/>`
        : `<path fill="${colors[i]}" d="${arc(start + gap / 2, start + span - gap / 2)}"/>`;
      slices += `<g class="slice" role="button" tabindex="0" aria-label="${label}" ${attr}>${shape}</g>`;
      start += span;
      return `<button class="legend-row" ${attr} style="--swatch:${colors[i]}" aria-label="${label}">
        <span class="legend-label"><i></i>${row.name}</span>
        <b>${display(row.amount)}</b><span class="share">${percent(ratio)}</span></button>`;
    }).join('');
    return `<div class="composition ${picked ? 'has-choice' : ''}">
      <div class="ring">
        <svg viewBox="0 0 200 200" aria-label="支出分类环形图">${slices}</svg>
        <div class="ring-center" aria-live="polite">
          <span>${picked?.name || (UI.isCurrent(data) ? '本月支出' : '总支出')}</span>
          <strong id="donut-value" class="${display(picked?.amount ?? data.expense).length > 8 ? 'long' : ''}">${display(picked?.amount ?? data.expense)}</strong>
          ${picked ? `<b>${percent(picked.amount / data.expense)}</b>` : ''}
        </div>
      </div>
      <div class="legend">${legend || '<div class="quiet-empty">本月暂无支出<br><button class="text-link" data-action="add">记下第一笔支出</button></div>'}</div>
    </div>
    ${picked ? `<div class="category-detail" aria-live="polite">
      <div class="section-line"><strong>${picked.name} · ${picked.items.length} 笔</strong>
        <button class="text-link" data-action="category" data-key="${picked.key}">收起${UI.icon('down', 14, 'flip')}</button>
      </div>
      ${picked.items.slice(0, 3).map(row => `<div class="detail-row">
        <span>${esc(row.note || Finance.categories[row.category][0])}</span>
        <small>${row.subscription ? '每月分摊' : Finance.dayLabel(row.date)}</small><b>${display(row.amount)}</b>
      </div>`).join('')}
      ${picked.items.length > 3 ? '<button data-action="costs" class="text-link">全部明细 '+UI.icon('right', 13)+'</button>' : ''}
    </div>` : ''}`;
  }

  const rounded = n => Math.round(n * 10) / 10;
  const barColors = ['#13b38b', '#ffb248', '#fb8275', '#069f7b'];
  function steps(data) {
    const { income, fixed, variable, net } = data;
    return [
      [UI.isCurrent(data) ? '本月收入' : '总收入', 0, income, income],
      ['固定支出', income, income - fixed, -fixed],
      ['变动支出', income - fixed, net, -variable],
      [UI.isCurrent(data) ? '本月净结余' : '净结余', 0, net, net]
    ];
  }

  function axisAmount(cents) {
    if (Math.abs(cents) >= 1e10) return +(cents / 1e10).toFixed(1) + '亿';
    if (Math.abs(cents) >= 1e6) return +(cents / 1e6).toFixed(1) + '万';
    return +(cents / 100).toFixed(2) + '';
  }
  function niceStep(raw) {
    const power = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 4, 5, 8, 10].find(n => n * power >= raw) * power;
  }
  function scale(height, top, bottom, min, max) {
    const factor = (height - top - bottom) / (max - min || 1);
    return val => rounded(height - bottom - (val - min) * factor);
  }

  function waterfall(data, selected, hide, w, h) {
    const bars = steps(data), compact = w < 400 || h < 175;
    const top = compact ? 19 : 25, bottom = compact ? 26 : 37;
    const min = Math.min(0, data.net), max = Math.max(data.income, min ? 0 : 100);
    const unit = niceStep((max - min) / (compact ? 3.5 : 4.5));
    const rangeMax = Math.ceil(max / unit) * unit, rangeMin = Math.floor(min / unit) * unit;
    const axis = !compact && !hide;
    const left = axis ? 45 : 0, part = (w - left) / 4;
    const width = rounded(Math.min(78, part * (compact ? .55 : .54)));
    const y = scale(h, top, bottom, rangeMin, rangeMax);
    const cx = i => rounded(left + part * (i + .5));
    const base = y(0);
    let grid = '', links = '';
    for (let j = Math.round(rangeMin / unit); j <= Math.round(rangeMax / unit); j++) {
      const val = j * unit, pos = y(val);
      grid += `<path d="M${left} ${pos}H${w}" stroke="${j ? '#e6ebef' : '#d6dfe6'}" stroke-dasharray="${j ? '3 4' : 'none'}"/>`;
      if (axis) grid += `<text x="${left - 9}" y="${pos + 4}" text-anchor="end" class="axis">${axisAmount(val)}</text>`;
    }
    const items = bars.map(([label, from, to, value], i) => {
      const high = y(Math.max(from, to)), low = y(Math.min(from, to));
      const x = cx(i), start = rounded(x - width / 2);
      const color = i === 3 && value < 0 ? '#e65954' : barColors[i];
      if (i < 3) links += `<path d="M${x + width / 2 - 2} ${y(to)}H${cx(i + 1) - width / 2 + 2}" stroke="#a7b5c2" stroke-width="1.2" stroke-dasharray="4 3"/>`;
      const active = i === selected;
      const text = hide ? '••••' : short(value);
      const font = Math.min(compact ? 11.7 : 14, (part - 4) / Math.max(1, text.length * .59));
      return `<g class="fall-column" tabindex="0" role="button" data-action="bar" data-index="${i}" aria-pressed="${active}" aria-label="${label} ${hide ? '' : yuan(value)}">
        <rect x="${x - part / 2 + 1}" width="${part - 2}" y="0" height="${h}" fill="transparent"/>
        <rect class="bar-fill" x="${start}" y="${high}" width="${width}" height="${Math.max(2, low - high)}" fill="${color}" rx="${compact ? 4 : 6}"/>
        <text x="${x}" y="${high - (compact ? 6 : 9)}" font-size="${font}" fill="${active ? '#007c61' : '#243043'}" font-weight="650">${text}</text>
        <text x="${x}" y="${h - (compact ? 4 : 6)}" font-size="${Math.min(part / 5, compact ? 11.5 : 13)}" fill="${active ? '#007c61' : '#647185'}">${label}</text>
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" class="fall-chart ${selected != null ? 'has-choice' : ''}" aria-label="收支瀑布图">
      ${grid}${links}
      ${min < 0 ? `<path d="M${left} ${base}H${w}" stroke="#d66a60" stroke-dasharray="4 4" pointer-events="none"/>` : ''}
      <g text-anchor="middle">${items}</g>
    </svg>`;
  }


  function prediction(forecast, index, w, h) {
    const { points, hit, baseline = [] } = forecast;
    const s = w < 410, left = s ? 46 : 55, right = 12;
    const bottom = s ? 24 : 30, top = s ? 14 : 17;
    const max = Math.max(100, ...points, ...baseline), min = Math.min(0, ...points, ...baseline);
    const unit = niceStep((max - min) / (s ? 3.8 : 4.8));
    const ceil = Math.ceil(max / unit), floor = Math.floor(min / unit);
    const x = i => rounded(left + i * (w - left - right) / 12);
    const y = scale(h, top, bottom, floor * unit, ceil * unit);
    const color = hit === -1 ? '#00a47e' : '#e56a54';
    let grid = '';
    for (let j = floor; j <= ceil; j++) {
      const coord = y(j * unit);
      grid += `<path d="M${left} ${coord}H${x(12)}" stroke="${j === 0 ? '#ee8b7d' : '#e3e9ef'}" stroke-dasharray="${j === 0 ? '5 4' : '3 4'}"/>
        <text x="${left - 9}" y="${coord + 3.5}" class="axis" style="${j === 0 ? 'fill:#d45c50' : ''}" text-anchor="end">${axisAmount(j * unit)}</text>`;
    }
    [0, 3, 6, 9, 12].forEach(i => {
      grid += `<text x="${x(i)}" y="${h - 3}" text-anchor="${i === 12 ? 'end' : 'middle'}" class="axis">${i === 0 ? '现在' : i + '个月'}</text>`;
    });
    const path = values => values.map((point, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(point)).join(' ');
    const d = path(points);
    const mark = index ?? 12;
    const cursor = `<path d="M${x(mark)} ${top}V${h - bottom}" stroke="${color}" opacity=".48" stroke-dasharray="3 3"/>
      <circle cx="${x(mark)}" cy="${y(points[mark])}" r="9" fill="${color}" opacity=".15"/>
      <circle cx="${x(mark)}" cy="${y(points[mark])}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/>`;
    let warning = '';
    if (hit > 0 && points[hit - 1] > 0) {
      const where = x(hit - 1 + points[hit - 1] / (points[hit - 1] - points[hit]));
      warning = `<circle cx="${where}" cy="${y(0)}" r="4.5" stroke="white" stroke-width="1.8" fill="#e65954"/>`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" data-left="${left}" data-right="${right}" aria-hidden="true">
      <defs><linearGradient id="area-tint" x2="0" y2="1">
        <stop stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity=".02"/>
      </linearGradient></defs>
      ${grid}
      <path id="prediction-fill" d="${d}V${h - bottom}H${left}Z" fill="url(#area-tint)"/>
      ${baseline.length ? `<path id="baseline-line" d="${path(baseline)}" fill="none" stroke="#8199ac" stroke-width="1.65" stroke-dasharray="4 5" stroke-linecap="round"/>` : ''}
      <path id="prediction-line" stroke="${color}" fill="none" stroke-width="${s ? 2.6 : 3}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>
      ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="${s ? 2.6 : 3.2}" fill="white" stroke="${color}" stroke-width="1.7"/>`).join('')}
      ${cursor}${warning}
    </svg>`;
  }
  // On a discrete change, tween the plotted geometry. Dragging the slider stays synchronous.
  function transitionPlot(previous, plot) {
    if (!previous || !plot.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timing = { duration: 175, easing: 'cubic-bezier(.22,.7,.2,1)' };
    if (CSS.supports('d', 'path("M0 0L1 1")')) {
      for (const key of ['#prediction-line', '#prediction-fill', '#baseline-line']) {
        const path = plot.querySelector(key), old = previous.querySelector(key);
        if (!path || !old) continue;
        const frames = [old, path].map(node => ({ d: 'path("' + node.getAttribute('d') + '")' }));
        path.animate(frames, timing);
      }
    }
    const before = previous.querySelectorAll('circle');
    plot.querySelectorAll('circle').forEach((dot, i) => {
      if (i >= 15 || !before[i]) return;
      const dy = before[i].cy.baseVal.value - dot.cy.baseVal.value;
      dot.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], timing);
    });
  }
  return { dial, donut, groups, steps, waterfall, prediction, transitionPlot, scoreColor };
})();

