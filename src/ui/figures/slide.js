// The trombone slide: any length is possible, and the steps grow with the length.
import { canvas, controls, choice, slider, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot } from '../plot.js';
import { tr, num } from '../lang.js';
import { slideOut } from '../../physics/family.js';
import { tone } from '../audio.js';

const F4 = 4 * 58.27, SOUND = Array.from({ length: 20 }, (_, i) => (i + 1) ** -1.3);

export default function slide(root, redraw) {
  const c = canvas(root, 300, 'Posaune mit verschiebbarem Zug', 'Trombone with movable slide');
  let st = 0; // semitones below first position
  const bar = controls(root), say = readout(root), freq = () => F4 * 2 ** (-st / 12);
  const sel = choice(bar, [1, 2, 3, 4, 5, 6, 7].map((p) => [p, String(p)]), 1, (p) => { st = p - 1; sl.set(slideOut(st) * 100); tone(freq(), SOUND); redraw(); }, 'Lage', 'Position');
  const sl = slider(bar, { de: 'Zug ausgezogen um', en: 'Slide pulled out by', min: 0, max: slideOut(6) * 100, step: 0.1, value: 0, format: (v) => `${num(v, 1)} cm` }, (v) => {
    st = 12 * Math.log2(1 + (2 * v) / 100 / (343.4 / (2 * 58.27)));
    sel.set(Math.abs(st - Math.round(st)) < 0.03 ? Math.round(st) + 1 : 0); redraw();
  });
  button(bar, 'Anhören', 'Listen', () => tone(freq(), SOUND), 'primary');
  button(bar, 'Glissando', 'Glissando', () => tone(F4, SOUND, { seconds: 2.2, to: F4 * 2 ** (-6 / 12) }));
  return {
    draw() {
      const { g, w } = prepare(c), s = (w - 24) / 1.72, X = (m) => 12 + (m + 0.3) * s, out = slideOut(st);
      const yb = 58, yu = 126, yl = 168, r = (yl - yu) / 2, end = 0.7, B = Math.max(7, 0.016 * s);
      const tube = (pts, width, col = colors['brass-fill']) => { line(g, pts, colors.brass, { width: width + 3 }); line(g, pts, col, { width }); };
      const arc = (cx, cy, rad, a0, a1) => Array.from({ length: 25 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 24; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; });
      // bell section: from the lower leg around the back and forward to the bell
      const R = (yl - yb) / 2;
      tube([[X(0.1), yl], ...arc(X(-0.06), yb + R, R, Math.PI / 2, (3 * Math.PI) / 2), [X(0.1), yb]], B);
      g.beginPath();
      for (const k of [-1, 1]) for (let i = 0; i <= 40; i++) {
        const q = k < 0 ? i / 40 : 1 - i / 40, rad = B / 2 + 1 + Math.min(1, 0.09 / (1.09 - q) - 0.0826) * (Math.min(46, 0.11 * s) - B / 2);
        g.lineTo(X(0.08 + 0.5 * q), yb + k * rad);
      }
      g.closePath(); g.fillStyle = colors['brass-fill']; g.fill(); g.strokeStyle = colors.brass; g.lineWidth = 1.8; g.stroke();
      // inner legs, then the outer slide on top
      tube([[X(0), yu], [X(end + out), yu]], B - 3); tube([[X(0.1), yl], [X(end + out), yl]], B - 3);
      tube([[X(0.12 + out), yu], [X(end + out), yu], ...arc(X(end + out), yu + r, r, -Math.PI / 2, Math.PI / 2), [X(0.12 + out), yl]], B);
      line(g, [[X(0) - 9, yu - 9], [X(0), yu]], colors.brass, { width: 3 }); line(g, [[X(0) - 9, yu + 9], [X(0), yu]], colors.brass, { width: 3 });
      // where the end of the slide stands in the seven positions
      const ys = 216, px = (q) => X(end + slideOut(q)) + r;
      line(g, [[px(0), ys], [px(6), ys]], colors.ink2, { width: 1 });
      line(g, [[px(st), yu + r + 4], [px(st), ys]], colors.s2, { width: 1.5, dash: [4, 4] });
      for (let q = 0; q <= 6; q++) {
        dot(g, px(q), ys, Math.abs(q - st) < 0.03 ? colors.s2 : colors.s1, 5);
        text(g, String(q + 1), px(q), ys + 18, { align: 'center', color: colors.ink });
      }
      if (Math.min(...[0, 1, 2, 3, 4, 5, 6].map((q) => Math.abs(q - st))) >= 0.03) dot(g, px(st), ys, colors.s2, 5);
      text(g, tr('Lage', 'position'), px(0) - 14, ys + 18, { align: 'right' });
      for (let q = 0; q < 6; q++) if (w >= 560) text(g, num((slideOut(q + 1) - slideOut(q)) * 100, 1), (px(q) + px(q + 1)) / 2, ys + 40, { align: 'center' });
      if (w >= 560) text(g, tr('Abstand in cm', 'distance in cm'), px(0) - 14, ys + 40, { align: 'right' });
      const len = 0.1 * s; line(g, [[12, 284], [12 + len, 284]], colors.ink2, { width: 2 }); text(g, '10 cm', 18 + len, 284);
      say(tr(
        `Zug <b>${num(out * 100, 1)} cm</b> ausgezogen, das Rohr ist <b>${num(out * 200, 1)} cm</b> länger. Der Ton liegt <b>${num(st, st % 1 && Math.abs(st - Math.round(st)) > 0.005 ? 1 : 0)}</b> Halbtöne unter der ersten Lage.`,
        `Slide pulled out <b>${num(out * 100, 1)} cm</b>, the tube is <b>${num(out * 200, 1)} cm</b> longer. The note is <b>${num(st, st % 1 && Math.abs(st - Math.round(st)) > 0.005 ? 1 : 0)}</b> semitones below first position.`));
    },
  };
}
