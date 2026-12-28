/* ============================================================================
   فلوسي — نقطة البداية (app.js)
   ========================================================================== */

import {
  app, load, save, esc, fmtMoney, fmtDateAr, categoryById, walletById,
  deleteTxn, emit, todayISO, runRecurring, needsDailyNudge, markNudged,
  backupOverdue, exportJSON, reloadFromStorage,
} from './store.js';
import { redrawAll } from './charts.js';
import { icon, toast, openSheet, confirmDialog, downloadFile } from './dom.js';
import { initRouter, setGlobalActions, rerender, go } from './router.js';
import { startOnboarding, seedIfEmpty } from './onboarding.js';

/* --------------------------------- التشغيل -------------------------------- */

function boot() {
  load();
  applyTheme();
  if (!app.db.wallets.length || !app.db.categories.length) seedIfEmpty();

  setGlobalActions({
    openTxn(el) { openTxnSheet(el.dataset.id); },
  });

  initRouter();

  window.addEventListener('floosy:rerender', () => rerender());
  window.addEventListener('floosy:onboard', () => startOnboarding());
  window.addEventListener('floosy:storage-error', () => {
    toast('المساحة على المتصفح اتملّت. صدّر نسخة احتياطية.', 'warn');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save(true);
  });
  window.addEventListener('beforeunload', () => save(true));

  // تاب تاني عدّل البيانات؟ نقرأ آخر نسخة بدل ما نكتب فوقها بحالتنا القديمة
  window.addEventListener('storage', (e) => {
    if (e.key !== 'floosy.db.v1' || !e.newValue) return;
    if (reloadFromStorage()) {
      applyTheme();
      rerender();
      toast('اتحدّثت البيانات من تاب تاني.', 'info');
    }
  });

  if (!app.db.profile.onboarded) {
    setTimeout(startOnboarding, 350);
  }

  registerSW();
  watchInstall();
  afterBoot();
}

/* ------------------------- مهام بعد التشغيل ---------------------------- */

function afterBoot() {
  // 1) الحركات المتكررة المستحقة
  const posted = runRecurring();
  if (posted > 0) {
    setTimeout(() => toast(`اتسجّلت ${posted} حركة متكررة لوحدها.`, 'good'), 900);
    rerender();
  }
  // 2) تصدير تلقائي لو عدّى أسبوع
  if (app.db.settings.autoBackup && backupOverdue()) {
    setTimeout(() => {
      const ok = downloadFile(`floosy-auto-${todayISO()}.json`, exportJSON());
      if (ok) {
        app.db.meta.lastBackupAt = new Date().toISOString();
        save(true);
        toast('اتنزلت نسخة احتياطية تلقائية.', 'good');
      }
    }, 1600);
  }
  // 3) تذكير يومي
  maybeNotify();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const n = runRecurring();
      if (n > 0) rerender();
      maybeNotify();
    }
  });
  // 4) فحص كل دقيقة لو التطبيق مفتوح
  setInterval(() => { maybeNotify(); }, 60000);
  // 5) الرسوم تتعاد على تغيير المقاس/الدوران
  let rz = null;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => redrawAll(), 180);
  });
}

async function maybeNotify() {
  if (!needsDailyNudge()) return;
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker.getRegistration();
    const body = 'لسه مفيش حركة مسجّلة النهاردة. ثانيتين وتخلص.';
    if (reg && reg.showNotification) {
      await reg.showNotification('فلوسي — سجّل مصروف النهاردة', {
        body,
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: 'floosy-daily',
        dir: 'rtl',
        lang: 'ar',
        data: { url: './#/add?kind=expense' },
      });
    } else {
      new Notification('فلوسي — سجّل مصروف النهاردة', { body, dir: 'rtl', lang: 'ar' });
    }
    markNudged();
  } catch (e) { /* التنبيهات مش متاحة */ }
}

function applyTheme() {
  const theme = app.db.profile.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.body.classList.toggle('hide-amounts', !!app.db.settings.hideAmounts);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f0d08' : '#ffffff');
}

/* ----------------------------- تفاصيل الحركة ----------------------------- */

function openTxnSheet(id) {
  const t = app.db.txns.find((x) => x.id === id);
  if (!t) return;
  const cat = categoryById(t.categoryId);
  const wallet = walletById(t.walletId);
  const toWallet = walletById(t.toWalletId);
  const kindLabel = t.kind === 'expense' ? 'مصروف' : t.kind === 'income' ? 'دخل' : 'تحويل';

  openSheet({
    title: 'تفاصيل الحركة',
    body: `
      <div class="txdetail">
        <div class="txdetail__amount ${t.kind === 'expense' ? 'is-out' : t.kind === 'income' ? 'is-in' : ''}">
          ${fmtMoney(t.amountMinor, { decimals: (Math.abs(t.amountMinor) % 100) ? 2 : 0, force: t.kind === 'expense' ? 'neg' : t.kind === 'income' ? 'pos' : undefined })}
          <span>ج.م</span>
        </div>
        <div class="txdetail__rows">
          <div><span>النوع</span><b>${kindLabel}</b></div>
          <div><span>التصنيف</span><b>${esc(cat ? cat.name : '—')}</b></div>
          <div><span>المحفظة</span><b>${esc(wallet ? wallet.name : '—')}${toWallet ? ` ← ${esc(toWallet.name)}` : ''}</b></div>
          <div><span>التاريخ</span><b>${esc(fmtDateAr(t.date, true))}</b></div>
          ${t.note ? `<div><span>ملاحظة</span><b>${esc(t.note)}</b></div>` : ''}
        </div>
      </div>`,
    actions: `<button class="btn btn--primary" data-close="1">تمام</button>
      <button class="btn btn--ghost" data-txedit="1">تعديل</button>
      <button class="btn btn--danger btn--ghost" data-txdel="1">حذف</button>`,
    onMount(el, close) {
      el.querySelector('[data-txedit]').onclick = () => { close(); location.hash = `#/add?id=${t.id}`; };
      el.querySelector('[data-txdel]').onclick = async () => {
        close();
        const ok = await confirmDialog({
          title: 'تحذف الحركة؟',
          message: 'هتتشال من السجل ومن حساب المحفظة.',
          confirmText: 'احذف',
          danger: true,
        });
        if (!ok) return;
        deleteTxn(t.id);
        toast('اتحذفت.', 'good');
        rerender();
      };
    },
  });
}

/* ------------------------------ خدمة العمل (PWA) ------------------------- */

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('في تحديث جديد جاهز.', 'info', { label: 'حدّث', onClick: () => location.reload() });
          }
        });
      });
    }).catch(() => { /* أوفلاين مش متاح في الحالة دي */ });
  });
}

function watchInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__floosyInstallPrompt = e;
  });
}

/* ---------------------------------- بدء ---------------------------------- */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
