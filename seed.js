/* ============================================================================
   فلوسي — البيانات الابتدائية (seed.js)
   المحافظ والتصنيفات الافتراضية لأول تشغيل. كلها قابلة للتعديل والحذف.
   ========================================================================== */

export const DEFAULT_WALLETS = [
  { key: 'cash', name: 'كاش', type: 'cash', icon: 'cash', color: '#34d399', openingMinor: 0 },
  { key: 'vodafone', name: 'فودافون كاش', type: 'phone', icon: 'phone', color: '#f87171', openingMinor: 0 },
  { key: 'instapay', name: 'انستاباي', type: 'bank', icon: 'bank', color: '#60a5fa', openingMinor: 0 },
];

export const DEFAULT_CATEGORIES = [
  // مصاريف
  { key: 'food', name: 'أكل وشرب', kind: 'expense', icon: 'food', color: '#f97316' },
  { key: 'transport', name: 'مواصلات', kind: 'expense', icon: 'bus', color: '#38bdf8' },
  { key: 'phone', name: 'موبايل ونت', kind: 'expense', icon: 'net', color: '#a78bfa' },
  { key: 'study', name: 'دروس وكتب', kind: 'expense', icon: 'book', color: '#facc15' },
  { key: 'dev', name: 'برمجة وأدوات', kind: 'expense', icon: 'code', color: '#22d3ee' },
  { key: 'out', name: 'خروجات', kind: 'expense', icon: 'coffee', color: '#fb7185' },
  { key: 'clothes', name: 'لبس', kind: 'expense', icon: 'shirt', color: '#c084fc' },
  { key: 'health', name: 'صحة', kind: 'expense', icon: 'health', color: '#4ade80' },
  { key: 'home', name: 'البيت', kind: 'expense', icon: 'home2', color: '#94a3b8' },
  { key: 'gift', name: 'هدايا', kind: 'expense', icon: 'gift', color: '#f472b6' },
  { key: 'other', name: 'أخرى', kind: 'expense', icon: 'dots', color: '#64748b' },
  // دخل
  { key: 'allowance', name: 'مصروف', kind: 'income', icon: 'cash', color: '#34d399' },
  { key: 'freelance', name: 'شغل حر', kind: 'income', icon: 'code', color: '#22d3ee' },
  { key: 'giftin', name: 'هدية', kind: 'income', icon: 'gift', color: '#fbbf24' },
  { key: 'extra', name: 'دخل إضافي', kind: 'income', icon: 'sparkles', color: '#a3e635' },
];

export const WALLET_TYPES = [
  { value: 'cash', label: 'كاش', icon: 'cash' },
  { value: 'phone', label: 'محفظة موبايل', icon: 'phone' },
  { value: 'bank', label: 'بنك', icon: 'bank' },
  { value: 'card', label: 'كارت', icon: 'card' },
  { value: 'saving', label: 'ادخار', icon: 'piggy' },
];

export const CATEGORY_COLORS = [
  '#f97316', '#38bdf8', '#a78bfa', '#facc15', '#22d3ee', '#fb7185',
  '#c084fc', '#4ade80', '#94a3b8', '#f472b6', '#34d399', '#fbbf24',
];

export const BUDGET_TEMPLATES = [
  { id: 'student', name: 'طالب', split: [50, 30, 20], note: 'نص المصروف احتياجات، 30% كماليات، 20% توفير.' },
  { id: 'strict', name: 'توفير قوي', split: [45, 20, 35], note: 'مناسب لو بتجمع لحاجة كبيرة.' },
  { id: 'loose', name: 'مرن', split: [60, 30, 10], note: 'لو مصروفك ثابت ومش عايز ضغط.' },
];
