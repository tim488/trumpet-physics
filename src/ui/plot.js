// Small canvas helpers: crisp scaling, axes, lines, labels.
import { colors } from './figure.js';

const FONT = '12px system-ui, sans-serif';

export function prepare(canvas, height = +canvas.dataset.height) {
  const w = canvas.parentElement.clientWidth, d = devicePixelRatio || 1;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(height * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(height * d);
    canvas.style.height = `${height}px`;
  }
  const g = canvas.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, height);
  g.font = FONT;
  g.lineJoin = g.lineCap = 'round';
  return { g, w, h: height };
}

export function text(g, s, x, y, { color = colors.ink2, align = 'left', base = 'middle', bold = false, halo = false, size = 12 } = {}) {
  g.font = `${bold ? '600 ' : ''}${size}px system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = base;
  if (halo) { g.strokeStyle = colors.surface; g.lineWidth = 4; g.strokeText(s, x, y); }
  g.fillStyle = color;
  g.fillText(s, x, y);
}

export function line(g, pts, color, { width = 2, dash = [], alpha = 1 } = {}) {
  g.save();
  g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.restore();
}

export function dot(g, x, y, color, r = 4.5) {
  g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fillStyle = colors.surface; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill();
}

export function arrow(g, x0, y0, x1, y1, color, width = 2) {
  const a = Math.atan2(y1 - y0, x1 - x0), s = 4 + width * 1.5;
  if (Math.hypot(x1 - x0, y1 - y0) < 2) return;
  line(g, [[x0, y0], [x1, y1]], color, { width });
  g.fillStyle = color;
  g.beginPath(); g.moveTo(x1 + Math.cos(a) * 2, y1 + Math.sin(a) * 2);
  g.lineTo(x1 - s * Math.cos(a - 0.45), y1 - s * Math.sin(a - 0.45));
  g.lineTo(x1 - s * Math.cos(a + 0.45), y1 - s * Math.sin(a + 0.45));
  g.fill();
}

// A plot area with linear or logarithmic axes.
export function axes(g, box, { x, y, xt = [], yt = [], xf = String, yf = String, xl, yl, logx, logy }) {
  const fx = logx ? Math.log : (v) => v, fy = logy ? Math.log : (v) => v;
  const X = (v) => box.x + ((fx(v) - fx(x[0])) / (fx(x[1]) - fx(x[0]))) * box.w;
  const Y = (v) => box.y + box.h - ((fy(v) - fy(y[0])) / (fy(y[1]) - fy(y[0]))) * box.h;
  g.strokeStyle = colors.grid; g.lineWidth = 1;
  for (const v of yt) {
    const p = Math.round(Y(v)) + 0.5;
    g.beginPath(); g.moveTo(box.x, p); g.lineTo(box.x + box.w, p); g.stroke();
    text(g, yf(v), box.x - 7, p, { align: 'right' });
  }
  for (const v of xt) text(g, xf(v), X(v), box.y + box.h + 13, { align: 'center' });
  g.beginPath(); g.moveTo(box.x, box.y + box.h + 0.5); g.lineTo(box.x + box.w, box.y + box.h + 0.5);
  g.strokeStyle = colors.ink2; g.stroke();
  if (xl) text(g, xl, box.x + box.w, box.y + box.h + 30, { align: 'right' });
  if (yl) text(g, yl, box.x - 34, box.y - 13);
  const inv = (px) => { const t = fx(x[0]) + ((px - box.x) / box.w) * (fx(x[1]) - fx(x[0])); return logx ? Math.exp(t) : t; };
  return { X, Y, inv };
}

// `share` of colour a over colour b, both #rrggbb
export function mix(a, b, share) {
  const P = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), q = P(b);
  return `rgb(${P(a).map((c, i) => Math.round(q[i] + (c - q[i]) * share)).join(',')})`;
}

// pressure -1…1 to a colour: blue (low) – neutral – red (high)
export function pressureColor(v) {
  const t = Math.max(-1, Math.min(1, v)), to = t > 0 ? colors.pos : colors.neg, a = Math.abs(t);
  const P = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const m = P(colors.mid), q = P(to);
  return `rgb(${m.map((c, i) => Math.round(c + (q[i] - c) * a)).join(',')})`;
}

// The unrolled bore, seen from the side, coloured by pressure. Returns x -> pixel.
export function drawTube(g, box, bore, { p, exaggerate = 1, from = 0 } = {}) {
  const end = bore.at(-1).x1, s = box.w / (end - from), X = (x) => box.x + (x - from) * s, cy = box.y + box.h / 2;
  const segs = bore.filter((q) => q.x1 > from + 1e-9);
  const rad = (x) => Math.max(1.2, (segs.find((q) => x <= q.x1 + 1e-9) ?? segs.at(-1)).r(Math.max(from, x)) * s * exaggerate);
  const n = Math.round(box.w);
  for (let i = 0; i < n; i++) {
    const x = from + ((i + 0.5) / n) * (end - from), r = rad(x);
    g.fillStyle = p ? pressureColor(p(x)) : colors.mid;
    g.fillRect(box.x + i, cy - r, 1.6, 2 * r);
  }
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const x = from + (i / n) * (end - from); pts.push([box.x + i, cy + side * (rad(x) + 1)]); }
    line(g, pts, colors.brass, { width: 2 });
  }
  return { X, cy, rad, inv: (px) => from + (px - box.x) / s };
}

// Call back with canvas coordinates while hovering or dragging.
export function pointer(canvas, onMove) {
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => onMove(...at(e), true));
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) onMove(...at(e), e.buttons > 0); });
  canvas.addEventListener('pointerleave', () => onMove(null, null, false));
}
