/* ============================================================================
   فلوسي — المحافظ
   ========================================================================== */

import {
  app, esc, fmtMoney, walletBalance, totalBalance, addWallet, walletById,
  toMinor, save, emit,
} from './store.js';
import { icon, toast, openSheet, confirmDialog } from './dom.js';
import { WALLET_TYPES } from './seed.js';

const TYPE_ICON = { cash: 'cash', phone: 'phone', bank: 'bank', card: 'card', saving: 'piggy' };

export default {
  title: 'المحافظ',

  render() {
    const wallets = app.db.wallets.filter((w) => !w.archived);
    const total = totalBalance();
    const saving = wallets.filter((w) => w.type === 'saving').reduce((s, w) => s + walletBalance(w.id), 0);

    return `
    <div class="screen">
      <section class="hero hero--sm">
        <div class="hero__label">إجمالي الفلوس في كل المحافظ</div>
        <div class="hero__amount hero__amount--md">${fmtMoney(total)}<span class="hero__cur">ج.م</span></div>
        <div class="hero__wallets">${wallets.length} محفظة${saving ? ` · منها ${fmtMoney(saving)} ج.م ادخار` : ''}</div>
      </section>

      <div class="list list--cards">
        ${wallets.map((w) => {
          const bal = walletBalance(w.id);
          const type = WALLET_TYPES.find((t) => t.value === w.type) || WALLET_TYPES[0];
          const txCount = app.db.txns.filter((t) => t.walletId === w.id || t.toWalletId === w.id).length;
          return `<button class="walletcard" data-act="editWallet" data-id="${w.id}">
            <span class="walletcard__ic" style="--c:${w.color}">${icon(TYPE_ICON[w.type] || 'wallet', 'ico', 20)}</span>
            <span class="walletcard__main">
              <span class="walletcard__name">${esc(w.name)}</span>
              <span class="walletcard__meta">${esc(type.label)} · ${txCount} حركة</span>
            </span>
            <span class="walletcard__amt ${bal < 0 ? 'is-out' : ''}">${fmtMoney(bal)}<small>ج.م</small></span>
          </button>`;
        }).join('')}
      </div>

      <button class="btn btn--dashed" data-act="newWallet">${icon('plus', 'ico', 18)} ضيف محفظة</button>

      <section class="note-card">
        <b>ليه أكتر من محفظة؟</b>
        <p class="muted">عشان تعرف فلوسك الحقيقية في كل مكان: كاش في إيدك، فودافون كاش، وانستاباي. ومحفظة «ادخار» منفصلة تتأكد إن اللي بتوفّره مش بيتصرف بالغلط.</p>
      </section>
    </div>`;
  },

  actions: {
    newWallet() { openWalletSheet(null); },
    editWallet(el) { openWalletSheet(walletById(el.dataset.id)); },
  },
};

export function openWalletSheet(wallet) {
  const isEdit = !!wallet;
  let type = wallet ? wallet.type : 'cash';
  const colors = ['#34d399', '#f87171', '#60a5fa', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#94a3b8'];
  let color = wallet ? wallet.color : colors[0];

  openSheet({
    title: isEdit ? 'تعديل المحفظة' : 'محفظة جديدة',
    body: `
      <label class="field__label">اسم المحفظة</label>
      <input class="input" id="wName" placeholder="مثال: كاش، فودافون كاش، ادخار" maxlength="30" value="${wallet ? esc(wallet.name) : ''}">
      <label class="field__label" style="margin-top:12px">النوع</label>
      <div class="chips">${WALLET_TYPES.map((t) => `<button class="chip ${t.value === type ? 'is-active' : ''}" data-type="${t.value}">${esc(t.label)}</button>`).join('')}</div>
      <label class="field__label" style="margin-top:12px">${isEdit ? 'الرصيد الافتتاحي' : 'الرصيد الحالي'}</label>
      <input class="input input--num" id="wOpen" type="number" inputmode="decimal" step="0.01" placeholder="0" value="${wallet ? (wallet.openingMinor / 100) : ''}">
      <label class="field__label" style="margin-top:12px">اللون</label>
      <div class="colorpick">${colors.map((c) => `<button class="colorpick__btn ${c === color ? 'is-active' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}</div>`,
    actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button>
      ${isEdit ? '<button class="btn btn--danger btn--ghost" id="wDel">حذف</button>' : ''}
      <button class="btn btn--primary" id="wSave">${isEdit ? 'حفظ' : 'إضافة'}</button>`,
    onMount(el, close) {
      el.querySelectorAll('[data-type]').forEach((b) => b.onclick = () => {
        type = b.dataset.type;
        el.querySelectorAll('[data-type]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelectorAll('[data-color]').forEach((b) => b.onclick = () => {
        color = b.dataset.color;
        el.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelector('#wSave').onclick = () => {
        const name = el.querySelector('#wName').value.trim();
        if (!name) { toast('اكتب اسم المحفظة.', 'warn'); return; }
        const opening = toMinor(el.querySelector('#wOpen').value || 0);
        if (isEdit) {
          const w = walletById(wallet.id);
          Object.assign(w, { name, type, color, openingMinor: opening });
          emit('wallet:update');
        } else {
          addWallet({ name, type, color, openingMinor: opening, icon: TYPE_ICON[type] });
        }
        close();
        toast(isEdit ? 'اتعدّلت.' : 'اتضافت.', 'good');
        rerender();
      };
      const del = el.querySelector('#wDel');
      if (del) del.onclick = async () => {
        const used = app.db.txns.filter((t) => t.walletId === wallet.id || t.toWalletId === wallet.id).length;
        close();
        const ok = await confirmDialog({
          title: 'تحذف المحفظة؟',
          message: used
            ? `المحفظة فيها ${used} حركة. لو حذفتها، الحركات دي هتتشال معاها من الحسابات. الأفضل تعملها «مؤرشفة» بدل الحذف.`
            : 'المحفظة فاضية، مفيش مشكلة.',
          confirmText: 'احذف',
          danger: true,
        });
        if (!ok) return;
        if (used) app.db.txns = app.db.txns.filter((t) => t.walletId !== wallet.id && t.toWalletId !== wallet.id);
        app.db.wallets = app.db.wallets.filter((w) => w.id !== wallet.id);
        emit('wallet:delete');
        toast('اتحذفت.', 'good');
        rerender();
      };
    },
  });
}

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
