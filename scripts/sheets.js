'use strict';

// 只生成抽屉内容。变更与持久化统一在 app.js 处理。
const Sheets = (() => {
  const F = Finance;
  const { esc, icon, yuan, percent, months, balanceLabel } = UI;
  const xBtn = `<button type="button" data-action="dismiss" aria-label="关闭" class="icon-btn">${icon('close', 20)}</button>`;
  const head = label => `<header class="sheet-head"><h2 id="sheet-title">${label}</h2>${xBtn}</header>`;
  const error = '<div class="form-error" role="alert" hidden></div>';
  const foot = (label = '保存', extra = '') =>
    `<div class="sheet-footer">${error}<div class="sheet-actions">${extra}<button type="submit" class="primary">${label}</button></div></div>`;
  const btn = (action, text, kind = 'primary', attrs = '') =>
    `<button type="button" class="${kind}" data-action="${action}" ${attrs}>${text}</button>`;
  const menu = (action, name, glyph, danger = false, hint = '') =>
    `<button class="menu-row${danger ? ' danger' : ''}" data-action="${action}">${icon(glyph, 19)}<span>${name}</span><small>${hint}</small>${icon('right', 16)}</button>`;
  const moneyField = (cents, label, id = 'amount', hint = '0.00') =>
    `<label class="field"><span>${label}</span><span class="money-input"><span>¥</span>
      <input type="text" inputmode="decimal" name="${id}" id="${id}" value="${cents == null ? '' : cents / 100}" autocomplete="off" maxlength="15" placeholder="${hint}" aria-label="${label}">
    </span></label>`;
  const textField = (name, label, value, placeholder, len = 32) =>
    `<label class="field"><span>${label}</span><input type="text" name="${name}" maxlength="${len}" value="${esc(value)}" placeholder="${placeholder}" autocomplete="off"></label>`;
  const dateLabel = date => date ? date.slice(0, 4) + '年' + F.dayLabel(date) : '选择日期';
  const dateField = (name, label, date, min, max) =>
    `<span class="date-control"><span class="date-copy" aria-hidden="true">${dateLabel(date)}</span>${icon('calendar', 16)}
      <input type="date" name="${name}" aria-label="${label}" min="${min}" max="${max}" value="${date}">
    </span>`;

  function books(db) {
    return head('切换账本') + `<div class="sheet-body">
      <div class="book-list">${db.books.map(b => `<button class="book-option" data-action="switch-book" data-id="${b.id}" aria-pressed="${b.id === db.active}">
        <i>${icon(b.kind === 'studio' ? 'shop' : b.kind === 'personal' ? 'wallet' : 'ledger', 21)}</i>
        <span><strong>${esc(b.name)}</strong>
          <small>${b.kind === 'custom' ? '我的账本' : '示例账本'} · ${balanceLabel(b)} ${yuan(b.reserve)}</small>
        </span>${b.id === db.active ? icon('check', 21) : ''}</button>`).join('')}
      </div>
      ${btn('new-book', icon('plus', 18) + '新建空白账本', 'primary wide')}
      <div class="menu-group">
        ${menu('edit-book', '编辑当前账本', 'edit')}
        ${menu('clear-book', '清空当前账本', 'trash', true)}
        ${menu('restore', '恢复示例账本', 'refresh')}
      </div>
    </div>`;
  }

  function bookForm(book, create) {
    return head(create ? '新建空白账本' : '编辑账本') +
      `<form data-form="book" novalidate>
        <div class="sheet-body fields">
          ${textField('name', '账本名称', create ? '' : book.name, '例如，我的生活账本')}
          ${moneyField(create ? null : book.reserve, '现有存款 / 备用金', 'balance')}
          <p class="helper">使用当前可动用的余额估算资金跑道。记账只更新当月收支，余额需按实际存款手动调整。</p>
        </div>${foot(create ? '创建账本' : '保存修改', !create && book.kind === 'custom'
          ? btn('delete-book', '删除账本', 'action danger') : '')}
      </form>`;
  }

  function reserveForm(data) {
    const label = balanceLabel(data.book);
    return head('修改' + label) + `<form data-form="reserve" novalidate>
      <div class="sheet-body fields">
        ${moneyField(data.reserve, label, 'balance')}
        <p class="helper">余额是当前可用资金。手动更新后，安全跑道和预测余额将同步重算，账本流水保持不变。</p>
      </div>${foot('保存余额')}
    </form>`;
  }

  function settings(book) {
    return head('设置与数据备份') + `<div class="sheet-body">
      <div class="privacy-box">
        ${icon('shield', 24)}
        <div><strong>数据仅保存在本机浏览器</strong><p>记账和生成简报均在本地完成。清除网站数据、更换浏览器或设备前，请先导出备份。</p></div>
      </div>
      <div class="menu-group">
        ${menu('books', '切换或新建账本', 'ledger')}
        ${menu('edit-book', '编辑当前账本', 'edit', false, esc(book.name))}
      </div>
      <div class="menu-group">
        ${menu('backup', '导出全部账本备份', 'download', false, 'JSON')}
        ${menu('import', '导入备份并恢复', 'upload', false, 'JSON')}
        ${menu('report', '月度财务体检简报', 'report', false, 'PNG')}
      </div>
      <div class="menu-group">
        ${menu('restore', '恢复示例账本', 'refresh')}
        ${menu('clear-book', '清空当前账本', 'trash', true)}
      </div>
      <p class="privacy-foot">现金流与订阅体检仪</p>
    </div>`;
  }

  function monthForm(year, month) {
    const now = F.current();
    return head('选择月份') + `<div class="sheet-body">
      <div class="select-year">
        ${btn('year-prev', icon('left'), 'icon-btn', 'aria-label="上一年" ' + (year <= 1900 ? 'disabled' : ''))}
        <strong>${year}年</strong>
        ${btn('year-next', icon('right'), 'icon-btn', 'aria-label="下一年" ' + (year >= +now.slice(0, 4) ? 'disabled' : ''))}
      </div>
      <div class="months">${Array.from({ length: 12 }, (_, i) => {
        const value = year + '-' + F.pad(i + 1);
        return btn('set-month', i + 1 + '月', 'month-option',
          `data-month="${value}" aria-pressed="${value === month}" ${value > now ? 'disabled' : ''}`);
      }).join('')}</div>
      ${btn('set-month', '回到本月', 'action wide', `data-month="${now}"`)}
    </div>`;
  }

  function categoryButtons(type, category, studio) {
    const keys = type === 'expense'
      ? (studio ? F.outCategories.slice(10).concat(F.outCategories.slice(0, 10)) : F.outCategories)
      : F.inCategories;
    return keys.map(key => {
      const [label, glyph] = F.categories[key];
      return btn('choose-category', icon(glyph, 21) + label, 'category-option',
        `data-key="${key}" aria-pressed="${key === category}"`);
    }).join('');
  }

  function entryForm(data, entry, suggested) {
    const studio = data.book.kind === 'studio';
    const type = entry?.type || suggested || 'expense';
    const category = entry?.category || (type === 'expense' ? (studio ? 'goods' : 'food') : (studio ? 'sales' : 'salary'));
    const date = entry?.date || F.calendarDay(data.month, Number(F.today().slice(8)));
    return head(entry ? '编辑流水' : '记一笔') +
      `<form data-form="entry" autocomplete="off" novalidate>
        <div class="sheet-body entry-form">
          <div class="segmented entry-tabs" aria-label="流水类型">
            ${['expense', 'income'].map((key, i) => btn('entry-type', i ? '收入' : '支出', key,
              `data-type="${key}" aria-pressed="${type === key}"`)).join('')}
          </div>
          <input type="hidden" name="type" value="${type}">
          <input type="hidden" name="category" value="${category}">
          <div class="big-input">
            <span>¥</span><input id="entry-amount" name="amount" type="text" inputmode="decimal" autocomplete="off" aria-label="金额" maxlength="15" placeholder="0.00" value="${entry ? entry.amount / 100 : ''}">
            ${btn('reset-amount', '清空', 'text-link')}
          </div>
          <div class="quick-amounts">
            ${[10, 50, 100, 500, 1000].map(value => btn('add-amount', '+' + value, 'fast-add', `data-value="${value}"`)).join('')}
          </div>
          <div class="category-options" aria-label="分类">${categoryButtons(type, category, studio)}</div>
          <label class="entry-line"><span>备注</span><input type="text" name="note" maxlength="80" placeholder="选填" value="${esc(entry?.note)}"></label>
          <label class="entry-line"><span>日期</span>${dateField('date', '日期', date, '1900-01-01', F.today())}</label>
          <label class="entry-line fixed-switch" ${type === 'income' ? 'hidden' : ''}>
            <span>固定支出<small>仅记入所选月份</small></span>
            <input type="checkbox" class="switch" role="switch" name="fixed" ${entry?.fixed ? 'checked' : ''}>
          </label>
        </div>
        ${foot(entry ? '保存修改' : '保存', entry ? btn('remove-entry', '删除', 'action danger', `data-id="${entry.id}"`) : '')}
      </form>`;
  }

  function subForm(sub) {
    const low = sub?.low ?? false;
    const due = sub ? F.nextDue(sub).date : F.today();
    return head(sub ? '编辑订阅' : '新增订阅') + `<form data-form="subscription" novalidate>
      <div class="sheet-body fields">
        ${textField('name', '订阅名称', sub?.name, '例如，工作软件或房租')}
        <div class="field-grid">
          ${moneyField(sub?.amount, '每期扣款金额')}
          <label class="field"><span>扣费周期</span>
            <select name="cycle" aria-label="扣费周期">${Object.entries(F.cycles).map(([k, v]) =>
              `<option value="${k}" ${+k === sub?.cycle ? 'selected' : ''}>${v}</option>`).join('')}</select>
          </label>
        </div>
        <div id="sub-converted" class="helper" aria-live="polite"></div>
        <div class="field-grid">
          <label class="field"><span>下次续费日期</span>${dateField('due', '下次续费日期', due, F.today(), '2199-12-31')}</label>
          <label class="field"><span>支出分类</span>
            <select name="category">${F.outCategories.map(k =>
              `<option value="${k}" ${k === (sub?.category || 'software') ? 'selected' : ''}>${F.categories[k][0]}</option>`
            ).join('')}</select>
          </label>
        </div>
        <div class="field"><span>使用频率</span>
          <div class="segmented frequency">
            ${btn('choose-tag', '高频必需', 'high', `data-value="high" aria-pressed="${!low}"`)}
            ${btn('choose-tag', '低频可砍', 'low', `data-value="low" aria-pressed="${low}"`)}
          </div>
        </div>
        <input type="hidden" name="frequency" value="${low ? 'low' : 'high'}">
        <p class="helper">本月起按月均金额自动计入固定支出，不需要重复记账。距续费 7 天以内的项目会列入「即将续费」。</p>
      </div>
      ${foot('保存订阅', sub ? btn('remove-sub', '删除订阅', 'action danger', `data-id="${sub.id}"`) : '')}
    </form>`;
  }


  function confirmCard(options) {
    const { title, copy, confirm, entries = [], danger = true } = options;
    return head(title) + `<div class="sheet-body confirm-message">
      <p>${esc(copy)}</p>
      ${entries.length ? '<ul>' + entries.map(text => '<li>' + esc(text) + '</li>').join('') + '</ul>' : ''}
    </div><div class="sheet-footer"><div class="sheet-actions">
      ${btn('dismiss', '取消', 'action')}${btn('perform', confirm, 'primary' + (danger ? ' destructive' : ''))}
    </div></div>`;
  }
  const item = (label, value, hint = '') =>
    `<div class="fact"><div><span>${label}</span><strong>${value}</strong></div>${hint ? '<p>' + hint + '</p>' : ''}</div>`;
  const helpBody = content => `<div class="sheet-body help-body">${content}</div>`;
  function score(data) {
    const { income, expense, saving, fixedRate, runway, score: pts } = data;
    return head('财务体检评分') + helpBody(
      `<div class="score-recap">${Charts.dial(pts.total)}<div><strong>${data.diagnosis}</strong><p>满分 100 分，按下列三项估算。评分只用于了解自己的收支状况。</p></div></div>` +
      item('储蓄率　' + percent(saving, true), pts.saving + ' / 35 分', '净结余 ÷ 收入。达到 30% 记满分，小于或等于零记 0 分。') +
      item('零收入应急跑道　' + (expense ? months(runway, true) + ' 个月' : '—'), pts.runway + ' / 35 分', '当前可用余额 ÷ 月支出。覆盖 6 个月及以上记满分。' + (!expense && income ? '本月无支出，暂记满分。' : '')) +
      item('固定成本占比　' + percent(fixedRate, true), pts.fixed + ' / 30 分', '固定支出 ÷ 收入。占比不超过 25% 记满分，达到 75% 记 0 分。') +
      `<p class="helper">各项在上述区间内按比例计分。${!income ? '没有收入时，储蓄率和固定成本占比暂不计分。' : ''}${!income && !expense ? '还没有收支记录，评分暂为 0。' : ''}</p>` +
      (data.low.length && UI.isCurrent(data) ? btn('inspect-low', '查看 ' + data.low.length + ' 项低频订阅', 'primary wide') : '')
    );
  }

  function runway(data) {
    const { expense, net, book, reserve, runway, normal } = data;
    const trend = net > 0 ? '当前状态持续累积' : net === 0 ? '当前收支持平' : '约 ' + months(normal, true) + ' 个月';
    const copy = net < 0 ? '每月缺口 ' + yuan(-net) + '。用余额除以月缺口，估算存款耗尽前的时间。'
      : net === 0 ? '月收入刚好覆盖当月支出。' : '按当前收支，每月还能积累 ' + yuan(net) + '。';
    return head('资金安全跑道') + helpBody(
      item(balanceLabel(book), yuan(reserve), '使用当前可用余额估算，收入和支出取自' + F.monthLabel(data.month) + '。') +
      item('零收入应急跑道', expense ? months(runway, true) + ' 个月' : '暂无月支出',
        '假设收入暂停，' + (expense ? '按每月支出 ' + yuan(expense) + ' 计算余额能维持的月数。' : '没有月支出，暂时无法估算。')) +
      item('按当前收支', trend, copy) +
      btn('reserve', '修改' + balanceLabel(book), 'primary wide')
    );
  }

  function waterfall(data) {
    return head('收支瀑布图') + helpBody(
      item('月收入', yuan(data.income)) +
      item('减去固定支出', yuan(data.fixed), '含订阅月均分摊 ' + yuan(F.sum(data.subs, F.monthly)) + ' 和标记为固定支出的流水。') +
      item('减去变动支出', yuan(data.variable), '日常开销等未标为固定的支出。') +
      item('本月净结余', yuan(data.net), '收入减去固定支出和变动支出，低于零表示当月有缺口。') +
      btn('see-ledger', '查看收支流水', 'primary wide')
    );
  }

  function costs(data, selected) {
    const active = Charts.groups(data).find(c => c.key === selected);
    const groups = active ? [active] : data.breakdown;
    return head(active ? active.name + '明细' : '支出明细') + helpBody(
      `<div class="cost-month">${F.monthLabel(data.month)}<strong>${yuan(active?.amount ?? data.expense)}</strong></div>` +
      (groups.length ? groups.map(group => `<section class="cost-group">
        <div class="section-line">
          <h3>${group.name} · ${percent(group.amount / data.expense)}</h3><strong>${yuan(group.amount)}</strong>
        </div>
        ${group.items.map(r => `<div class="cost-line">
          <span>${esc(r.note || F.categories[r.category][0])}<small>${F.categories[r.category][0]} · ${r.subscription ? '订阅月均分摊' : F.dayLabel(r.date)}</small></span>
          <b>${yuan(r.amount)}</b>
        </div>`).join('')}
      </section>`).join('') : '<p class="helper">这个月还没有支出。</p>') +
      (active ? btn('all-costs', '查看所有分类', 'action wide') : '')
    );
  }

  function stressInfo(data) {
    return head('如何测算未来余额') + helpBody(
      item('起始余额', yuan(data.reserve), '从' + F.monthLabel(data.month) + '的收支出发，使用当前可用余额，从下个月起推算 12 个月。') +
      item('预计月收入', yuan(data.income) + ' ×（1 + 变化率）', '日常开支保持不变。打开低频订阅开关，只从预测中移除这些费用。') +
      item('按月均摊', '每月扣月均金额', '季付和年付分别除以 3 和 12，每项四舍五入到分。') +
      item('按期扣费', '续费月整笔扣除', '按续费日期和周期扣款，可看出集中续费带来的压力。') +
      item('安全跑道', '按平均月缺口计算', '平均每月入不敷出时，以余额除以月缺口。按期扣费时，实际触及零元的月份还会受续费时间影响。') +
      '<p class="helper">曲线反映每个月末的预计余额，低于 0 元的部分为资金缺口。拖动曲线可查看各月余额。</p>'
    );
  }

  function past(sub) {
    return head('订阅分摊记录') + helpBody(
      item(esc(sub.name), F.cycles[sub.cycle] + ' ' + yuan(sub.amount)) +
      item('折合每月支出', yuan(F.monthly(sub)), '这是已计入当月支出的历史分摊。当前订阅的变更只从本月起生效。')
    );
  }

  function report() {
    return head('月度财务体检简报') +
      `<div class="sheet-body preview-body"><canvas id="poster" width="1080" height="1920" aria-label="月度财务体检简报预览"></canvas></div>
      <div class="sheet-footer">${error}
      <div class="sheet-actions">${btn('download', icon('download', 19) + '下载 PNG 简报')}</div></div>`;
  }

  function content(options, db, data, state) {
    const b = data.book;
    switch (options.type) {
      case 'books': return books(db);
      case 'settings': return settings(b);
      case 'new-book': case 'edit-book': return bookForm(b, options.type === 'new-book');
      case 'reserve': return reserveForm(data);
      case 'months': return monthForm(options.year, state.month);
      case 'entry': return entryForm(data, options.entry, options.suggested);
      case 'subscription': return subForm(options.sub);
      case 'confirm': return confirmCard(options);
      case 'score': return score(data);
      case 'runway': return runway(data);
      case 'waterfall-info': return waterfall(data);
      case 'stress-info': return stressInfo(data);
      case 'past-sub': return past(options.sub);
      case 'costs': return costs(data, options.category);
      case 'report': return report();
      default: throw new Error('未知的操作');
    }
  }
  return { content, categoryButtons, dateLabel };
})();

