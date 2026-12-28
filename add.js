/* ============================================================================
   فلوسي — إضافة / تعديل حركة
   ========================================================================== */

import {
  app, esc, fmtMoney, groupDigits, toMinor, addTxn, updateTxn, deleteTxn,
  categoriesOf, todayISO, addDaysISO, fmtDateAr, walletById, addCategory,
} from './store.js';
import { icon, toast, numpadHTML, haptic, confirmDialog, openSheet, pickDate } from './dom.js';
import { catChip } from './parts.js';

let form = null;

/** كلمات مفتاحية → تصنيف: بيسهّل التصنيف من غير ما تختار بإيدك */
const CAT_WORDS = [
  { cat: 'أكل وشرب', words: ['أكل', 'اكل', 'فطار', 'غدا', 'غداء', 'عشا', 'عشاء', 'كشري', 'ساندوتش', 'سندوتش', 'قهوة', 'قهوه', 'شاي', 'بقالة', 'بقاله', 'سوبر ماركت', 'سوبرماركت', 'مطعم', 'بيتزا', 'فراخ', 'لحمة', 'عصير', 'مياه', 'كولا'] },
  { cat: 'مواصلات', words: ['ميكروباص', 'ميكروبص', 'أتوبيس', 'اتوبيس', 'تاكسي', 'تاكسى', 'أوبر', 'اوبر', 'كريم', 'بنزين', 'سولار', 'مترو', 'توك توك', 'تكتك', 'مشوار', 'مشاوير', 'مواصلات'] },
  { cat: 'هدايا', words: ['هدية', 'هديه', 'عيد ميلاد', 'سبوع', 'خطوبة', 'فرح'] },
  { cat: 'موبايل ونت', words: ['باقة نت', 'باقه نت', 'انترنت', 'إنترنت', 'شحن رصيد', 'رصيد', 'فودافون', 'موبايل', 'خط جديد', 'باقة', 'باقه'] },
  { cat: 'دروس وكتب', words: ['كتاب', 'كتب', 'كورس', 'درس', 'دروس', 'مذكرة', 'مذكره', 'محاضرة', 'محاضره', 'سكشن', 'امتحان'] },
  { cat: 'برمجة وأدوات', words: ['برمجة', 'برمجه', 'اشتراك أداة', 'جيت هب', 'جيثب', 'دومين', 'استضافة', 'سيرفر', 'كوبايلوت', 'شات جي بي تي', 'chatgpt', 'api', 'أداة', 'اداة'] },
  { cat: 'خروجات', words: ['خروجة', 'خروجه', 'خروجات', 'سهرة', 'سهره', 'سينما', 'فيلم', 'قعدة', 'قعده', 'كافيه', 'كوفي', 'مول', 'لعب'] },
  { cat: 'لبس', words: ['تيشيرت', 'بنطلون', 'جزمه', 'جزمة', 'حزام', 'هدوم', 'لبس', 'قميص', 'كوتشي', 'شوز'] },
  { cat: 'صحة', words: ['دوا', 'دواء', 'صيدلية', 'صيدليه', 'دكتور', 'طبيب', 'تحليل', 'أشعة', 'اشعة', 'علاج', 'برد', 'صداع'] },
  { cat: 'البيت', words: ['بيت', 'البيت', 'كهربا', 'غاز', 'إيجار', 'ايجار', 'صيانة', 'صيانه', 'منظفات'] },
  ];

function suggestCategory(text, kind = 'expense') {
  const t = String(text || '').toLowerCase();
  if (!t) return '';
  const pool = app.db.categories.filter((c) => c.kind === kind);
  for (const group of CAT_WORDS) {
    if (!group.words.some((w) => t.includes(w.toLowerCase()))) continue;
    const hit = pool.find((c) => c.name === group.cat);
    if (hit) return hit.id;
  }
  return '';
}

function blank(kind = 'expense') {
  const wallets = app.db.wallets.filter((w) => !w.archived);
  return {
    id: '',
    kind,
    amountRaw: '',
    categoryId: (categoriesOf(kind === 'income' ? 'income' : 'expense')[0] || {}).id || '',
    walletId: (wallets[0] || {}).id || '',
    toWalletId: (wallets[1] || wallets[0] || {}).id || '',
    date: todayISO(),
    note: '',
    editing: false,
  };
}

function fromTxn(t) {
  return {
    id: t.id,
    kind: t.kind,
    amountRaw: (t.amountMinor / 100).toString(),
    categoryId: t.categoryId || '',
    walletId: t.walletId,
    toWalletId: t.toWalletId || '',
    date: t.date,
    note: t.note || '',
    editing: true,
  };
}

function amountText() {
  const raw = form.amountRaw || '';
  if (!raw) return '0';
  const [i, d] = raw.split('.');
  return groupDigits(i || '0') + (d != null ? '.' + d : '');
}

export default {
  title: 'حركة جديدة',

  topbar() {
    return `<div class="topbar__row">
      <button class="iconbtn" data-back="1" aria-label="رجوع">${icon('right', 'ico', 20)}</button>
      <h1 class="topbar__title">${form && form.editing ? 'تعديل الحركة' : 'حركة جديدة'}</h1>
      <span class="topbar__spacer"></span>
    </div>`;
  },

  render(params) {
    // مفتاح المسار: بيضمن إن فتح «دخل» بعد «مصروف» يبدأ فورم نضيف
    const key = params.id ? 'id:' + params.id : 'kind:' + (params.kind || 'expense');
    if (!form || form.__key !== key) {
      if (params.id) {
        const t = app.db.txns.find((x) => x.id === params.id);
        form = t ? fromTxn(t) : blank(params.kind || 'expense');
      } else {
        form = blank(params.kind || 'expense');
      }
      form.__key = key;
    }

    const wallets = app.db.wallets.filter((w) => !w.archived);
    const cats = categoriesOf(form.kind === 'income' ? 'income' : 'expense');
    const isTransfer = form.kind === 'transfer';

    if (!wallets.length) {
      return `<div class="screen"><div class="empty">
        <div class="empty__icon">${icon('wallet', 'ico', 26)}</div>
        <h3>محتاج محفظة الأول</h3><p class="muted">ضيف محفظة عشان تقدر تسجّل حركات.</p>
        <button class="btn btn--primary" data-go="accounts">ضيف محفظة</button>
      </div></div>`;
    }

    const kindBtn = (k, label, cls) => `<button class="segmented__btn ${form.kind === k ? 'is-active' : ''} ${cls}" data-act="setKind" data-value="${k}">${label}</button>`;

    return `
    <div class="screen screen--add">
      <div class="segmented segmented--3">
        ${kindBtn('expense', 'مصروف', 'seg--out')}
        ${kindBtn('income', 'دخل', 'seg--in')}
        ${kindBtn('transfer', 'تحويل', 'seg--move')}
      </div>

      <div class="amountbox amountbox--${form.kind}">
        <span class="amountbox__label">${isTransfer ? 'المبلغ المحوّل' : form.kind === 'income' ? 'المبلغ الداخل' : 'المبلغ المصروف'}</span>
        <div class="amountbox__value" id="amtDisplay">${amountText()}<span class="amountbox__cur">ج.م</span></div>
      </div>

      ${!isTransfer ? `
      <div class="field">
        <label class="field__label">التصنيف</label>
        <div class="catchips">
          ${cats.map((c) => catChip(c, { active: c.id === form.categoryId })).join('')}
          <button class="catchip catchip--add" data-act="newCat"><span class="catchip__ic">${icon('plus', 'ico', 18)}</span><span class="catchip__label">جديد</span></button>
        </div>
      </div>` : `
      <div class="field field--row">
        <div class="field__half">
          <label class="field__label">من محفظة</label>
          <div class="chips">${wallets.map((w) => `<button class="chip ${w.id === form.walletId ? 'is-active' : ''}" data-act="pickWallet" data-value="${w.id}" style="--chip:${w.color}">${esc(w.name)}</button>`).join('')}</div>
        </div>
        <div class="field__half">
          <label class="field__label">إلى محفظة</label>
          <div class="chips">${wallets.filter((w) => w.id !== form.walletId).map((w) => `<button class="chip ${w.id === form.toWalletId ? 'is-active' : ''}" data-act="pickTo" data-value="${w.id}" style="--chip:${w.color}">${esc(w.name)}</button>`).join('')}</div>
        </div>
      </div>`}

      ${numpadHTML()}

      ${!isTransfer ? `
      <div class="field">
        <label class="field__label">المحفظة</label>
        <div class="chips">
          ${wallets.map((w) => `<button class="chip ${w.id === form.walletId ? 'is-active' : ''}" data-act="pickWallet" data-value="${w.id}" style="--chip:${w.color}">${esc(w.name)}</button>`).join('')}
        </div>
      </div>` : ''}

      <div class="field field--row">
        <div class="field__half">
          <label class="field__label">التاريخ</label>
          <button class="input input--btn" data-act="pickDate">
            ${icon('calendar', 'ico', 16)}<span>${esc(fmtDateAr(form.date, true))}</span>
          </button>
          <div class="chips chips--sm" style="margin-top:6px">
            <button class="chip ${form.date === todayISO() ? 'is-active' : ''}" data-act="quickDate" data-value="0">النهاردة</button>
            <button class="chip ${form.date === addDaysISO(todayISO(), -1) ? 'is-active' : ''}" data-act="quickDate" data-value="-1">امبارح</button>
          </div>
        </div>
        <div class="field__half">
          <label class="field__label" for="fNote">ملاحظة</label>
          <input id="fNote" class="input" type="text" placeholder="مثال: غدا مع الشلة" maxlength="120" value="${esc(form.note)}">
        </div>
      </div>

      <div class="savebar">
        ${form.editing ? `<button class="btn btn--danger btn--ghost" data-act="del">حذف</button>` : ''}
        <button class="btn btn--primary btn--lg" data-act="save" id="saveBtn">${form.editing ? 'حفظ التعديل' : 'تسجيل الحركة'}</button>
      </div>
    </div>`;
  },

  actions: {
    setKind(el) {
      form.kind = el.dataset.value;
      if (form.kind !== 'transfer') {
        const cats = categoriesOf(form.kind === 'income' ? 'income' : 'expense');
        if (!cats.find((c) => c.id === form.categoryId)) form.categoryId = (cats[0] || {}).id || '';
      }
      rerender();
    },
    np(el) {
      const k = el.dataset.np;
      if (k === 'del') {
        form.amountRaw = form.amountRaw.slice(0, -1);
      } else if (k === '.') {
        if (!form.amountRaw.includes('.')) form.amountRaw = (form.amountRaw || '0') + '.';
      } else {
        const [, dec] = form.amountRaw.split('.');
        if (dec != null && dec.length >= 2) return;
        if (form.amountRaw.replace('.', '').length >= 9) return;
        if (form.amountRaw === '0') form.amountRaw = '';
        form.amountRaw += k;
      }
      haptic(6);
      const disp = document.getElementById('amtDisplay');
      if (disp) disp.innerHTML = `${amountText()}<span class="amountbox__cur">ج.م</span>`;
      const btn = document.getElementById('saveBtn');
      if (btn) btn.disabled = !(toMinor(form.amountRaw || 0) > 0);
    },
    pickCat(el) {
      form.categoryId = el.dataset.value;
      form.catTouched = true;
      rerender();
    },
    pickWallet(el) {
      form.walletId = el.dataset.value;
      if (form.toWalletId === form.walletId) {
        form.toWalletId = (app.db.wallets.find((w) => w.id !== form.walletId) || {}).id || '';
      }
      rerender();
    },
    pickTo(el) {
      form.toWalletId = el.dataset.value;
      rerender();
    },
    quickDate(el) {
      const d = Number(el.dataset.value);
      form.date = addDaysISO(todayISO(), d);
      rerender();
    },
    pickDate() {
      syncInputs();
      pickDate(form.date, (iso) => { form.date = iso; rerender(); });
    },
    newCat() {
      openNewCategory(form.kind === 'income' ? 'income' : 'expense', (cat) => {
        form.categoryId = cat.id;
        rerender();
      });
    },
    save() {
      syncInputs();
      const minor = toMinor(form.amountRaw || 0);
      if (!(minor > 0)) { toast('اكتب مبلغ الأول.', 'warn'); return; }
      if (form.kind === 'transfer' && form.walletId === form.toWalletId) {
        toast('اختار محفظتين مختلفتين للتحويل.', 'warn');
        return;
      }
      if (!form.walletId) { toast('اختار محفظة.', 'warn'); return; }

      let catId = form.categoryId;
      let autoPicked = null;
      if (form.kind === 'expense' && !form.catTouched && form.note) {
        const guess = suggestCategory(form.note, 'expense');
        if (guess) { catId = guess; autoPicked = (app.db.categories.find((c) => c.id === guess) || {}).name || null; }
      }
      const payload = {
        kind: form.kind,
        amountMinor: minor,
        categoryId: form.kind === 'transfer' ? '' : catId,
        walletId: form.walletId,
        toWalletId: form.kind === 'transfer' ? form.toWalletId : '',
        date: form.date,
        note: form.note,
      };
      if (form.editing) {
        updateTxn(form.id, payload);
        toast('اتعدّلت.', 'good');
      } else {
        addTxn(payload);
        toast(autoPicked ? 'اتسجّلت في «' + autoPicked + '» من الملاحظة.' : 'اتسجّلت. كمّل كده!', 'good');
      }
      haptic(20);
      form = null;
      location.hash = '#/home';
      setTimeout(() => window.dispatchEvent(new CustomEvent('floosy:rerender')), 60);
    },
    async del() {
      const ok = await confirmDialog({
        title: 'تحذف الحركة؟',
        message: 'الحركة هتتشال من السجل ومن حسابات المحفظة. مش ممكن ترجع.',
        confirmText: 'احذف',
        danger: true,
      });
      if (!ok) return;
      deleteTxn(form.id);
      form = null;
      toast('اتحذفت.', 'good');
      location.hash = '#/home';
      setTimeout(() => window.dispatchEvent(new CustomEvent('floosy:rerender')), 60);
    },
  },

  mount(root) {
    const note = root.querySelector('#fNote');
    if (note) {
      note.addEventListener('input', () => { form.note = note.value; });
      note.addEventListener('change', () => {
        form.note = note.value;
        if (form.catTouched || form.editing || form.kind === 'transfer') return;
        const guess = suggestCategory(form.note, 'expense');
        if (!guess || guess === form.categoryId) return;
        form.categoryId = guess;
        const cat = app.db.categories.find((c) => c.id === guess);
        rerender();
        if (cat) toast('اخترت «' + cat.name + '» من الملاحظة، غيّرها لو مش صح.', 'good');
      });
    }
    const btn = root.querySelector('#saveBtn');
    if (btn) btn.disabled = !(toMinor(form.amountRaw || 0) > 0);
  },
};

function syncInputs() {
  const note = document.getElementById('fNote');
  if (note) form.note = note.value;
}

function rerender() {
  window.dispatchEvent(new CustomEvent('floosy:rerender'));
}

export function openNewCategory(kind, cb) {
  const colors = ['#d9480f', '#0b5cad', '#6d28d9', '#a35a00', '#c92a3f', '#db2777', '#0369a1', '#475569'];
  const icons = ['tag', 'food', 'bus', 'net', 'book', 'code', 'coffee', 'gift', 'health', 'shirt', 'home2', 'dots'];
  let picked = colors[0];
  let pickedIcon = icons[0];
  const s = openSheet({
    title: 'تصنيف جديد',
    body: `
      <label class="field__label">اسم التصنيف</label>
      <input class="input" id="ncName" placeholder="مثال: قهوة الصبح" maxlength="30">
      <label class="field__label" style="margin-top:12px">الأيقونة</label>
      <div class="iconpick">${icons.map((n, i) => `<button class="iconpick__btn ${i === 0 ? 'is-active' : ''}" data-ic="${n}">${icon(n, 'ico', 18)}</button>`).join('')}</div>
      <label class="field__label" style="margin-top:12px">اللون</label>
      <div class="colorpick">${colors.map((c, i) => `<button class="colorpick__btn ${i === 0 ? 'is-active' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}</div>`,
    actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="ncSave">إضافة</button>`,
    onMount(el, close) {
      el.querySelectorAll('[data-ic]').forEach((b) => b.onclick = () => {
        pickedIcon = b.dataset.ic;
        el.querySelectorAll('[data-ic]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelectorAll('[data-color]').forEach((b) => b.onclick = () => {
        picked = b.dataset.color;
        el.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('is-active', x === b));
      });
      el.querySelector('#ncSave').onclick = () => {
        const name = el.querySelector('#ncName').value.trim();
        if (!name) { toast('اكتب اسم التصنيف.', 'warn'); return; }
        const cat = addCategory({ name, kind, icon: pickedIcon, color: picked });
        close();
        if (cb) cb(cat);
      };
    },
  });
  return s;
}
