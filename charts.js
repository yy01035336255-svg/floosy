/* ============================================================================
   فلوسي — رسوم بيانية على canvas بدون أي مكتبات خارجية
   ========================================================================== */

import { fmtAxis, fmtMoney, groupDigits } from './store.js';

function setup(canvas, h) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || canvas.parentElement.clientWidth || 320;
  const height = h || canvas.clientHeight || 160;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, height);
  return { ctx, w, h: height };
}

function cssVar(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/* ---------------------------------- دونات --------------------------------- */

export function donut(canvas, items, opts = {}) {
  const { ctx, w, h } = setup(canvas, opts.height || 180);
  const cx = w / 2, cy = h / 2;
  const r = Math.min(w, h) / 2 - 6;
  const inner = r * (opts.thickness ? 1 - opts.thickness : 0.62);
  const total = items.reduce((s, i) => s + i.value, 0);
  const track = cssVar('--surface-3', '#1e293b');

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
  ctx.fillStyle = track;
  ctx.fill();

  if (total > 0) {
    let start = -Math.PI / 2;
    const gap = items.length > 1 ? 0.02 : 0;
    for (const it of items) {
      const angle = (it.value / total) * Math.PI * 2;
      if (angle <= 0) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start + gap / 2, start + angle - gap / 2);
      ctx.arc(cx, cy, inner, start + angle - gap / 2, start + gap / 2, true);
      ctx.closePath();
      ctx.fillStyle = it.color || '#38bdf8';
      ctx.fill();
      start += angle;
    }
  }

  if (opts.center) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = cssVar('--text', '#e8eefc');
    ctx.font = `700 ${opts.centerSize || 19}px system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif`;
    ctx.fillText(opts.center, cx, cy - 7);
    if (opts.centerSub) {
      ctx.fillStyle = cssVar('--text-dim', '#8fa1c0');
      ctx.font = `500 11px system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif`;
      ctx.fillText(opts.centerSub, cx, cy + 13);
    }
  }
}

/* --------------------------------- أعمدة ---------------------------------- */

export function bars(canvas, points, opts = {}) {
  const { ctx, w, h } = setup(canvas, opts.height || 150);
  const padTop = 14, padBottom = 20;
  const plotH = h - padTop - padBottom;
  const max = Math.max(1, ...points.map((p) => p.value));
  const n = points.length || 1;
  const gap = opts.gap != null ? opts.gap : Math.max(2, Math.min(8, w / n * 0.22));
  const bw = Math.max(2, (w - gap * (n - 1)) / n);
  const color = opts.color || cssVar('--accent-2', '#ffb400');
  const dim = cssVar('--surface-3', '#1e293b');

  ctx.textAlign = 'center';
  ctx.font = '10px system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif';

  points.forEach((p, i) => {
    // RTL: أول نقطة على اليمين
    const x = w - bw - i * (bw + gap);
    const bh = Math.round((p.value / max) * plotH);
    const y = padTop + (plotH - bh);
    ctx.fillStyle = dim;
    roundRect(ctx, x, padTop, bw, plotH, Math.min(6, bw / 2));
    ctx.fill();
    if (p.value > 0) {
      ctx.fillStyle = p.color || (opts.highlight === i ? cssVar('--chart-hi', '#a06a00') : color);
      roundRect(ctx, x, y, bw, Math.max(3, bh), Math.min(6, bw / 2));
      ctx.fill();
    }
    if (opts.labels !== false && (n <= 16 || i % Math.ceil(n / 8) === 0)) {
      ctx.fillStyle = cssVar('--text-dim', '#8fa1c0');
      ctx.fillText(String(p.label ?? i + 1), x + bw / 2, h - 5);
    }
  });
}

/* ---------------------------------- حلقة ---------------------------------- */

export function ring(canvas, ratio, opts = {}) {
  const { ctx, w, h } = setup(canvas, opts.height || 96);
  const cx = w / 2, cy = h / 2;
  const r = Math.min(w, h) / 2 - 6;
  const lw = opts.lineWidth || 8;
  const p = Math.max(0, Math.min(1.2, ratio || 0));
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = cssVar('--surface-3', '#1e293b');
  ctx.lineWidth = lw;
  ctx.stroke();
  if (p > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * Math.PI * 2);
    ctx.strokeStyle = opts.color || cssVar('--accent-2', '#ffb400');
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cssVar('--text', '#e8eefc');
  ctx.font = '700 15px system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(opts.label || Math.round((ratio || 0) * 100) + '%', cx, cy);
}

/* --------------------------------- خط بياني ------------------------------- */

export function sparkline(canvas, values, opts = {}) {
  const { ctx, w, h } = setup(canvas, opts.height || 54);
  if (!values.length) return;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const stepX = w / Math.max(1, values.length - 1);
  const yOf = (v) => h - 6 - ((v - min) / (max - min || 1)) * (h - 12);
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = w - i * stepX; // من اليمين للشمال
    const y = yOf(v);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = opts.color || cssVar('--accent-2', '#ffb400');
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineTo(0, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, (opts.color || '#ffb400') + '55');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function redrawAll(root = document) {
  root.querySelectorAll('canvas[data-chart]').forEach((c) => {
    const fn = c.__redraw;
    if (typeof fn === 'function') fn();
  });
}
