/* ============================================================================
   فلوسي — المكتبة: مقالات، نصائح، اختبار، حاسبات
   ========================================================================== */

import { esc, fmtMoney, toMinor, groupDigits } from './store.js';
import { icon, openSheet, toast, haptic } from './dom.js';
import { ARTICLES, TIPS, QUIZ, TAGS, articleById, tagById } from './content.js';

const state = { tab: 'articles', tag: 'all', quiz: null };

export default {
  title: 'المكتبة',

  render() {
    return `
    <div class="screen">
      <div class="segmented segmented--4">
        ${[['articles', 'مقالات'], ['tips', 'نصائح'], ['quiz', 'اختبار'], ['calc', 'حاسبات']]
          .map(([v, l]) => `<button class="segmented__btn ${state.tab === v ? 'is-active' : ''}" data-act="tab" data-value="${v}">${l}</button>`).join('')}
      </div>
      ${state.tab === 'articles' ? this.renderArticles() : ''}
      ${state.tab === 'tips' ? this.renderTips() : ''}
      ${state.tab === 'quiz' ? this.renderQuiz() : ''}
      ${state.tab === 'calc' ? this.renderCalcs() : ''}
    </div>`;
  },

  renderArticles() {
    const list = state.tag === 'all' ? ARTICLES : ARTICLES.filter((a) => a.tag === state.tag);
    return `
      <div class="chips chips--wrap">
        <button class="chip ${state.tag === 'all' ? 'is-active' : ''}" data-act="tag" data-value="all">الكل</button>
        ${TAGS.map((t) => `<button class="chip ${state.tag === t.id ? 'is-active' : ''}" data-act="tag" data-value="${t.id}" style="--chip:${t.color}">${esc(t.label)}</button>`).join('')}
      </div>
      <div class="list list--cards">
        ${list.map((a) => {
          const t = tagById(a.tag);
          return `<button class="artcard" data-act="read" data-id="${a.id}">
            <span class="artcard__ic" style="--c:${t.color}">${icon(a.icon, 'ico', 19)}</span>
            <span class="artcard__body">
              <span class="artcard__tag"><i class="dot" style="background:${t.color}"></i>${esc(t.label)} · ${a.minutes} دقايق</span>
              <b>${esc(a.title)}</b>
              <span class="muted">${esc(a.summary)}</span>
            </span>
            ${icon('left', 'ico', 16)}
          </button>`;
        }).join('')}
      </div>`;
  },

  renderTips() {
    return `<div class="list list--cards">
      ${TIPS.map((t, i) => `<div class="tiprow">
        <span class="tiprow__n">${i + 1}</span>
        <p>${esc(t)}</p>
      </div>`).join('')}
    </div>`;
  },

  renderQuiz() {
    const q = state.quiz;
    if (!q) {
      return `<div class="card card--cta" style="margin-top:14px">
        <div class="cta__ic">${icon('check', 'ico', 22)}</div>
        <div class="cta__body">
          <h2>اختبار الفلوس</h2>
          <p class="muted">20 سؤال قصير. مش امتحان — ده أسرع طريقة تكتشف فيها حاجة مش عارفها.</p>
        </div>
      </div>
      <button class="btn btn--primary btn--lg" data-act="quizStart">ابدأ الاختبار</button>`;
    }
    if (q.done) {
      const p = Math.round((q.score / QUIZ.length) * 100);
      return `<div class="card" style="margin-top:14px;text-align:center">
        <div class="quizscore">${q.score} / ${QUIZ.length}</div>
        <p class="muted">${p >= 80 ? 'ممتاز. معلوماتك المالية أحسن من أغلب الناس.' : p >= 50 ? 'كويس. راجع المقالات اللي غلطت فيها.' : 'محتاج تبدأ من «أساسيات» في المقالات.'}</p>
        <div class="bar bar--lg" style="margin:14px 0"><span style="width:${p}%;background:var(--accent)"></span></div>
        <button class="btn btn--primary" data-act="quizStart">جرّب تاني</button>
      </div>
      ${q.answers.map((a, i) => `<div class="quizreview ${a.ok ? 'is-ok' : 'is-bad'}">
        <b>${i + 1}. ${esc(QUIZ[i].q)}</b>
        <p class="muted">إجابتك: ${esc(QUIZ[i].a[a.pick])}${a.ok ? ' ' + icon('check', 'ico', 15) : ` — الصح: ${esc(QUIZ[i].a[QUIZ[i].correct])}`}</p>
        <p class="muted small">${esc(QUIZ[i].why)}</p>
      </div>`).join('')}`;
    }
    const item = QUIZ[q.index];
    return `<div class="card" style="margin-top:14px">
      <div class="quizbar"><span>سؤال ${q.index + 1} من ${QUIZ.length}</span><span class="muted">${q.score} صح</span></div>
      <div class="bar" style="margin:8px 0 16px"><span style="width:${Math.round(((q.index) / QUIZ.length) * 100)}%;background:var(--accent)"></span></div>
      <h2 class="quizq">${esc(item.q)}</h2>
      <div class="quizopts">
        ${item.a.map((opt, i) => `<button class="quizopt" data-act="quizAnswer" data-value="${i}">${esc(opt)}</button>`).join('')}
      </div>
    </div>`;
  },

  renderCalcs() {
    return `
    <div class="card" style="margin-top:14px">
      <div class="card__head"><h2>حاسبة التقسيط</h2></div>
      <div class="calcgrid">
        <label class="calcfield"><span>المبلغ (ج.م)</span><input class="input input--num" id="c1p" type="number" inputmode="decimal" placeholder="12000"></label>
        <label class="calcfield"><span>الفايدة السنوية %</span><input class="input input--num" id="c1r" type="number" inputmode="decimal" placeholder="0"></label>
        <label class="calcfield"><span>عدد الشهور</span><input class="input input--num" id="c1n" type="number" inputmode="numeric" placeholder="12"></label>
      </div>
      <div class="calcresult" id="c1out">اكتب الأرقام وشوف النتيجة</div>
    </div>

    <div class="card">
      <div class="card__head"><h2>حاسبة هدف التوفير</h2></div>
      <div class="calcgrid">
        <label class="calcfield"><span>الهدف (ج.م)</span><input class="input input--num" id="c2t" type="number" inputmode="decimal" placeholder="9000"></label>
        <label class="calcfield"><span>عندك دلوقتي</span><input class="input input--num" id="c2s" type="number" inputmode="decimal" placeholder="0"></label>
        <label class="calcfield"><span>المدة (شهور)</span><input class="input input--num" id="c2m" type="number" inputmode="numeric" placeholder="6"></label>
      </div>
      <div class="calcresult" id="c2out">اكتب الأرقام وشوف النتيجة</div>
    </div>

    <div class="card">
      <div class="card__head"><h2>تقسيم 50 / 30 / 20</h2></div>
      <div class="calcgrid">
        <label class="calcfield calcfield--wide"><span>الدخل الشهري (ج.م)</span><input class="input input--num" id="c3i" type="number" inputmode="decimal" placeholder="3000"></label>
      </div>
      <div class="calcresult" id="c3out">اكتب دخلك وشوف التقسيم</div>
    </div>

    <div class="card">
      <div class="card__head"><h2>أقدر أشتري؟</h2></div>
      <div class="calcgrid">
        <label class="calcfield"><span>سعر الحاجة</span><input class="input input--num" id="c4p" type="number" inputmode="decimal" placeholder="2500"></label>
        <label class="calcfield"><span>دخلك الشهري</span><input class="input input--num" id="c4i" type="number" inputmode="decimal" placeholder="3000"></label>
        <label class="calcfield"><span>مصاريفك الشهرية</span><input class="input input--num" id="c4e" type="number" inputmode="decimal" placeholder="2400"></label>
      </div>
      <div class="calcresult" id="c4out">اكتب الأرقام وشوف الحكم</div>
    </div>

    <div class="card">
      <div class="card__head"><h2>الادخار الشهري على مدى سنين</h2></div>
      <div class="calcgrid">
        <label class="calcfield"><span>تحوّش شهريًا</span><input class="input input--num" id="c5m" type="number" inputmode="decimal" placeholder="500"></label>
        <label class="calcfield"><span>عدد السنين</span><input class="input input--num" id="c5y" type="number" inputmode="numeric" placeholder="3"></label>
      </div>
      <div class="calcresult" id="c5out">اكتب الأرقام وشوف النتيجة</div>
    </div>

    <div class="card">
      <div class="card__head"><h2>الاشتراك بياخد منك كام؟</h2></div>
      <div class="calcgrid">
        <label class="calcfield"><span>سعر الاشتراك شهريًا</span><input class="input input--num" id="c6p" type="number" inputmode="decimal" placeholder="99"></label>
        <label class="calcfield"><span>بتستخدمه كام مرة في الشهر</span><input class="input input--num" id="c6u" type="number" inputmode="numeric" placeholder="4"></label>
      </div>
      <div class="calcresult" id="c6out">اكتب الأرقام وشوف النتيجة</div>
    </div>`;
  },

  actions: {
    tab(el) { state.tab = el.dataset.value; rerender(); },
    tag(el) { state.tag = el.dataset.value; rerender(); },
    read(el) { openArticle(el.dataset.id); },

    quizStart() {
      state.quiz = { index: 0, score: 0, answers: [], done: false };
      rerender();
    },
    quizAnswer(el) {
      const q = state.quiz;
      const pick = Number(el.dataset.value);
      const item = QUIZ[q.index];
      const ok = pick === item.correct;
      if (ok) q.score++;
      q.answers.push({ pick, ok });
      haptic(ok ? 10 : 25);
      if (q.index + 1 >= QUIZ.length) { q.done = true; }
      else q.index++;
      rerender();
    },
  },

  mount(root) {
    const $ = (id) => root.querySelector('#' + id);
    const val = (id) => parseFloat(($(id) || {}).value || 0) || 0;
    const out = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };

    const calc1 = () => {
      const P = val('c1p'), r = val('c1r') / 100 / 12, n = Math.round(val('c1n'));
      if (!P || !n) return out('c1out', 'اكتب المبلغ وعدد الشهور');
      const pmt = r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n;
      const total = pmt * n;
      out('c1out', `<div class="calcrow"><span>القسط الشهري</span><b>${fmtMoney(toMinor(pmt))} ج.م</b></div>
        <div class="calcrow"><span>إجمالي اللي هتدفعه</span><b>${fmtMoney(toMinor(total))} ج.م</b></div>
        <div class="calcrow"><span>تكلفة الفايدة</span><b class="is-out">${fmtMoney(toMinor(total - P))} ج.م</b></div>`);
    };
    const calc2 = () => {
      const t = val('c2t'), s = val('c2s'), m = Math.round(val('c2m'));
      if (!t || !m) return out('c2out', 'اكتب الهدف والمدة');
      const need = Math.max(0, t - s);
      out('c2out', `<div class="calcrow"><span>محتاج تجمع</span><b>${fmtMoney(toMinor(need))} ج.م</b></div>
        <div class="calcrow"><span>في الشهر</span><b>${fmtMoney(toMinor(need / m))} ج.م</b></div>
        <div class="calcrow"><span>في الأسبوع</span><b>${fmtMoney(toMinor(need / m / 4.33))} ج.م</b></div>
        <div class="calcrow"><span>في اليوم</span><b>${fmtMoney(toMinor(need / m / 30))} ج.م</b></div>`);
    };
    const calc3 = () => {
      const i = val('c3i');
      if (!i) return out('c3out', 'اكتب دخلك');
      out('c3out', `<div class="calcrow"><span>احتياجات 50%</span><b>${fmtMoney(toMinor(i * 0.5))} ج.م</b></div>
        <div class="calcrow"><span>كماليات 30%</span><b>${fmtMoney(toMinor(i * 0.3))} ج.م</b></div>
        <div class="calcrow"><span>توفير 20%</span><b class="is-in">${fmtMoney(toMinor(i * 0.2))} ج.م</b></div>`);
    };
    const calc4 = () => {
      const p = val('c4p'), i = val('c4i'), e = val('c4e');
      if (!p || !i) return out('c4out', 'اكتب السعر والدخل');
      const free = Math.max(0, i - e);
      const months = free > 0 ? (p / free) : Infinity;
      const share = Math.round((p / i) * 100);
      const verdict = p > i * 3 ? 'ده أكبر من قدرتك الشهرية بكتير. أجّله أو قسّطه بحساب.' :
        months <= 1 ? 'تقدر تشتريه من الفايض الشهر ده — بس اتأكد إنه مش هيضغط على التوفير.' :
        months <= 3 ? `ممكن، لو حوّشت الفايض ${Math.ceil(months)} شهور.` :
        'ده هياخد وقت. حدده كهدف توفير وابدأ تحوّش له.';
      out('c4out', `<div class="calcrow"><span>نسبته من دخلك</span><b>${share}%</b></div>
        <div class="calcrow"><span>فايضك الشهري</span><b>${fmtMoney(toMinor(free))} ج.م</b></div>
        <div class="calcrow"><span>محتاج شهور</span><b>${free > 0 ? Math.ceil(months) : '—'}</b></div>
        <p class="calcverdict">${esc(verdict)}</p>`);
    };
    const calc5 = () => {
      const m = val('c5m'), y = val('c5y');
      if (!m || !y) return out('c5out', 'اكتب المبلغ وعدد السنين');
      const total = m * 12 * y;
      out('c5out', `<div class="calcrow"><span>الإجمالي بعد ${y} سنة</span><b class="is-in">${fmtMoney(toMinor(total))} ج.م</b></div>
        <div class="calcrow"><span>في السنة</span><b>${fmtMoney(toMinor(m * 12))} ج.م</b></div>
        <p class="calcverdict">لو حوّشت ${fmtMoney(toMinor(m))} ج.م كل شهر بانتظام، ده اللي هيبقى معاك من غير أي فايدة. أي فايدة أو استثمار بيزيد الرقم.</p>`);
    };
    const calc6 = () => {
      const p = val('c6p'), u = Math.max(1, val('c6u'));
      if (!p) return out('c6out', 'اكتب سعر الاشتراك');
      out('c6out', `<div class="calcrow"><span>في السنة</span><b>${fmtMoney(toMinor(p * 12))} ج.م</b></div>
        <div class="calcrow"><span>تكلفة الاستخدام الواحد</span><b>${fmtMoney(toMinor(p / u))} ج.م</b></div>
        <p class="calcverdict">${p / u > 40 ? 'كل استخدام بيكلفك كتير. فكر تلغيه أو تستخدمه أكتر.' : 'التكلفة معقولة لو بتستخدمه بانتظام.'}</p>`);
    };

    const pairs = [
      ['c1p', calc1], ['c1r', calc1], ['c1n', calc1],
      ['c2t', calc2], ['c2s', calc2], ['c2m', calc2],
      ['c3i', calc3],
      ['c4p', calc4], ['c4i', calc4], ['c4e', calc4],
      ['c5m', calc5], ['c5y', calc5],
      ['c6p', calc6], ['c6u', calc6],
    ];
    pairs.forEach(([id, fn]) => {
      const el = $(id);
      if (el) el.addEventListener('input', fn);
    });
    if (state.tab === 'calc') [calc1, calc2, calc3, calc4, calc5, calc6].forEach((f) => f());
  },
};

function openArticle(id) {
  const a = articleById(id);
  if (!a) return;
  const t = tagById(a.tag);
  openSheet({
    title: a.title,
    size: 'tall',
    body: `<div class="art">
      <div class="art__meta"><span style="color:${t.color}">${esc(t.label)}</span> · ${a.minutes} دقايق قراية</div>
      ${a.summary ? `<p class="art__lead">${esc(a.summary)}</p>` : ''}
      ${a.body.map((b) => {
        if (b.h && b.list) return `<h3>${esc(b.h)}</h3><ul class="art__list">${b.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
        if (b.h && b.p) return `<h3>${esc(b.h)}</h3><p>${esc(b.p)}</p>`;
        if (b.list) return `<ul class="art__list">${b.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
        if (b.h) return `<h3>${esc(b.h)}</h3>`;
        return `<p>${esc(b.p || '')}</p>`;
      }).join('')}
      <p class="art__end">خلصت. لو عجبك، ارجع للمكتبة واقرا التالي.</p>
    </div>`,
    actions: `<button class="btn btn--primary" data-close="1">تمام</button>`,
  });
}

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
