/* ============================================================================
   فلوسي — أهداف التوفير
   ========================================================================== */

import {
  app, esc, fmtMoney, addGoal, contributeGoal, goalTotals, toMinor, emit,
  todayISO, daysBetween, fmtDateAr,
} from './store.js';
import { icon, toast, openSheet, confirmDialog } from './dom.js';

export default {
  title: 'الأهداف',

  render() {
    const t = goalTotals();
    const goals = app.db.goals || [];

    return `
    <div class="screen">
      <section class="hero hero--sm">
        <div class="hero__label">اتحوّش من الأهداف</div>
        <div class="hero__amount hero__amount--md">${fmtMoney(t.saved)}<span class="hero__cur">من ${fmtMoney(t.target)}</span></div>
        <div class="bar bar--lg" style="margin-top:12px"><span style="width:${t.pct}%;background:var(--accent)"></span></div>
        <div class="hero__wallets">${goals.length} هدف · ${t.pct}% خلصت</div>
      </section>

      ${goals.length ? goals.map((g) => {
        const p = g.targetMinor > 0 ? Math.min(100, Math.round((g.savedMinor / g.targetMinor) * 100)) : 0;
        const left = Math.max(0, g.targetMinor - g.savedMinor);
        const days = g.deadline ? daysBetween(todayISO(), g.deadline) : 0;
        const weeks = Math.max(1, Math.ceil(days / 7));
        const perWeek = days > 0 ? Math.ceil(left / weeks) : 0;
        return `<section class="goalcard">
          <div class="goalcard__head">
            <span class="goalcard__ic" style="--c:${g.color}">${icon(g.icon || 'target', 'ico', 20)}</span>
            <div class="goalcard__title">
              <b>${esc(g.name)}</b>
              <span class="muted">${g.deadline ? `لحد ${esc(fmtDateAr(g.deadline))} · ${days > 0 ? days + ' يوم فاضل' : 'الموعد عدّى'}` : 'من غير موعد'}</span>
            </div>
            <button class="iconbtn iconbtn--sm" data-act="delGoal" data-id="${g.id}" aria-label="حذف">${icon('trash', 'ico', 16)}</button>
          </div>
          <div class="bar bar--lg"><span style="width:${p}%;background:${g.color}"></span></div>
          <div class="goalcard__nums">
            <span><b>${fmtMoney(g.savedMinor)}</b> <small class="muted">اتحوّش</small></span>
            <span><b>${fmtMoney(left)}</b> <small class="muted">فاضل</small></span>
            <span><b>${p}%</b> <small class="muted">خلص</small></span>
          </div>
          ${days > 0 ? `<p class="goalcard__hint">${icon('bulb', 'ico', 14)} محتاج تحوّش <b>${fmtMoney(perWeek)}</b> ج.م في الأسبوع (${fmtMoney(Math.ceil(perWeek / 7))} في اليوم) عشان توصل في الوقت.</p>` : ''}
          <button class="btn btn--primary btn--sm" data-act="addMoney" data-id="${g.id}">حوّش مبلغ</button>
        </section>`;
      }).join('') : `
        <div class="empty">
          <div class="empty__icon">${icon('target', 'ico', 26)}</div>
          <h3>مفيش أهداف لسه</h3>
          <p class="muted">الهدف من غير رقم وتاريخ أمنية. ابدأ بهدف واحد واضح: موبايل، لابتوب، كورس، أو صندوق طوارئ.</p>
          <button class="btn btn--primary" data-act="newGoal">اعمل أول هدف</button>
        </div>`}

      ${goals.length ? `<button class="btn btn--dashed" data-act="newGoal">${icon('plus', 'ico', 18)} هدف جديد</button>` : ''}

      <section class="note-card">
        <b>هدف صندوق الطوارئ</b>
        <p class="muted">أول هدف ينصح بيه دايمًا: مصروف شهر كامل. ده اللي بيمنعك تستلف أول ما يحصل طارئ.</p>
      </section>
    </div>`;
  },

  actions: {
    newGoal() {
      openSheet({
        title: 'هدف جديد',
        body: `
          <label class="field__label">اسم الهدف</label>
          <input class="input" id="gName" placeholder="مثال: موبايل جديد" maxlength="50">
          <label class="field__label" style="margin-top:12px">المبلغ المطلوب (جنيه)</label>
          <input class="input input--num" id="gTarget" type="number" inputmode="decimal" placeholder="9000">
          <label class="field__label" style="margin-top:12px">الموعد المستهدف (اختياري)</label>
          <input class="input" id="gDeadline" type="date">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="gSave">إضافة</button>`,
        onMount(el, close) {
          el.querySelector('#gSave').onclick = () => {
            const name = el.querySelector('#gName').value.trim();
            const target = toMinor(el.querySelector('#gTarget').value || 0);
            if (!name) { toast('اكتب اسم الهدف.', 'warn'); return; }
            if (!(target > 0)) { toast('اكتب مبلغ الهدف.', 'warn'); return; }
            addGoal({ name, targetMinor: target, deadline: el.querySelector('#gDeadline').value || '' });
            close();
            toast('اتضاف الهدف.', 'good');
            rerender();
          };
        },
      });
    },

    addMoney(el) {
      const g = app.db.goals.find((x) => x.id === el.dataset.id);
      if (!g) return;
      openSheet({
        title: `تحوّش لـ${g.name}`,
        body: `<p class="muted" style="margin:0 0 10px">فاضل ${fmtMoney(Math.max(0, g.targetMinor - g.savedMinor))} ج.م.</p>
          <input class="input input--num input--xl" id="cAmt" type="number" inputmode="decimal" placeholder="0" autofocus>`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="cSave">حوّش</button>`,
        onMount(el, close) {
          el.querySelector('#cSave').onclick = () => {
            const amt = toMinor(el.querySelector('#cAmt').value || 0);
            if (!(amt > 0)) { toast('اكتب مبلغ.', 'warn'); return; }
            contributeGoal(g.id, amt);
            close();
            toast('اتحوّش. قربت!', 'good');
            rerender();
          };
        },
      });
    },

    async delGoal(el) {
      const g = app.db.goals.find((x) => x.id === el.dataset.id);
      if (!g) return;
      const ok = await confirmDialog({
        title: 'تحذف الهدف؟',
        message: `«${g.name}» هيتشال، ومحاولات التوفير المسجّلة معاه. الفلوس نفسها مش بتتأثر.`,
        confirmText: 'احذف',
        danger: true,
      });
      if (!ok) return;
      app.db.goals = app.db.goals.filter((x) => x.id !== g.id);
      emit('goal:delete');
      rerender();
    },
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
