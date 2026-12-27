/* ============================================================================
   فلوسي — التقارير
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtMonthAr, monthKeyNow, monthKeyShift, periodTotals,
  categoryTotals, dailySeries, monthlySeries, insights, totalBalance, walletBalance,
  pct,
} from './store.js';
import { icon } from './dom.js';
import { monthSwitcher } from './parts.js';
import { donut, bars, sparkline } from './charts.js';

export default {
  title: 'التقارير',

  render() {
    const month = app.ui.month || monthKeyNow();
    const tot = periodTotals(month);
    const cats = categoryTotals(month, 'expense');
    const incCats = categoryTotals(month, 'income');
    const series = dailySeries(month);
    const months = monthlySeries(6);
    const ins = insights(month);
    const wallets = app.db.wallets.filter((w) => !w.archived);
    const net = tot.income - tot.expense;

    if (!tot.count) {
      return `<div class="screen">
        ${monthSwitcher(month)}
        <div class="empty">
          <div class="empty__icon">${icon('chart', 'ico', 26)}</div>
          <h3>مفيش بيانات كفاية</h3>
          <p class="muted">سجّل كام حركة في ${esc(fmtMonthAr(month))} والتقارير هتترسم لوحدها.</p>
          <button class="btn btn--primary btn--sm" data-go="add">سجّل حركة</button>
        </div>
      </div>`;
    }

    return `
    <div class="screen">
      ${monthSwitcher(month)}

      <section class="card card--chart">
        <div class="card__head"><h2>فلوس ${esc(fmtMonthAr(month, false))} راحت فين</h2></div>
        <div class="donutwrap">
          <canvas id="donutChart" data-chart="donut" height="190"></canvas>
          <div class="donutcenter">
            <span class="muted">مصروف</span>
            <b>${fmtMoney(tot.expense)}</b>
            <span class="muted">${cats.length} تصنيف</span>
          </div>
        </div>
        <div class="legend">
          ${cats.slice(0, 6).map((c) => `<div class="legend__row">
            <i class="dot" style="background:${c.color}"></i>
            <span class="legend__name">${esc(c.name)}</span>
            <span class="legend__val">${fmtMoney(c.amountMinor)}</span>
            <span class="legend__pct muted">${Math.round(c.share * 100)}%</span>
          </div>`).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>دخل ومصروف</h2></div>
        <div class="kpis">
          <div class="kpi kpi--in"><span>دخل</span><b>${fmtMoney(tot.income)}</b></div>
          <div class="kpi kpi--out"><span>مصروف</span><b>${fmtMoney(tot.expense)}</b></div>
          <div class="kpi ${net >= 0 ? 'kpi--in' : 'kpi--out'}"><span>الصافي</span><b>${fmtMoney(net, { sign: true })}</b></div>
        </div>
        ${tot.income > 0 ? `<p class="muted" style="margin:10px 0 0">نسبة التوفير: <b>${pct(Math.max(0, net), tot.income)}%</b> من الدخل. ${net > 0 ? 'هدفك 10% على الأقل.' : 'مصروفك أكبر من دخلك الشهر ده.'}</p>` : ''}
      </section>

      <section class="card">
        <div class="card__head"><h2>مصروف كل يوم</h2><span class="muted">أعلى يوم ملوّن</span></div>
        <canvas id="dayBars" data-chart="days" height="150"></canvas>
        <div class="chartfoot">
          <span>أعلى يوم: <b>${fmtMoney(Math.max(...series.map((d) => d.expense)))}</b></span>
          <span>متوسط اليوم: <b>${fmtMoney(Math.round(series.reduce((s, d) => s + d.expense, 0) / Math.max(1, series.filter((d) => d.expense > 0).length || 1)))}</b></span>
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>آخر 6 شهور</h2></div>
        <canvas id="monthBars" data-chart="months" height="150"></canvas>
        <div class="chartfoot">
          <span>${months.map((m) => `<span class="minilabel">${fmtMonthAr(m.monthKey, false)}</span>`).join(' · ')}</span>
        </div>
      </section>

      ${ins.length ? `
      <section class="sec">
        <div class="sec-head"><h2>تحليل تلقائي</h2></div>
        ${ins.map((i) => `<div class="insight insight--${i.tone}">
          <span class="insight__ic">${icon(i.icon, 'ico', 16)}</span>
          <p>${esc(i.text)}</p>
        </div>`).join('')}
      </section>` : ''}

      ${incCats.length ? `
      <section class="card">
        <div class="card__head"><h2>مصادر الدخل</h2></div>
        ${incCats.map((c) => `<div class="prow">
          <div class="prow__top"><span class="prow__label"><i class="dot" style="background:${c.color}"></i>${esc(c.name)}</span>
          <span class="muted">${fmtMoney(c.amountMinor)} · ${Math.round(c.share * 100)}%</span></div>
          <div class="bar"><span style="width:${Math.min(100, Math.round(c.share * 100))}%;background:${c.color}"></span></div>
        </div>`).join('')}
      </section>` : ''}

      <section class="card">
        <div class="card__head"><h2>توزيع الفلوس على المحافظ</h2><span class="muted">${fmtMoney(totalBalance())} ج.م</span></div>
        ${wallets.map((w) => {
          const bal = walletBalance(w.id);
          const share = totalBalance() > 0 ? Math.max(0, Math.round((bal / totalBalance()) * 100)) : 0;
          return `<div class="prow">
            <div class="prow__top"><span class="prow__label"><i class="dot" style="background:${w.color}"></i>${esc(w.name)}</span>
            <span class="muted">${fmtMoney(bal)} · ${share}%</span></div>
            <div class="bar"><span style="width:${share}%;background:${w.color}"></span></div>
          </div>`;
        }).join('')}
      </section>

      <section class="note-card">
        <b>اقرأ الرقم صح</b>
        <p class="muted">المصروف لوحده مش مشكلة. المشكلة في تصنيف واحد بياكل نص الميزانية، أو في يوم واحد بياخد أسبوع كامل من الصرف.</p>
      </section>
    </div>`;
  },

  actions: {
    shiftMonth(el) {
      const dir = Number(el.dataset.dir || 1);
      const next = monthKeyShift(app.ui.month, dir);
      if (next > monthKeyNow()) return;
      app.ui.month = next;
      rerender();
    },
  },

  mount(root) {
    const month = app.ui.month || monthKeyNow();
    const cats = categoryTotals(month, 'expense');
    const series = dailySeries(month);
    const months = monthlySeries(6);

    const d = root.querySelector('#donutChart');
    if (d) {
      const draw = () => donut(d, cats.map((c) => ({ value: c.amountMinor, color: c.color })), { height: 190, center: '', centerSub: '' });
      d.__redraw = draw;
      requestAnimationFrame(draw);
    }

    const db = root.querySelector('#dayBars');
    if (db) {
      const maxIdx = series.reduce((bi, p, i) => (p.expense > series[bi].expense ? i : bi), 0);
      const draw = () => bars(db, series.map((p, i) => ({
        label: i + 1,
        value: p.expense,
        color: i === maxIdx ? 'var(--warn)' : undefined,
      })), { height: 150 });
      db.__redraw = draw;
      requestAnimationFrame(draw);
    }

    const mb = root.querySelector('#monthBars');
    if (mb) {
      const draw = () => bars(mb, months.map((m) => ({
        label: String(Number(m.monthKey.slice(5))),
        value: m.expense,
        color: m.monthKey === month ? 'var(--accent)' : undefined,
      })), { height: 150 });
      mb.__redraw = draw;
      requestAnimationFrame(draw);
    }

    window.addEventListener('resize', () => {
      [d, db, mb].forEach((c) => c && c.__redraw && c.__redraw());
    }, { once: true });
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
