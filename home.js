/* ============================================================================
   فلوسي — الشاشة الرئيسية
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtMonthAr, monthKeyNow, monthKeyShift, totalBalance,
  periodTotals, safeToSpend, recentTxns, streakDays, budgetRemaining, dayTotals,
  todayISO, pct, walletById, quickPicks, addTxn, categoryById, needsDailyNudge,
  backupOverdue, pendingRecurring, markNudged, fmtDateSmart, categoryTotals,
} from './store.js';
import { icon, toast } from './dom.js';
import { txnList, sectionHead, monthSwitcher, bigNumber } from './parts.js';
import { tipOfDay } from './content.js';
import { VERSION } from './roadmap-data.js';

function greeting(name) {
  const h = new Date().getHours();
  const part = h < 5 ? 'لسه صاحي؟' : h < 12 ? 'صباح الفل' : h < 18 ? 'نهارك زي الفل' : 'مساء الفل';
  return name ? `${part} يا ${name}` : part;
}

function dayOfYear() {
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}

export default {
  title: 'الرئيسية',
  hideTabbar: false,

  render() {
    const db = app.db;
    const month = app.ui.month || monthKeyNow();
    const isNow = month === monthKeyNow();
    const tot = periodTotals(month);
    const balance = totalBalance();
    const safe = safeToSpend(month);
    const recent = recentTxns(5);
    const streak = streakDays();
    const name = db.profile.name || '';
    const tip = tipOfDay(dayOfYear() + 1);

    const picks = quickPicks(4);
    const todayTxns = db.txns.filter((t) => t.date === todayISO());
    const dueCount = pendingRecurring().length;

  const envSpent = new Map(categoryTotals(app.ui.month || monthKeyNow(), 'expense').map((c) => [c.id, c.amountMinor]));
  const envNear = (() => {
    let worst = null;
    for (const c of app.db.categories) {
      if (c.kind !== 'expense' || !(Number(c.budgetMinor) > 0)) continue;
      const spent = envSpent.get(c.id) || 0;
      const p = Math.round((spent / c.budgetMinor) * 100);
      if (p >= 80 && (!worst || p > worst.pct)) worst = { name: c.name, pct: p };
    }
    return worst;
  })();
    const backupDue = backupOverdue();
    const spentPct = safe.budget > 0 ? pct(safe.spent, safe.budget) : 0;
    const todayPct = safe.perDay > 0 ? pct(safe.todaySpent, safe.perDay) : 0;

    return `
    <div class="screen">
      <p class="greet">${esc(greeting(name))}</p>
      ${monthSwitcher(month)}

      <section class="hero">
        <div class="hero__label">الفلوس المتاحة دلوقتي</div>
        <div class="hero__amount">${bigNumber(balance)}</div>
        <div class="hero__wallets">${db.wallets.filter((w) => !w.archived).length} محافظ · ${db.txns.length} حركة مسجّلة</div>
        <div class="hero__split">
          <div class="hero__cell">
            <span>دخل ${esc(fmtMonthAr(month, false))}</span>
            <b class="is-in">${fmtMoney(tot.income, { force: 'pos' })}</b>
          </div>
          <div class="hero__cell">
            <span>مصروف ${esc(fmtMonthAr(month, false))}</span>
            <b class="is-out">${fmtMoney(tot.expense, { force: 'neg' })}</b>
          </div>
        </div>
      </section>

      <div class="quick">
        <button class="quick__btn quick__btn--out" data-go="add" data-kind="expense">
          <span class="quick__ic">${icon('down', 'ico', 20)}</span>
          <span>مصروف</span>
        </button>
        <button class="quick__btn quick__btn--in" data-go="add" data-kind="income">
          <span class="quick__ic">${icon('up', 'ico', 20)}</span>
          <span>دخل</span>
        </button>
        <button class="quick__btn quick__btn--move" data-go="add" data-kind="transfer">
          <span class="quick__ic">${icon('swap', 'ico', 20)}</span>
          <span>تحويل</span>
        </button>
      </div>

      <div class="quickpicks">
        <span class="quickpicks__label">إضافة بضغطة واحدة</span>
        <div class="chips chips--wrap">
          ${picks.map((p, i) => `<button class="chip chip--quick" data-act="quickAdd" data-idx="${i}">
            <b>${fmtMoney(p.amountMinor)}</b> ${esc(categoryById(p.categoryId)?.name || 'مصروف')}
          </button>`).join('')}
          <button class="chip chip--quick chip--more" data-go="add" data-kind="expense">مبلغ تاني</button>
        </div>
      </div>

      ${dueCount ? `<button class="banner banner--warn" data-go="recurring">
        ${icon('clock', 'ico', 18)}
        <span><b>${dueCount}</b> حركة متكررة مستحقة — اضغط لتسجيلها</span>
        ${icon('left', 'ico', 16)}
      </button>` : ''}

      ${!todayTxns.length ? `<div class="banner banner--soft">
        ${icon('bulb', 'ico', 18)}
        <span>لسه مفيش حركة النهاردة. ثانيتين وتسجّلها من فوق.</span>
      </div>` : ''}

      ${envNear ? `<button class="banner banner--warn" data-go="budget">
        ${icon('alert', 'ico', 18)}
        <span>مغلّف «${esc(envNear.name)}» وصل ${envNear.pct}%، خد بالك باقي الشهر.</span>
        ${icon('left', 'ico', 16)}
      </button>` : ''}

      ${backupDue ? `<button class="banner banner--soft" data-go="settings">
        ${icon('download', 'ico', 18)}
        <span>عدّى أسبوع من غير نسخة احتياطية. اضغط وصدّر نسخة.</span>
        ${icon('left', 'ico', 16)}
      </button>` : ''}

      ${safe.hasBudget ? `
      <section class="card card--safe">
        <div class="card__head">
          <h2>آمن للصرف النهاردة</h2>
          <button class="linkbtn" data-go="budget">تعديل الميزانية</button>
        </div>
        <div class="safe__row">
          <div class="safe__num">${fmtMoney(safe.todayLeft)}<span class="safe__cur">ج.م</span></div>
          <div class="safe__days">فاضل <b>${safe.daysLeft}</b> يوم<br>في الشهر</div>
        </div>
        <div class="bar bar--lg"><span style="width:${todayPct}%;background:${safe.over ? 'var(--danger)' : 'var(--accent)'}"></span></div>
        <p class="safe__meta">صرفت النهاردة <b>${fmtMoney(safe.todaySpent)}</b> من سقف <b>${fmtMoney(safe.perDay)}</b> ج.م${safe.over ? ' — تعديت السقف، خفّف بكرة' : ''}</p>

        <div class="split-line"></div>

        <div class="prow">
          <div class="prow__top"><span>ميزانية الشهر</span><span class="muted">${fmtMoney(safe.spent)} / ${fmtMoney(safe.budget)}</span></div>
          <div class="bar"><span style="width:${spentPct}%;background:${spentPct > 90 ? 'var(--danger)' : spentPct > 70 ? 'var(--warn)' : 'var(--accent)'}"></span></div>
        </div>
      </section>` : `
      <section class="card card--cta">
        <div class="cta__ic">${icon('target', 'ico', 22)}</div>
        <div class="cta__body">
          <h2>حدّد ميزانية الشهر</h2>
          <p class="muted">لما تحدد رقم، التطبيق يحسبلك سقف يومي ويقولك «آمن للصرف» كل يوم.</p>
        </div>
        <button class="btn btn--primary btn--sm" data-go="budget">يلا</button>
      </section>`}

      ${streak > 1 ? `<div class="streak">${icon('flame', 'ico', 16)} <b>${streak}</b> يوم متتابع بتسجّل. كمّل!</div>` : ''}

      <section class="card card--tip">
        <div class="tip__ic">${icon('bulb', 'ico', 18)}</div>
        <div>
          <span class="tip__label">نصيحة النهاردة</span>
          <p>${esc(tip)}</p>
        </div>
      </section>

      <section class="sec">
        ${sectionHead('آخر الحركات', `<button class="linkbtn" data-go="history">الكل ${icon('left', 'ico', 14)}</button>`)}
        ${recent.length ? txnList(recent) : `
          <div class="empty empty--sm">
            <div class="empty__icon">${icon('sparkles', 'ico', 24)}</div>
            <h3>لسه مفيش حركات</h3>
            <p class="muted">أول حركة بتسجّلها هي أول خطوة. اضغط «مصروف» وسجّل اللي صرفته النهاردة.</p>
            <button class="btn btn--primary btn--sm" data-go="add" data-kind="expense">سجّل أول مصروف</button>
          </div>`}
      </section>

      <section class="sec">
        ${sectionHead('تعلّم في دقيقة', `<button class="linkbtn" data-go="learn">المكتبة ${icon('left', 'ico', 14)}</button>`)}
        <button class="learncard" data-go="learn">
          <span class="learncard__ic">${icon('book', 'ico', 20)}</span>
          <span class="learncard__body">
            <b>16 مقال قصير عن الفلوس</b>
            <span class="muted">ميزانية، توفير، ديون، أمان المحافظ — كله أوفلاين</span>
          </span>
          ${icon('left', 'ico', 18)}
        </button>
      </section>

      <p class="footnote">فلوسي ${esc(VERSION)} · بياناتك محفوظة على جهازك بس</p>
    </div>`;
  },

  actions: {
    quickAdd(el) {
      const idx = Number(el.dataset.idx || 0);
      const p = quickPicks(4)[idx];
      if (!p) { toast('جرّب من زر «مصروف».', 'info'); return; }
      const cat = categoryById(p.categoryId);
      addTxn({
        kind: 'expense',
        amountMinor: p.amountMinor,
        categoryId: p.categoryId,
        walletId: p.walletId || (app.db.wallets[0] || {}).id,
        date: todayISO(),
        note: p.note || (cat ? cat.name : ''),
      });
      markNudged();
      toast(`اتسجّل ${fmtMoney(p.amountMinor)} — ${cat ? cat.name : 'مصروف'}`, 'good');
      window.dispatchEvent(new CustomEvent('floosy:rerender'));
    },
    shiftMonth(el) {
      const dir = Number(el.dataset.dir || 1);
      let next = monthKeyShift(app.ui.month, dir);
      if (next > monthKeyNow()) { toast('مش هنقدر نتقدّم عن الشهر الحالي.', 'info'); return; }
      app.ui.month = next;
      window.dispatchEvent(new CustomEvent('floosy:rerender'));
    },
  },

  mount(root, params) {
    // زر «مصروف / دخل / تحويل» بيبعت data-kind — نمرّره للموجّه
    root.querySelectorAll('[data-go="add"]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const kind = b.dataset.kind || 'expense';
        location.hash = `#/add?kind=${kind}`;
      }, { capture: true });
    });
  },
};
