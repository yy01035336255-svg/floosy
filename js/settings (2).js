/* ============================================================================
   فلوسي — الإعدادات والمزيد
   ========================================================================== */

import {
  app, esc, fmtMoney, save, emit, exportJSON, importJSON, wipeAll, storageInfo,
  toMinor, fmtMonthAr, todayISO, monthKeyNow,
} from './store.js';
import { icon, toast, openSheet, confirmDialog, downloadFile, pickFile } from './dom.js';
import { VERSION } from './roadmap-data.js';

export default {
  title: 'المزيد',

  render() {
    const p = app.db.profile;
    const s = app.db.settings;
    const info = storageInfo();
    const lastBackup = app.db.meta.lastBackupAt ? new Date(app.db.meta.lastBackupAt) : null;

    return `
    <div class="screen">
      <section class="card card--profile">
        <div class="avatar">${esc((p.name || 'ف').slice(0, 1))}</div>
        <div>
          <b>${esc(p.name || 'مستخدم فلوسي')}</b>
          <span class="muted">بياناتك على جهازك بس · ${info.kb} كيلوبايت</span>
        </div>
      </section>

      <div class="gridlinks">
        <button class="gridlink" data-go="accounts"><span>${icon('wallet', 'ico', 20)}</span>المحافظ</button>
        <button class="gridlink" data-go="budget"><span>${icon('target', 'ico', 20)}</span>الميزانية</button>
        <button class="gridlink" data-go="goals"><span>${icon('piggy', 'ico', 20)}</span>الأهداف</button>
        <button class="gridlink" data-go="debts"><span>${icon('users', 'ico', 20)}</span>الديون</button>
        <button class="gridlink" data-go="learn"><span>${icon('book', 'ico', 20)}</span>المكتبة</button>
        <button class="gridlink" data-go="roadmap"><span>${icon('sparkles', 'ico', 20)}</span>خريطة التطوير</button>
      </div>

      <section class="card">
        <div class="card__head"><h2>بياناتك</h2></div>
        <div class="setrow">
          <div><b>الاسم</b><span class="muted">يظهر في الترحيب</span></div>
          <button class="btn btn--ghost btn--sm" data-act="editName">${esc(p.name || 'إضافة')}</button>
        </div>
        <div class="setrow">
          <div><b>بداية الشهر المالي</b><span class="muted">لو بتقبض يوم معين (مثلًا 25)</span></div>
          <button class="btn btn--ghost btn--sm" data-act="editStart">يوم ${p.monthStartDay || 1}</button>
        </div>
        <div class="setrow">
          <div><b>المظهر</b><span class="muted">فاتح أو غامق</span></div>
          <button class="btn btn--ghost btn--sm" data-act="toggleTheme">${p.theme === 'light' ? 'فاتح' : 'غامق'}</button>
        </div>
        <div class="setrow">
          <div><b>إخفاء المبالغ</b><span class="muted">يخفي الأرقام عن أعين المتطفلين</span></div>
          <button class="switch ${s.hideAmounts ? 'is-on' : ''}" data-act="toggleHide" role="switch" aria-checked="${!!s.hideAmounts}"><span></span></button>
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>النسخ الاحتياطي</h2></div>
        <p class="muted" style="margin:0 0 12px">البيانات على جهازك بس. صدّر نسخة كل فترة — لو الموبايل ضاع أو اتمسح المتصفح، النسخة دي هي اللي ترجّعك.</p>
        <div class="btnrow">
          <button class="btn btn--primary" data-act="exportJson">${icon('download', 'ico', 18)} تصدير نسخة</button>
          <button class="btn btn--ghost" data-act="importJson">${icon('upload', 'ico', 18)} استيراد</button>
        </div>
        <div class="btnrow" style="margin-top:8px">
          <button class="btn btn--ghost btn--sm" data-act="exportCsv">تصدير CSV (للإكسل)</button>
        </div>
        <p class="muted small" style="margin:10px 0 0">${lastBackup ? `آخر نسخة: ${lastBackup.toLocaleDateString('en-GB')} ${lastBackup.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'لسه مفيش نسخة احتياطية.'}</p>
      </section>

      <section class="card">
        <div class="card__head"><h2>التطبيق</h2></div>
        <div class="setrow">
          <div><b>تثبيت على الشاشة الرئيسية</b><span class="muted">يشتغل أوفلاين زي أي تطبيق</span></div>
          <button class="btn btn--ghost btn--sm" data-act="install">${icon('install', 'ico', 16)} تثبيت</button>
        </div>
        <div class="setrow">
          <div><b>النسخة</b><span class="muted">فلوسي ${esc(VERSION)}</span></div>
          <button class="btn btn--ghost btn--sm" data-go="roadmap">التفاصيل</button>
        </div>
        <div class="setrow">
          <div><b>حذف كل البيانات</b><span class="muted">رجوع لصفر — مش ممكن التراجع</span></div>
          <button class="btn btn--danger btn--ghost btn--sm" data-act="wipe">حذف</button>
        </div>
      </section>

      <section class="note-card">
        <b>الخصوصية</b>
        <p class="muted">مفيش سيرفر، مفيش حساب، مفيش تتبع. كل حركة بتسجّلها بتتخزن في متصفح جهازك بس. لو مسحت بيانات المتصفح، بتروح — عشان كده النسخة الاحتياطية مهمة.</p>
      </section>

      <p class="footnote">فلوسي ${esc(VERSION)} · اتبنى ليكون معاك كل يوم</p>
    </div>`;
  },

  actions: {
    editName() {
      openSheet({
        title: 'اسمك',
        body: `<input class="input" id="nName" maxlength="30" placeholder="اسمك الأول" value="${esc(app.db.profile.name || '')}">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="nSave">حفظ</button>`,
        onMount(el, close) {
          el.querySelector('#nSave').onclick = () => {
            app.db.profile.name = el.querySelector('#nName').value.trim().slice(0, 30);
            emit('profile:name');
            close();
            rerender();
          };
        },
      });
    },

    editStart() {
      openSheet({
        title: 'بداية الشهر المالي',
        body: `<p class="muted" style="margin:0 0 10px">لو مرتبك أو مصروفك بييجي يوم 25 مثلًا، خلي الشهر يمتد من 25 لـ24. سيبها 1 لو مش فارقة معاك.</p>
          <input class="input input--num input--xl" id="sDay" type="number" inputmode="numeric" min="1" max="28" value="${app.db.profile.monthStartDay || 1}">`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="sSave">حفظ</button>`,
        onMount(el, close) {
          el.querySelector('#sSave').onclick = () => {
            const v = Math.max(1, Math.min(28, Number(el.querySelector('#sDay').value) || 1));
            app.db.profile.monthStartDay = v;
            emit('profile:start');
            close();
            rerender();
          };
        },
      });
    },

    toggleTheme() {
      app.db.profile.theme = app.db.profile.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = app.db.profile.theme;
      emit('profile:theme');
      rerender();
    },

    toggleHide() {
      app.db.settings.hideAmounts = !app.db.settings.hideAmounts;
      document.body.classList.toggle('hide-amounts', app.db.settings.hideAmounts);
      emit('settings:hide');
      rerender();
    },

    exportJson() {
      const name = `floosy-backup-${todayISO()}.json`;
      const ok = downloadFile(name, exportJSON());
      if (ok) {
        app.db.meta.lastBackupAt = new Date().toISOString();
        save(true);
        toast('اتنزلت النسخة. احفظها في مكان آمن.', 'good');
        rerender();
      }
    },

    exportCsv() {
      const rows = [['التاريخ', 'النوع', 'المبلغ', 'التصنيف', 'المحفظة', 'ملاحظة']];
      const cats = app.db.categories;
      const wallets = app.db.wallets;
      [...app.db.txns].sort((a, b) => a.date.localeCompare(b.date)).forEach((t) => {
        const c = cats.find((x) => x.id === t.categoryId);
        const w = wallets.find((x) => x.id === t.walletId);
        const w2 = wallets.find((x) => x.id === t.toWalletId);
        rows.push([
          t.date,
          t.kind === 'expense' ? 'مصروف' : t.kind === 'income' ? 'دخل' : 'تحويل',
          (t.amountMinor / 100).toFixed(2),
          c ? c.name : '',
          w ? w.name : '',
          (t.note || '') + (w2 ? ` (إلى ${w2.name})` : ''),
        ]);
      });
      const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      downloadFile(`floosy-${todayISO()}.csv`, csv, 'text/csv');
      toast('اتنزل ملف CSV.', 'good');
    },

    async importJson() {
      const file = await pickFile();
      if (!file) return;
      const doImport = async (mode) => {
        try {
          const res = importJSON(file.text, mode);
          toast(`اتقرأ ${res.txns} حركة.`, 'good');
          rerender();
        } catch (e) {
          toast(e.message || 'الملف مش صالح.', 'warn');
        }
      };
      openSheet({
        title: 'استيراد نسخة',
        body: `<p class="muted" style="margin:0 0 12px">الملف: <b>${esc(file.name)}</b></p>
          <button class="btn btn--primary btn--block" id="impMerge">ادمج مع بياناتي (الأفضل)</button>
          <button class="btn btn--danger btn--ghost btn--block" id="impReplace" style="margin-top:8px">استبدل كل حاجة</button>
          <p class="muted small" style="margin:12px 0 0">الدمج بيضيف الحركات اللي مش موجودة ويسيب الباقي. الاستبدال بيمسح بياناتك الحالية ويحط اللي في الملف.</p>`,
        onMount(el, close) {
          el.querySelector('#impMerge').onclick = () => { close(); doImport('merge'); };
          el.querySelector('#impReplace').onclick = async () => {
            close();
            const ok = await confirmDialog({ title: 'استبدال كامل؟', message: 'كل الحركات والمحافظ الحالية هتتشال.', confirmText: 'استبدل', danger: true });
            if (ok) doImport('replace');
          };
        },
      });
    },

    async wipe() {
      const ok = await confirmDialog({
        title: 'حذف كل البيانات؟',
        message: 'كل الحركات والمحافظ والأهداف هتتشال نهائيًا. صدّر نسخة الأول لو ممكن.',
        confirmText: 'احذف كل حاجة',
        danger: true,
      });
      if (!ok) return;
      const ok2 = await confirmDialog({ title: 'متأكد آخر مرة؟', message: 'مفيش رجوع بعد دي.', confirmText: 'أيوه امسح', danger: true });
      if (!ok2) return;
      wipeAll();
      toast('اتمسحت. نبدأ من جديد.', 'good');
      location.hash = '#/home';
      setTimeout(() => window.dispatchEvent(new CustomEvent('floosy:onboard')), 200);
    },

    install() {
      if (window.__floosyInstallPrompt) {
        window.__floosyInstallPrompt.prompt();
        window.__floosyInstallPrompt = null;
      } else {
        openSheet({
          title: 'تثبيت فلوسي',
          body: `<p class="muted" style="line-height:1.9">لو مفيش زر تثبيت ظاهر، اعملها يدوي:<br>
            <b>أندرويد (كروم):</b> من قائمة النقط التلاتة ← «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية».<br>
            <b>آيفون (سفاري):</b> زر المشاركة ← «إضافة إلى الشاشة الرئيسية».</p>
            <p class="muted">بعد التثبيت، التطبيق بيفتح من غير إنترنت وبيشتغل زي أي تطبيق عادي.</p>`,
          actions: `<button class="btn btn--primary" data-close="1">تمام</button>`,
        });
      }
    },
  },
};

function rerender() { window.dispatchEvent(new CustomEvent('floosy:rerender')); }
