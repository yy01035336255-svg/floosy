/* ============================================================================
   فلوسي — الموجّه (router.js)
   تنقّل بسيط بالـ hash: #/history?kind=expense
   ========================================================================== */

import { app } from './store.js';
import { icon, toast, closeAllSheets } from './dom.js';

import home from './home.js';
import add from './add.js';
import history from './history.js';
import accounts from './accounts.js';
import budget from './budget.js';
import reports from './reports.js';
import learn from './learn.js';
import settings from './settings.js';
import roadmap from './roadmap.js';
import goals from './goals.js';
import debts from './debts.js';
import recurring from './recurring.js';

export const SCREENS = { home, add, history, accounts, budget, reports, learn, settings, roadmap, goals, debts, recurring };

const TABS = [
  { name: 'home', label: 'الرئيسية', icon: 'home', route: 'home' },
  { name: 'history', label: 'الحركات', icon: 'list', route: 'history' },
  { name: 'add', label: 'إضافة', icon: 'plus', route: 'add', primary: true },
  { name: 'reports', label: 'التقارير', icon: 'chart', route: 'reports' },
  { name: 'more', label: 'المزيد', icon: 'more', route: 'settings' },
];

let currentRoute = { name: 'home', params: {} };
let screenActions = {};
let globalActions = {};
let screenMount = null;

export function setGlobalActions(obj) {
  globalActions = obj || {};
}

export function parseHash() {
  const raw = (location.hash || '#/home').replace(/^#\/?/, '');
  const [name, qs] = raw.split('?');
  const params = {};
  if (qs) {
    for (const pair of qs.split('&')) {
      const at = pair.indexOf('=');
      const k = at < 0 ? pair : pair.slice(0, at);
      const v = at < 0 ? '' : pair.slice(at + 1);
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }
  }
  return { name: (name || 'home').replace(/\/$/, ''), params };
}

export function go(path, params = {}) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  const hash = `#/${String(path).replace(/^\//, '')}${qs ? '?' + qs : ''}`;
  if (location.hash === hash) {
    render();
  } else {
    location.hash = hash;
  }
}

export function back() {
  if (history.length > 1) history.back();
  else go('home');
}

export function current() { return currentRoute; }

export function rerender() { render(true); }

function activeTab(name) {
  if (['goals', 'debts', 'wallets', 'accounts', 'budget', 'roadmap', 'recurring'].includes(name)) return 'more';
  if (name === 'settings') return 'more';
  return name;
}

function render(keepScroll = false) {
  const { name, params } = parseHash();
  const screen = SCREENS[name] || SCREENS.home;
  const nextRoute = { name: SCREENS[name] ? name : 'home', params };
  // لما المسار يتغيّر، أي شيت مفتوح بيتقفل — عشان ما يفضلش معلّق فوق شاشة تانية
  const routeKey = (r) => r.name + '?' + JSON.stringify(r.params);
  if (routeKey(nextRoute) !== routeKey(currentRoute)) closeAllSheets();
  currentRoute = nextRoute;
  screenActions = screen.actions || {};
  screenMount = screen.mount || null;

  const scrollY = keepScroll ? window.scrollY : 0;

  const view = document.getElementById('view');
  if (!view) return;
  view.classList.add('is-leaving');

  const topbar = document.getElementById('topbar');
  if (topbar) {
    const t = typeof screen.topbar === 'function' ? screen.topbar(params) : null;
    if (t === false) {
      topbar.innerHTML = '';
      topbar.hidden = true;
    } else {
      topbar.hidden = false;
      topbar.innerHTML = t || defaultTopbar(screen.title || '', name);
    }
  }

  view.innerHTML = screen.render ? screen.render(params) : '';
  view.classList.remove('is-leaving');
  document.body.dataset.route = currentRoute.name;

  const tab = activeTab(currentRoute.name);
  const tabbar = document.getElementById('tabbar');
  if (tabbar) {
    tabbar.innerHTML = TABS.map((t) => `
      <button class="tab ${t.name === tab ? 'is-active' : ''} ${t.primary ? 'tab--primary' : ''}" data-go="${t.route}" aria-label="${t.label}">
        <span class="tab__icon">${icon(t.icon, 'ico', t.primary ? 24 : 21)}</span>
        <span class="tab__label">${t.label}</span>
      </button>`).join('');
    tabbar.hidden = screen.hideTabbar === true;
  }

  if (screenMount) {
    try { screenMount(view, params); } catch (e) { console.error('mount', e); }
  }
  if (keepScroll) window.scrollTo(0, scrollY);
  else window.scrollTo(0, 0);
}

function defaultTopbar(title, name) {
  const isRoot = ['home', 'history', 'reports', 'settings'].includes(name);
  return `
    <div class="topbar__row">
      ${isRoot ? `<div class="brand"><span class="brand__mark">${icon('wallet', 'ico', 19)}</span>
        <span class="brand__name">فلوسي</span></div>`
        : `<button class="iconbtn" data-back="1" aria-label="رجوع">${icon('right', 'ico', 20)}</button>
           <h1 class="topbar__title">${title}</h1>`}
      ${isRoot ? `<h1 class="topbar__title topbar__title--root">${title}</h1>` : '<span class="topbar__spacer"></span>'}
      <button class="iconbtn" data-go="settings" aria-label="الإعدادات">${icon('settings', 'ico', 19)}</button>
    </div>`;
}

export function initRouter() {
  window.addEventListener('hashchange', () => render(false));

  document.addEventListener('click', (e) => {
    const goEl = e.target.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      go(goEl.dataset.go, goEl.dataset.kind ? { kind: goEl.dataset.kind } : {});
      return;
    }
    const backEl = e.target.closest('[data-back]');
    if (backEl) {
      e.preventDefault();
      back();
      return;
    }
    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      const act = actEl.dataset.act;
      const fn = screenActions[act] || globalActions[act];
      if (typeof fn === 'function') {
        e.preventDefault();
        try { fn(actEl, e, currentRoute.params); } catch (err) {
          console.error('action ' + act, err);
          toast('حصل خطأ غير متوقع. جرّب تاني.', 'warn');
        }
      }
    }
  });

  if (!location.hash) location.hash = '#/home';
  render(false);
}

export function registerActions(extra) {
  screenActions = Object.assign({}, screenActions, extra);
}
