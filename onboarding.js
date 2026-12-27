/* ============================================================================
   فلوسي — الترحيب وأول تشغيل
   ========================================================================== */

import {
  app, esc, save, emit, addWallet, addCategory, toMinor, fmtMoney, todayISO,
} from './store.js';
import { icon, toast } from './dom.js';
import { DEFAULT_WALLETS, DEFAULT_CATEGORIES } from './seed.js';

let step = 0;
let form = { name: '', budget: '' };

export function seedIfEmpty() {
  if (!app.db.wallets.length) {
    for (const w of DEFAULT_WALLETS) {
      addWallet({ name: w.name, type: w.type, icon: w.icon, color: w.color, openingMinor: 0 });
    }
  }
  if (!app.db.categories.length) {
    for (const c of DEFAULT_CATEGORIES) {
      addCategory({ name: c.name, kind: c.kind, icon: c.icon, color: c.color });
    }
  }
}

export function startOnboarding() {
  seedIfEmpty();
  step = 0;
  form = { name: app.db.profile.name || '', budget: '' };
  render();
}

function render() {
  let root = document.getElementById('onboard-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'onboard-root';
    document.body.appendChild(root);
  }
  root.innerHTML = stepHTML();
  bind(root);
  requestAnimationFrame(() => root.querySelector('.onboard').classList.add('is-in'));
}

function stepHTML() {
  if (step === 0) {
    return `<div class="onboard">
      <div class="onboard__top">
        <div class="onboard__logo">${icon('piggy', 'ico', 34)}</div>
        <h1>فلوسي</h1>
        <p class="onboard__lead">دفتر مصاريفك في جيبك. بسيط، سريع، وشغّال من غير إنترنت.</p>
      </div>
      <ul class="onboard__points">
        <li>${icon('check', 'ico', 16)} سجّل أي مصروف في ثانيتين</li>
        <li>${icon('check', 'ico', 16)} اعرف «آمن للصرف النهاردة» كل يوم</li>
        <li>${icon('check', 'ico', 16)} تقارير تقولك فلوسك راحت فين</li>
        <li>${icon('check', 'ico', 16)} بياناتك على جهازك بس — مفيش سيرفر</li>
      </ul>
      <button class="btn btn--primary btn--lg btn--block" data-o="next">يلا نبدأ</button>
    </div>`;
  }
  if (step === 1) {
    return `<div class="onboard">
      <div class="onboard__top">
        <span class="onboard__step">خطوة 1 من 2</span>
        <h1>اسمك إيه؟</h1>
        <p class="onboard__lead">هنستخدمه في الترحيب بس. مش مطلوب.</p>
      </div>
      <input class="input input--lg" id="oName" placeholder="اسمك الأول" maxlength="30" value="${esc(form.name)}">
      <div class="onboard__actions">
        <button class="btn btn--ghost" data-o="skip">تخطّي</button>
        <button class="btn btn--primary" data-o="next">التالي</button>
      </div>
    </div>`;
  }
  if (step === 2) {
    return `<div class="onboard">
      <div class="onboard__top">
        <span class="onboard__step">خطوة 2 من 2</span>
        <h1>ميزانية الشهر كام؟</h1>
        <p class="onboard__lead">الرقم اللي بتصرفه في الشهر تقريبًا. هنساعدك تحسب سقف يومي منه. تقدر تغيّره في أي وقت.</p>
      </div>
      <input class="input input--num input--xl" id="oBudget" type="number" inputmode="decimal" placeholder="3000">
      <div class="onboard__actions">
        <button class="btn btn--ghost" data-o="skip">بعدين</button>
        <button class="btn btn--primary" data-o="finish">ابدأ</button>
      </div>
    </div>`;
  }
  return `<div class="onboard onboard--done">
    <div class="onboard__logo onboard__logo--ok">${icon('check', 'ico', 34)}</div>
    <h1>كل حاجة جاهزة</h1>
    <p class="onboard__lead">ضفنا 3 محافظ و11 تصنيف جاهزين. أول حركة تسجّلها هي أول خطوة حقيقية.</p>
    <button class="btn btn--primary btn--lg btn--block" data-o="close">سجّل أول مصروف</button>
  </div>`;
}

function bind(root) {
  const nameInput = root.querySelector('#oName');
  if (nameInput) nameInput.addEventListener('input', () => { form.name = nameInput.value; });
  const budInput = root.querySelector('#oBudget');
  if (budInput) budInput.addEventListener('input', () => { form.budget = budInput.value; });

  root.querySelectorAll('[data-o]').forEach((b) => {
    b.onclick = () => {
      const o = b.dataset.o;
      if (o === 'next') {
        if (step === 1) { app.db.profile.name = (form.name || '').trim().slice(0, 30); }
        step++;
        render();
      } else if (o === 'skip') {
        if (step === 1) step = 2;
        else if (step === 2) finish();
        render();
      } else if (o === 'finish') {
        const amt = toMinor(form.budget || 0);
        if (amt > 0) app.db.settings.budgetMinor = amt;
        finish();
      } else if (o === 'close') {
        root.remove();
        location.hash = '#/add?kind=expense';
        setTimeout(() => window.dispatchEvent(new CustomEvent('floosy:rerender')), 80);
      }
    };
  });
}

function finish() {
  app.db.profile.onboarded = true;
  app.db.meta.firstTxnAt = app.db.meta.firstTxnAt || '';
  emit('onboard:done');
  save(true);
  step = 3;
  render();
}
