'use strict';

(() => {
  const F = Finance;
  const { icon, yuan, brief } = UI;
  const $ = selector => document.querySelector(selector);
  const main = $('#main'), header = $('#header'), nav = $('#navigation'), sheet = $('#sheet');
  const sim = $('#simulation'), warning = $('#storage-warning');
  let toastTimer, data, forecast, modal = null, pendingImport = null;
  let blocked = false;
  function notify(message) {
    const notice = $('#notice');
    clearTimeout(toastTimer);
    notice.textContent = message;
    notice.classList.add('visible');
    toastTimer = setTimeout(() => notice.classList.remove('visible'), 2300);
  }
  function caution(message) {
    warning.hidden = false;
    warning.textContent = message;
  }
  function load() {
    let saved;
    try {
      saved = localStorage.getItem(F.KEY);
      if (saved !== null) return F.validate(JSON.parse(saved));
      const initial = F.initial();
      localStorage.setItem(F.KEY, JSON.stringify(initial));
      return initial;
    } catch {
      blocked = true;
      caution(saved != null ? '本机账本无法读取，已保留原数据。当前为临时示例，可在设置中导入备份。' :
        '浏览器无法访问本地存储。本次操作仅在当前页面保留，请及时导出备份。');
      return F.initial();
    }
  }
  let db = load();
  const defaultState = () => ({
    tab: 'dashboard', month: F.current(), category: null, bar: null, hide: false,
    filterSub: 'all', selected: new Set(), change: 0, cut: false, byDue: false, point: null,
    filterRows: 'all', limit: 15
  });
  let state = defaultState();
  const book = () => F.activeBook(db);

  function refreshData() {
    data = F.compute(book(), state.tab === 'subscriptions' ? F.current() : state.month);
    if (!data.low.length) state.cut = false;
    if (!Charts.groups(data).some(c => c.key === state.category)) state.category = null;
    state.selected = new Set(data.subs.filter(s => state.selected.has(s.id)).map(s => s.id));
    forecast = state.tab === 'flows' ? F.predict(data, state.change, state.cut, state.byDue) : null;
  }

  function drawWaterfall() {
    const el = $('#waterfall');
    if (!el || !el.clientWidth) return;
    el.innerHTML = Charts.waterfall(data, state.bar, state.hide, el.clientWidth, el.clientHeight);
    $('#bar-detail').innerHTML = Views.barDetail(data, state);
  }
  function drawPrediction(animate = false) {
    const el = $('#prediction');
    if (!el || !el.clientWidth) return;
    const previous = animate && el.querySelector('svg');
    el.innerHTML = Charts.prediction(forecast, state.point, el.clientWidth, el.clientHeight);
    if (previous) Charts.transitionPlot(previous, el.firstElementChild);
    const label = Views.pointText(forecast, state.point);
    el.setAttribute('aria-valuenow', state.point ?? 12);
    el.setAttribute('aria-valuetext', label);
    $('#point-text').textContent = label;
  }
  const chartResize = new ResizeObserver(() => {
    drawWaterfall();
    drawPrediction();
  });
  const listResize = new ResizeObserver(entries => {
    for (const entry of entries) {
      const { height } = entry.contentRect;
      if (height && matchMedia('(min-width: 820px)').matches) {
        const count = Math.max(1, Math.floor(height / 62));
        entry.target.style.setProperty('--row-size', (height / count) + 'px');
      } else entry.target.style.removeProperty('--row-size');
    }
  });
  function observeList() {
    listResize.disconnect();
    if ($('.ledger-list')) listResize.observe($('.ledger-list'));
  }
  function updateForecast() {
    forecast = F.predict(data, state.change, state.cut, state.byDue);
    const input = $('#change-income'), display = $('#income-percent');
    if (!input) return;
    const { change, hit, net } = forecast;
    const baseline = F.predict(data, 0, false, state.byDue).points;
    const compare = baseline.some((p, i) => p !== forecast.points[i]);
    if (compare) forecast.baseline = baseline;
    $('.baseline-key').hidden = !compare;
    input.value = change;
    input.style.setProperty('--position', (change + 60) / 1.4 + '%');
    input.setAttribute('aria-valuetext', Views.changeText(change));
    display.textContent = Views.changeText(change);
    display.className = change < 0 ? 'warn' : 'positive';
    $('#assumed-income').textContent = brief(forecast.income) + ' /月';
    $('#cut-low').checked = state.cut;
    const toggle = $('#due-mode');
    toggle.setAttribute('aria-pressed', state.byDue);
    toggle.innerHTML = (state.byDue ? '按期扣费' : '按月均摊') + icon('swap', 14);
    $('#predictions').innerHTML = Views.predictions(forecast);
    const risk = $('#risk-text');
    risk.className = 'risk-text' + (hit > 0 ? ' critical' : net < 0 ? ' caution' : '');
    risk.innerHTML = icon(net < 0 || hit > 0 ? 'alert' : 'shield', 17) + '<span>' + Views.forecastText(data, forecast) + '</span>';
    drawPrediction(!input.matches(':active'));
  }
  function updateSimulation() {
    const content = state.tab === 'subscriptions' ? Views.simulation(data, state.selected) : '';
    if (content && !sim.hidden) {
      const next = document.createElement('template');
      next.innerHTML = content;
      for (const selector of ['.sim-summary', '.extend']) {
        sim.querySelector(selector).replaceWith(next.content.querySelector(selector));
      }
    } else sim.innerHTML = content;
    sim.hidden = !content;
    document.body.classList.toggle('simulating', !!content);
  }
  new ResizeObserver(([entry]) => {
    const height = entry.contentRect.height;
    document.documentElement.style.setProperty('--simulation-space', height ? height + 23 + 'px' : '0px');
  }).observe(sim);

  function render(scroll = false) {
    chartResize.disconnect();
    refreshData();
    header.innerHTML = Views.header(book());
    main.innerHTML = Views.page(data, state, forecast);
    nav.innerHTML = Views.navigation(state.tab);
    updateSimulation();
    const plot = $('#waterfall') || $('#prediction');
    if (plot) chartResize.observe(plot);
    if (state.tab === 'flows') updateForecast();
    observeList();
    if (state.tab === 'dashboard') drawWaterfall();
    if (scroll) window.scrollTo(0, 0);
  }


  // 只有全部校验、持久化成功，才能替换旧账本。无法访问存储时允许明确标记的临时模式。
  function commit(change, message, scroll = false, importing = false) {
    const prev = db;
    const oldState = { ...state, selected: new Set(state.selected) };
    try {
      db = structuredClone(db);
      change(book());
      F.validate(db);
      if (!blocked || importing) {
        localStorage.setItem(F.KEY, JSON.stringify(db));
        blocked = false;
        warning.hidden = true;
      }
    } catch (err) {
      db = prev;
      state = oldState;
      const copy = err.name === 'QuotaExceededError'
        ? '浏览器存储空间不足，未保存变更。请先导出备份并释放空间。'
        : '未能保存变更，原账本已保留。请检查数据或浏览器存储权限。';
      if (sheet.open && sheet.querySelector('.form-error')) showError(copy);
      else { dismiss(); caution(copy); render(); }
      return;
    }
    dismiss();
    render(scroll);
    if (message) notify(message);
  }
  function dismiss() {
    if (sheet.open) sheet.close();
    modal = null;
    pendingImport = null;
    sheet.innerHTML = '';
  }
  function showError(text, input) {
    const target = sheet.querySelector('.form-error');
    if (target) {
      target.hidden = false;
      target.textContent = text;
    } else {
      dismiss();
      notify(text);
    }
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  }
  function show(type, props = {}) {
    modal = { type, ...props };
    sheet.className = 'sheet-' + type;
    sheet.innerHTML = Sheets.content(modal, db, data, state);
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    if (type === 'report') Report.draw($('#poster'), data);
    if (type === 'subscription') previewCost();
    const focus = sheet.querySelector('#entry-amount, input[name="name"], #balance') || sheet.querySelector('[data-action="dismiss"]');
    if (focus) {
      focus.focus({ preventScroll: true });
      if (focus.tagName === 'INPUT' && focus.value) focus.select();
    }
  }
  function previewCost() {
    const form = sheet.querySelector('[data-form="subscription"]');
    if (!form) return;
    const amount = F.readAmount(form.elements.amount.value) || 0;
    const sub = { amount, cycle: +form.elements.cycle.value };
    $('#sub-converted').textContent = '折合每月 ' + yuan(F.monthly(sub)) + '　每年 ' + yuan(F.annual(sub));
  }

  const resetBookView = () => { state = defaultState(); };
  function navigate(page) {
    dismiss();
    state.tab = page;
    if (page === 'subscriptions') state.month = F.current();
    if (page === 'dashboard') { state.bar = null; state.category = null; }
    render(true);
  }
  function toggleCategory(key) {
    state.category = state.category === key ? null : key;
    const el = $('#composition');
    const next = document.createElement('div');
    next.innerHTML = Charts.donut(data, state.category, state.hide);
    el.querySelector('.composition').classList.toggle('has-choice', Boolean(state.category));
    el.querySelectorAll('[data-key]').forEach(c => c.setAttribute('aria-pressed', c.dataset.key === state.category));
    el.querySelector('.ring-center').replaceWith(next.querySelector('.ring-center'));
    el.querySelector('.category-detail')?.remove();
    if (state.category) el.append(next.querySelector('.category-detail'));
  }
  function toggleBar(i) {
    state.bar = state.bar === i ? null : i;
    const svg = $('#waterfall svg');
    svg.classList.toggle('has-choice', state.bar != null);
    svg.querySelectorAll('.fall-column').forEach((node, j) => {
      node.setAttribute('aria-pressed', state.bar === j);
      node.querySelectorAll('text').forEach((el, k) => {
        el.setAttribute('fill', state.bar === j ? '#007c61' : k ? '#647185' : '#243043');
      });
    });
    $('#bar-detail').innerHTML = Views.barDetail(data, state);
  }
  function setRows(type) {
    state.filterRows = type;
    state.limit = 15;
    if (state.tab !== 'flows') navigate('flows');
    else dismiss();
    $('#ledger-panel').outerHTML = Views.flowRows(data, state);
    observeList();
    $('#ledger-panel').scrollIntoView({ block: 'start' });
  }
  function toggleSelection() {
    document.querySelectorAll('.check-sub input').forEach(input => {
      const active = state.selected.has(input.value);
      input.checked = active;
      input.closest('.subscription-row').classList.toggle('selected', active);
    });
    const all = data.low.length && data.low.every(s => state.selected.has(s.id)) && state.selected.size === data.low.length;
    $('[data-action="select-low"]').innerHTML = icon(all ? 'check' : 'scissors', 16) + '一键全选低频可砍';
    updateSimulation();
  }

  function confirmAction(action, title, copy, confirm, details = {}) {
    show('confirm', { action, title, copy, confirm, ...details });
  }
  function perform() {
    const { action, id, ids } = modal;
    switch (action) {
      case 'clear-book':
        commit(b => {
          b.reserve = 0;
          b.entries = [];
          b.subscriptions = [];
          b.history = [];
          resetBookView();
        }, '已清空当前账本', true);
        break;
      case 'delete-book':
        commit(() => {
          db.books = db.books.filter(b => b.id !== id);
          db.active = db.books[0].id;
          resetBookView();
        }, '已删除账本', true);
        break;
      case 'restore':
        commit(() => {
          const currentKind = book().kind;
          const demos = [F.demo('personal'), F.demo('studio')];
          db.books = [...demos, ...db.books.filter(b => b.kind === 'custom')];
          db.active = demos[currentKind === 'studio' ? 1 : 0].id;
          resetBookView();
        }, '已恢复两个示例账本，自建账本已保留', true);
        break;
      case 'remove-entry':
        commit(b => { b.entries = b.entries.filter(r => r.id !== id); }, '已删除流水');
        break;
      case 'remove-sub':
      case 'cuts':
        commit(b => {
          for (const key of ids) {
            F.changeSubscription(b, key, null);
            state.selected.delete(key);
          }
          if (action === 'cuts') {
            state.filterSub = 'all';
            state.cut = false;
          }
        }, action === 'cuts' ? '已移除 ' + ids.length + ' 项订阅，收支已更新' : '订阅已删除', action === 'cuts');
        break;
      case 'import':
        if (pendingImport) commit(() => {
          db = pendingImport;
          resetBookView();
        }, '已恢复全部账本', true, true);
        break;
    }
  }

  function changeEntryType(type) {
    const form = sheet.querySelector('form');
    if (form.elements.type.value === type) return;
    const studio = data.book.kind === 'studio';
    const key = type === 'expense' ? (studio ? 'goods' : 'food') : (studio ? 'sales' : 'salary');
    form.elements.type.value = type;
    form.elements.category.value = key;
    form.querySelector('.fixed-switch').hidden = type !== 'expense';
    form.querySelectorAll('.entry-tabs button').forEach(el => el.setAttribute('aria-pressed', el.dataset.type === type));
    form.querySelector('.category-options').innerHTML = Sheets.categoryButtons(type, key, studio);
  }

  function submit(form) {
    const v = Object.fromEntries(new FormData(form));
    const fields = form.elements;
    const kind = form.dataset.form;
    const amount = F.readAmount(v.amount ?? '');
    const balance = F.readAmount(v.balance || '0', true);
    if ('name' in v && !v.name.trim()) {
      return showError(kind === 'book' ? '请填写账本名称。' : '请填写订阅名称。', fields.namedItem('name'));
    }
    if ('amount' in v && amount == null) {
      return showError('请输入大于 0 的金额，最多 9 位整数、2 位小数。', fields.amount);
    }
    if ('balance' in v && (balance == null || kind === 'reserve' && !v.balance.trim())) {
      return showError('请输入非负余额，最多 9 位整数、2 位小数。', fields.balance);
    }
    if (kind === 'reserve') {
      commit(b => { b.reserve = balance; }, '余额和安全跑道已更新');
    }
    if (kind === 'book') {
      const create = modal.type === 'new-book';
      commit(b => {
        if (create) {
          const fresh = F.emptyBook(v.name.trim(), balance);
          db.books.push(fresh);
          db.active = fresh.id;
          resetBookView();
        } else {
          b.name = v.name.trim();
          b.reserve = balance;
        }
      }, create ? '空白账本已创建' : '账本已更新', create);
    }
    if (kind === 'entry') {
      if (!v.date || v.date > F.today() || v.date < '1900-01-01') return showError('请选择有效的记账日期，不能晚于今天。', fields.date);
      const entry = modal.entry;
      const row = { id: entry?.id || F.id(), amount, type: v.type, category: v.category,
        date: v.date, fixed: v.type === 'expense' && v.fixed === 'on', note: v.note.trim() };
      commit(b => {
        if (entry) b.entries[b.entries.findIndex(r => r.id === entry.id)] = row;
        else b.entries.unshift(row);
        state.month = row.date.slice(0, 7);
        if (state.filterRows !== 'all' && state.filterRows !== row.type) state.filterRows = 'all';
        if (!entry) { state.category = null; state.bar = null; }
      }, (entry ? '已更新' : '已记录') + (row.type === 'expense' ? '支出 ' : '收入 ') + yuan(amount));
    }
    if (kind === 'subscription') {
      if (!v.due || v.due < F.today() || v.due > '2199-12-31') return showError('请选择今天或之后的续费日期。', fields.due);
      const sub = modal.sub;
      const due = sub && F.nextDue(sub).date === v.due && +v.cycle === sub.cycle ? sub.due : v.due;
      const value = { name: v.name.trim(), amount, cycle: +v.cycle, category: v.category, due, low: v.frequency === 'low' };
      commit(b => {
        F.changeSubscription(b, sub?.id, value);
        state.filterSub = 'all';
      }, sub ? '已更新订阅' : '已新增订阅', !sub);
    }
  }


  async function readFile(file) {
    if (!file) return;
    let incoming;
    try {
      incoming = F.validate(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
    } catch {
      dismiss();
      notify('备份格式或数据有误，原有账本已保留');
      return;
    }
    pendingImport = incoming;
    confirmAction('import', '恢复备份中的所有账本？',
      '此备份含 ' + incoming.books.length + ' 个账本。确认后将覆盖当前浏览器内的全部账本，建议先导出一份现有备份。',
      '确认恢复', { entries: incoming.books.map(b => b.name) });
  }
  function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function downloadReport() {
    const canvas = $('#poster') || document.createElement('canvas');
    const name = data.book.name.replace(/[\\/:*?"<>|]/g, '_') + '-' + data.month + '-月度财务体检简报.png';
    if (!canvas.id) {
      // Bind the direct export to the same inherited tabular numerals as the preview.
      canvas.hidden = true;
      document.body.append(canvas);
      try { Report.draw(canvas, data); } finally { canvas.remove(); }
    }
    canvas.toBlob(blob => {
      if (blob) saveFile(blob, name);
      else showError('简报生成失败，请刷新后重试。');
    }, 'image/png');
  }

  function act(button) {
    const { action, id, key, type, filter, value } = button.dataset;
    const b = book();
    const sub = id && data.subs.find(s => s.id === id);
    const entry = id && b.entries.find(e => e.id === id);
    switch (action) {
      case 'home': navigate('dashboard'); break;
      case 'navigate': navigate(button.dataset.tab); break;
      case 'dismiss': dismiss(); break;
      case 'books': case 'settings': case 'report': case 'reserve': case 'runway':
      case 'score': case 'waterfall-info': case 'stress-info': case 'new-book': case 'edit-book':
        show(action); break;
      case 'months': show('months', { year: +state.month.slice(0, 4) }); break;
      case 'year-prev': case 'year-next':
        show('months', { year: modal.year + (action === 'year-prev' ? -1 : 1) });
        break;
      case 'set-month':
        state.month = button.dataset.month;
        state.bar = state.category = state.point = null;
        state.limit = 15;
        dismiss(); render(true);
        break;
      case 'switch-book':
        if (b.id === id) { dismiss(); break; }
        commit(() => {
          db.active = id;
          const tab = state.tab;
          resetBookView();
          state.tab = tab;
        }, '', true);
        break;
      case 'clear-book':
        confirmAction(action, '清空当前账本？', '将清空「' + b.name + '」的所有月份流水和固定订阅，并将余额归零。其他账本不受影响。', '确认清空');
        break;
      case 'delete-book':
        if (b.kind === 'custom') confirmAction(action, '删除这个账本？',
          '账本「' + b.name + '」及其所有流水和订阅将永久删除。', '删除账本', { id: b.id });
        break;
      case 'restore':
        confirmAction(action, '恢复两个示例账本？', '两个示例账本将恢复为初始状态，其中的修改会被替换。你新建的账本会全部保留。', '恢复示例');
        break;
      case 'visibility':
        state.hide = !state.hide;
        render();
        break;
      case 'category': toggleCategory(key); break;
      case 'bar': toggleBar(+button.dataset.index); break;
      case 'costs': show('costs', { category: state.category }); break;
      case 'all-costs': show('costs'); break;
      case 'show-rows': setRows(type); break;
      case 'see-ledger': setRows('all'); break;
      case 'filter-rows':
        state.filterRows = filter;
        state.limit = 15;
        $('#ledger-panel').outerHTML = Views.flowRows(data, state);
        observeList();
        break;
      case 'more-rows':
        const position = $('.ledger-list').scrollTop;
        state.limit += 30;
        $('#ledger-panel').outerHTML = Views.flowRows(data, state);
        $('.ledger-list').scrollTop = position;
        observeList();
        break;
      case 'add':
        show('entry', { suggested: state.tab === 'flows' && state.filterRows === 'income' ? 'income' : 'expense' });
        break;
      case 'edit-entry': if (entry) show('entry', { entry }); break;
      case 'remove-entry':
        if (entry) confirmAction(action, '删除这笔流水？', (entry.note || F.categories[entry.category][0]) + ' · ' +
          yuan(entry.amount) + '。删除后，当月收支将重新计算。', '确认删除', { id });
        break;
      case 'entry-type': changeEntryType(type); break;
      case 'choose-category':
        sheet.querySelector('input[name="category"]').value = key;
        sheet.querySelectorAll('.category-option').forEach(el => el.setAttribute('aria-pressed', el === button));
        break;
      case 'add-amount': case 'reset-amount': {
        const input = $('#entry-amount');
        if (action === 'reset-amount') {
          input.value = '';
          input.focus();
        } else {
          const n = (F.readAmount(input.value, true) || 0) + Number(value) * 100;
          if (n <= F.LIMIT) input.value = n / 100;
        }
        sheet.querySelector('.form-error').hidden = true;
        input.removeAttribute('aria-invalid');
        break;
      }
      case 'inspect-low':
        state.filterSub = 'low';
        navigate('subscriptions');
        break;
      case 'filter-sub': case 'all-subs':
        state.filterSub = filter || 'all';
        render();
        break;
      case 'select-low':
        state.selected = new Set(data.low.map(r => r.id));
        toggleSelection();
        break;
      case 'clear-cuts':
        state.selected.clear();
        toggleSelection();
        break;
      case 'confirm-cuts': {
        const chosen = data.subs.filter(s => state.selected.has(s.id));
        const simData = F.simulation(data, chosen);
        if (chosen.length) confirmAction('cuts', '移出这 ' + chosen.length + ' 项固定订阅？',
          '本月起不再计入支出，预计每年节省 ' + yuan(simData.annual) + '。这里只修改本地账本，实际自动续费需在对应服务中关闭。',
          '确认移除', { ids: chosen.map(s => s.id), entries: chosen.map(s => s.name + ' · ' + yuan(F.annual(s)) + ' /年') });
        break;
      }
      case 'new-sub': show('subscription'); break;
      case 'edit-sub': if (sub) show('subscription', { sub }); break;
      case 'past-sub': if (sub) show('past-sub', { sub }); break;
      case 'remove-sub':
        if (sub) confirmAction(action, '删除订阅？', '「' + sub.name + '」从本月起移出固定支出。实际扣费请在服务商处取消。', '确认删除', { ids: [id] });
        break;
      case 'choose-tag':
        sheet.querySelector('input[name="frequency"]').value = value;
        sheet.querySelectorAll('.frequency button').forEach(el => el.setAttribute('aria-pressed', el === button));
        break;
      case 'switch-tag':
        if (sub) commit(currentBook => {
          F.changeSubscription(currentBook, id, { ...sub, low: !sub.low });
          if (sub.low) state.selected.delete(id);
        }, '');
        break;
      case 'reset-stress':
        state.change = 0; state.cut = state.byDue = false; state.point = null;
        updateForecast();
        break;
      case 'preset':
        state.change = +value; updateForecast();
        break;
      case 'due-mode':
        state.byDue = !state.byDue; updateForecast();
        break;
      case 'backup':
        saveFile(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }), '全部账本备份-' + F.today() + '.json');
        break;
      case 'import':
        $('#import-file').value = '';
        $('#import-file').click();
        break;
      case 'download': downloadReport(); break;
      case 'perform': perform(); break;
    }
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (target && !target.disabled) act(target);
  });
  document.addEventListener('input', event => {
    const el = event.target;
    if (el.id === 'change-income') { state.change = +el.value; updateForecast(); }
    if (sheet.contains(el)) {
      if (el.type === 'date') el.closest('.date-control').querySelector('.date-copy').textContent = Sheets.dateLabel(el.value);
      el.removeAttribute('aria-invalid');
      const error = sheet.querySelector('.form-error');
      if (error) error.hidden = true;
      if (modal?.type === 'subscription') previewCost();
    }
  });
  document.addEventListener('change', event => {
    const el = event.target;
    if (el.matches('.check-sub input')) {
      if (el.checked) state.selected.add(el.value);
      else state.selected.delete(el.value);
      toggleSelection();
      if (el.checked) {
        const bottom = el.closest('.subscription-row').getBoundingClientRect().bottom;
        const visible = window.innerHeight - parseFloat(getComputedStyle(sim).bottom) - sim.offsetHeight;
        if (bottom > visible - 8) window.scrollBy(0, bottom - visible + 8);
      }
    }
    if (el.id === 'cut-low') { state.cut = el.checked; updateForecast(); }
    if (el.id === 'import-file') readFile(el.files[0]);
  });
  document.addEventListener('keydown', event => {
    if (event.target.matches('[role="button"][data-action]') && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      act(event.target);
    }
    if (event.target.id === 'prediction') {
      const n = state.point ?? 12;
      const keys = { ArrowLeft: n - 1, ArrowRight: n + 1, Home: 0, End: 12 };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        state.point = F.clamp(keys[event.key], 0, 12);
        drawPrediction();
      }
    }
  });

  function inspectPoint(event) {
    const graph = event.target.closest('#prediction');
    if (!graph) return;
    const svg = graph.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const start = +svg.dataset.left;
    const x = event.clientX - rect.left - start;
    const i = F.clamp(Math.round(12 * x / (rect.width - start - svg.dataset.right)), 0, 12);
    if (i !== state.point) { state.point = i; drawPrediction(); }
  }
  main.addEventListener('pointerdown', e => {
    const target = e.target.closest('#prediction');
    if (target) { target.setPointerCapture(e.pointerId); inspectPoint(e); }
  });
  main.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || e.buttons) inspectPoint(e);
  });
  sheet.addEventListener('submit', event => {
    event.preventDefault();
    submit(event.target);
  });
  sheet.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  sheet.addEventListener('click', event => {
    if (event.target !== sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (event.clientY < rect.top || event.clientY > rect.bottom || event.clientX < rect.left || event.clientX > rect.right) dismiss();
  });

  window.addEventListener('storage', event => {
    if (event.key && event.key !== F.KEY) return;
    if (!event.newValue) {
      blocked = true;
      caution('本地数据已在其他页面被清除。当前为临时副本，请及时导出备份。');
      return;
    }
    try {
      const other = F.validate(JSON.parse(event.newValue));
      dismiss();
      if (other.active !== db.active) resetBookView();
      db = other;
      render();
      notify('账本已同步其他标签页的修改');
    } catch {
      blocked = true;
      caution('本地账本格式有误。已暂停写入，请导出备份并检查数据。');
    }
  });
  let lastDay = F.today();
  function checkDate() {
    const today = F.today();
    if (sheet.open || today === lastDay) return;
    if (state.month === lastDay.slice(0, 7)) state.month = F.current();
    lastDay = today;
    render();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDate(); });
  window.addEventListener('focus', checkDate);

  render();
})();

