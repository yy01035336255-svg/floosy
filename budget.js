/* ============================================================================
   فلوسي — الميزانية والسقف اليومي
   ========================================================================== */

import {
  app, esc, fmtMoney, monthKeyNow, monthKeyShift, periodTotals, safeToSpend,
  periodDaysLeft, periodDaysPassed, categoryTotals, toMinor, save, emit, fmtMonthAr,
  monthSummary, carryOver, monthKeyOf, todayISO,
} from './store.js';
import { icon, toast, openSheet } from './dom.js';
import { monthSwitcher } from './parts.js';
import { BUDGET_TEMPLATES } from './seed.js';

export default {
  title: 'الميزانية',

  render() {
    const month = app.ui.month || monthKeyNow();
    const s = safeToSpend(month);
    const tot = periodTotals(month);
    const spentPct = s.budget > 0 ? Math.min(100, Math.round((s.spent / s.budget) * 100)) : 0;
    const passed = periodDaysPassed(month);
    const left = periodDaysLeft(month);
    const cats = categoryTotals(month, 'expense');

    return `
    <div class="screen">
      ${monthSwitcher(month)}

      <section class="card card--big">
        <div class="card__head"><h2>ميزانية ${esc(fmtMonthAr(month))}</h2>
          <button class="linkbtn" data-act="editBudget">تعديل</button></div>
        ${s.hasBudget ? `
          <div class="budget__nums">
            <div><span class="muted">الميزانية</span><b>${fmtMoney(s.budget)}</b></div>
            <div><span class="muted">اتصرف</span><b class="is-out">${fmtMoney(s.spent)}</b></div>
            <div><span class="muted">الفاضل</span><b class="${s.remaining < 0 ? 'is-out' : 'is-in'}">${fmtMoney(s.remaining)}</b></div>
          </div>
          <div class="bar bar--xl"><span style="width:${spentPct}%;background:${spentPct > 90 ? 'var(--danger)' : spentPct > 70 ? 'var(--warn)' : 'var(--accent)'}"></span></div>
          <p class="muted" style="margin:8px 0 0">عدّى ${passed} يوم · فاضل ${left} يوم · صرفت ${spentPct}% من الميزانية</p>
          ${s.remaining < 0 ? `<p class="warnline">${icon('alert', 'ico', 16)} تعديت الميزانية بـ ${fmtMoney(Math.abs(s.remaining))} ج.م. شوف أكبر بند وقلّله.</p>` : ''}
        ` : `
          <p class="muted" style="margin:6px 0 12px">لسه محددتش ميزانية للشهر. حدد رقم، والتطبيق يحسبلك سقف يومي تلقائي.</p>
          <button class="btn btn--primary" data-act="editBudget">حدّد ميزانية الشهر</button>
        `}
      </section>

      ${s.hasBudget ? `
      <section class="card">
        <div class="card__head"><h2>السقف اليومي</h2></div>
        <div class="safe__row">
          <div class="safe__num">${fmtMoney(s.perDay)}<span class="safe__cur">ج.م</span></div>
          <div class="safe__days">${app.db.settings.autoDailyLimit ? 'محسوب أوتوماتيك' : 'ثابت من إعداداتك'}<br>على ${s.daysLeft} يوم فاضل</div>
        </div>
        <div class="chips" style="margin-top:10px">
          <button class="chip ${app.db.settings.autoDailyLimit ? 'is-active' : ''}" data-act="modeAuto">تلقائي</button>
          <button class="chip ${!app.db.settings.autoDailyLimit ? 'is-active' : ''}" data-act="modeFixed">ثابت</button>
          ${!app.db.settings.autoDailyLimit ? `<button class="linkbtn" data-act="editDaily">تعديل الرقم</button>` : ''}
        </div>
        <p class="muted" style="margin:10px 0 0">${app.db.settings.autoDailyLimit
          ? 'التلقائي = (الفاضل من الميزانية ÷ الأيام الفاضلة). بيقل لو صرفت كتير، وبيزيد لو وفّرت.'
          : `الرقم الثابت: ${fmtMoney(app.db.settings.dailyLimitMinor)} ج.م في اليوم.`}</p>
      </section>` : ''}

      <section class="card">
        <div class="card__head"><h2>قالب تقسيم سريع</h2></div>
        <p class="muted" style="margin:0 0 10px">لو مش عارف تحدد كام، اختار قالب والتطبيق يحسبلك الأرقام من دخلك.</p>
        <div class="templates">
          ${BUDGET_TEMPLATES.map((t) => `
            <button class="template" data-act="useTemplate" data-value="${t.id}">
              <b>${esc(t.name)}</b>
              <span class="muted">${t.split.join(' / ')}%</span>
              <small>${esc(t.note)}</small>
            </button>`).join('')}
        </div>
      </section>

      ${cats.length ? `
      <section class="card">
        <div class="card__head"><h2>أكبر البنود الشهر ده</h2></div>
        ${cats.slice(0, 6).map((c) => `
          <div class="prow">
            <div class="prow__top">
              <span class="prow__label"><i class="dot" style="background:${c.color}"></i>${esc(c.name)}</span>
              <span class="muted">${fmtMoney(c.amountMinor)} · ${Math.round(c.share * 100)}%</span>
            </div>
            <div class="bar"><span style="width:${Math.min(100, Math.round(c.share * 100))}%;background:${c.color}"></span></div>
          </div>`).join('')}
      </section>` : ''}

      <button class="btn btn--ghost btn--block" data-act="closeMonth">${icon('check', 'ico', 18)} إغلاق الشهر — ملخص وترحيل المتبقي</button>

      <section class="note-card">
        <b>قاعدة عملية</b>
        <p class="muted">ميزانية الشهر من غير سقف يومي بتتنسى. الرقم اليومي هو اللي بتقرر بيه كل يوم: لو صرفت أقل النهاردة، النهاردة كسبان.</p>
      </section>
    </div>`;
  },

  actions: {
    closeMonth() {
      const month = app.ui.month || monthKeyNow();
      const s = monthSummary(month);
      const wallets = app.db.wallets.filter((w) => !w.archived);
      const remaining = s.remaining;
      openSheet({
        title: `ملخص ${fmtMonthAr(month)}`,
        body: `<div class="closegrid">
            <div><span class="muted">دخل</span><b class="is-in">${fmtMoney(s.income)}</b></div>
            <div><span class="muted">مصروف</span><b class="is-out">${fmtMoney(s.expense)}</b></div>
            <div><span class="muted">الصافي</span><b class="${s.net >= 0 ? 'is-in' : 'is-out'}">${fmtMoney(s.net, { sign: true })}</b></div>
            <div><span class="muted">متوسط اليوم</span><b>${fmtMoney(s.avgPerDay)}</b></div>
            <div><span class="muted">أيام فيها تسجيل</span><b>${s.activeDays} / ${s.days}</b></div>
            <div><span class="muted">المقارنة بالشهر اللي فات</span><b class="${s.vsPrev > 0 ? 'is-out' : 'is-in'}">${s.vsPrev > 0 ? '+' : ''}${s.vsPrev}%</b></div>
          </div>
          ${s.topCat ? `<p class="muted" style="margin:12px 0 0">أكبر بند: <b>${esc(s.topCat.name)}</b> — ${fmtMoney(s.topCat.amountMinor)} ج.م (${Math.round(s.topCat.share * 100)}%).</p>` : ''}
          ${s.budget > 0 ? `<p class="muted" style="margin:6px 0 0">${remaining > 0 ? `فاضل من الميزانية <b>${fmtMoney(remaining)}</b> ج.م. تحب ترحّله لمحفظة؟` : `تعديت الميزانية بـ <b>${fmtMoney(Math.abs(remaining))}</b> ج.م.`}</p>` : ''}
          ${remaining > 0 ? `
          <label class="field__label" style="margin-top:14px">المحفظة اللي هيستقبل المتبقي</label>
          <div class="chips">${wallets.map((w, i) => `<button class="chip ${i === 0 ? 'is-active' : ''}" data-cw="${w.id}" style="--chip:${w.color}">${esc(w.name)}</button>`).join('')}</div>` : ''}`,
        actions: `<button class="btn btn--ghost" data-close="1">تمام</button>
          ${remaining > 0 ? '<button class="btn btn--primary" id="carryBtn">رحّل المتبقي</button>' : ''}`,
        onMount(el, close) {
          let chosen = (wallets[0] || {}).id || '';
          el.querySelectorAll('[data-cw]').forEach((b) => b.onclick = () => {
            chosen = b.dataset.cw;
            el.querySelectorAll('[data-cw]').forEach((x) => x.classList.toggle('is-active', x === b));
          });
          const btn = el.querySelector('#carryBtn');
          if (btn) btn.onclick = () => {
            carryOver(month, remaining, chosen);
            close();
            toast('اترحّل المتبقي كدخل في المحفظة.', 'good');
            rerender();
          };
        },
      });
    },
    shiftMonth(el) {
      const dir = Number(el.dataset.dir || 1);
      const next = monthKeyShift(app.ui.month, dir);
      if (next > monthKeyNow()) return;
      app.ui.month = next;
      rerender();
    },

    editBudget() {
      const cur = app.db.settings.budgetMinor;
      openSheet({
        title: 'ميزانية الشهر',
        body: `<label class="field__label">المبلغ اللي عايز تصرفه الشهر ده (جنيه)</label>
          <input class="input input--num input--xl" id="bAmt" type="number" inputmode="decimal" step="1" placeholder="0" value="${cur ? cur / 100 : ''}">
          <p class="muted" style="margin:10px 0 0">حط رقم واقعي. لو دخلك 3000، ميزانية 3000 معناها إنك مش هتوفر حاجة — سيب 10% على الأقل.</p>`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="bSave">حفظ</button>`,
        onMount(el, close) {
          const inp = el.querySelector('#bAmt');
          inp.focus();
          el.querySelector('#bSave').onclick = () => {
            app.db.settings.budgetMinor = toMinor(inp.value || 0);
            emit('budget:set');
            close();
            toast('اتحفظت الميزانية.', 'good');
            rerender();
          };
        },
      });
    },

    editDaily() {
      openSheet({
        title: 'السقف اليومي الثابت',
        body: `<input class="input input--num input--xl" id="dAmt" type="number" inputmode="decimal" step="1" value="${app.db.settings.dailyLimitMinor / 100 || ''}">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="dSave">حفظ</button>`,
        onMount(el, close) {
          el.querySelector('#dSave').onclick = () => {
            app.db.settings.dailyLimitMinor = toMinor(el.querySelector('#dAmt').value || 0);
            app.db.settings.autoDailyLimit = false;
            emit('daily:set');
            close();
            rerender();
          };
        },
      });
    },

    modeAuto() {
      app.db.settings.autoDailyLimit = true;
      emit('daily:auto');
      rerender();
    },

    modeFixed() {
      app.db.settings.autoDailyLimit = false;
      if (!app.db.settings.dailyLimitMinor) {
        const s = safeToSpend(app.ui.month);
        app.db.settings.dailyLimitMinor = s.perDay || 0;
      }
      emit('daily:fixed');
      rerender();
    },

    useTemplate(el) {
      const tpl = BUDGET_TEMPLATES.find((t) => t.id === el.dataset.value);
      if (!tpl) return;
      const month = app.ui.month || monthKeyNow();
      const tot = periodTotals(month);
      const base = tot.income > 0 ? tot.income : app.db.settings.budgetMinor;
      if (!base) { toast('سجّل دخل الشهر الأول عشان نحسب النسب.', 'warn'); return; }
      openSheet({
        title: `قالب ${tpl.name}`,
        body: `<p class="muted" style="margin:0 0 12px">التقسيم هيتم على ${fmtMoney(base)} ج.م (${tot.income > 0 ? 'دخل الشهر' : 'الميزانية الحالية'}).</p>
          <div class="tpl-split">
            <div><span>احتياجات ${tpl.split[0]}%</span><b>${fmtMoney(Math.round(base * tpl.split[0] / 100))}</b></div>
            <div><span>كماليات ${tpl.split[1]}%</span><b>${fmtMoney(Math.round(base * tpl.split[1] / 100))}</b></div>
            <div><span>توفير ${tpl.split[2]}%</span><b>${fmtMoney(Math.round(base * tpl.split[2] / 100))}</b></div>
          </div>
          <p class="muted" style="margin:12px 0 0">هنحفظ الجزء الأول كـ«ميزانية الشهر» (احتياجات + كماليات)، وجزء التوفير هيتحسب مستقل.</p>`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="tApply">طبّق</button>`,
        onMount(el, close) {
          el.querySelector('#tApply').onclick = () => {
            const spendable = Math.round(base * (tpl.split[0] + tpl.split[1]) / 100);
            app.db.settings.budgetMinor = spendable;
            app.db.settings.savingTargetMinor = Math.round(base * tpl.split[2] / 100);
            emit('budget:template');
            close();
            toast('اتطبّق القالب.', 'good');
            rerender();
          };
        },
      });
    },
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
