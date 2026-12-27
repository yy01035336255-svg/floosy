/* ============================================================================
   فلوسي — خريطة التطوير ودفتر «الخطوة الجاية»
   ========================================================================== */

import { esc } from './store.js';
import { icon } from './dom.js';
import { PHASES, NEXT_STEPS, CHANGELOG, VERSION } from './roadmap-data.js';

export default {
  title: 'خريطة التطوير',

  render() {
    return `
    <div class="screen">
      <section class="card card--big">
        <div class="card__head"><h2>فلوسي ${esc(VERSION)}</h2><span class="badge badge--good">شغّال</span></div>
        <p class="muted" style="margin:0">ده دفتر حيّ جوه التطبيق: بيقول إيه اللي اتبنى، وإيه الخطوة الجاية بالظبط. مكتوب عشان أي حد يكمّل المشروع من غير ما يبدأ من الصفر.</p>
      </section>

      ${PHASES.map((ph) => `
      <section class="phase phase--${ph.state}">
        <header class="phase__head">
          <h2>${esc(ph.title)}</h2>
          <span class="badge ${ph.state === 'done' ? 'badge--good' : ph.state === 'next' ? 'badge--warn' : 'badge--muted'}">
            ${ph.state === 'done' ? 'خلصت' : ph.state === 'next' ? 'الجاية' : 'بعدين'}
          </span>
        </header>
        <ul class="phase__list">
          ${ph.items.map((it) => `<li class="phase__item phase__item--${it.s}">
            <span class="phase__mark">${it.s === 'done' ? icon('check', 'ico', 14) : icon('clock', 'ico', 14)}</span>
            <span>${esc(it.t)}</span>
          </li>`).join('')}
        </ul>
      </section>`).join('')}

      <section class="card">
        <div class="card__head"><h2>لو إنت الوكيل الجاي</h2></div>
        <ol class="steps">
          ${NEXT_STEPS.map((s) => `<li>${esc(s)}</li>`).join('')}
        </ol>
        <p class="muted small" style="margin:10px 0 0">النسخة الكاملة من الملاحظات دي في <b>ROADMAP.md</b> جوه المستودع، مع README فيه شكل الملفات.</p>
      </section>

      <section class="card">
        <div class="card__head"><h2>سجل التغييرات</h2></div>
        ${CHANGELOG.map((c) => `<div class="chg">
          <b>${esc(c.v)}</b><span class="muted">${esc(c.date)}</span>
          <p class="muted">${esc(c.note)}</p>
        </div>`).join('')}
      </section>

      <section class="note-card">
        <b>المبدأ</b>
        <p class="muted">أي إضافة جديدة لازم تكون مفيدة للمستخدم في يومه، وتشتغل أوفلاين، ومتكسّرش عرض 360. الشكل مهم، بس القيمة الأول.</p>
      </section>
    </div>`;
  },
};
