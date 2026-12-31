// Share of the acoustic energy that leaves the bell, resonance by resonance.
import { canvas, colors } from '../figure.js';
import { prepare, text, axes } from '../plot.js';
import { tr, num } from '../lang.js';
import { trumpet, resonances } from '../model.js';

export default function energy(root) {
  const c = canvas(root, 290, 'Abgestrahlter Anteil der Schallenergie je Resonanz', 'Radiated share of the acoustic energy for each resonance');
  const d = resonances().slice(0, 11).map((p) => ({ f: p.f, e: trumpet().energy(p.f).radiatedFraction * 100 }));
  return {
    draw() {
      const { g, w } = prepare(c), box = { x: 40, y: 34, w: w - 54, h: 200 };
      const { X, Y } = axes(g, box, { x: [0.4, 11.6], y: [0, 50], yt: [0, 10, 20, 30, 40, 50], xt: d.map((_, i) => i + 1), xl: tr('Resonanz', 'Resonance'), yl: tr('Abgestrahlt in %', 'Radiated in %') });
      const bw = Math.min(24, (box.w / 11) * 0.6);
      d.forEach((q, i) => {
        g.fillStyle = colors.s1; g.beginPath(); g.roundRect(X(i + 1) - bw / 2, Y(q.e), bw, Y(0) - Y(q.e), [Math.min(4, Y(0) - Y(q.e)), Math.min(4, Y(0) - Y(q.e)), 0, 0]); g.fill();
        text(g, num(q.e, q.e < 1 ? 2 : q.e < 10 ? 1 : 0), X(i + 1), Y(q.e) - 9, { align: 'center', color: colors.ink });
      });
    },
  };
}
