'use strict';

const UI = (() => {
  const paths = {
    plus: 'M12 4v16M4 12h16',
    close: 'm6 6 12 12M18 6 6 18',
    check: 'm4.5 12.5 5 5 10-11',
    down: 'm6.5 9.5 5.5 5.4 5.5-5.4',
    right: 'm9 6 6 6-6 6',
    left: 'm15 6-6 6 6 6',
    ledger: 'M5 18V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12m-2-4v4M9 7h6',
    gear: 'm10 2-.6 2.4-2.3 1.3-2.4-.6-2 3.6 1.7 1.8v3l-1.7 1.8 2 3.6 2.4-.6 2.3 1.3L10 22h4l.6-2.4 2.3-1.3 2.4.6 2-3.6-1.7-1.8v-3l1.7-1.8-2-3.6-2.4.6-2.3-1.3L14 2Zm5.4 10a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0',
    shield: 'M12 2.5c3.1 2.1 5.7 2.8 8 3v6.3c0 4.8-3.2 8-8 10-4.8-2-8-5.2-8-10V5.5c2.3-.2 4.9-.9 8-3ZM8.5 12l2.4 2.4 4.8-5',
    lock: 'M7.5 10V7a4.5 4.5 0 1 1 9 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM12 14v3',
    calendar: 'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM8 3v4m8-4v4M3 10h18m-13 5h.2m3.8 0h.2m3.8 0h.2',
    report: 'M14 2.8H6.5c-1.4 0-2.3.9-2.3 2.3v13.8c0 1.4.9 2.3 2.3 2.3h11c1.4 0 2.3-.9 2.3-2.3V8.6ZM14 3v5.6h5.5M8.7 17v-2m3.4 2v-6m3.4 6v-4',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
    upload: 'M12 15V3m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
    dashboard: 'M5 3.5h3.3q1.6 0 1.6 1.6v3.3q0 1.6-1.6 1.6H5q-1.6 0-1.6-1.6V5.1q0-1.6 1.6-1.6Zm10.7 0H19q1.6 0 1.6 1.6v3.3q0 1.6-1.6 1.6h-3.3q-1.6 0-1.6-1.6V5.1q0-1.6 1.6-1.6ZM5 14h3.3q1.6 0 1.6 1.6v3.3q0 1.6-1.6 1.6H5q-1.6 0-1.6-1.6v-3.3Q3.4 14 5 14Zm10.7 0H19q1.6 0 1.6 1.6v3.3q0 1.6-1.6 1.6h-3.3q-1.6 0-1.6-1.6v-3.3q0-1.6 1.6-1.6Z',
    cards: 'M5.7 4.5h12.6m-15 7.4q0-3.4 3.4-3.4h10.6q3.4 0 3.4 3.4v5.3q0 3.4-3.4 3.4H6.7q-3.4 0-3.4-3.4Zm3.9 4.3H11',
    list: 'M6 3h12q2 0 2 2v16l-4-2-4 2-4-2-4 2V5q0-2 2-2Zm2 10 3-3 2 2 3-4',
    edit: 'm15.5 5.5 3 3M4 20l1.1-4.6L16.9 3.6a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.6 18.9 4 20Z',
    eye: 'M2 12q4-7 10-7t10 7q-4 7-10 7T2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    blind: 'M3 3l18 18M9 5.4Q10.5 5 12 5q6 0 10 7-1.1 2-3 3.5M6 6.8Q3.5 9 2 12q4 7 10 7 3 0 5-1.5M10 10a3 3 0 0 0 4 4',
    income: 'M18 6 6 18M6 7v11h11',
    expense: 'M6 18 18 6M7 6h11v11',
    trend: 'M3 17 9 11l4 4 8-9M14 6h7v7',
    alert: 'M12 8.5v5m0 3h.01M10 4l-8 14q-.9 2.6 2 2.6h16q2.9 0 2-2.6L14 4q-2-3.5-4 0Z',
    info: 'M21.4 12a9.4 9.4 0 1 1-18.8 0 9.4 9.4 0 1 1 18.8 0ZM12 11v5m0-9v.2',
    spark: 'M10 3c0 5.9 2.4 8.5 8 9-5.6.5-8 3.1-8 9 0-5.9-2.4-8.5-8-9 5.6-.5 8-3.1 8-9ZM19 2v6m-3-3h6m-3 11v5m-2.5-2.5h5',
    pulse: 'M2 12h5l3-9 4 18 3-9h5',
    donut: 'M10 3a9.1 9.1 0 1 0 11 11H10ZM14 2.7V10h7.3A9.7 9.7 0 0 0 14 2.7Z',
    bars: 'M4 4v16h16M8 8v8m5-6v3m5-7v10',
    refresh: 'M3.5 11a8.5 8.5 0 1 1 2.2 6.8M3.5 4.5V11H10',
    trash: 'M3 6h18M9 6V3h6v3M5.5 6l1 13q0 2 2 2h7q2 0 2-2l1-13M10 10v7m4-7v7',
    swap: 'M3 8h17l-4.5-4.5M21 16H4l4.5 4.5',
    scissors: 'M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM9 18a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8.2 8.3 21 20M8.2 15.7 21 4',
    filter: 'M4 7h16M7 12h10m-7 5h4',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
    wallet: 'M19 7V4q0-2-2-1.5l-12 3Q3 6 3 8v10q0 2 2 2h14q2 0 2-2V9q0-2-2-2H4m17 4h-5a2 2 0 1 0 0 4h5',
    home: 'm2 11 10-8.5L22 11M5 9v12h5v-7h4v7h5V9',
    food: 'M4 3v5q0 3 3 3t3-3V3M7 3v18m12 0V3q-5 2-5 10h5',
    bag: 'M5 8h14l1.5 13h-17ZM8.5 10V6.5a3.5 3.5 0 0 1 7 0V10',
    car: 'M3 18v-7l2-1 2-5h10l2 5 2 1v7ZM5 10h14M6 14h2m8 0h2M5 18v2m14-2v2',
    laptop: 'M5 16V5h14v11M2 16h20l-2 3H4Z',
    game: 'M7 5h10q3 0 4 5l1 7q-.5 4-4 1l-3-3H9l-3 3q-3.5 3-4-1l1-7q1-5 4-5Zm-1 5h4m-2-2v4m7-1h.1M18 9h.1',
    health: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3Zm2 9h8m-4-4v8',
    study: 'm2 8 10-5 10 5-10 5Zm4 2v7q6 4 12 0v-7m4-2v7',
    gift: 'M3 8h18v4H3zm2 4v9h14v-9M12 8v13m0-13Q4 8 6 4t6 4Q20 8 18 4t-6 4Z',
    grid: 'M4 12h.2m7.7 0h.2m7.7 0h.2M3 12a1 1 0 1 1 2 0 1 1 0 1 1-2 0Zm8 0a1 1 0 1 1 2 0 1 1 0 1 1-2 0Zm8 0a1 1 0 1 1 2 0 1 1 0 1 1-2 0Z',
    box: 'M3 7l9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7.5 4.5l9 5',
    megaphone: 'M19 3 8 8H3v7h5l11 5Zm-14 12 2 6h4l-2-6m13-5v3',
    building: 'M2 21h20M5 21V4h9v17m0-13h5v13M8 8h3m-3 4h3m-3 4h3',
    people: 'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 20q0-6 7-6t7 6m0-16q5 3 0 7m2 4q3 1 3 5',
    truck: 'M3 17V5h12v12H9m6-8h4l3 5v3h-2m-4 0h-1m-6 1a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    pen: 'm3 21 4-13 8-3 4 4-3 8Zm0 0 8-8m2-10 8 8',
    chat: 'M5 17q-3-2-3-6a10 8 0 0 1 20 0q0 8-11 8l-6 3Zm2-6h.1m5 0h.1m5 0h.1',
    shop: 'M3 10l2-7h14l2 7q-1 5-6 1-3 3-6 0-5 4-6-1ZM5 13v8h14v-8m-9 8v-6h4v6',
    case: 'M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Zm5 0V3h6v4M2 12q10 4 20 0m-10 1v3',
    receipt: 'M4 3h16v18l-4-2-4 2-4-2-4 2ZM9 7l3 3 3-3m-6 4h6m-3-1v6m-3-2h6',
    cloud: 'M6.5 19H18a4.6 4.6 0 1 0-.5-9.2A6.5 6.5 0 0 0 5 10a4.7 4.7 0 0 0 1.5 9Z',
    wifi: 'M2 8q10-9 20 0M5 12q7-6.5 14 0m-11 4q4-4 8 0m-4 4h.2'
  };

  const icon = (name, size = 20, cls = '') =>
    `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.grid}"/></svg>`;
  const esc = string => String(string ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const decimals = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = cents => (cents % 100 ? decimals : fmt).format(cents / 100);
  const yuan = (cents, sign = false) => (cents < 0 ? '−' : sign && cents ? '+' : '') + '¥' + num(Math.abs(cents));
  const short = cents => {
    const value = Math.abs(cents);
    const prefix = cents < 0 ? '−' : '';
    if (value >= 1e10) return prefix + fmt.format(value / 1e10) + '亿';
    if (value >= 1e8 || (value >= 1e7 && value % 100 !== 0)) return prefix + fmt.format(value / 1e6) + '万';
    return prefix + num(value);
  };
  const brief = cents => (cents < 0 ? '−' : '') + '¥' + short(Math.abs(cents));
  const percent = (ratio, full = false) => {
    if (ratio == null) return '—';
    if (!full && Math.abs(ratio) >= 100) return ratio < 0 ? '≤−1万%' : '≥1万%';
    const rounded = Math.round(Math.abs(ratio) * 1000 + 1e-9) / 10;
    return (ratio < 0 && rounded ? '−' : '') + rounded.toFixed(1) + '%';
  };
  const months = (n, full = false) => Number.isFinite(n)
    ? (!full && n > 9999.9 ? '9999+' : (Math.round(n * 10 + 1e-9) / 10).toFixed(1)) : '∞';
  const extension = n => {
    if (!Number.isFinite(n)) return '移除后无月支出';
    if (n > 0 && n < .005) return '不足 0.01 个月';
    return '+' + (n > 0 && n < .05 ? n.toFixed(2) : months(n)) + ' 个月';
  };
  const tone = n => n < 0 ? 'negative' : n > 0 ? 'positive' : '';
  const isCurrent = data => data.month === Finance.current();
  const balanceLabel = book => book.kind === 'studio' ? '账面备用金' : '现有存款';
  const colors = ['#10b58b', '#608ff4', '#ffb350', '#a38af4', '#fc8176', '#4fbcd5',
    '#6e81bc', '#d482bb', '#8cba51', '#ce875f', '#629a97', '#d9ad23', '#7c76bd', '#b16272', '#687481'];

  function service(sub) {
    const tile = (svg, bg, color = '#fff') => `<span class="service" aria-hidden="true" style="background:${bg};color:${color}">${svg}</span>`;
    const svg = body => `<svg viewBox="0 0 36 36" width="100%" height="100%" aria-hidden="true">${body}</svg>`;
    if (/midjourney/i.test(sub.name)) return tile(svg(
      '<path d="M6 24q5 3 12 2t12-3q-5 6-13 5T6 24Zm9-17q4 8 1 16H6q6-6 9-16Zm3 0q8 7 11 14l-10 2q2-10-1-16Z" fill="none" stroke="#1b2839" stroke-linejoin="round" stroke-width="1.4"/>'
    ), '#f2f5f8');
    if (/notion/i.test(sub.name)) return tile(svg(
      '<path d="m6 7 19-2 5 4v20L11 31l-5-4Z" stroke="#171717" stroke-width="1.6" fill="white" stroke-linejoin="round"/><path d="m6 7 5 4 19-2m-19 2v19" stroke="#171717" stroke-width="1.6" fill="none"/><path d="m14 14 5-.5 6 8.5v-7l-1.5-.5v-1l4-.5v1l-1 .5V26l-2 .5-8-10v9l2 .5v1h-5v-1l1.5-.5V15l-1-.2Z"/>'
    ), '#fff');
    if (/腾讯视频/.test(sub.name)) return tile(svg(
      '<path d="M7 9Q7 2 14 6l16 9q6 3 0 7L14 31q-7 3-7-4Z" fill="#14b2fc"/><path d="M11 11q0-6 5-3l12 7q5 3 0 6l-12 7q-5 3-5-3Z" fill="#5bdd59"/><path d="M15 13q0-3 3-1l8 5q2 1 0 2l-8 5q-3 2-3-1Z" fill="#ffb338"/>'
    ), '#eff9ff');
    if (/阿里云/.test(sub.name)) return tile(svg(
      '<path d="M14 11h-4q-3 0-3 3v8q0 3 3 3h4m8 0h4q3 0 3-3v-8q0-3-3-3h-4m-8 7h8" fill="none" stroke="#fff" stroke-width="2.6"/>'
    ), '#ff741a');
    if (/chatgpt/i.test(sub.name)) return tile(svg(
      '<g fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round">' +
      Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${i * 60} 18 18)" d="M14 20.3v-9.1a6 6 0 0 1 11.5-1"/>`).join('') + '</g>'
    ), '#15a381');
    if (/figma/i.test(sub.name)) return tile(svg(
      '<rect x="10" y="6" width="16" height="8" rx="4" fill="#ff745e"/><rect x="10" y="14" width="15" height="8" rx="4" fill="#a367fb"/><path d="M18 22h-4a4 4 0 1 0 4 4Z" fill="#0acf83"/><circle cx="22" cy="18" r="4" fill="#1abcfe"/>'
    ), '#23252a');
    if (/adobe/i.test(sub.name)) return tile('<strong>A</strong>', '#f3413b');
    if (/icloud/i.test(sub.name)) return tile(icon('cloud', 25), '#e1f4ff', '#218df2');
    if (/宽带/.test(sub.name)) return tile(icon('wifi', 23), '#e7edff', '#476fe8');
    return tile(icon(Finance.categories[sub.category][1], 22), '#e2f7f0', '#008868');
  }

  return { icon, esc, num, yuan, short, brief, percent, months, extension, tone, colors, balanceLabel, service, isCurrent };
})();
