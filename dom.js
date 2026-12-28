/* ============================================================================
   فلوسي — عناصر الواجهة المشتركة (dom.js)
   ========================================================================== */

import { esc, fmtMoney, groupDigits, app, toMinor } from './store.js';

/* --------------------------------- أيقونات -------------------------------- */

const P = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  plus: 'M12 5v14M5 12h14',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  more: 'M4 6h16M4 12h16M4 18h16',
  wallet: 'M3 8.5A2.5 2.5 0 0 1 5.5 6H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 16.5v-8Z M3 9h18 M16.5 13.5h.01',
  cash: 'M2 7h20v10H2z M12 12a2.5 2.5 0 1 0 0 .01',
  card: 'M2 6.5h20v11H2z M2 10.5h20 M6 15h3',
  phone: 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5Z M11 18.5h2',
  bank: 'M3 10 12 4l9 6M5 10v9h14v-9M9.5 19v-5h5v5',
  piggy: 'M4 13a7 7 0 0 1 7-7h3a6 6 0 0 1 5.6 3.8l1.4.6v3l-2 .7A7 7 0 0 1 16 18v2h-3v-1.5H9V20H6v-2.6A7 7 0 0 1 4 13Z M15 10.5h.01',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
  tag: 'M20.6 12.6 12 21l-9-9 8.4-8.4L21 3l-.4 9.6Z M16.5 7.5h.01',
  food: 'M6 3v8a2.5 2.5 0 0 0 5 0V3M8.5 11v10M17 3c-1.5 2-2 3.5-2 6 0 1.7.8 2.5 2 2.5s2-.8 2-2.5c0-2.5-.5-4-2-6ZM17 11.5V21',
  car: 'M5 16.5h14M4 16.5v-3l1.6-4.4A2 2 0 0 1 7.5 8h9a2 2 0 0 1 1.9 1.1L20 13.5v3M6.5 16.5v2M17.5 16.5v2M4 13.5h16',
  bus: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9H4V6Z M4 15h16v3H4z M7 8h10 M7.5 18v2M16.5 18v2',
  net: 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4',
  book: 'M4 4.5A1.5 1.5 0 0 1 5.5 3H19v18H5.5A1.5 1.5 0 0 1 4 19.5v-15Z M8 3v18',
  code: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
  gift: 'M4 11h16v10H4z M4 7h16v4H4z M12 7v14M12 7S9.5 7 8.5 6A2 2 0 0 1 12 4.2 2 2 0 0 1 15.5 6C14.5 7 12 7 12 7Z',
  health: 'M12 21s-7-4.5-7-9.5A4.5 4.5 0 0 1 12 8a4.5 4.5 0 0 1 7 3.5C19 16.5 12 21 12 21Z M12 11v4M10 13h4',
  shirt: 'M8 3 4 6l2 3 2-1v13h8V8l2 1 2-3-4-3-2 2h-4L8 3Z',
  coffee: 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z M17 9h2a2.5 2.5 0 0 1 0 5h-2 M4 21h13',
  home2: 'M3 10 12 3l9 7v10H3V10Z M9 20v-6h6v6',
  alert: 'M12 8v5M12 16.5h.01 M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  pie: 'M12 3a9 9 0 1 0 9 9h-9V3Z',
  check: 'M4 12.5 9 17.5 20 6.5',
  x: 'M6 6l12 12M18 6 6 18',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  edit: 'M4 20h4L20 8l-4-4L4 16v4Z',
  calendar: 'M4 6h16v15H4z M4 10h16M8 3v4M16 3v4',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z M15.5 15.5 21 21',
  filter: 'M3 5h18l-7 8v6l-4 2v-8L3 5Z',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  upload: 'M12 16V4M7 9l5-5 5 5M4 21h16',
  settings: 'M4 7h16M4 17h16M14.5 4.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z M9 14.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 2v2M12 20v2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4 4.2 19.8M19.8 4.2l-1.4 1.4',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 11v5M12 8h.01',
  sparkles: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z',
  left: 'M15 6l-6 6 6 6',
  back: 'M20.5 5.5H9L3 12l6 6.5h11.5a1 1 0 0 0 1-1v-11a1 1 0 0 0-1-1Z M17 9l-5 6M12 9l5 6',
  right: 'M9 6l6 6-6 6',
  flame: 'M12 22c4 0 6.5-2.7 6.5-6 0-4.5-4.5-6-4.5-11-3 1.5-4 4-4 6-1 0-2.5-1-2.5-3C5.5 10 5.5 12 5.5 16c0 3.3 2.5 6 6.5 6Z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l3 2',
  lock: 'M6 11h12v10H6z M9 11V7.5a3 3 0 0 1 6 0V11',
  install: 'M12 3v10M8 9l4 4 4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2',
  dots: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  play: 'M7 4l13 8-13 8V4Z',
  swap: 'M4 8h13l-3-3M20 16H7l3 3',
  bookmark: 'M6 3h12v18l-6-4-6 4V3Z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z',
  users: 'M16 19v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V19M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M17 4.2a3.5 3.5 0 0 1 0 6.6M22 19v-1.5a4 4 0 0 0-3-3.8',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z',
};

export function icon(name, cls = 'ico', size = 20) {
  const d = P[name] || P.dots;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

export const ICON_NAMES = Object.keys(P);

/* ---------------------------------- تنبيه -------------------------------- */

let toastTimer = null;
export function toast(msg, tone = 'info', action = null) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const ic = tone === 'good' ? 'check' : tone === 'warn' ? 'alert' : 'info';
  root.innerHTML = `<div class="toast toast--${tone}">${icon(ic, 'ico', 18)}<span>${esc(msg)}</span>${
    action ? `<button class="toast__action" type="button">${esc(action.label || 'تمام')}</button>` : ''
  }</div>`;
  const box = root.firstElementChild;
  if (action && action.onClick) {
    const b = box.querySelector('.toast__action');
    if (b) b.onclick = () => { clearTimeout(toastTimer); root.innerHTML = ''; action.onClick(); };
  }
  requestAnimationFrame(() => box.classList.add('is-in'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const t = root.firstElementChild;
    if (t) { t.classList.remove('is-in'); setTimeout(() => { root.innerHTML = ''; }, 220); }
  }, action ? 7000 : 2600);
}

export function haptic(ms = 12) {
  try {
    if (app.db.settings.haptic && navigator.vibrate) navigator.vibrate(ms);
  } catch (e) { /* لا شيء */ }
}

/* ------------------------------- الشيت السفلي ---------------------------- */

let sheetStack = [];

export function openSheet({ title = '', body = '', actions = '', onMount = null, size = 'auto', dismissable = true }) {
  const root = document.getElementById('sheet-root');
  const id = 'sheet_' + Date.now();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.dataset.sheetId = id;
  wrap.innerHTML = `
    <div class="sheet sheet--${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet__grab" aria-hidden="true"></div>
      ${title ? `<div class="sheet__head"><h2 class="sheet__title">${esc(title)}</h2>
        <button class="iconbtn" data-close="1" aria-label="إغلاق">${icon('x', 'ico', 18)}</button></div>` : ''}
      <div class="sheet__body">${body}</div>
      ${actions ? `<div class="sheet__actions">${actions}</div>` : ''}
    </div>`;
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('is-open'));
  sheetStack.push(wrap);
  document.body.classList.add('has-sheet');

  const close = () => {
    wrap.classList.remove('is-open');
    setTimeout(() => {
      wrap.remove();
      sheetStack = sheetStack.filter((s) => s !== wrap);
      if (!sheetStack.length) document.body.classList.remove('has-sheet');
    }, 220);
  };
  wrap.addEventListener('click', (e) => {
    if (!dismissable) return;
    if (e.target === wrap || e.target.closest('[data-close]')) close();
  });
  // Esc يقفل آخر شيت — ويرجّع التركيز للي فتحه
  const opener = document.activeElement;
  const onKey = (e) => {
    if (e.key === 'Escape' && sheetStack[sheetStack.length - 1] === wrap) {
      e.preventDefault();
      close();
    }
  };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('transitionend', () => {
    if (!wrap.isConnected) {
      document.removeEventListener('keydown', onKey);
      if (opener && opener.focus) { try { opener.focus(); } catch (err) { /* لا شيء */ } }
    }
  });
  if (onMount) onMount(wrap.firstElementChild, close);
  return { el: wrap.firstElementChild, close };
}

export function closeAllSheets() {
  [...sheetStack].forEach((w) => w.remove());
  sheetStack = [];
  document.body.classList.remove('has-sheet');
}

export function isSheetOpen() { return sheetStack.length > 0; }

/* ---------------------------------- تأكيد -------------------------------- */

export function confirmDialog({ title = 'متأكد؟', message = '', confirmText = 'أيوه', cancelText = 'إلغاء', danger = false }) {
  return new Promise((resolve) => {
    const s = openSheet({
      title,
      body: `<p class="muted" style="margin:2px 0 14px;line-height:1.7">${esc(message)}</p>`,
      actions: `<button class="btn btn--ghost" data-cancel="1">${esc(cancelText)}</button>
                <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-ok="1">${esc(confirmText)}</button>`,
      onMount(el, close) {
        el.querySelector('[data-ok]').onclick = () => { close(); resolve(true); };
        el.querySelector('[data-cancel]').onclick = () => { close(); resolve(false); };
        el.closest('.sheet-backdrop').addEventListener('click', (e) => {
          if (e.target.classList.contains('sheet-backdrop')) resolve(false);
        });
      },
    });
    return s;
  });
}

/* -------------------------------- لوحة الأرقام --------------------------- */

export function numpadHTML() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
  return `<div class="numpad" role="group" aria-label="لوحة الأرقام">
    ${keys.map((k) => k === 'del'
      ? `<button class="numpad__key numpad__key--del" data-act="np" data-np="del" aria-label="مسح رقم">${icon('back', 'ico', 22)}</button>`
      : `<button class="numpad__key" data-act="np" data-np="${k}">${k}</button>`).join('')}
  </div>`;
}

/** حالة إدخال مبلغ بسيطة: نص + تحويل لقرش */
export function amountInput(initial = '') {
  let raw = String(initial || '');
  return {
    get raw() { return raw; },
    get minor() { return toMinor(raw || 0); },
    get text() { return raw ? groupDigits(raw.split('.')[0] || '0') + (raw.includes('.') ? '.' + raw.split('.')[1] : '') : '0'; },
    set(v) { raw = String(v || ''); },
    press(k) {
      if (k === 'del') { raw = raw.slice(0, -1); return raw; }
      if (k === '.') {
        if (raw.includes('.')) return raw;
        raw = (raw || '0') + '.';
        return raw;
      }
      const [, dec] = raw.split('.');
      if (dec != null && dec.length >= 2) return raw;
      if (raw.replace('.', '').length >= 9) return raw;
      if (raw === '0') raw = '';
      raw += k;
      return raw;
    },
  };
}

/* ------------------------------- أدوات ملفات ----------------------------- */

export function downloadFile(filename, text, mime = 'application/json') {
  try {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (e) {
    toast('المتصفح مش قادر ينزّل الملف. جرّب من الكمبيوتر.', 'warn');
    return false;
  }
}

export function pickFile(accept = '.json,application/json') {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) { resolve(null); input.remove(); return; }
      const reader = new FileReader();
      reader.onload = () => { resolve({ name: f.name, text: String(reader.result || '') }); input.remove(); };
      reader.onerror = () => { resolve(null); input.remove(); };
      reader.readAsText(f);
    };
    input.click();
  });
}

/* --------------------------------- مساعدات ------------------------------- */

export function money(minor, opts = {}) {
  return fmtMoney(minor, opts);
}

export function pctBar(value, max, cls = '') {
  const p = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return `<div class="bar ${cls}"><span style="width:${p}%"></span></div>`;
}

export function emptyState({ iconName = 'sparkles', title = '', text = '', action = '' }) {
  return `<div class="empty">
    <div class="empty__icon">${icon(iconName, 'ico', 28)}</div>
    <h3>${esc(title)}</h3>
    <p class="muted">${esc(text)}</p>
    ${action}
  </div>`;
}

/* ------------------------------ منتقي التاريخ ---------------------------- */

export function pickDate(currentISO, cb) {
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const parse = (iso) => {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    return { y: y || new Date().getFullYear(), m: (m || 1) - 1, d: d || 1 };
  };
  const cur = parse(currentISO);
  let view = { y: cur.y, m: cur.m };
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const grid = () => {
    const first = new Date(view.y, view.m, 1);
    const startDow = first.getDay();
    const days = new Date(view.y, view.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startDow; i++) cells.push('');
    for (let d = 1; d <= days; d++) cells.push(d);
    const iso = (d) => `${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return `<div class="cal">
      <div class="cal__head">
        <button class="iconbtn iconbtn--sm" data-cal="prev" aria-label="الشهر السابق">${icon('right', 'ico', 16)}</button>
        <b>${MONTHS[view.m]} ${view.y}</b>
        <button class="iconbtn iconbtn--sm" data-cal="next" aria-label="الشهر التالي">${icon('left', 'ico', 16)}</button>
      </div>
      <div class="cal__dow">${DAYS.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cal__grid">
        ${cells.map((d) => d === '' ? '<span class="cal__empty"></span>' : `<button class="cal__day ${iso(d) === currentISO ? 'is-sel' : ''} ${iso(d) === todayIso ? 'is-today' : ''}" data-day="${iso(d)}">${d}</button>`).join('')}
      </div>
    </div>`;
  };

  const sheet = openSheet({
    title: 'اختار التاريخ',
    body: `<div id="calWrap">${grid()}</div>`,
    actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button>`,
    onMount(el) {
      const wire = () => {
        el.querySelectorAll('[data-cal]').forEach((b) => b.onclick = () => {
          if (b.dataset.cal === 'prev') {
            view = view.m === 0 ? { y: view.y - 1, m: 11 } : { y: view.y, m: view.m - 1 };
          } else {
            view = view.m === 11 ? { y: view.y + 1, m: 0 } : { y: view.y, m: view.m + 1 };
          }
          el.querySelector('#calWrap').innerHTML = grid();
          wire();
        });
        el.querySelectorAll('[data-day]').forEach((b) => b.onclick = () => {
          cb(b.dataset.day);
          sheet.close();
        });
      };
      wire();
    },
  });
  return sheet;
}

export function segmented(options, active) {
  return `<div class="segmented">${options.map((o) => `
    <button class="segmented__btn ${o.value === active ? 'is-active' : ''}" data-act="${o.act || ''}" data-value="${esc(o.value)}">${esc(o.label)}</button>`).join('')}
  </div>`;
}
