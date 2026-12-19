'use strict';

// Canvas-only artwork and typesetting. No DOM screenshot, image loading, or network step.
const Report = (() => {
  const { yuan, percent, months, colors } = UI;
  const ink = '#132134', muted = '#5f7182', teal = '#008e70', red = '#dc514c';
  const family = '-apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

  function draw(canvas, data) {
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    const { book, income, expense, net, runway, saving, fixedRate, score, breakdown, low, month } = data;
    const box = (x, y, w, h, radius, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
    };
    const circle = (x, y, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const path = (d, fill, stroke, width = 1) => {
      const p = new Path2D(d);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      if (stroke) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(p);
      }
    };
    const text = (string, x, y, size, weight = 500, color = ink, align = 'left', max = 950) => {
      ctx.font = weight + ' ' + size + 'px ' + family;
      const width = ctx.measureText(string).width;
      if (width > max) ctx.font = weight + ' ' + size * max / width + 'px ' + family;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(string, x, y, max);
    };
    const card = (y, h) => {
      ctx.save();
      ctx.shadowColor = '#1240520b';
      ctx.shadowOffsetY = 6;
      ctx.shadowBlur = 20;
      box(52, y, 976, h, 40, '#ffffff');
      ctx.restore();
    };

    box(0, 0, 1080, 1920, 0, '#f2f6f8');
    const sky = ctx.createLinearGradient(380, 372, 870, -40);
    sky.addColorStop(0, '#f2f6f8');
    sky.addColorStop(1, '#cff4eb');
    box(0, 0, 1080, 411, 0, sky);
    // Wind, hills and a small sailing boat, painted at final print resolution.
    circle(926, 125, 82, '#e8f5df');
    circle(926, 125, 69, '#ffdc92');
    path('M689 189q24-8 45-5 22-25 45-13 8-23 32-15t31 23q26-4 42 10ZM950 101q29-6 40-5 17-20 40-10t20 14h30v6H950Z', '#fafffc');
    path('M696 94q14-5 24 4 6-14 20-14m-10-30q9-5 15 2 7-10 15-9m-119 79q10-5 15 1 7-10 17-9', null, '#4b9688', 4);
    path('M493 283C644 213 731 254 853 202S988 174 1080 160V311H493Z', '#afe6d8');
    path('M539 282C666 275 717 242 793 240S925 267 1080 200V322H539Z', '#82d2bc');
    path('M401 274H1080V396H401Z', '#63cbbf');
    path('M554 302Q681 289 781 309T1080 308V405H554Z', '#3eb9ae');
    path('M872 134V299', null, '#24615e', 5);
    path('M865 154 799 280H865Z', '#ff9b62');
    path('M882 123Q948 170 982 277H881Z', '#fffefa');
    path('M782 290h218l-35 23H815Z', '#154f53');
    path('M750 297h17m36 19h183m-166 13h103m-214-47h50m215 43h70m-18-43h63', null, '#f3fffe', 4);
    const fog = ctx.createLinearGradient(395, 0, 804, 0);
    fog.addColorStop(0, '#f2f6f8');
    fog.addColorStop(1, '#f2f6f800');
    box(395, 222, 410, 192, 0, fog);
    const fade = ctx.createLinearGradient(0, 319, 0, 402);
    fade.addColorStop(0, '#f2f6f800');
    fade.addColorStop(1, '#f2f6f8');
    box(0, 319, 1080, 102, 0, fade);

    box(66, 57, 58, 58, 17, '#009877');
    path('M79 85V79q0-5 5-6l18-5v18Z', '#74e5c0');
    box(77, 76, 36, 27, 7, '#fff');
    path('M76 90h9l4-7 6 12 4.5-10 3 5H114', null, '#009877', 3.6);
    text('现金流与订阅体检仪', 142, 98, 30, 620);
    text(Finance.monthLabel(month), 458, 98, 29, 540, muted);
    text('月度财务体检简报', 62, 210, 68, 750);
    text(book.name, 67, 282, 34, 510, '#476076', 'left', 657);

    card(349, 567);
    text('本月净结余', 104, 436, 34, 550, muted);
    text(yuan(net), 99, 548, 100, 730, net < 0 ? red : net ? teal : ink, 'left', 550);
    text('收入', 106, 617, 29, 510, muted);
    text(yuan(income), 184, 617, 33, 640, ink, 'left', 197);
    text('支出', 412, 617, 29, 510, muted);
    text(yuan(expense), 490, 617, 33, 640, ink, 'left', 200);

    for (let i = 0; i < 42; i++) {
      const a = (-134 + i * 268 / 41) * Math.PI / 180;
      const point = r => [839 + r * Math.sin(a), 521 - r * Math.cos(a)];
      const active = i < Math.round(42 * score.total / 100);
      path(`M${point(104)} L${point(128)}`, null, active ? Charts.scoreColor(score.total) : '#e6ecee', 8.5);
    }
    text(String(score.total), 839, 530, 81, 740, ink, 'center');
    text('体检评分', 839, 583, 29, 500, muted, 'center');
    box(104, 656, 872, 2, 0, '#e7eef0');
    const metrics = [
      [104, '储蓄率', percent(saving)],
      [381, '固定成本 / 收入', percent(fixedRate)],
      [696, '零收入应急跑道', expense ? months(runway) + ' 个月' : '暂无支出']
    ];
    for (const [x, label, value] of metrics) {
      text(label, x, 723, 29, 500, muted);
      text(value, x, 788, 48, 680, x === 104 && saving < 0 ? red : ink, 'left', 265);
    }
    const health = score.total >= 50 || !(expense || income);
    const trend = net > 0 ? '持续累积' : net === 0 ? '收支持平' : '当前可撑 ' + months(data.normal) + ' 个月';
    box(96, 818, 888, 68, 18, health ? '#e9faf4' : '#fff1ed');
    path('M119 853h10l6-16 9 32 6-16h10', null, health ? teal : red, 4.4);
    text(data.diagnosis, 182, 863, 29, 550, health ? '#007358' : red, 'left', 487);
    text(trend, 949, 863, 28, 580, health ? '#007358' : red, 'right', 265);

    card(947, 570);
    text('主要支出分类', 104, 1030, 39, 680);
    text('按支出金额排序', 976, 1027, 27, 470, muted, 'right');
    if (!breakdown.length) {
      text('这个月还没有支出记录', 540, 1285, 35, 510, muted, 'center');
    }
    const list = breakdown.slice(0, 5);
    list.forEach((row, i) => {
      const distance = Math.min(127, 414 / list.length);
      const y = 1290 - distance * (list.length - 1) / 2 + distance * i;
      text(row.name, 104, y, 31, 560);
      text(yuan(row.amount), 804, y, 32, 650, ink, 'right', 445);
      text(percent(row.amount / expense), 976, y, 29, 480, muted, 'right');
      box(104, y + 18, 872, 14, 7, '#ebf0f4');
      box(104, y + 18, Math.max(14, 872 * row.amount / list[0].amount), 14, 7, colors[i]);
    });

    const sim = Finance.simulation(data, low);
    ctx.save();
    box(52, 1550, 976, 233, 39, '#0c5147');
    ctx.clip();
    for (let i = 0; i < 44; i++) {
      const y = 1670 + 6.6 * i;
      path(`M470 ${y}C637 ${y + 140} 820 ${y - 280} 1050 ${y - 155}`, null, '#7ee3c929', 1.75);
    }
    ctx.restore();
    text(low.length ? low.length + ' 项低频订阅每年可省' : '低频订阅每年可省', 104, 1625, 32, 550, '#e6fff3');
    text(yuan(sim.annual), 100, 1724, 75, 710, '#7ff1c8', 'left', 455);
    const hint = !low.length ? '暂无低频订阅' : !Number.isFinite(sim.extra) ? '移除后无月支出' :
      '应急跑道延长 ' + UI.extension(sim.extra);
    text(hint, 968, 1715, 31, 560, '#fff', 'right', 377);
    path('M75 1840q10 7 19 7v13q0 13-19 22-19-9-19-22v-13q9 0 19-7Zm-8 20 6 6 11-13', null, teal, 3.5);
    text('仅在本机生成 · 数据未上传', 112, 1870, 28, 500, muted);
    text(Finance.today().replaceAll('-', '.'), 1024, 1870, 28, 500, muted, 'right');
    return canvas;
  }

  return { draw };
})();

