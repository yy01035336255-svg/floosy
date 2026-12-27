/* ============================================================================
   فلوسي — التقارير
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtMonthAr, monthKeyNow, monthKeyShift, periodTotals,
  categoryTotals, dailySeries, monthlySeries, insights, totalBalance, walletBalance,
  pct, monthSummary,
} from './store.js';
import { icon, openSheet, toast } from './dom.js';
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

      <button class="btn btn--ghost btn--block btn--sm" data-act="summaryImage">${icon('download', 'ico', 16)} ملخص الشهر كصورة — ابعتها لأي حد</button>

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
    summaryImage() {
      const money = (v) => fmtMoney(v).replace(/[\u2066-\u2069]/g, '');
      const month = app.ui.month || monthKeyNow();
      const s = monthSummary(month);
      const scale = 2;
      const W = 360 * scale, H = 520 * scale;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.scale(scale, scale);
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      const F = (w, sz) => w + ' ' + sz + 'px "Segoe UI", Tahoma, "Noto Kufi Arabic", Arial, sans-serif';

      const g = ctx.createLinearGradient(0, 0, 360, 520);
      g.addColorStop(0, '#0a1322');
      g.addColorStop(1, '#0e1c2f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 360, 520);

      const glow = ctx.createRadialGradient(300, 40, 10, 300, 40, 220);
      glow.addColorStop(0, 'rgba(45,212,191,0.30)');
      glow.addColorStop(1, 'rgba(45,212,191,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 360, 520);

      ctx.fillStyle = '#2dd4bf';
      ctx.font = F('bold', 13);
      ctx.fillText('فلوسي', 328, 40);
      ctx.fillStyle = '#e7eef7';
      ctx.font = F('bold', 20);
      ctx.fillText('ملخص ' + fmtMonthAr(month), 328, 68);
      ctx.fillStyle = '#8ea3bb';
      ctx.font = F('normal', 11.5);
      ctx.fillText('دفتر مصاريفي · بيانات من جهازي', 328, 88);

      const net = s.income - s.expense;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(20, 106, 320, 92, 18); else ctx.rect(20, 106, 320, 92);
      ctx.fill();
      ctx.fillStyle = '#8ea3bb';
      ctx.font = F('normal', 11.5);
      ctx.fillText('الصافي', 328, 130);
      ctx.fillStyle = net >= 0 ? '#34d399' : '#fb7185';
      ctx.font = F('bold', 30);
      ctx.fillText((net >= 0 ? '+' : '-') + money(Math.abs(net)) + ' ج.م', 328, 166);
      if (s.budget > 0) {
        ctx.fillStyle = '#8ea3bb';
        ctx.font = F('normal', 11);
        ctx.fillText(s.remaining >= 0 ? 'فاضل من الميزانية ' + money(s.remaining) + ' ج.م' : 'تعديت الميزانية بـ ' + money(Math.abs(s.remaining)) + ' ج.م', 328, 186);
      }

      const rows = [
        ['دخل الشهر', money(s.income), '#34d399'],
        ['مصروف الشهر', '-' + money(s.expense), '#fb7185'],
        ['أكبر بند', s.topCat ? s.topCat.name + ' · ' + money(s.topCat.amountMinor) : '—', '#e7eef7'],
        ['نسبة التوفير', (s.income > 0 ? Math.round(((s.income - s.expense) / s.income) * 100) : 0) + '%', '#e7eef7'],
        ['متوسط اليوم', money(s.avgPerDay) + ' ج.م', '#e7eef7'],
        ['أيام فيها تسجيل', s.activeDays + ' من ' + s.days, '#e7eef7'],
      ];
      let y = 228;
      rows.forEach(([label, val, color], i) => {
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(16, y - 16, 328, 34, 10); else ctx.rect(16, y - 16, 328, 34);
          ctx.fill();
        }
        ctx.fillStyle = '#9db0c7';
        ctx.font = F('normal', 12.5);
        ctx.textAlign = 'right';
        ctx.fillText(label, 328, y + 6);
        ctx.fillStyle = color;
        ctx.font = F('bold', 13.5);
        ctx.textAlign = 'left';
        ctx.fillText(val, 32, y + 6);
        ctx.textAlign = 'right';
        y += 38;
      });

      ctx.fillStyle = '#64798f';
      ctx.font = F('normal', 10.5);
      ctx.textAlign = 'center';
      ctx.fillText('فلوسي · كل حاجة على جهازك، مفيش سيرفر ولا حساب', 180, 500);

      const fileName = 'floosy-' + month + '.png';
      const done = (blob, url) => {
        openSheet({
          title: 'ملخص ' + fmtMonthAr(month),
          body: '<img src="' + url + '" alt="ملخص الشهر" style="width:100%;border-radius:16px;display:block">' +
            '<p class="muted" style="margin:10px 0 0">تقدر تنزلها أو تبعتها واتساب.</p>',
          actions: '<button class="btn btn--ghost" data-close="1">تمام</button><button class="btn btn--primary" id="dlImg">تنزيل الصورة</button>',
          onMount(el, close) {
            el.querySelector('#dlImg').onclick = () => {
              const a = document.createElement('a');
              a.href = url;
              a.download = fileName;
              document.body.appendChild(a);
              a.click();
              a.remove();
              toast('اتنزّلت الصورة.', 'good');
            };
          },
        });
      };
      if (cv.toBlob) {
        cv.toBlob((blob) => done(blob, URL.createObjectURL(blob)), 'image/png');
      } else {
        done(null, cv.toDataURL('image/png'));
      }
    },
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
