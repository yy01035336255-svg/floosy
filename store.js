/* ============================================================================
   فلوسي — طبقة البيانات (store.js)
   ----------------------------------------------------------------------------
   كل البيانات محلية على الجهاز (localStorage). الأرقام تُخزَّن بالقرش (عدد صحيح)
   لتجنّب أخطاء الكسور. كل شيء قابل للتصدير والاستيراد كملف JSON واحد.
   ========================================================================== */

const DB_KEY = 'floosy.db.v1';
export const SCHEMA_VERSION = 2;

/* ------------------------------- حالة التطبيق ---------------------------- */

export const app = {
  db: null,
  ui: {
    route: 'home',
    params: {},
    month: null,          // 'YYYY-MM' للشهر المعروض
    theme: 'light',
    scroll: {},
    hideAmounts: false,
  },
  listeners: new Set(),
};

/* -------------------------------- أدوات عامة ---------------------------- */

export const uid = (prefix = 'id') => {
  const rnd = (globalThis.crypto && crypto.randomUUID)
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rnd}`;
};

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* -------------------------------- أرقام ---------------------------------- */

export function groupDigits(intStr) {
  return String(intStr).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** يحوّل رقم عشري (بالجنيه) إلى قرش (عدد صحيح) */
export function toMinor(value) {
  const n = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^\d.-]/g, ''));
  if (!isFinite(n)) return 0;
  return Math.round(n * 100);
}

/** يحوّل القرش إلى نص بالجنيه، أرقام لاتينية دائمًا */
export function fmtMoney(minor, opts = {}) {
  const { decimals, sign = false, currency = false, short = false, force } = opts;
  const v = Math.round(Number(minor) || 0);
  const neg = force === 'neg' ? true : force === 'pos' ? false : v < 0;
  const abs = Math.abs(v);
  const pounds = Math.floor(abs / 100);
  const cents = abs % 100;
  let out;
  if (short && pounds >= 1000000) {
    out = `${groupDigits(Math.round(pounds / 100000) / 10)} مليون`;
    return '\u2066' + (neg ? '-' : (sign && v > 0 ? '+' : '')) + out + '\u2069';
  }
  if (short && pounds >= 10000) {
    out = `${groupDigits(Math.round(pounds / 100) / 10)} ألف`;
    return '\u2066' + (neg ? '-' : (sign && v > 0 ? '+' : '')) + out + '\u2069';
  }
  const showCents = decimals === 2 || (decimals !== 0 && cents > 0);
  out = groupDigits(pounds);
  if (showCents) out += '.' + String(cents).padStart(2, '0');
  const prefix = force === 'pos' ? '+' : (neg ? '-' : (sign && v > 0 ? '+' : ''));
  // عزل ثنائي الاتجاه: يخلي الإشارة والأرقام تظهر LTR جوه نص عربي
  return '\u2066' + prefix + out + '\u2069' + (currency ? ' ج.م' : '');
}

/** رقم عشري مختصر للمحاور */
export function fmtAxis(minor) {
  const p = Math.round((Number(minor) || 0) / 100);
  if (Math.abs(p) >= 1000) return `${Math.round(p / 100) / 10}ك`;
  return String(p);
}

export const pct = (part, whole) => {
  if (!whole) return 0;
  return clamp(Math.round((part / whole) * 100), 0, 999);
};

/* --------------------------------- تواريخ -------------------------------- */

export const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const pad = (n) => String(n).padStart(2, '0');

export function isoOf(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(iso) {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export const todayISO = () => isoOf(new Date());

export function addDaysISO(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

export const monthKeyOf = (iso) => String(iso || '').slice(0, 7);

export function monthKeyNow() {
  return monthKeyOf(todayISO());
}

export function monthKeyShift(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1, 12);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function fmtMonthAr(monthKey, withYear = true) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTHS_AR[m - 1]}${withYear ? ' ' + y : ''}`;
}

export function fmtDateAr(iso, withWeekday = false) {
  const d = parseISO(iso);
  const base = `${d.getDate()} ${MONTHS_AR[d.getMonth()]}`;
  return withWeekday ? `${DAYS_AR[d.getDay()]} ${base}` : base;
}

export function fmtDateSmart(iso) {
  const today = todayISO();
  if (iso === today) return 'النهاردة';
  if (iso === addDaysISO(today, -1)) return 'امبارح';
  if (iso === addDaysISO(today, 1)) return 'بكرة';
  return fmtDateAr(iso, false);
}

export function daysBetween(aISO, bISO) {
  const a = parseISO(aISO), b = parseISO(bISO);
  return Math.round((b - a) / 86400000);
}

/* ------------------------- فترة الشهر (قابلة للضبط) ---------------------- */

/**
 * الفترة المالية للشهر. لو المستخدم بيقبض يوم 25 مثلًا، الشهر يمتد
 * من 25 للشهر ده لحد 24 من الشهر اللي بعده.
 */
export function periodRange(monthKey, startDay = 1) {
  const [y, m] = monthKey.split('-').map(Number);
  if (!startDay || startDay === 1) {
    const start = `${y}-${pad(m)}-01`;
    const endDate = new Date(y, m, 0, 12);
    return { start, end: isoOf(endDate), days: endDate.getDate() };
  }
  const startDate = new Date(y, m - 1, startDay, 12);
  const endDate = new Date(y, m, startDay - 1, 12);
  return { start: isoOf(startDate), end: isoOf(endDate), days: daysBetween(isoOf(startDate), isoOf(endDate)) + 1 };
}

export function periodDaysLeft(monthKey, startDay = 1) {
  const { start, end } = periodRange(monthKey, startDay);
  const today = todayISO();
  if (today < start) return periodRange(monthKey, startDay).days;
  if (today > end) return 0;
  return daysBetween(today, end) + 1;
}

export function periodDaysPassed(monthKey, startDay = 1) {
  const { start, end } = periodRange(monthKey, startDay);
  const today = todayISO();
  if (today < start) return 0;
  if (today > end) return periodRange(monthKey, startDay).days;
  return daysBetween(start, today) + 1;
}

/* ------------------------------ البيانات الافتراضية ---------------------- */

function defaultDb() {
  return {
    schema: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    profile: {
      name: '',
      currency: 'EGP',
      theme: 'light',
      monthStartDay: 1,
      onboarded: false,
      createdAt: new Date().toISOString(),
    },
    settings: {
      budgetMinor: 0,          // ميزانية الشهر
      dailyLimitMinor: 0,      // حد يومي ثابت (0 = تلقائي)
      autoDailyLimit: true,
      hideAmounts: false,
      haptic: true,
      lastTipDate: '',
      reminderEnabled: false,
      reminderTime: '21:00',
      lastReminderAt: '',
      autoBackup: false,
    },
    wallets: [],
    categories: [],
    txns: [],
    goals: [],
    debts: [],
    recurring: [],
    rollovers: [],
    meta: {
      lastBackupAt: '',
      firstTxnAt: '',
      installDismissed: false,
      openedCount: 0,
      lastOpenAt: '',
      version: SCHEMA_VERSION,
    },
  };
}

/* -------------------------------- التهيئة -------------------------------- */

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(DB_KEY); } catch (e) { raw = null; }
  let db = null;
  if (raw) {
    try { db = JSON.parse(raw); } catch (e) { db = null; }
  }
  if (!db || typeof db !== 'object') {
    db = defaultDb();
  }
  db = migrate(db);
  app.db = normalize(db);
  app.ui.month = monthKeyNow();
  app.ui.theme = app.db.profile.theme || 'light';
  app.db.meta.openedCount = (app.db.meta.openedCount || 0) + 1;
  app.db.meta.lastOpenAt = new Date().toISOString();
  save();
  return app.db;
}

/**
 * ألوان النسخ القديمة (كان فيها أخضر) — بتتحوّل لأقرب لون في لوحة التطبيق
 * الحالية. الألوان المخصّصة اللي المستخدم اختارها بنفسه مش بتتغيّر.
 */
const LEGACY_COLOR_MAP = {
  '#34d399': '#0b5cad', '#4ade80': '#db2777', '#22c55e': '#0b5cad', '#10b981': '#0369a1',
  '#6ee7b7': '#0369a1', '#a3e635': '#6d28d9', '#22d3ee': '#0369a1', '#2dd4bf': '#0369a1',
  '#facc15': '#a35a00', '#fbbf24': '#a35a00', '#f97316': '#d9480f', '#f87171': '#c92a3f',
  '#fb7185': '#c92a3f', '#38bdf8': '#0b5cad', '#60a5fa': '#0b5cad', '#a78bfa': '#6d28d9',
  '#c084fc': '#9d174d', '#f472b6': '#db2777', '#94a3b8': '#475569',
};

/** ترحيل تدريجي: كل إصدار جديد يضيف خطوة هنا بدون فقدان بيانات المستخدم */
function migrate(db) {
  const v = Number(db.schema || 0);
  if (v < 1) {
    db.schema = 1;
    db.profile = db.profile || defaultDb().profile;
    db.settings = Object.assign(defaultDb().settings, db.settings || {});
    db.meta = Object.assign(defaultDb().meta, db.meta || {});
    for (const k of ['wallets', 'categories', 'txns', 'goals', 'debts', 'recurring']) {
      if (!Array.isArray(db[k])) db[k] = [];
    }
  }
  if (v < 2) {
    for (const key of ['categories', 'wallets', 'goals']) {
      for (const item of db[key] || []) {
        if (item && item.color && LEGACY_COLOR_MAP[String(item.color).toLowerCase()]) {
          item.color = LEGACY_COLOR_MAP[String(item.color).toLowerCase()];
        }
      }
    }
    db.schema = 2;
  }
  return db;
}

/** يضمن وجود الحقول الأساسية بعد أي تعديل خارجي أو استيراد */
function normalize(db) {
  const base = defaultDb();
  db.profile = Object.assign({}, base.profile, db.profile || {});
  db.settings = Object.assign({}, base.settings, db.settings || {});
  db.meta = Object.assign({}, base.meta, db.meta || {});
  for (const k of ['wallets', 'categories', 'txns', 'goals', 'debts', 'recurring', 'rollovers']) {
    if (!Array.isArray(db[k])) db[k] = [];
  }
  db.txns.forEach((t) => {
    t.amountMinor = Math.round(Number(t.amountMinor) || 0);
    if (!t.kind) t.kind = 'expense';
    if (!t.date) t.date = todayISO();
  });
  db.schema = SCHEMA_VERSION;
  return db;
}

let saveTimer = null;

export function save(immediate = false) {
  if (!app.db) return;
  app.db.updatedAt = new Date().toISOString();
  const write = () => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(app.db));
    } catch (e) {
      console.error('فشل الحفظ', e);
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('floosy:storage-error', { detail: e }));
      }
    }
  };
  if (immediate) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 120);
}

/** يقرأ آخر نسخة من التخزين — بتُستدعى لما تاب تاني يعدّل البيانات */
export function reloadFromStorage() {
  let raw = null;
  try { raw = localStorage.getItem(DB_KEY); } catch (e) { return false; }
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;
    app.db = normalize(migrate(parsed));
    app.ui.theme = app.db.profile.theme || 'light';
    return true;
  } catch (e) { return false; }
}

export function subscribe(fn) {
  app.listeners.add(fn);
  return () => app.listeners.delete(fn);
}

export function emit(reason = 'change') {
  save();
  app.listeners.forEach((fn) => { try { fn(reason); } catch (e) { console.error(e); } });
}

/* -------------------------------- المحافظ -------------------------------- */

export function walletById(id) {
  return app.db.wallets.find((w) => w.id === id) || null;
}

export function walletBalance(walletId) {
  const w = walletById(walletId);
  if (!w) return 0;
  let bal = Number(w.openingMinor) || 0;
  for (const t of app.db.txns) {
    const amt = Number(t.amountMinor) || 0;
    if (t.kind === 'income' && t.walletId === walletId) bal += amt;
    else if (t.kind === 'expense' && t.walletId === walletId) bal -= amt;
    else if (t.kind === 'transfer') {
      if (t.walletId === walletId) bal -= amt;
      if (t.toWalletId === walletId) bal += amt;
    }
  }
  return bal;
}

export function totalBalance() {
  return app.db.wallets
    .filter((w) => !w.archived)
    .reduce((sum, w) => sum + walletBalance(w.id), 0);
}

/* ------------------------------- التصنيفات ------------------------------- */

export function categoryById(id) {
  return app.db.categories.find((c) => c.id === id) || null;
}

export function categoriesOf(kind) {
  return app.db.categories.filter((c) => !c.archived && c.kind === kind);
}

/* ------------------------------- الحركات --------------------------------- */

export function txnsInPeriod(monthKey, startDay = app.db.profile.monthStartDay) {
  const { start, end } = periodRange(monthKey, startDay);
  return app.db.txns
    .filter((t) => t.date >= start && t.date <= end)
    .sort((a, b) => (a.date === b.date ? (b.createdAt || '').localeCompare(a.createdAt || '') : b.date.localeCompare(a.date)));
}

export function txnsOnDate(iso) {
  return app.db.txns
    .filter((t) => t.date === iso)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function recentTxns(limit = 6) {
  return [...app.db.txns]
    .sort((a, b) => (a.date === b.date ? (b.createdAt || '').localeCompare(a.createdAt || '') : b.date.localeCompare(a.date)))
    .slice(0, limit);
}

export function periodTotals(monthKey, startDay = app.db.profile.monthStartDay) {
  const list = txnsInPeriod(monthKey, startDay);
  let income = 0, expense = 0, count = list.length;
  for (const t of list) {
    if (t.kind === 'income') income += t.amountMinor;
    else if (t.kind === 'expense') expense += t.amountMinor;
  }
  return { income, expense, net: income - expense, count };
}

export function dayTotals(iso) {
  let income = 0, expense = 0;
  for (const t of app.db.txns) {
    if (t.date !== iso) continue;
    if (t.kind === 'income') income += t.amountMinor;
    else if (t.kind === 'expense') expense += t.amountMinor;
  }
  return { income, expense, net: income - expense };
}

export function categoryTotals(monthKey, kind = 'expense', startDay = app.db.profile.monthStartDay) {
  const list = txnsInPeriod(monthKey, startDay).filter((t) => t.kind === kind);
  const map = new Map();
  let total = 0;
  for (const t of list) {
    const key = t.categoryId || 'none';
    map.set(key, (map.get(key) || 0) + t.amountMinor);
    total += t.amountMinor;
  }
  return [...map.entries()]
    .map(([id, amountMinor]) => {
      const cat = categoryById(id) || { id: 'none', name: 'بدون تصنيف', icon: 'dots', color: '#94a3b8' };
      return { id, name: cat.name, icon: cat.icon, color: cat.color, amountMinor, share: total ? amountMinor / total : 0 };
    })
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export function dailySeries(monthKey, startDay = app.db.profile.monthStartDay) {
  const { start, end, days } = periodRange(monthKey, startDay);
  const out = [];
  for (let i = 0; i < days; i++) {
    const iso = addDaysISO(start, i);
    if (iso > end) break;
    out.push({ date: iso, ...dayTotals(iso) });
  }
  return out;
}

export function monthlySeries(count = 6, kind = 'expense') {
  const out = [];
  let key = monthKeyNow();
  for (let i = 0; i < count; i++) {
    const t = periodTotals(key);
    out.unshift({ monthKey: key, income: t.income, expense: t.expense, net: t.net });
    key = monthKeyShift(key, -1);
  }
  return out;
}

/* ------------------------------ حسابات مساعدة ---------------------------- */

/** المتبقي من الميزانية في الشهر */
export function budgetRemaining(monthKey = app.ui.month) {
  const { budgetMinor } = app.db.settings;
  const { expense } = periodTotals(monthKey);
  return { budget: budgetMinor, spent: expense, remaining: budgetMinor - expense };
}

/** كم تقدر تصرف في اليوم الباقي من الشهر */
export function safeToSpend(monthKey = app.ui.month) {
  const { budget, spent, remaining } = budgetRemaining(monthKey);
  const startDay = app.db.profile.monthStartDay || 1;
  const daysLeft = Math.max(1, periodDaysLeft(monthKey, startDay));
  // السقف اليومي بيتقرب لجنيه كامل — أرقام بكسر القرش مش مفيدة في قرار يومي
  const auto = remaining > 0 ? Math.floor(remaining / daysLeft / 100) * 100 : 0;
  const fixed = app.db.settings.autoDailyLimit ? 0 : app.db.settings.dailyLimitMinor;
  const perDay = fixed > 0 ? Math.min(fixed, auto > 0 ? auto : fixed) : auto;
  const todaySpent = dayTotals(todayISO()).expense;
  return {
    budget, spent, remaining, daysLeft,
    perDay,
    todaySpent,
    todayLeft: Math.max(0, perDay - todaySpent),
    over: todaySpent > perDay && perDay > 0,
    hasBudget: budget > 0,
  };
}

/** عدد الأيام المتتابعة اللي فيها تسجيل */
export function streakDays() {
  const dates = new Set(app.db.txns.map((t) => t.date));
  let streak = 0;
  let cursor = todayISO();
  if (!dates.has(cursor)) {
    cursor = addDaysISO(cursor, -1);
    if (!dates.has(cursor)) return 0;
  }
  while (dates.has(cursor) && streak < 400) {
    streak++;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

/** أكثر يوم في الأسبوع صرفًا، أعلى تصنيف، مقارنة بالشهر الماضي */
export function insights(monthKey = app.ui.month) {
  const out = [];
  const t = periodTotals(monthKey);
  const prev = periodTotals(monthKeyShift(monthKey, -1));
  if (!t.count) return out;

  const cats = categoryTotals(monthKey, 'expense');
  if (cats.length) {
    const top = cats[0];
    out.push({
      icon: 'pie',
      tone: 'info',
      text: `أكبر بند صرف: ${top.name} — ${fmtMoney(top.amountMinor)} ج.م (${pct(top.amountMinor, t.expense)}% من مصروفك).`,
    });
  }
  if (prev.expense > 0) {
    const diff = t.expense - prev.expense;
    const p = Math.round(Math.abs(diff / prev.expense) * 100);
    out.push({
      icon: diff > 0 ? 'up' : 'down',
      tone: diff > 0 ? 'warn' : 'good',
      text: diff > 0
        ? `مصروفك زاد ${p}% عن الشهر اللي فات (${fmtMoney(prev.expense)} ← ${fmtMoney(t.expense)}).`
        : `مصروفك قل ${p}% عن الشهر اللي فات. كمّل كده.`,
    });
  }
  const passed = Math.max(1, periodDaysPassed(monthKey, app.db.profile.monthStartDay || 1));
  const avgDay = Math.round(t.expense / passed);
  const daily = dailySeries(monthKey).filter((d) => d.expense > 0);
  if (daily.length >= 3) {
    const over = daily.filter((d) => d.expense > avgDay * 1.6).length;
    if (over > 0) {
      out.push({
        icon: 'alert',
        tone: 'warn',
        text: `في ${over} يوم صرفت أكتر من ضعف متوسطك اليومي (${fmtMoney(avgDay)} ج.م). الأيام دي هي اللي بتاكل الميزانية.`,
      });
    }
  }
  if (t.income > 0) {
    const saveRate = Math.round(((t.income - t.expense) / t.income) * 100);
    if (saveRate > 0) {
      out.push({ icon: 'piggy', tone: 'good', text: `وفّرت ${saveRate}% من دخلك الشهر ده. القاعدة الذهبية: 10% على الأقل.` });
    } else {
      out.push({ icon: 'alert', tone: 'warn', text: 'مصروفك الشهر ده أكتر من دخلك. شوف أكبر بند وقلّله شوية.' });
    }
  }
  return out;
}

/* ------------------------------- عمليات CRUD ----------------------------- */

export function addTxn(t) {
  const txn = {
    id: uid('tx'),
    kind: t.kind || 'expense',
    amountMinor: Math.round(Number(t.amountMinor) || 0),
    walletId: t.walletId || (app.db.wallets[0] && app.db.wallets[0].id) || '',
    toWalletId: t.toWalletId || '',
    categoryId: t.categoryId || '',
    date: t.date || todayISO(),
    note: (t.note || '').trim().slice(0, 200),
    tags: Array.isArray(t.tags) ? t.tags : [],
    createdAt: new Date().toISOString(),
  };
  app.db.txns.push(txn);
  if (!app.db.meta.firstTxnAt) app.db.meta.firstTxnAt = txn.createdAt;
  emit('txn:add');
  return txn;
}

export function updateTxn(id, patch) {
  const t = app.db.txns.find((x) => x.id === id);
  if (!t) return null;
  Object.assign(t, patch);
  if (patch.amountMinor != null) t.amountMinor = Math.round(Number(patch.amountMinor) || 0);
  t.updatedAt = new Date().toISOString();
  emit('txn:update');
  return t;
}

export function deleteTxn(id) {
  const i = app.db.txns.findIndex((x) => x.id === id);
  if (i < 0) return false;
  app.db.txns.splice(i, 1);
  emit('txn:delete');
  return true;
}

export function addWallet(w) {
  const wallet = {
    id: uid('w'),
    name: (w.name || 'محفظة').trim().slice(0, 40),
    type: w.type || 'cash',
    icon: w.icon || 'wallet',
    color: w.color || '#38bdf8',
    openingMinor: Math.round(Number(w.openingMinor) || 0),
    archived: false,
    createdAt: new Date().toISOString(),
  };
  app.db.wallets.push(wallet);
  emit('wallet:add');
  return wallet;
}

export function addCategory(c) {
  const cat = {
    id: uid('c'),
    name: (c.name || 'تصنيف').trim().slice(0, 40),
    kind: c.kind || 'expense',
    icon: c.icon || 'tag',
    color: c.color || '#6d28d9',
    budgetMinor: Math.round(Number(c.budgetMinor) || 0),
    archived: false,
    createdAt: new Date().toISOString(),
  };
  app.db.categories.push(cat);
  emit('cat:add');
  return cat;
}

export function updateCategory(id, patch) {
  const c = app.db.categories.find((x) => x.id === id);
  if (!c) return null;
  if (patch && typeof patch.name === 'string') c.name = patch.name.trim().slice(0, 40) || c.name;
  if (patch && patch.color) c.color = patch.color;
  if (patch && patch.icon) c.icon = patch.icon;
  emit('cat:update');
  return c;
}

export function categoryTxnCount(id) {
  return app.db.txns.filter((t) => t.categoryId === id).length;
}

/** حذف تصنيف: لو فيه حركات، بتتنقل لتصنيف تاني بدل ما تضيع */
export function deleteCategory(id, moveToId = '') {
  const c = app.db.categories.find((x) => x.id === id);
  if (!c) return false;
  if (moveToId) {
    app.db.txns.forEach((t) => { if (t.categoryId === id) t.categoryId = moveToId; });
  }
  app.db.categories = app.db.categories.filter((x) => x.id !== id);
  emit('cat:delete');
  return true;
}

export function addGoal(g) {
  const goal = {
    id: uid('g'),
    name: (g.name || 'هدف').trim().slice(0, 60),
    targetMinor: Math.round(Number(g.targetMinor) || 0),
    savedMinor: 0,
    deadline: g.deadline || '',
    icon: g.icon || 'target',
    color: g.color || '#0b5cad',
    contributions: [],
    createdAt: new Date().toISOString(),
  };
  app.db.goals.push(goal);
  emit('goal:add');
  return goal;
}

export function contributeGoal(goalId, amountMinor, note = '') {
  const g = app.db.goals.find((x) => x.id === goalId);
  if (!g) return null;
  const amt = Math.round(Number(amountMinor) || 0);
  g.savedMinor = Math.max(0, (g.savedMinor || 0) + amt);
  g.contributions = g.contributions || [];
  g.contributions.push({ id: uid('gc'), amountMinor: amt, note, date: todayISO(), at: new Date().toISOString() });
  emit('goal:update');
  return g;
}

export function addDebt(d) {
  const debt = {
    id: uid('d'),
    person: (d.person || '').trim().slice(0, 60),
    direction: d.direction === 'theirs' ? 'theirs' : 'mine', // mine = أنا اللي عليّا، theirs = ليّا عند الناس
    amountMinor: Math.round(Number(d.amountMinor) || 0),
    paidMinor: 0,
    date: d.date || todayISO(),
    dueDate: d.dueDate || '',
    note: (d.note || '').slice(0, 200),
    settled: false,
    payments: [],
    createdAt: new Date().toISOString(),
  };
  app.db.debts.push(debt);
  emit('debt:add');
  return debt;
}

export function payDebt(debtId, amountMinor) {
  const d = app.db.debts.find((x) => x.id === debtId);
  if (!d) return null;
  const amt = Math.round(Number(amountMinor) || 0);
  d.payments = d.payments || [];
  d.payments.push({ id: uid('dp'), amountMinor: amt, date: todayISO() });
  d.paidMinor = (d.paidMinor || 0) + amt;
  if (d.paidMinor >= d.amountMinor) d.settled = true;
  emit('debt:update');
  return d;
}

export function debtTotals() {
  let mine = 0, theirs = 0;
  for (const d of app.db.debts) {
    if (d.settled) continue;
    const rest = Math.max(0, (d.amountMinor || 0) - (d.paidMinor || 0));
    if (d.direction === 'theirs') theirs += rest; else mine += rest;
  }
  return { mine, theirs, net: theirs - mine };
}

export function goalTotals() {
  const goals = app.db.goals || [];
  const target = goals.reduce((s, g) => s + (g.targetMinor || 0), 0);
  const saved = goals.reduce((s, g) => s + (g.savedMinor || 0), 0);
  return { target, saved, count: goals.length, pct: target ? Math.round((saved / target) * 100) : 0 };
}

/* ------------------------- النسخ الاحتياطي والاستيراد --------------------- */

export function exportPayload() {
  return {
    app: 'floosy',
    schema: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: app.db,
  };
}

export function exportJSON() {
  return JSON.stringify(exportPayload(), null, 2);
}

/** يدمج أو يستبدل. merge = يضيف الحركات الجديدة فقط بدون تكرار */
export function importJSON(text, mode = 'merge') {
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { throw new Error('الملف مش JSON صالح.'); }
  const data = parsed && parsed.data ? parsed.data : parsed;
  if (!data || typeof data !== 'object' || !Array.isArray(data.txns)) {
    throw new Error('الملف مش نسخة احتياطية من فلوسي.');
  }
  if (mode === 'replace') {
    app.db = normalize(migrate(Object.assign(defaultDb(), data)));
  } else {
    const existing = new Set(app.db.txns.map((t) => t.id));
    const byKey = new Set(app.db.txns.map((t) => `${t.date}|${t.amountMinor}|${t.walletId}|${t.kind}|${t.note || ''}`));
    for (const t of data.txns || []) {
      const key = `${t.date}|${t.amountMinor}|${t.walletId}|${t.kind}|${t.note || ''}`;
      if (existing.has(t.id) || byKey.has(key)) continue;
      t.amountMinor = Math.round(Number(t.amountMinor) || 0);
      if (!t.kind) t.kind = 'expense';
      if (!t.date) t.date = todayISO();
      app.db.txns.push(t);
      byKey.add(key);
    }
    const ids = (arr) => new Set((arr || []).map((x) => x.id));
    const mergeList = (key, list) => {
      const have = ids(app.db[key]);
      for (const item of list || []) if (!have.has(item.id)) app.db[key].push(item);
    };
    mergeList('wallets', data.wallets);
    mergeList('categories', data.categories);
    mergeList('goals', data.goals);
    mergeList('debts', data.debts);
    mergeList('recurring', data.recurring);
    if (data.settings && !app.db.settings.budgetMinor) {
      app.db.settings.budgetMinor = data.settings.budgetMinor || 0;
    }
  }
  app.db.meta.lastBackupAt = new Date().toISOString();
  emit('import');
  return { txns: app.db.txns.length };
}

export function wipeAll() {
  app.db = normalize(defaultDb());
  app.db.profile.onboarded = false;
  emit('wipe');
}

export function storageInfo() {
  let bytes = 0;
  try { bytes = new Blob([localStorage.getItem(DB_KEY) || '']).size; } catch (e) { bytes = 0; }
  return { bytes, txns: app.db.txns.length, wallets: app.db.wallets.length, kb: Math.round(bytes / 1024) };
}


/* ============================ الحركات المتكررة ============================ */

export const FREQ_LABEL = { daily: 'كل يوم', weekly: 'كل أسبوع', monthly: 'كل شهر' };

function advanceDate(iso, freq) {
  const d = parseISO(iso);
  if (freq === 'daily') d.setDate(d.getDate() + 1);
  else if (freq === 'weekly') d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  return isoOf(d);
}

export function addRecurring(r) {
  const rec = {
    id: uid('r'),
    name: (r.name || 'حركة متكررة').trim().slice(0, 50),
    amountMinor: Math.round(Number(r.amountMinor) || 0),
    kind: r.kind === 'income' ? 'income' : 'expense',
    categoryId: r.categoryId || '',
    walletId: r.walletId || (app.db.wallets[0] && app.db.wallets[0].id) || '',
    note: (r.note || '').slice(0, 120),
    freq: ['daily', 'weekly', 'monthly'].includes(r.freq) ? r.freq : 'monthly',
    startDate: r.startDate || todayISO(),
    lastPosted: r.lastPosted || '',
    active: r.active !== false,
    createdAt: new Date().toISOString(),
  };
  app.db.recurring.push(rec);
  emit('recurring:add');
  return rec;
}

/** الحركات المستحقة لحد تاريخ معين (بدون تسجيل) */
export function pendingRecurring(today = todayISO()) {
  const out = [];
  for (const r of app.db.recurring) {
    if (!r.active || !(r.amountMinor > 0)) continue;
    let cursor = r.lastPosted ? advanceDate(r.lastPosted, r.freq) : r.startDate;
    let guard = 0;
    while (cursor <= today && guard < 90) {
      out.push({ rec: r, date: cursor });
      cursor = advanceDate(cursor, r.freq);
      guard++;
    }
  }
  return out;
}

/** يسجّل كل الحركات المستحقة مرة واحدة (idempotent) */
export function runRecurring(today = todayISO()) {
  const due = pendingRecurring(today);
  if (!due.length) return 0;
  for (const item of due) {
    const r = item.rec;
    app.db.txns.push({
      id: uid('tx'),
      kind: r.kind,
      amountMinor: r.amountMinor,
      walletId: r.walletId,
      toWalletId: '',
      categoryId: r.categoryId,
      date: item.date,
      note: r.name,
      tags: ['recurring'],
      recurringId: r.id,
      createdAt: new Date().toISOString(),
    });
    r.lastPosted = item.date;
  }
  emit('recurring:run');
  return due.length;
}

export function deleteRecurring(id) {
  app.db.recurring = app.db.recurring.filter((r) => r.id !== id);
  emit('recurring:delete');
}

/* ============================== إغلاق الشهر ============================== */

export function monthSummary(monthKey) {
  const tot = periodTotals(monthKey);
  const cats = categoryTotals(monthKey, 'expense');
  const safe = safeToSpend(monthKey);
  const prev = periodTotals(monthKeyShift(monthKey, -1));
  const startDay = app.db.profile.monthStartDay || 1;
  const range = periodRange(monthKey, startDay);
  const days = range.days;
  const activeDays = new Set(app.db.txns.filter((t) => t.date >= range.start && t.date <= range.end).map((t) => t.date)).size;
  return {
    ...tot,
    topCat: cats[0] || null,
    budget: safe.budget,
    remaining: safe.remaining,
    days,
    activeDays,
    avgPerDay: Math.round(tot.expense / Math.max(1, days) / 100) * 100,
    vsPrev: prev.expense ? Math.round(((tot.expense - prev.expense) / prev.expense) * 100) : 0,
  };
}

/** يرحّل متبقي الشهر إلى محفظة كدخل «ترحيل متبقي» */
export function carryOver(monthKey, amountMinor, walletId) {
  if (!(amountMinor > 0)) return null;
  let cat = app.db.categories.find((c) => c.name === 'ترحيل متبقي' && c.kind === 'income');
  if (!cat) {
    cat = addCategory({ name: 'ترحيل متبقي', kind: 'income', icon: 'swap', color: '#4338ca' });
  }
  // المتبقي بيتسجّل في أول يوم من الفترة الجاية، مش النهاردة — عشان ميزانية
  // الشهر اللي جاي تبدأ بيه وميزانية الشهر اللي فات تفضل صح.
  const nextMonth = monthKeyShift(monthKey, 1);
  const nextStart = periodRange(nextMonth, app.db.profile.monthStartDay || 1).start;
  const txn = addTxn({
    kind: 'income',
    amountMinor,
    walletId,
    categoryId: cat.id,
    date: nextStart > todayISO() ? nextStart : todayISO(),
    note: `متبقي ${fmtMonthAr(monthKey)}`,
    tags: ['rollover'],
  });
  app.db.rollovers.push({ id: uid('ro'), month: monthKey, amountMinor, walletId, txnId: txn.id, at: new Date().toISOString() });
  emit('rollover:add');
  return txn;
}

/* ============================ تذكير يومي ونسخ ============================ */

export function needsDailyNudge() {
  const s = app.db.settings;
  if (!s.reminderEnabled) return false;
  const today = todayISO();
  if (s.lastReminderAt === today) return false;
  const [h, m] = (s.reminderTime || '21:00').split(':').map(Number);
  const now = new Date();
  if (now.getHours() * 60 + now.getMinutes() < (h || 0) * 60 + (m || 0)) return false;
  return app.db.txns.every((t) => t.date !== today);
}

export function markNudged() {
  app.db.settings.lastReminderAt = todayISO();
  save(true);
}

export function backupOverdue() {
  if (!app.db.txns.length) return false;
  const last = app.db.meta.lastBackupAt;
  if (!last) return app.db.txns.length >= 3;
  return daysBetween(String(last).slice(0, 10), todayISO()) >= 7;
}

/* ============================ إحصاءات الإدخال =========================== */

/** أكثر المبالغ/التصنيفات تكرارًا لإضافة سريعة من الرئيسية */
export function quickPicks(limit = 4) {
  const map = new Map();
  for (const t of app.db.txns) {
    if (t.kind !== 'expense' || t.tags && t.tags.includes('recurring')) continue;
    const key = `${t.categoryId}|${t.amountMinor}`;
    const cur = map.get(key) || { categoryId: t.categoryId, amountMinor: t.amountMinor, count: 0, walletId: t.walletId, note: t.note };
    cur.count++;
    map.set(key, cur);
  }
  // شريحة واحدة لكل تصنيف — أكتر مبلغ بيتكرر فيه
  const byCat = new Map();
  for (const p of map.values()) {
    const cur = byCat.get(p.categoryId);
    if (!cur || p.count > cur.count) byCat.set(p.categoryId, p);
  }
  const picks = [...byCat.values()].sort((a, b) => b.count - a.count).slice(0, limit);
  if (picks.length) return picks;
  // بديل افتراضي لأول استخدام
  const cats = app.db.categories.filter((c) => c.kind === 'expense');
  const wallet = (app.db.wallets[0] || {}).id || '';
  return [15, 25, 50, 100].map((v, i) => ({
    categoryId: (cats[i] || cats[0] || {}).id || '',
    amountMinor: v * 100,
    count: 0,
    walletId: wallet,
    note: '',
  }));
}

/** إجمالي كل الفترات (للنسخ الاحتياطي والبحث) */
export function searchAll(q, limit = 120) {
  const term = String(q || '').trim().toLowerCase();
  if (!term) return [];
  return app.db.txns
    .filter((t) => {
      const cat = categoryById(t.categoryId);
      const w = walletById(t.walletId);
      return (t.note || '').toLowerCase().includes(term)
        || (cat && cat.name.toLowerCase().includes(term))
        || (w && w.name.toLowerCase().includes(term))
        || String(t.amountMinor / 100).includes(term)
        || t.date.includes(term);
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}
