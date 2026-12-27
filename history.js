/* ============================================================================
   فلوسي — سجل الحركات
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtMonthAr, monthKeyNow, monthKeyShift, txnsInPeriod,
  periodTotals, categoryById, walletById, searchAll, fmtDateSmart,
} from './store.js';
import { icon } from './dom.js';
import { groupedTxns, monthSwitcher } from './parts.js';

const state = { kind: 'all', q: '', searchOpen: false, allTime: false };

export default {
  title: 'الحركات',

  render() {
    const month = app.ui.month || monthKeyNow();
    let list = state.allTime ? [...app.db.txns].sort((a, b) => b.date.localeCompare(a.date)) : txnsInPeriod(month);
    const tot = periodTotals(month);

    if (state.kind !== 'all') list = list.filter((t) => t.kind === state.kind);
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
        <button class="chip chip--scope ${state.allTime ? 'is-active' : ''}" data-act="toggleScope">${state.allTime ? 'كل الفترات' : 'الشهر ده'}</button>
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
