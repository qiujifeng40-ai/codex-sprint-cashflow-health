'use strict';

const Views = (() => {
  const { esc, icon, brief, months, percent, tone, balanceLabel, isCurrent, service } = UI;
  const { categories, annual, monthly, sum, monthLabel, dayLabel, cycles, nextDue } = Finance;
  const tabs = [
    ['dashboard', '仪表盘', 'dashboard'], ['subscriptions', '订阅体检', 'cards'], ['flows', '流水与测算', 'list']
  ];

  function header(book) {
    return `<div class="frame top-line">
      <button class="brand" data-action="home" aria-label="现金流与订阅体检仪，回到仪表盘">
        <img src="assets/mark.svg" width="38" height="38" alt="">
        <span>现金流与订阅体检仪</span>
      </button>
      <button id="book-switch" data-action="books" aria-label="切换账本，当前账本${esc(book.name)}" aria-haspopup="dialog">
        ${icon('ledger', 18, 'book-icon')}<span>${esc(book.name)}</span>${icon('down', 16)}
      </button>
      <button data-action="settings" class="local-status">${icon('shield', 17)}仅本地保存</button>
      <button class="icon-btn mobile-report" data-action="report" aria-label="预览月度财务体检简报">${icon('report', 21)}</button>
      <button class="icon-btn settings-btn" data-action="settings" aria-label="设置与数据备份">${icon('gear', 21)}</button>
    </div>`;
  }

  function navigation(tab) {
    return `<div class="nav-inside">
      ${tabs.map(([key, label, glyph]) => `<button class="tab" data-action="navigate" data-tab="${key}" ${tab === key ? 'aria-current="page"' : ''}>
        ${icon(glyph, 22)}<span>${label}</span>
      </button>`).join('')}
      <button class="primary record" data-action="add" aria-label="记一笔">${icon('plus', 21)}记一笔</button>
    </div>`;
  }

  function heading(data, state) {
    const page = state.tab;
    const title = { dashboard: '现金流仪表盘', subscriptions: '订阅体检', flows: '流水与测算' }[page];
    return `<div class="page-heading">
      <h1>${title}</h1>
      <div class="page-actions">
      ${page === 'subscriptions' ?
        `<button class="primary new-sub" data-action="new-sub">${icon('plus', 18)}新增订阅</button>` :
        `<button class="action month-picker" data-action="months">${icon('calendar', 17)}${monthLabel(data.month)}${icon('down', 14)}</button>
        <button class="action desktop-report" data-action="report">${icon('report', 17)}体检简报</button>`}
      </div>
    </div>`;
  }

  function dashboard(data, state) {
    const { income, expense, net, reserve, saving, fixedRate, score, runway, normal, book } = data;
    const { hide } = state;
    const money = n => hide ? '••••' : brief(n);
    const monthlyLabel = isCurrent(data) ? '本月' : Number(data.month.slice(5)) + '月';
    const status = net > 0 ? '当前状态持续累积' : net === 0 ? '当前收支持平' : '当前可撑 ' + months(normal) + ' 个月';
    const runwayText = expense > 0 ? months(runway) : '—';
    const reserveText = hide ? '••••' : brief(reserve);
    const mainText = money(net);
    return `<div class="dashboard-grid">
      <section class="card overview">
        <div class="overview-core">
          <div class="balance-core">
            <div class="net-title">${monthlyLabel}净结余
              <button data-action="visibility" class="eye" aria-label="${hide ? '显示仪表盘金额' : '隐藏仪表盘金额'}" aria-pressed="${hide}">${icon(hide ? 'blind' : 'eye', 18)}</button>
            </div>
            <div id="net" class="net ${tone(net)} ${mainText.length > 9 ? 'long' : ''}" data-value="${net}">${mainText.replace('¥','<span>¥</span>')}</div>
          </div>
          <button class="gauge" data-action="score" aria-label="体检评分 ${score.total} 分，查看评分依据">
            ${Charts.dial(score.total)}
          </button>
          <div class="totals">
            ${[['income', '收入', income], ['expense', '支出', expense]].map(([key, label, amount]) =>
              `<button class="total-item ${key}" data-action="show-rows" data-type="${key}">
                <span class="total-name"><i>${icon(key, 14)}</i><span class="month-prefix">${monthlyLabel}</span>${label}</span>
                <strong id="${key}" data-value="${amount}">${money(amount)}</strong>
              </button>`).join('')}
          </div>
        </div>
        <button data-action="score" class="diagnosis ${score.total < 50 && (income || expense) ? 'caution' : ''}">
          ${icon('pulse', 19)}<span>${data.diagnosis}</span>${icon('right', 16)}
        </button>
      </section>

      <section class="card runway">
        <div class="runway-top">
          <img class="coast" src="assets/coast.svg" alt="" draggable="false">
          <div class="runway-info">
            <div class="runway-head">
              <button class="runway-title" data-action="runway">${icon('shield', 19)}<h2>资金安全跑道</h2>${icon('info', 15, 'hint')}</button>
              <span class="runway-status ${tone(net)}">${net > 0 ? icon('trend', 14) : ''}${status}</span>
            </div>
            <button class="runway-number" data-action="runway" aria-label="零收入应急跑道 ${runwayText} 个月">
              <strong id="runway-value" class="${expense && runway < 3 ? 'warn' : ''}">${runwayText}</strong><b>个月</b><span>${expense ? '零收入应急跑道' : '暂无月支出'}</span>
            </button>
            <button class="edit-balance" data-action="reserve" aria-label="修改${balanceLabel(book)} ${reserveText}">
              ${balanceLabel(book)} <b id="reserve">${reserveText}</b>${icon('edit', 15)}
            </button>
          </div>
        </div>
        <div class="ratios">
          <button data-action="score"><span>储蓄率${icon('info', 14, 'hint')}</span>
            <strong id="saving" class="${saving < 0 ? 'negative' : ''}">${percent(saving)}</strong></button>
          <button data-action="score" aria-label="固定成本占比，固定支出除以收入，${percent(fixedRate)}">
            <span><span class="fixed-label">固定成本占比</span><span class="fixed-formula">固定成本 / 收入</span>${icon('info', 14, 'hint')}</span>
            <strong id="fixed-rate">${percent(fixedRate)}</strong></button>
        </div>
      </section>

      <section class="card chart-card composition-card">
        <div class="section-line">
          <h2>支出构成</h2>
          <button class="details" data-action="costs">查看明细${icon('right', 15)}</button>
        </div>
        <div id="composition">${Charts.donut(data, state.category, hide)}</div>
      </section>
      <section class="card chart-card waterfall-card">
        <div class="section-line">
          <h2>收支瀑布图</h2>
          <button id="bar-detail" class="details" data-action="waterfall-info">
            ${barDetail(data, state)}
          </button>
        </div>
        <div id="waterfall"></div>
      </section>
    </div>`;
  }

  function barDetail(data, state) {
    if (state.bar == null) return '单位：元' + icon('info', 15, 'hint');
    const [name, , , amount] = Charts.steps(data)[state.bar];
    return `<span class="chosen-bar">${name} ${state.hide ? '••••' : brief(amount)}</span>${icon('info', 15, 'hint')}`;
  }


  function subscriptionCard(sub, selected) {
    const { days, date } = nextDue(sub);
    const near = days <= 7;
    const time = days === 0 ? '今天' : days === 1 ? '明天' : days + ' 天后';
    const tag = sub.low ? '低频可砍' : '高频必需';
    const id = sub.id, name = esc(sub.name);
    const dateText = date.slice(5).replace('-', '/');
    return `<article class="subscription-row ${selected ? 'selected' : ''}" data-id="${id}">
      <label class="check-sub">
        <input type="checkbox" value="${id}" aria-label="模拟砍掉 ${name}" ${selected ? 'checked' : ''}>
        <span>${icon('check', 14)}</span>
      </label>
      ${service(sub)}
      <div class="sub-caption">
        <div class="sub-title">
          <button data-action="edit-sub" data-id="${id}" class="sub-main" aria-label="编辑订阅 ${name}">
            <strong>${name}</strong>
          </button>
          <button data-action="switch-tag" data-id="${id}" class="freq-tag ${sub.low ? 'low' : 'high'}"
            aria-label="${name} ${tag}，切换标签" title="切换频率标签">${tag}${icon('swap', 11)}</button>
        </div>
        <div class="renewal" title="${date} 续费">${cycles[sub.cycle]} · ${dateText} 续费<span class="${near ? 'soon' : ''}">${time}</span></div>
      </div>
      <div class="sub-price"><strong>${brief(monthly(sub))}<small> /月</small></strong>
        <span>${brief(annual(sub))} /年</span></div>
      ${icon('right', 16, 'edit-chevron')}
    </article>`;
  }

  function subscriptions(data, state) {
    const { subs, low } = data, { filterSub, selected } = state;
    const near = subs.filter(s => nextDue(s).days <= 7);
    const filters = [
      ['all', '全部', subs], ['high', '高频必需', subs.filter(s => !s.low)], ['low', '低频可砍', low],
      ['soon', '即将续费', near.sort((a, b) => nextDue(a).days - nextDue(b).days)]
    ];
    const list = filters.find(f => f[0] === filterSub)[2];
    const total = sum(subs, annual), potential = sum(low, annual);
    const allLow = low.length && low.every(s => selected.has(s.id)) && selected.size === low.length;
    return `<section class="card sub-summary">
      <div><span>折合每月支出</span><strong id="sub-monthly">${brief(sum(subs, monthly))}</strong></div>
      <div><span>每年总花销</span><strong id="sub-annual">${brief(total)}</strong></div>
      <div class="sub-summary-potential"><span>低频订阅每年可省</span><strong>${brief(potential)}</strong></div>
      <img src="assets/memberships.svg" alt="">
    </section>
    <div class="sub-controls">
      <div class="segmented filter-sub" aria-label="订阅筛选">${filters.map(([key, label, items]) =>
        `<button data-action="filter-sub" data-filter="${key}" aria-pressed="${key === filterSub}">${label} <span>${items.length}</span></button>`
      ).join('')}</div>
      <div class="section-line">
        <h2>${filterSub === 'soon' ? '7 天内续费' : '固定订阅'}<span>${list.length} 项</span></h2>
        <button class="text-link" data-action="select-low" aria-label="一键全选低频可砍" ${low.length ? '' : 'disabled'}>
          ${icon(allLow ? 'check' : 'scissors', 16)}一键全选低频可砍
        </button>
      </div>
    </div>
    <div class="sub-grid">
      ${list.map(s => subscriptionCard(s, selected.has(s.id))).join('') || emptyList(
        !subs.length ? '还没有固定订阅' : filterSub === 'soon' ? '未来 7 天没有续费' : '没有符合条件的订阅',
        !subs.length ? '新增第一项订阅' : '查看全部订阅', !subs.length ? 'new-sub' : 'all-subs', 'cards')}
    </div>`;
  }

  function simulation(data, selected) {
    const lines = data.subs.filter(s => selected.has(s.id));
    if (!lines.length) return '';
    const sim = Finance.simulation(data, lines);
    const extension = UI.extension(sim.extra);
    return `<div class="simulation-inner">
      <div class="sim-summary">
        <span>砍掉这 <b>${sim.count}</b> 项，一年立刻省下</span> <strong id="cut-saving">${brief(sim.annual)}</strong>
      </div>
      <div class="extend">${icon('trend', 17)}${sim.cost ? '资金跑道延长' : '资金跑道'} <b id="cut-extension">${extension}</b></div>
      <div class="sim-actions"><button data-action="clear-cuts">重置勾选</button>
        <button class="commit-cuts" data-action="confirm-cuts">${icon('scissors', 17)}确认真砍掉</button>
      </div>
    </div>`;
  }

  function emptyList(text, action, key, symbol) {
    return `<div class="card empty-list">${icon(symbol, 32)}<span>${text}</span>
      <button class="text-link" data-action="${key}">${action}${icon('right', 14)}</button></div>`;
  }


  function flowRows(data, state) {
    const rows = data.rows.filter(row => state.filterRows === 'all' || state.filterRows === row.type);
    const labels = { all: '全部', income: '收入', expense: '支出' };
    return `<section class="card ledger-panel" id="ledger-panel">
      <div class="section-line">
        <h2>收支流水<small>${rows.length} 笔</small></h2>
        <div class="segmented flow-filters" aria-label="流水筛选">${Object.entries(labels).map(([key, label]) =>
          `<button data-action="filter-rows" data-filter="${key}" aria-pressed="${state.filterRows === key}">${label}</button>`
        ).join('')}</div>
      </div>
      <div class="ledger-list">
        ${rows.slice(0, state.limit).map(row => {
          const [label, glyph] = categories[row.category], plus = row.type === 'income';
          const linked = !!row.subscription;
          const edit = linked ? (isCurrent(data) ? 'edit-sub' : 'past-sub') : 'edit-entry';
          const note = esc(row.note || label);
          return `<div class="ledger-row" data-id="${row.id}">
            <button data-action="${edit}" data-id="${row.id}" class="ledger-main">
              <i class="ledger-icon ${plus ? 'is-in' : ''}">${icon(glyph, 19)}</i>
              <span class="row-info"><strong>${note}</strong>
                <small>${linked ? '订阅分摊' : dayLabel(row.date)}${row.note ? ' · ' + label : ''}${row.fixed ? ' · 固定' : ''}</small>
              </span>
              <b class="${plus ? 'positive' : ''}">${plus ? '+' : '−'}${brief(row.amount)}</b>
            </button>
            <button class="row-action" data-action="${linked ? edit : 'remove-entry'}" data-id="${row.id}"
              aria-label="${linked ? '查看订阅' : '删除流水'} ${note}">${icon(linked ? 'right' : 'trash', 17)}</button>
          </div>`;
        }).join('') || emptyList('这个月还没有' + (state.filterRows === 'all' ? '' : labels[state.filterRows]) + '流水',
          '记一笔', 'add', 'list')}
        ${rows.length > state.limit ? '<button class="load-more" data-action="more-rows">查看更多流水' + icon('down', 15) + '</button>' : ''}
      </div>
    </section>`;
  }

  function forecastText(data, result) {
    const { net, hit, runway, income } = result;
    if (!income && !data.expense) return '先记下收入和支出，再试试不同的收入变化。';
    if (hit !== -1) {
      const m = Finance.offset(result.fromMonth, hit);
      return '第 ' + hit + ' 个月（' + monthLabel(m) + '）将触及零元警戒线。';
    }
    if (net < 0) return '每月平均缺口 ' + brief(-net) + '，现有资金预计还能撑 ' + months(runway) + ' 个月。';
    if (net === 0) return '平均收支持平，建议留出一笔应急资金。';
    return '平均每月可存下 ' + brief(net) + '，未来一年资金充足。';
  }

  const changeText = n => (n > 0 ? '+' : '') + n + '%';
  function predictions(result) {
    const { net, runway, final, hit } = result;
    const label = result.byDue && hit > 0 ? '第 ' + hit + ' 月触底'
      : net < 0 ? months(runway) + ' 个月' : net > 0 ? '持续累积' : '收支持平';
    return `<div><span>预计月结余</span><b id="predicted-net" class="${tone(net)}">${brief(net)}</b></div>
      <div><span>安全跑道</span><b id="predicted-runway" class="${hit > 0 ? 'negative' : ''}">${label}</b></div>
      <div><span>12 个月后余额</span><b id="predicted-balance" class="${final < 0 ? 'negative' : ''}">${brief(final)}</b></div>`;
  }

  function pointText(result, index) {
    const i = index ?? 12;
    return (i === 0 ? '当前余额' : '第 ' + i + ' 个月') + '　' + brief(result.points[i]);
  }
  function stress(data, state, result) {
    const { change, cut, byDue } = result;
    const month = isCurrent(data) ? '下月起' : '按' + Number(data.month.slice(5)) + '月收支';
    return `<section class="card stress-panel">
      <div class="section-line">
        <h2>收入波动压力测试<button class="info-btn" aria-label="压力测试的计算说明" data-action="stress-info">${icon('info', 16)}</button></h2>
        <button class="details" data-action="reset-stress">${icon('refresh', 15)}重置</button>
      </div>
      <div class="stress-controls">
      <div class="slider-block">
      <div class="income-assumption">
        <label for="change-income">${month}收入变化<span id="assumed-income">${brief(result.income)} /月</span></label>
        <output id="income-percent" for="change-income" class="${change < 0 ? 'warn' : 'positive'}">${changeText(change)}</output>
      </div>
      <div class="range-line">
        <input type="range" min="-60" max="80" value="${change}" step="1" id="change-income" aria-label="收入变化百分比"
          style="--position:${(change + 60) / 1.4}%" aria-valuetext="${changeText(change)}">
        <div class="tick-labels">
          ${[-60, 0, 80].map(v => `<button data-action="preset" data-value="${v}">${changeText(v)}</button>`).join('')}
        </div>
      </div>
      </div>
      <label class="switch-line cut-option">
        <span>同时砍掉低频订阅 <small>${data.low.length ? '每月省 ' + brief(sum(data.low, monthly)) : '暂无低频订阅'}</small></span>
        <input class="switch" type="checkbox" role="switch" id="cut-low" ${cut ? 'checked' : ''} ${!data.low.length ? 'disabled' : ''}>
      </label>
      </div>
      <div class="predictions" id="predictions" aria-live="polite">${predictions(result)}</div>
      <div class="graph-heading">
        <h3>未来 12 个月资金余额</h3>
        <button data-action="due-mode" id="due-mode" class="details" aria-pressed="${byDue}">${byDue ? '按期扣费' : '按月均摊'}${icon('swap', 14)}</button>
      </div>
      <div class="chart-meta"><span class="zero-key">0 元警戒线</span><span class="baseline-key" hidden>维持现状</span><span id="point-text">${pointText(result, state.point)}</span></div>
      <div id="prediction" role="slider" tabindex="0" aria-label="未来资金余额预测，左右滑动查看月份" aria-valuemin="0" aria-valuemax="12"
        aria-valuenow="${state.point ?? 12}" aria-valuetext="${pointText(result, state.point)}"></div>
      <div class="risk-text" id="risk-text"></div>
    </section>`;
  }

  function flows(data, state, result) {
    return `<div class="flow-grid">
      <div class="flow-first">
        ${stress(data, state, result)}
        <section class="card report-entry">
          <div class="report-label"><i>${icon('report', 23)}</i>
            <div><h2>月度财务体检简报</h2><small>${monthLabel(data.month)} · 本地生成</small></div>
          </div>
          <div class="report-actions">
            <button class="action" data-action="report">预览</button>
            <button class="primary" data-action="download" aria-label="下载月度财务体检简报 PNG">${icon('download', 17)}下载 PNG</button>
          </div>
        </section>
        <div class="card backup-entry">
          <button data-action="backup">${icon('download', 17)}导出 JSON 备份</button>
          <button data-action="import">${icon('upload', 17)}导入恢复</button>
        </div>
      </div>
      ${flowRows(data, state)}
    </div>`;
  }

  function page(data, state, result) {
    const body = state.tab === 'dashboard' ? dashboard(data, state)
      : state.tab === 'subscriptions' ? subscriptions(data, state) : flows(data, state, result);
    return heading(data, state) + body;
  }
  return { page, navigation, header, simulation, barDetail, flowRows, predictions, forecastText, pointText, changeText };
})();

