'use strict';

// 金额的存储和加减均以分为单位，日期均为用户所在时区的日历日期。
const Finance = (() => {
  const KEY = 'cashflow-health.v1';
  const LIMIT = 99999999999;
  const categories = {
    food: ['餐饮美食', 'food'], home: ['居家住房', 'home'], shop: ['日用购物', 'bag'],
    travel: ['交通出行', 'car'], software: ['软件订阅', 'laptop'], fun: ['休闲娱乐', 'game'],
    health: ['医疗健康', 'health'], study: ['学习教育', 'study'], social: ['人情往来', 'gift'],
    other: ['其他支出', 'grid'], goods: ['采购货款', 'box'], ads: ['投流推广', 'megaphone'],
    office: ['办公场地', 'building'], staff: ['工资社保', 'people'], ship: ['快递物流', 'truck'],
    salary: ['工资薪金', 'wallet'], design: ['设计项目', 'pen'], consulting: ['咨询服务', 'chat'],
    sales: ['店铺回款', 'shop'], service: ['服务收入', 'case'], bonus: ['奖金分红', 'gift'],
    return: ['投资收益', 'trend'], rent: ['租金收入', 'home'], refund: ['退款报销', 'receipt'],
    misc: ['其他收入', 'grid']
  };
  const outCategories = Object.keys(categories).slice(0, 15);
  const inCategories = Object.keys(categories).slice(15);
  const cycles = { 1: '月付', 3: '季付', 12: '年付' };
  const pad = n => String(n).padStart(2, '0');
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  };
  const current = () => today().slice(0, 7);
  const monthNumber = m => +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1);
  const offset = (m, n) => {
    const i = monthNumber(m) + n;
    return Math.floor(i / 12) + '-' + pad(i % 12 + 1);
  };
  const daysInMonth = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  const calendarDay = (m, day) => m + '-' + pad(Math.min(day, daysInMonth(m)));
  const dayKey = date => Date.parse(date + 'T00:00:00Z') / 86400000;
  const afterDays = (d, n) => new Date((dayKey(d) + n) * 86400000).toISOString().slice(0, 10);
  const monthLabel = m => m.slice(0, 4) + '年' + Number(m.slice(5, 7)) + '月';
  const dayLabel = d => Number(d.slice(5, 7)) + '月' + Number(d.slice(8, 10)) + '日';
  const id = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
  const activeBook = db => db.books.find(b => b.id === db.active);
  const annual = sub => sub.amount * (12 / sub.cycle);
  const monthly = sub => Math.round(sub.amount / sub.cycle);
  const sum = (rows, fn = r => r.amount) => rows.reduce((s, row) => s + fn(row), 0);
  const coverage = (reserve, cost) => cost > 0 ? reserve / cost : Infinity;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

  // 续费日从原始日期推算，短月只临时取月末。1 月 31 日的月付到 3 月仍在 31 日续费。
  function nextDue(sub, now = today()) {
    const start = sub.due.slice(0, 7);
    const step = sub.cycle;
    let n = Math.max(0, Math.floor((monthNumber(now) - monthNumber(start)) / step));
    const dueAt = i => calendarDay(offset(start, i * step), Number(sub.due.slice(8)));
    if (dueAt(n) < now) n++;
    const date = dueAt(n);
    return { date, days: dayKey(date) - dayKey(now) };
  }

  function emptyBook(name, reserve = 0, kind = 'custom') {
    return { id: id(), name, kind, reserve, entries: [], subscriptions: [], history: [] };
  }

  function demo(kind, now = today()) {
    const studio = kind === 'studio';
    const book = emptyBook(studio ? '小微电商工作室现金流' : '个人自由职业者月度账本',
      studio ? 24600000 : 7380000, kind);
    const month = now.slice(0, 7);
    // [类别, 元, 备注, 日期, 固定]，上两个月保留独立的示例数据供查看。
    const rows = studio ? [
      ['sales', 86200, '天猫店铺货款结算', 7], ['sales', 31700, '抖音小店结算', 12],
      ['service', 7900, '品牌联名设计费', 16],
      ['goods', 31500, '主推款补货', 4], ['goods', 12400, '新品首批尾款', 10],
      ['ads', 14800, '千川投放', 5], ['ads', 9000, '站内搜索广告', 13],
      ['staff', 31500, '团队工资', 9, true], ['staff', 7300, '五险一金', 15, true],
      ['office', 1020, '水电及物业', 8], ['ship', 8790, '快递月结', 11],
      ['ship', 1450, '纸箱与包装耗材', 14]
    ] : [
      ['design', 12800, '品牌识别设计尾款', 5], ['consulting', 3600, '产品设计咨询', 11],
      ['service', 2200, '商拍服务费', 16],
      ['home', 180, '水电燃气费', 8],
      ['food', 1380, '工作日午餐与咖啡', 6], ['food', 920, '生鲜采购', 12],
      ['food', 628, '周末聚餐', 15], ['food', 352, '面包房储值', 18],
      ['shop', 849, '机械键盘', 4], ['shop', 431, '生活用品', 9], ['shop', 1200, '换季衣物', 14],
      ['travel', 280, '公共交通充值', 3], ['travel', 420, '网约车', 7], ['travel', 780, '项目出差高铁', 17]
    ];
    for (let i = 0; i < 3; i++) {
      rows.forEach(([category, amount, note, day, fixed = false], j) => {
        const type = inCategories.includes(category) ? 'income' : 'expense';
        const rate = i === 0 || fixed ? 1 : 0.86 + ((j * 37 + i * 13) % 27) / 100;
        const date = calendarDay(offset(month, -i), i === 0 ? Math.min(Number(now.slice(8)), day) : day);
        book.entries.push({ id: id(), type, category, amount: Math.round(amount * rate) * 100, date, note, fixed });
      });
    }
    // [名称, 每期付款, 间隔月数, 距续费天数, 低频, 类别]
    const subs = studio ? [
      ['千图网企业版', 3600, 12, 2, true], ['智能客服', 1680, 3, 5, true],
      ['Midjourney', 432, 1, 12, true], ['数据分析工具', 14880, 12, 37, true],
      ['聚水潭 ERP', 18000, 12, 6], ['ChatGPT 团队版', 648, 1, 8],
      ['店铺 SaaS', 840, 3, 53], ['办公场地租金', 12800, 1, 14, false, 'office'],
      ['企业宽带', 2640, 12, 81, false, 'office']
    ] : [
      ['Midjourney', 216, 1, 3, true], ['Notion Plus', 696, 12, 15, true],
      ['腾讯视频 VIP', 78, 3, 6, true], ['阿里云服务器', 4272, 12, 32, true],
      ['ChatGPT Plus', 145, 1, 5], ['iCloud+', 21, 1, 9],
      ['Adobe 创意套件', 398, 1, 18], ['Figma 专业版', 120, 1, 23],
      ['公寓房租', 4800, 1, 12, false, 'home'], ['家庭宽带', 1440, 12, 49, false, 'home']
    ];
    for (const [name, amount, cycle, days, low = false, category = 'software'] of subs) {
      book.subscriptions.push({ id: id(), name, amount: amount * 100, cycle, low, category,
        due: afterDays(now, days), start: offset(month, -2) });
    }
    return book;
  }

  function initial() {
    const books = [demo('personal'), demo('studio')];
    return { version: 1, active: books[0].id, books };
  }

  function subsAt(book, month) {
    return book.subscriptions.concat(book.history).filter(s => s.start <= month && (!s.end || s.end > month));
  }

  // 从本月起变更固定扣费，不回写历史月份。
  function changeSubscription(book, subId, value, month = current()) {
    const i = book.subscriptions.findIndex(s => s.id === subId);
    if (i < 0) {
      if (value) book.subscriptions.unshift({ ...value, id: id(), start: month });
      return;
    }
    const old = book.subscriptions[i];
    if (old.start < month) book.history.push({ ...old, id: id(), end: month });
    if (value) book.subscriptions[i] = { ...value, id: subId, start: month };
    else book.subscriptions.splice(i, 1);
  }

  function scoreParts(income, expense, saving, fixedRate, runway) {
    const ratios = [
      income ? clamp(saving / 0.3) : 0,
      income || expense ? clamp(runway / 6) : 0,
      income ? clamp((0.75 - fixedRate) / 0.5) : 0
    ];
    // 先取总分，再按小数余数分配舍入差，保证每项都在自己的分值范围内。
    const exact = ratios.map((r, i) => r * [35, 35, 30][i]);
    const total = Math.round(sum(exact, n => n));
    const parts = exact.map(Math.floor);
    const gap = total - sum(parts, n => n);
    const priority = [0, 1, 2].sort((a, b) => (exact[b] - parts[b]) - (exact[a] - parts[a]));
    for (const i of priority.slice(0, gap)) parts[i]++;
    return { total, saving: parts[0], runway: parts[1], fixed: parts[2] };
  }

  function compute(book, month) {
    const subs = subsAt(book, month);
    const entries = book.entries.filter(e => e.date.startsWith(month));
    const allocations = subs.map(s => ({
      id: s.id, type: 'expense', category: s.category, amount: monthly(s), fixed: true,
      date: month + '-01', note: s.name, subscription: s
    }));
    const rows = entries.concat(allocations).sort((a, b) => b.date.localeCompare(a.date));
    const costs = rows.filter(r => r.type === 'expense');
    const income = sum(rows.filter(r => r.type === 'income'));
    const expense = sum(costs);
    const fixed = sum(costs.filter(r => r.fixed));
    const variable = expense - fixed;
    const net = income - expense;
    const saving = income ? net / income : null;
    const fixedRate = income ? fixed / income : null;
    const reserve = book.reserve;
    const runway = coverage(reserve, expense);
    const normal = coverage(reserve, -net);
    const low = subs.filter(s => s.low);
    const score = scoreParts(income, expense, saving, fixedRate, runway);
    const breakdown = outCategories.map(key => {
      const items = costs.filter(r => r.category === key);
      return { key, name: categories[key][0], amount: sum(items), items };
    }).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);
    let diagnosis = '记下本月收支，开始财务体检';
    if (expense || income) {
      if (!income) diagnosis = '还没有收入，先检查本月固定支出';
      else if (net < 0) diagnosis = '本月入不敷出，优先压缩固定开销';
      else if (net === 0) diagnosis = '收支持平，留出一些应急储备';
      else if (!expense) diagnosis = '补充本月支出，测算资金安全跑道';
      else if (runway < 3) diagnosis = '应急储备偏少，建议优先补充存款';
      else if (fixedRate > 0.5) diagnosis = '固定成本过半，建议精简长期扣费';
      else if (saving < 0.1) diagnosis = '本月结余较少，留意非必要开销';
      else if (low.length) diagnosis = '现金流稳健，可精简 ' + low.length + ' 项低频订阅';
      else diagnosis = '现金流稳健，继续保持储蓄习惯';
    }
    return { book, month, rows, subs, low, breakdown, income, expense, fixed, variable, net,
      saving, fixedRate, reserve, runway, normal, score, diagnosis };
  }

  function simulation(data, selected) {
    const cost = data.expense - sum(selected, monthly);
    const extra = cost === 0 ? Infinity : Math.max(0, coverage(data.reserve, cost) - data.runway);
    return { annual: sum(selected, annual), extra, cost, count: selected.length };
  }

  // 月均模式按每项四舍五入到分。按期扣费模式采用续费月的整笔金额。
  function predict(data, change, cut, byDue = false, fromMonth = current()) {
    const income = Math.round(data.income * (100 + change) / 100);
    const subs = data.subs.filter(s => !cut || !s.low);
    const basic = data.expense - sum(data.subs, monthly);
    const expense = basic + sum(subs, monthly);
    const net = income - expense;
    const points = [data.reserve];
    const start = monthNumber(fromMonth);
    for (let i = 1; i <= 12; i++) {
      const cost = byDue ? basic + sum(subs, s => {
        const distance = start + i - monthNumber(s.due);
        return distance >= 0 && distance % s.cycle === 0 ? s.amount : 0;
      }) : expense;
      points.push(points[i - 1] + income - cost);
    }
    const hit = points.findIndex((p, i) => i > 0 && (p < 0 || (p === 0 && points[i-1] > 0)));
    const final = points[12];
    const runway = coverage(data.reserve, -net);
    return { change, cut, byDue, income, expense, net, hit, runway, points, final, fromMonth };
  }

  // 备份只接收已知字段，通过全部校验后才允许整体替换。
  function validate(raw) {
    const check = value => {
      if (!value) throw new Error('备份格式或数据有误，请选择本应用导出的完整 JSON 备份。');
    };
    const fields = (o, list) => check(o && typeof o === 'object' &&
      Object.keys(o).length === list.length && list.every(k => Object.hasOwn(o, k)));
    const text = (s, n) => typeof s === 'string' && s.length <= n && !/[\u0000-\u001f]/.test(s);
    const name = (s, n) => text(s, n) && s.trim().length;
    const money = (value, min = 1) => Number.isSafeInteger(value) && value >= min && value <= LIMIT;
    const month = s => typeof s === 'string' && /^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(s);
    const date = s => typeof s === 'string' && s.length === 10 && month(s.slice(0, 7))
      && /^-\d{2}$/.test(s.slice(7)) && +s.slice(8) > 0 && +s.slice(8) <= daysInMonth(s.slice(0, 7));
    const ids = new Set();
    const identity = s => {
      check(typeof s === 'string' && /^[a-z0-9_-]{1,60}$/i.test(s) && !ids.has(s));
      ids.add(s);
    };
    fields(raw, ['version', 'books', 'active']);
    check(raw.version === 1 && Array.isArray(raw.books) && raw.books.length);
    const kinds = new Set();
    for (const b of raw.books) {
      fields(b, ['id', 'name', 'kind', 'reserve', 'entries', 'subscriptions', 'history']);
      check(name(b.name, 32) && ['custom', 'personal', 'studio'].includes(b.kind) && money(b.reserve, 0));
      check(b.kind === 'custom' || !kinds.has(b.kind));
      kinds.add(b.kind);
      identity(b.id);
      check([b.entries, b.subscriptions, b.history].every(Array.isArray));
      for (const e of b.entries) {
        fields(e, ['id', 'type', 'category', 'note', 'date', 'fixed', 'amount']);
        identity(e.id);
        check((e.type === 'income' && inCategories.includes(e.category) && !e.fixed) ||
          (e.type === 'expense' && outCategories.includes(e.category)));
        check(text(e.note, 80) && date(e.date) && typeof e.fixed === 'boolean' && money(e.amount));
      }
      for (const group of [b.subscriptions, b.history]) {
        for (const s of group) {
          const keys = ['id', 'name', 'amount', 'cycle', 'low', 'category', 'due', 'start'];
          if (group === b.history) {
            keys.push('end');
            check(month(s.end) && s.end > s.start);
          }
          fields(s, keys);
          identity(s.id);
          check(name(s.name, 32) && money(s.amount) && [1, 3, 12].includes(s.cycle));
          check(typeof s.low === 'boolean' && outCategories.includes(s.category) && date(s.due) && month(s.start));
        }
      }
      check(sum(b.entries) + sum(b.subscriptions) + sum(b.history) <= 4e13);
    }
    check(activeBook(raw) && kinds.has('personal') && kinds.has('studio'));
    return raw;
  }

  function readAmount(value, allowZero = false) {
    const s = String(value).trim().replaceAll('，', ',').replace('。', '.');
    if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})?(?:\.\d{0,2})?$/.test(s) || !/\d/.test(s)) return null;
    const n = Math.round(Number(s.replaceAll(',', '')) * 100);
    return n > LIMIT || (!allowZero && n === 0) ? null : n;
  }

  return { KEY, LIMIT, categories, outCategories, inCategories, cycles, today, current, offset, calendarDay,
    dayLabel, monthLabel, pad, id, activeBook, annual, monthly, sum, coverage, clamp, nextDue, emptyBook, demo,
    initial, changeSubscription, compute, simulation, predict, validate, readAmount };
})();
