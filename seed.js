/* ============================================================================
   فلوسي — البيانات الابتدائية (seed.js)
   المحافظ والتصنيفات الافتراضية لأول تشغيل. كلها قابلة للتعديل والحذف.
   ========================================================================== */

export const DEFAULT_WALLETS = [
  { key: 'cash', name: 'كاش', type: 'cash', icon: 'cash', color: '#c92a3f', openingMinor: 0 },
  { key: 'vodafone', name: 'فودافون كاش', type: 'phone', icon: 'phone', color: '#d9480f', openingMinor: 0 },
  { key: 'instapay', name: 'انستاباي', type: 'bank', icon: 'bank', color: '#0b5cad', openingMinor: 0 },
];

export const DEFAULT_CATEGORIES = [
  // مصاريف
  { key: 'food', name: 'أكل وشرب', kind: 'expense', icon: 'food', color: '#d9480f' },
  { key: 'transport', name: 'مواصلات', kind: 'expense', icon: 'bus', color: '#0b5cad' },
  { key: 'phone', name: 'موبايل ونت', kind: 'expense', icon: 'net', color: '#6d28d9' },
  { key: 'study', name: 'دروس وكتب', kind: 'expense', icon: 'book', color: '#a35a00' },
  { key: 'dev', name: 'برمجة وأدوات', kind: 'expense', icon: 'code', color: '#4338ca' },
  { key: 'out', name: 'خروجات', kind: 'expense', icon: 'coffee', color: '#c92a3f' },
  { key: 'clothes', name: 'لبس', kind: 'expense', icon: 'shirt', color: '#9d174d' },
  { key: 'health', name: 'صحة', kind: 'expense', icon: 'health', color: '#db2777' },
  { key: 'home', name: 'البيت', kind: 'expense', icon: 'home2', color: '#475569' },
  { key: 'gift', name: 'هدايا', kind: 'expense', icon: 'gift', color: '#b45309' },
  { key: 'other', name: 'أخرى', kind: 'expense', icon: 'dots', color: '#64748b' },
  // دخل
  { key: 'allowance', name: 'مصروف', kind: 'income', icon: 'cash', color: '#0b5cad' },
  { key: 'freelance', name: 'شغل حر', kind: 'income', icon: 'code', color: '#4338ca' },
  { key: 'giftin', name: 'هدية', kind: 'income', icon: 'gift', color: '#a35a00' },
  { key: 'extra', name: 'دخل إضافي', kind: 'income', icon: 'sparkles', color: '#6d28d9' },
];

export const WALLET_TYPES = [
  { value: 'cash', label: 'كاش', icon: 'cash' },
  { value: 'phone', label: 'محفظة موبايل', icon: 'phone' },
  { value: 'bank', label: 'بنك', icon: 'bank' },
  { value: 'card', label: 'كارت', icon: 'card' },
  { value: 'saving', label: 'ادخار', icon: 'piggy' },
];

export const CATEGORY_COLORS = [
  '#d9480f', '#0b5cad', '#6d28d9', '#a35a00', '#c92a3f', '#db2777',
  '#9d174d', '#475569', '#0369a1', '#b45309', '#4338ca', '#64748b',
];

export const BUDGET_TEMPLATES = [
  { id: 'student', name: 'طالب', split: [50, 30, 20], note: 'نص المصروف احتياجات، 30% كماليات، 20% توفير.' },
  { id: 'strict', name: 'توفير قوي', split: [45, 20, 35], note: 'مناسب لو بتجمع لحاجة كبيرة.' },
  { id: 'loose', name: 'مرن', split: [60, 30, 10], note: 'لو مصروفك ثابت ومش عايز ضغط.' },
];
