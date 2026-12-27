/* ============================================================================
   فلوسي — دفتر الديون
   ========================================================================== */

import {
  app, esc, fmtMoney, addDebt, payDebt, debtTotals, toMinor, emit, fmtDateAr,
  daysBetween, todayISO,
} from './store.js';
import { icon, toast, openSheet, confirmDialog } from './dom.js';

export default {
  title: 'الديون',

  render() {
    const t = debtTotals();
    const debts = (app.db.debts || []).slice().sort((a, b) => Number(a.settled) - Number(b.settled));
    const mine = debts.filter((d) => d.direction === 'mine');
    const theirs = debts.filter((d) => d.direction === 'theirs');

    const card = (d) => {
      const rest = Math.max(0, d.amountMinor - (d.paidMinor || 0));
      const p = d.amountMinor ? Math.min(100, Math.round(((d.paidMinor || 0) / d.amountMinor) * 100)) : 0;
      const late = d.dueDate && !d.settled && d.dueDate < todayISO();
      return `<section class="debtcard ${d.settled ? 'is-settled' : ''}">
        <div class="debtcard__head">
          <span class="debtcard__ic ${d.direction === 'theirs' ? 'is-in' : 'is-out'}">${icon(d.direction === 'theirs' ? 'up' : 'down', 'ico', 18)}</span>
          <div class="debtcard__title">
            <b>${esc(d.person || 'بدون اسم')}</b>
            <span class="muted">${esc(fmtDateAr(d.date))}${d.dueDate ? ` · مستحق ${esc(fmtDateAr(d.dueDate))}` : ''}${d.note ? ` · ${esc(d.note)}` : ''}</span>
          </div>
          <span class="debtcard__amt ${d.direction === 'theirs' ? 'is-in' : 'is-out'}">${fmtMoney(rest)}</span>
        </div>
        ${d.paidMinor ? `<div class="bar"><span style="width:${p}%;background:var(--accent)"></span></div>
          <p class="muted" style="margin:6px 0 0">سدّدت ${fmtMoney(d.paidMinor)} من ${fmtMoney(d.amountMinor)} (${p}%)</p>` : ''}
        ${late ? `<p class="warnline">${icon('alert', 'ico', 14)} الموعد عدّى. اتكلم مع الطرف التاني قبل ما يتأخر أكتر.</p>` : ''}
        <div class="debtcard__actions">
          ${d.settled ? `<span class="badge badge--good">${icon('check', 'ico', 14)} خلص</span>` : `
            <button class="btn btn--primary btn--sm" data-act="pay" data-id="${d.id}">سدّد جزء</button>
            <button class="btn btn--ghost btn--sm" data-act="settle" data-id="${d.id}">خلص خلاص</button>`}
          <button class="iconbtn iconbtn--sm" data-act="del" data-id="${d.id}" aria-label="حذف">${icon('trash', 'ico', 16)}</button>
        </div>
      </section>`;
    };

    return `
    <div class="screen">
      <section class="card card--big">
        <div class="card__head"><h2>موقفك</h2></div>
        <div class="budget__nums">
          <div><span class="muted">عليّا</span><b class="is-out">${fmtMoney(t.mine)}</b></div>
          <div><span class="muted">ليّا</span><b class="is-in">${fmtMoney(t.theirs)}</b></div>
          <div><span class="muted">الصافي</span><b class="${t.net >= 0 ? 'is-in' : 'is-out'}">${fmtMoney(t.net, { sign: true })}</b></div>
        </div>
        <p class="muted" style="margin:10px 0 0">${t.mine > t.theirs ? 'عليك أكتر مما ليك. ابدأ بأصغر دين عشان تكسب زخم.' : t.theirs > t.mine ? 'ليك أكتر مما عليك. حاول تحصّل الأقدم الأول.' : 'متوازن.'}</p>
      </section>

      <div class="chips">
        <button class="chip chip--in" data-act="newDebt" data-value="theirs">${icon('plus', 'ico', 14)} ليّا عند حد</button>
        <button class="chip chip--out" data-act="newDebt" data-value="mine">${icon('plus', 'ico', 14)} عليّا لحد</button>
      </div>

      ${mine.length ? `<div class="sec-head"><h2>عليّا (${mine.length})</h2></div>${mine.map(card).join('')}` : ''}
      ${theirs.length ? `<div class="sec-head"><h2>ليّا عند الناس (${theirs.length})</h2></div>${theirs.map(card).join('')}` : ''}

      ${!debts.length ? `<div class="empty">
        <div class="empty__icon">${icon('users', 'ico', 26)}</div>
        <h3>مفيش ديون مسجّلة</h3>
        <p class="muted">لو عليك فلوس لحد أو ليك عند حد، سجّلها هنا. اللي بتخفيه بيكبر، واللي مكتوب بتحلّه.</p>
        <button class="btn btn--primary" data-act="newDebt" data-value="mine">سجّل دين</button>
      </div>` : ''}

      <section class="note-card">
        <b>ترتيب السداد</b>
        <p class="muted">«كرة الثلج»: سدّد الأصغر مبلغًا الأول. «الانهيار الجليدي»: سدّد الأعلى فايدة الأول. الأول بيبني زخم، والتاني بيوفّر فلوس أكتر.</p>
      </section>
    </div>`;
  },

  actions: {
    newDebt(el) {
      const dir = el.dataset.value === 'theirs' ? 'theirs' : 'mine';
      openSheet({
        title: dir === 'theirs' ? 'فلوس ليّا عند حد' : 'فلوس عليّا لحد',
        body: `
          <label class="field__label">اسم الشخص</label>
          <input class="input" id="dPerson" placeholder="مثال: أحمد" maxlength="40">
          <label class="field__label" style="margin-top:12px">المبلغ (جنيه)</label>
          <input class="input input--num" id="dAmount" type="number" inputmode="decimal" placeholder="0">
          <label class="field__label" style="margin-top:12px">تاريخ الاتفاق</label>
          <input class="input" id="dDate" type="date" value="${todayISO()}">
          <label class="field__label" style="margin-top:12px">موعد السداد (اختياري)</label>
          <input class="input" id="dDue" type="date">
          <label class="field__label" style="margin-top:12px">ملاحظة</label>
          <input class="input" id="dNote" placeholder="سبب الدين" maxlength="100">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="dSave">حفظ</button>`,
        onMount(el, close) {
          el.querySelector('#dSave').onclick = () => {
            const amount = toMinor(el.querySelector('#dAmount').value || 0);
            const person = el.querySelector('#dPerson').value.trim();
            if (!person) { toast('اكتب اسم الشخص.', 'warn'); return; }
            if (!(amount > 0)) { toast('اكتب المبلغ.', 'warn'); return; }
            addDebt({
              person, direction: dir, amountMinor: amount,
              date: el.querySelector('#dDate').value || todayISO(),
              dueDate: el.querySelector('#dDue').value || '',
              note: el.querySelector('#dNote').value.trim(),
            });
            close();
            toast('اتسجّل.', 'good');
            rerender();
          };
        },
      });
    },

    pay(el) {
      const d = app.db.debts.find((x) => x.id === el.dataset.id);
      if (!d) return;
      const rest = Math.max(0, d.amountMinor - (d.paidMinor || 0));
      openSheet({
        title: 'سداد جزء',
        body: `<p class="muted" style="margin:0 0 10px">الفاضل: ${fmtMoney(rest)} ج.م</p>
          <input class="input input--num input--xl" id="pAmt" type="number" inputmode="decimal" placeholder="0">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="pSave">سدّد</button>`,
        onMount(el2, close) {
          el2.querySelector('#pSave').onclick = () => {
            const amt = toMinor(el2.querySelector('#pAmt').value || 0);
            if (!(amt > 0)) { toast('اكتب مبلغ.', 'warn'); return; }
            payDebt(d.id, Math.min(amt, rest));
            close();
            toast('اتسجّل السداد.', 'good');
            rerender();
          };
        },
      });
    },

    settle(el) {
      const d = app.db.debts.find((x) => x.id === el.dataset.id);
      if (!d) return;
      payDebt(d.id, Math.max(0, d.amountMinor - (d.paidMinor || 0)));
      toast('خلص الدين.', 'good');
      rerender();
    },

    async del(el) {
      const d = app.db.debts.find((x) => x.id === el.dataset.id);
      if (!d) return;
      const ok = await confirmDialog({ title: 'تحذف الدين؟', message: `«${d.person}» هيتشال من الدفتر.`, confirmText: 'احذف', danger: true });
      if (!ok) return;
      app.db.debts = app.db.debts.filter((x) => x.id !== d.id);
      emit('debt:delete');
      rerender();
    },
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
