/* ============================================================================
   فلوسي — سجل الحركات
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtMonthAr, monthKeyNow, monthKeyShift, txnsInPeriod,
  periodTotals, categoryById, walletById, searchAll, fmtDateSmart,
} from './store.js';
import { icon, openSheet, closeAllSheets } from './dom.js';
import { groupedTxns, monthSwitcher } from './parts.js';

const state = { kind: 'all', q: '', searchOpen: false, allTime: false, wallet: '', cat: '' };

export default {
  title: 'الحركات',

  render() {
    const month = app.ui.month || monthKeyNow();
    let list = state.allTime ? [...app.db.txns].sort((a, b) => b.date.localeCompare(a.date)) : txnsInPeriod(month);
    const tot = periodTotals(month);

    if (state.kind !== 'all') list = list.filter((t) => t.kind === state.kind);
    if (state.wallet) list = list.filter((t) => t.walletId === state.wallet || t.toWalletId === state.wallet);
    if (state.cat) list = list.filter((t) => t.categoryId === state.cat);
    if (state.allTime && state.q.trim()) {
      list = searchAll(state.q, 200).filter((t) => state.kind === 'all' || t.kind === state.kind);
    } else if (state.q.trim()) {
      const q = state.q.trim().toLowerCase();
      list = list.filter((t) => {
        const cat = categoryById(t.categoryId);
        const w = walletById(t.walletId);
        return (t.note || '').toLowerCase().includes(q)
          || (cat && cat.name.toLowerCase().includes(q))
          || (w && w.name.toLowerCase().includes(q))
          || String(t.amountMinor / 100).includes(q);
      });
    }

    const chips = [
      { v: 'all', l: 'الكل' },
      { v: 'expense', l: 'مصروف' },
      { v: 'income', l: 'دخل' },
      { v: 'transfer', l: 'تحويل' },
    ];

    return `
    <div class="screen">
      ${monthSwitcher(month)}

      <div class="searchrow">
        <div class="searchbox ${state.searchOpen ? 'is-open' : ''}">
          ${icon('search', 'ico', 18)}
          <input id="qInput" class="searchbox__input" type="search" placeholder="دوّر بملاحظة أو تصنيف أو مبلغ" value="${esc(state.q)}">
        </div>
      </div>

      <div class="chips chips--filter">
        ${chips.map((c) => `<button class="chip ${state.kind === c.v ? 'is-active' : ''}" data-act="setKind" data-value="${c.v}">${c.l}</button>`).join('')}
      </div>

      <div class="chips chips--filter">
        <button class="chip chip--scope ${state.allTime ? 'is-active' : ''}" data-act="toggleScope">${state.allTime ? 'كل الفترات' : 'الشهر ده'}</button>
        <button class="chip ${state.wallet ? 'is-active' : ''}" data-act="fWallet">${state.wallet ? esc((walletById(state.wallet) || {}).name || 'محفظة') : 'كل المحافظ'}</button>
        <button class="chip ${state.cat ? 'is-active' : ''}" data-act="fCat">${state.cat ? esc((categoryById(state.cat) || {}).name || 'تصنيف') : 'كل التصنيفات'}</button>
        ${state.wallet || state.cat ? `<button class="chip chip--clear" data-act="clearFilters">مسح الفلاتر</button>` : ''}
      </div>

      <div class="sumstrip">
        <div><span>دخل</span><b class="is-in">${fmtMoney(tot.income, { force: 'pos' })}</b></div>
        <div><span>مصروف</span><b class="is-out">${fmtMoney(tot.expense, { force: 'neg' })}</b></div>
        <div><span>الصافي</span><b class="${tot.net >= 0 ? 'is-in' : 'is-out'}">${fmtMoney(tot.net, { sign: true })}</b></div>
      </div>

      ${list.length ? groupedTxns(list) : `
        <div class="empty">
          <div class="empty__icon">${icon('search', 'ico', 26)}</div>
          <h3>مفيش نتايج</h3>
          <p class="muted">${state.q || state.kind !== 'all' ? 'جرّب تغيّر الفلتر أو كلمة البحث.' : `مفيش حركات في ${fmtMonthAr(month)}.`}</p>
          <button class="btn btn--primary btn--sm" data-go="add">سجّل حركة</button>
        </div>`}

      <button class="fab" data-go="add" aria-label="إضافة حركة">${icon('plus', 'ico', 26)}</button>
    </div>`;
  },

  actions: {
    toggleScope() {
      state.allTime = !state.allTime;
      rerender();
    },
    setKind(el) {
      state.kind = el.dataset.value;
      rerender();
    },
    fWallet() {
      const wallets = app.db.wallets.filter((w) => !w.archived);
      openSheet({
        title: 'فلتر بالمحفظة',
        body: `<div class="chips chips--wrap">
          <button class="chip ${!state.wallet ? 'is-active' : ''}" data-act="setWallet" data-value="">كل المحافظ</button>
          ${wallets.map((w) => `<button class="chip ${state.wallet === w.id ? 'is-active' : ''}" data-act="setWallet" data-value="${w.id}">${esc(w.name)}</button>`).join('')}
        </div>`,
      });
    },
    fCat() {
      const cats = app.db.categories;
      openSheet({
        title: 'فلتر بالتصنيف',
        body: `<div class="chips chips--wrap">
          <button class="chip ${!state.cat ? 'is-active' : ''}" data-act="setCat" data-value="">كل التصنيفات</button>
          ${cats.map((c) => `<button class="chip ${state.cat === c.id ? 'is-active' : ''}" data-act="setCat" data-value="${c.id}">${esc(c.name)}</button>`).join('')}
        </div>`,
      });
    },
    setWallet(el) {
      state.wallet = el.dataset.value || '';
      closeAllSheets();
      rerender();
    },
    setCat(el) {
      state.cat = el.dataset.value || '';
      closeAllSheets();
      rerender();
    },
    clearFilters() {
      state.wallet = '';
      state.cat = '';
      state.kind = 'all';
      rerender();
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
    const inp = root.querySelector('#qInput');
    if (inp) {
      let t = null;
      inp.addEventListener('input', () => {
        state.q = inp.value;
        clearTimeout(t);
        t = setTimeout(() => {
          const pos = inp.selectionStart;
          rerender();
          const again = document.querySelector('#qInput');
          if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
        }, 260);
      });
    }
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
