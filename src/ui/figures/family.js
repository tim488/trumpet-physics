// The natural notes of six brass instruments, at true pitch or relative to their own fundamental.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot } from '../plot.js';
import { tr, num } from '../lang.js';
import { FAMILY } from '../../physics/family.js';
import { tone } from '../audio.js';

const N = 16;

export default function family(root, redraw) {
  const c = canvas(root, 454, 'Naturtöne von sechs Blechblasinstrumenten', 'Natural notes of six brass instruments');
  let sel = 'trumpet', goal = 0, t = 0;
  const get = () => FAMILY.find((q) => q.id === sel);
  const bar = controls(root), say = readout(root);
  choice(bar, FAMILY.map((q) => [q.id, q.de.replace(/ in .*/, ''), q.en.replace(/^(B♭|F) (.)/, (_, a, b) => b.toUpperCase())]), sel, (v) => { sel = v; redraw(); }, 'Instrument', 'Instrument');
  choice(bar, [[0, 'Echte Tonhöhe', 'True pitch'], [1, 'Bezogen auf den eigenen Grundton', 'Relative to its own fundamental']], 0, (v) => { goal = v; redraw(); }, 'Vergleichen nach', 'Compare by');
  button(bar, 'Naturtöne anhören', 'Listen to the natural notes', () => {
    const q = get();
    for (let k = 2; k <= 8; k++) tone(k * q.f, Array.from({ length: 24 }, (_, i) => (i + 1) ** -1.2), { seconds: 0.5, when: (k - 2) * 0.5, keep: k > 2 });
  }, 'primary');
  return {
    busy: () => t !== goal,
    draw(_, dt = 0) {
      if (t !== goal) t = goal > t ? Math.min(goal, t + dt / 0.9) : Math.max(goal, t - dt / 0.9);
      const { g, w } = prepare(c), e = t * t * (3 - 2 * t), x0 = 18, W = w - 40;
      const at = (v, a, b) => x0 + (Math.log(v / a) / Math.log(b / a)) * W;
      const X = (q, k) => (1 - e) * at(k * q.f, 27, 1990) + e * at(k, 0.93, 17);
      const top = 42, row = 62, bottom = top + row * FAMILY.length - 18;
      g.globalAlpha = Math.max(0, 1 - 2 * e);
      for (const v of [50, 100, 200, 500, 1000]) { const x = at(v, 27, 1990); line(g, [[x, 18], [x, bottom]], colors.grid, { width: 1, alpha: g.globalAlpha }); text(g, num(v), x, bottom + 14, { align: 'center' }); }
      text(g, tr('Frequenz in Hz', 'Frequency in Hz'), x0 + W, bottom + 32, { align: 'right' });
      g.globalAlpha = Math.max(0, 2 * e - 1);
      for (const v of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]) { const x = at(v, 0.93, 17); line(g, [[x, 18], [x, bottom]], colors.grid, { width: 1, alpha: g.globalAlpha }); text(g, String(v), x, bottom + 14, { align: 'center' }); }
      text(g, tr('Naturton Nummer', 'Number of the natural note'), x0 + W, bottom + 32, { align: 'right' });
      g.globalAlpha = 1;
      FAMILY.forEach((q, i) => {
        const y = top + i * row, on = q.id === sel;
        text(g, tr(q.de, q.en) + `, ${num(q.length, 1)} m`, x0 - 8, y - 20, { color: colors.ink, bold: on, halo: true });
        line(g, [[X(q, 1), y], [X(q, q.max ?? N), y]], colors.ink2, { width: 1, alpha: 0.4 });
        for (let k = 1; k <= (q.max ?? N); k++) {
          const x = X(q, k), usual = k > 1 && k <= q.top;
          if (usual) dot(g, x, y, on ? colors.s2 : colors.s1, w < 560 ? 4 : 5.5);
          else { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fillStyle = colors.surface; g.fill(); g.strokeStyle = on ? colors.s2 : colors.ink2; g.lineWidth = 1.5; g.stroke(); }
        }
      });
      const q = get();
      say(tr(
        `<b>${q.de}:</b> rund ${num(q.length, 1)} m Rohr, Abstand der Naturtöne ${num(q.f, 1)} Hz. Meist gespielt werden die Naturtöne 2 bis ${q.top}.`,
        `<b>${q.en}:</b> about ${num(q.length, 1)} m of tube, natural notes ${num(q.f, 1)} Hz apart. Usually natural notes 2 to ${q.top} are played.`));
    },
  };
}
