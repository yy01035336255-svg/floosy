/* ============================================================================
   فلوسي — قطع واجهة مشتركة (parts.js)
   ========================================================================== */

import {
  app, esc, fmtMoney, fmtDateSmart, categoryById, walletById, fmtDateAr,
  groupDigits, fmtMonthAr, monthKeyNow,
} from './store.js';
import { icon } from './dom.js';

export function txnRow(t, opts = {}) {
  const cat = categoryById(t.categoryId);
  const wallet = walletById(t.walletId);
  const isTransfer = t.kind === 'transfer';
  const name = isTransfer
    ? `تحويل إلى ${walletById(t.toWalletId)?.name || 'محفظة'}`
    : (cat ? cat.name : (t.kind === 'income' ? 'دخل' : 'مصروف'));
  const color = isTransfer ? '#60a5fa' : (cat ? cat.color : '#94a3b8');
  const ic = isTransfer ? 'swap' : (cat ? cat.icon : 'tag');
  const force = t.kind === 'expense' ? 'neg' : (t.kind === 'income' ? 'pos' : undefined);
  const amountCls = t.kind === 'expense' ? 'is-out' : (t.kind === 'income' ? 'is-in' : 'is-move');
  const sub = [
    opts.showDate === false ? '' : fmtDateSmart(t.date),
    wallet ? wallet.name : '',
    t.note ? t.note : '',
  ].filter(Boolean).join(' · ');

  return `<button class="row" data-act="openTxn" data-id="${t.id}">
    <span class="row__icon" style="--c:${color}">${icon(ic, 'ico', 18)}</span>
    <span class="row__main">
      <span class="row__title">${esc(name)}</span>
      <span class="row__sub">${esc(sub)}</span>
    </span>
    <span class="row__amount ${amountCls}">${fmtMoney(t.amountMinor, { force })}</span>
  </button>`;
}

export function txnList(txns, opts = {}) {
  if (!txns.length) return '';
  return `<div class="list">${txns.map((t) => txnRow(t, opts)).join('')}</div>`;
}

export function groupByDate(txns) {
  const map = new Map();
  for (const t of txns) {
    if (!map.has(t.date)) map.set(t.date, []);
    map.get(t.date).push(t);
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

export function groupedTxns(txns) {
  return groupByDate(txns).map(([date, list]) => {
    const dayTotal = list.reduce((s, t) => s + (t.kind === 'expense' ? t.amountMinor : 0), 0);
    const dayIn = list.reduce((s, t) => s + (t.kind === 'income' ? t.amountMinor : 0), 0);
    return `<section class="daygroup">
      <header class="daygroup__head">
        <span>${esc(fmtDateAr(date, true))}</span>
        <span class="daygroup__sum">${list.length > 1 ? `${dayIn ? `<b class="is-in">${fmtMoney(dayIn, { force: 'pos' })}</b> ` : ''}${dayTotal ? `<b class="is-out">${fmtMoney(dayTotal, { force: 'neg' })}</b>` : ''}` : ''}</span>
      </header>
      ${txnList(list, { showDate: false })}
    </section>`;
  }).join('');
}

export function sectionHead(title, action = '') {
  return `<div class="sec-head"><h2>${esc(title)}</h2>${action}</div>`;
}

export function monthSwitcher(monthKey, act = 'shiftMonth') {
  return `<div class="monthsw">
    <button class="iconbtn iconbtn--sm" data-act="${act}" data-dir="-1" aria-label="الشهر السابق">${icon('right', 'ico', 18)}</button>
    <span class="monthsw__label">${esc(monthName(monthKey))}</span>
    <button class="iconbtn iconbtn--sm" data-act="${act}" data-dir="1" aria-label="الشهر التالي">${icon('left', 'ico', 18)}</button>
  </div>`;
}

function monthName(monthKey) {
  const now = monthKeyNow();
  if (monthKey === now) return `الشهر الحالي · ${fmtMonthAr(monthKey)}`;
  return fmtMonthAr(monthKey);
}

export function bigNumber(minor) {
  const v = Math.round(Number(minor) || 0);
  const neg = v < 0;
  const abs = Math.abs(v);
  const pounds = Math.floor(abs / 100);
  const cents = abs % 100;
  const whole = groupDigits(pounds);
  const centsHtml = cents ? `<span class="bignum__cents">.${String(cents).padStart(2, '0')}</span>` : '';
  return `<span class="bignum">${neg ? '-' : ''}${whole}${centsHtml}<span class="bignum__cur">ج.م</span></span>`;
}

export function chip(label, { active = false, act = '', value = '', color = '' } = {}) {
  return `<button class="chip ${active ? 'is-active' : ''}" ${act ? `data-act="${act}" data-value="${esc(value)}"` : ''}
    ${color ? `style="--chip:${color}"` : ''}>${esc(label)}</button>`;
}

export function catChip(cat, { active = false, act = 'pickCat' } = {}) {
  return `<button class="catchip ${active ? 'is-active' : ''}" data-act="${act}" data-value="${cat.id}" style="--c:${cat.color}">
    <span class="catchip__ic">${icon(cat.icon, 'ico', 18)}</span>
    <span class="catchip__label">${esc(cat.name)}</span>
  </button>`;
}

export function progressRow(label, value, max, color) {
  const p = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return `<div class="prow">
    <div class="prow__top"><span>${esc(label)}</span><span class="muted">${fmtMoney(value)} / ${fmtMoney(max)}</span></div>
    <div class="bar"><span style="width:${p}%;background:${color}"></span></div>
  </div>`;
}
