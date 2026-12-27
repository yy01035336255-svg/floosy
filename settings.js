/* ============================================================================
   فلوسي — الإعدادات والمزيد
   ========================================================================== */

import {
  app, esc, fmtMoney, save, emit, exportJSON, importJSON, wipeAll, storageInfo,
  toMinor, fmtMonthAr, todayISO, monthKeyNow,
  categoryTxnCount, updateCategory, deleteCategory,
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
        <button class="gridlink" data-go="recurring"><span>${icon('clock', 'ico', 20)}</span>المتكررة</button>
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
          <div><b>تذكير يومي</b><span class="muted">ينبهك لو اليوم خلص من غير تسجيل</span></div>
          <button class="switch ${s.reminderEnabled ? 'is-on' : ''}" data-act="toggleReminder" role="switch" aria-checked="${!!s.reminderEnabled}"><span></span></button>
        </div>
        <div class="setrow">
          <div><b>وقت التذكير</b><span class="muted">${esc(s.reminderTime || '21:00')}</span></div>
          <button class="btn btn--ghost btn--sm" data-act="editReminderTime">تعديل</button>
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
        <div class="setrow" style="margin-top:6px">
          <div><b>تصدير تلقائي كل أسبوع</b><span class="muted">بينزّل نسخة أول ما تفتح التطبيق بعد أسبوع</span></div>
          <button class="switch ${s.autoBackup ? 'is-on' : ''}" data-act="toggleAutoBackup" role="switch" aria-checked="${!!s.autoBackup}"><span></span></button>
        </div>
        <p class="muted small" style="margin:10px 0 0">${lastBackup ? `آخر نسخة: ${lastBackup.toLocaleDateString('en-GB')} ${lastBackup.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'لسه مفيش نسخة احتياطية.'}</p>
      </section>

      <section class="card">
        <div class="card__head"><h2>التصنيفات</h2></div>
        <p class="muted" style="margin:0 0 10px">تقدر تغيّر اسم أي تصنيف، أو تحذفه وتنقل حركاته لتصنيف تاني — مفيش حركة بتضيع.</p>
        <div class="catmanage">
          ${app.db.categories.map((c) => `<button class="catrow" data-act="editCat" data-id="${c.id}">
            <i class="dot" style="background:${c.color}"></i>
            <span class="catrow__name">${esc(c.name)}</span>
            <span class="catrow__count">${categoryTxnCount(c.id)}</span>
            ${icon('left', 'ico', 14)}
          </button>`).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>التطبيق</h2></div>
        <div class="setrow">
          <div><b>تثبيت على الشاشة الرئيسية</b><span class="muted">يشتغل أوفلاين زي أي تطبيق</span></div>
          <button class="btn btn--ghost btn--sm" data-act="install">${icon('install', 'ico', 16)} تثبيت</button>
        </div>
        <div class="setrow">
          <div><b>النسخة</b><span class="muted">فلوسي ${esc(VERSION)}</span></div>
          <button class="btn btn--ghost btn--sm" data-go="roadmap">خريطة التطوير</button>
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
    async toggleReminder() {
      const s = app.db.settings;
      if (!s.reminderEnabled) {
        if (!('Notification' in window)) { toast('المتصفح ده مش بيدعم التنبيهات.', 'warn'); return; }
        let perm = Notification.permission;
        if (perm === 'default') perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          toast('لازم تسمح بالتنبيهات من إعدادات المتصفح.', 'warn');
          return;
        }
        s.reminderEnabled = true;
        toast('التذكير اليومي اتفعّل.', 'good');
      } else {
        s.reminderEnabled = false;
        toast('التذكير اتقفل.', 'info');
      }
      emit('settings:reminder');
      rerender();
    },

    editCat(el) {
      const id = el.dataset.id;
      const cat = app.db.categories.find((c) => c.id === id);
      if (!cat) return;
      const count = categoryTxnCount(id);
      const others = app.db.categories.filter((c) => c.id !== id && c.kind === cat.kind);
      openSheet({
        title: 'تعديل التصنيف',
        body: `<label class="field__label">الاسم</label>
          <input class="input" id="catName" type="text" maxlength="40" value="${esc(cat.name)}">
          <p class="muted" style="margin:10px 0 0">فيه <b>${count}</b> حركة على التصنيف ده.</p>
          <div id="moveWrap" style="display:none;margin-top:10px">
            <label class="field__label">انقل الحركات لـ</label>
            <div class="chips chips--wrap">${others.map((c) => `<button class="chip" data-move="${c.id}" style="--chip:${c.color}">${esc(c.name)}</button>`).join('')}</div>
          </div>`,
        actions: `<button class="btn btn--danger btn--ghost" id="catDel">حذف</button>
          <button class="btn btn--ghost" data-close="1">إلغاء</button>
          <button class="btn btn--primary" id="catSave">حفظ</button>`,
        onMount(sheetEl, close) {
          let moveTo = (others[0] || {}).id || '';
          sheetEl.querySelectorAll('[data-move]').forEach((b) => b.onclick = () => {
            moveTo = b.dataset.move;
            sheetEl.querySelectorAll('[data-move]').forEach((x) => x.classList.toggle('is-active', x === b));
          });
          sheetEl.querySelector('#catSave').onclick = () => {
            const nm = sheetEl.querySelector('#catName').value.trim();
            if (!nm) { toast('اكتب اسم للتصنيف.', 'warn'); return; }
            updateCategory(id, { name: nm });
            close();
            toast('اتحفظ التصنيف.', 'good');
            rerender();
          };
          const delBtn = sheetEl.querySelector('#catDel');
          delBtn.onclick = () => {
            if (count > 0 && !others.length) {
              toast('مينفعش تحذفه — مفيش تصنيف تاني تنقل له الحركات.', 'warn');
              return;
            }
            if (count > 0) {
              const wrap = sheetEl.querySelector('#moveWrap');
              wrap.style.display = 'block';
              if (!wrap.dataset.armed) {
                wrap.dataset.armed = '1';
                delBtn.textContent = 'تأكيد الحذف';
                toast('اختار تصنيف تنقل له الحركات، وبعدها اضغط تأكيد الحذف.', 'warn');
                return;
              }
              deleteCategory(id, moveTo);
              close();
              toast('اتحذف التصنيف واتنقلت حركاته.', 'good');
              rerender();
              return;
            }
            deleteCategory(id, '');
            close();
            toast('اتحذف التصنيف.', 'good');
            rerender();
          };
        },
      });
    },
    editReminderTime() {
      const cur = app.db.settings.reminderTime || '21:00';
      openSheet({
        title: 'وقت التذكير',
        body: `<div class="calcgrid">
            <label class="calcfield"><span>الساعة (0-23)</span><input class="input input--num" id="rh" type="number" min="0" max="23" value="${cur.split(':')[0]}"></label>
            <label class="calcfield"><span>الدقيقة</span><input class="input input--num" id="rm" type="number" min="0" max="59" value="${cur.split(':')[1]}"></label>
          </div>
          <p class="muted" style="margin:10px 0 0">التنبيه بيظهر لو اليوم خلص ومفيش أي حركة مسجّلة.</p>`,
        actions: `<button class="btn btn--ghost" data-close="1">إلغاء</button><button class="btn btn--primary" id="rtSave">حفظ</button>`,
        onMount(el, close) {
          el.querySelector('#rtSave').onclick = () => {
            const h = Math.max(0, Math.min(23, Number(el.querySelector('#rh').value) || 21));
            const m = Math.max(0, Math.min(59, Number(el.querySelector('#rm').value) || 0));
            app.db.settings.reminderTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            emit('settings:reminder-time');
            close();
            rerender();
          };
        },
      });
    },

    toggleAutoBackup() {
      app.db.settings.autoBackup = !app.db.settings.autoBackup;
      emit('settings:autobackup');
      toast(app.db.settings.autoBackup ? 'التصدير التلقائي اتفعّل.' : 'اتقفل.', 'good');
      rerender();
    },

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
