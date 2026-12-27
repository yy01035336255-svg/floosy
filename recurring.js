/* ============================================================================
   فلوسي — الحركات المتكررة
   ========================================================================== */

import {
  app, esc, fmtMoney, addRecurring, deleteRecurring, pendingRecurring, runRecurring,
  FREQ_LABEL, categoriesOf, toMinor, emit, todayISO, fmtDateAr, fmtDateSmart, categoryById,
} from './store.js';
import { icon, toast, openSheet, confirmDialog, pickDate } from './dom.js';
import { catChip } from './parts.js';

export default {
  title: 'الحركات المتكررة',

  render() {
    const list = app.db.recurring || [];
    const due = pendingRecurring();
    const wallets = app.db.wallets.filter((w) => !w.archived);

    return `
    <div class="screen">
      <section class="card card--cta">
        <div class="cta__ic">${icon('clock', 'ico', 22)}</div>
        <div class="cta__body">
          <h2>إيه دي؟</h2>
          <p class="muted">الإيجار، الاشتراك، الباقة، مصروف القهوة اليومي — أي حاجة بتتكرر. التطبيق يسجّلها لوحده في معادها أول ما تفتحه.</p>
        </div>
      </section>

      ${due.length ? `<div class="streak">${icon('alert', 'ico', 16)} فيه <b>${due.length}</b> حركة مستحقة. سجّلها دلوقتي.</div>
        <button class="btn btn--primary" data-act="runDue">سجّل ${due.length} حركة مستحقة</button>` : ''}

      ${list.length ? `<div class="list list--cards">
        ${list.map((r) => {
          const cat = categoryById(r.categoryId);
          const wallet = app.db.wallets.find((w) => w.id === r.walletId);
          const pend = due.filter((d) => d.rec.id === r.id).length;
          return `<button class="walletcard" data-act="edit" data-id="${r.id}">
            <span class="walletcard__ic" style="--c:${cat ? cat.color : '#94a3b8'}">${icon(r.freq === 'daily' ? 'clock' : 'calendar', 'ico', 19)}</span>
            <span class="walletcard__main">
              <span class="walletcard__name">${esc(r.name)}</span>
              <span class="walletcard__meta">${esc(FREQ_LABEL[r.freq])} · ${esc(wallet ? wallet.name : '—')}${r.lastPosted ? ` · آخر مرة ${esc(fmtDateSmart(r.lastPosted))}` : ' · لسه ما اشتغلتش'}${pend ? ` · مستحقة ${pend}` : ''}</span>
            </span>
            <span class="walletcard__amt ${r.kind === 'income' ? 'is-in' : 'is-out'}">${fmtMoney(r.amountMinor, { force: r.kind === 'income' ? 'pos' : 'neg' })}</span>
          </button>`;
        }).join('')}
      </div>` : `<div class="empty">
        <div class="empty__icon">${icon('clock', 'ico', 26)}</div>
        <h3>مفيش حركات متكررة</h3>
        <p class="muted">ضيف أول واحدة: اشتراك النت، باقة الموبايل، أو مصروف ثابت بيعيد نفسه كل شهر.</p>
      </div>`}

      <button class="btn btn--dashed" data-act="new">${icon('plus', 'ico', 18)} حركة متكررة جديدة</button>

      <section class="note-card">
        <b>ملاحظة مهمة</b>
        <p class="muted">التسجيل التلقائي بيحصل أول ما تفتح التطبيق. لو التطبيق مقفول أيام، أول ما تفتحه هيسجّل كل الأيام اللي فاتت مرة واحدة — مش هتتكرر.</p>
      </section>
    </div>`;
  },

  actions: {
    runDue() {
      const n = runRecurring();
      toast(`اتسجّلت ${n} حركة.`, 'good');
      rerender();
    },
    new() { openRecurringSheet(null); },
    edit(el) {
      const rec = app.db.recurring.find((r) => r.id === el.dataset.id);
      if (rec) openRecurringSheet(rec);
    },
  },
};

function openRecurringSheet(rec) {
  const isEdit = !!rec;
  const wallets = app.db.wallets.filter((w) => !w.archived);
  let freq = rec ? rec.freq : 'monthly';
  let catId = rec ? rec.categoryId : (categoriesOf('expense')[0] || {}).id;
  let walletId = rec ? rec.walletId : (wallets[0] || {}).id;
  let startDate = rec ? rec.startDate : todayISO();
  let kind = rec ? rec.kind : 'expense';

  openSheet({
    title: isEdit ? 'تعديل حركة متكررة' : 'حركة متكررة جديدة',
    body: `
      <label class="field__label">الاسم</label>
      <input class="input" id="rName" placeholder="مثال: اشتراك النت" maxlength="40" value="${rec ? esc(rec.name) : ''}">
      <label class="field__label" style="margin-top:10px">المبلغ (جنيه)</label>
      <input class="input input--num" id="rAmt" type="number" inputmode="decimal" placeholder="0" value="${rec ? rec.amountMinor / 100 : ''}">
      <label class="field__label" style="margin-top:10px">النوع</label>
      <div class="chips">
        <button class="chip ${kind === 'expense' ? 'is-active' : ''}" data-kind="expense">مصروف</button>
        <button class="chip ${kind === 'income' ? 'is-active' : ''}" data-kind="income">دخل</button>
      </div>
      <label class="field__label" style="margin-top:10px">التكرار</label>
      <div class="chips">
        ${['daily', 'weekly', 'monthly'].map((f) => `<button class="chip ${freq === f ? 'is-active' : ''}" data-freq="${f}">${FREQ_LABEL[f]}</button>`).join('')}
      </div>
      <label class="field__label" style="margin-top:10px">المحفظة</label>
      <div class="chips">
        ${wallets.map((w) => `<button class="chip ${walletId === w.id ? 'is-active' : ''}" data-wallet="${w.id}" style="--chip:${w.color}">${esc(w.name)}</button>`).join('')}
      </div>
      <label class="field__label" style="margin-top:10px">أول مرة تبدأ</label>
      <button class="input input--btn" id="rDate">${icon('calendar', 'ico', 16)}<span>${esc(fmtDateAr(startDate, true))}</span></button>`,
    actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button>
      ${isEdit ? '<button class="btn btn--danger btn--ghost" id="rDel">حذف</button>' : ''}
      <button class="btn btn--primary" id="rSave">حفظ</button>`,
    onMount(el, close) {
      el.querySelectorAll('[data-kind]').forEach((b) => b.onclick = () => {
        kind = b.dataset.kind;
        el.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('is-active', x === b));
        const cats = categoriesOf(kind === 'income' ? 'income' : 'expense');
        if (!cats.find((c) => c.id === catId)) catId = (cats[0] || {}).id || '';
      });
      el.querySelectorAll('[data-freq]').forEach((b) => b.onclick = () => {
        freq = b.dataset.freq;
        el.querySelectorAll('[data-freq]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelectorAll('[data-wallet]').forEach((b) => b.onclick = () => {
        walletId = b.dataset.wallet;
        el.querySelectorAll('[data-wallet]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelector('#rDate').onclick = () => pickDate(startDate, (iso) => {
        startDate = iso;
        el.querySelector('#rDate span').textContent = fmtDateAr(iso, true);
      });
      el.querySelector('#rSave').onclick = () => {
        const name = el.querySelector('#rName').value.trim();
        const amt = toMinor(el.querySelector('#rAmt').value || 0);
        if (!name) { toast('اكتب اسم الحركة.', 'warn'); return; }
        if (!(amt > 0)) { toast('اكتب المبلغ.', 'warn'); return; }
        const cats = categoriesOf(kind === 'income' ? 'income' : 'expense');
        if (!cats.find((c) => c.id === catId)) catId = (cats[0] || {}).id || '';
        if (isEdit) {
          Object.assign(rec, { name, amountMinor: amt, kind, categoryId: catId, walletId, freq, startDate });
          emit('recurring:update');
        } else {
          addRecurring({ name, amountMinor: amt, kind, categoryId: catId, walletId, freq, startDate });
        }
        close();
        toast('اتحفظت.', 'good');
        rerender();
      };
      const del = el.querySelector('#rDel');
      if (del) del.onclick = async () => {
        close();
        const ok = await confirmDialog({ title: 'تحذف الحركة المتكررة؟', message: 'الحركات اللي اتسجّلت قبل كده مش هتتأثر.', confirmText: 'احذف', danger: true });
        if (ok) { deleteRecurring(rec.id); rerender(); }
      };
    },
  });
}

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
