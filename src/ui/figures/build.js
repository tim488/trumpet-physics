// Three stages of construction and what each does to the resonances.
import { canvas, colors } from '../figure.js';
import { prepare, text, line, axes } from '../plot.js';
import { tr, num } from '../lang.js';
import { instrument, sweep, peaks } from '../../physics/acoustics.js';
import { pipeOnly, pipeAndBell, trumpetBore } from '../../physics/trumpet.js';
import { OPTIONS, curve, fundamental } from '../model.js';

export default function build(root) {
  const c = canvas(root, 560, 'Impedanzkurven: Rohr, Rohr mit Schallbecher, vollständige Trompete', 'Impedance curves: tube, tube with bell, complete trumpet');
  const f0 = fundamental();
  const rows = [
    [pipeOnly(), 'Nur Rohr', 'Tube only', 80], [pipeAndBell(), 'Rohr + Schallbecher', 'Tube + bell', 80],
    [trumpetBore(), 'Rohr + Schallbecher + Mundstück und Mundrohr', 'Tube + bell + mouthpiece and leadpipe', 160],
  ].map(([bore, de, en, max], i) => {
    const s = i === 2 ? curve() : sweep(instrument(bore, OPTIONS), 30, 1300, 2.5);
    return { bore, de, en, max, s, pk: peaks(s).filter((p) => p.f < 1290) };
  });
  return {
    draw() {
      const { g, w } = prepare(c), narrow = w < 560;
      rows.forEach((r, i) => {
        const y = 42 + i * 172, box = { x: 38, y, w: w - 50, h: 112 };
        const { X, Y } = axes(g, box, { x: [30, 1300], y: [0, r.max], yt: [0, r.max / 2, r.max], xl: i === 2 ? tr('Frequenz in Vielfachen von', 'Frequency in multiples of') + ` ${num(f0, 1)} Hz` : '' });
        for (let n = 1; n * f0 < 1300; n++) {
          line(g, [[X(n * f0), box.y], [X(n * f0), box.y + box.h]], colors.grid, { width: 1 });
          text(g, String(n), X(n * f0), box.y + box.h + 13, { align: 'center' });
        }
        line(g, r.s.f.map((f, j) => [X(f), Y(r.s.z[j] / 1e6)]).filter((_, j) => r.s.f[j] <= 1300), colors.s1);
        text(g, narrow && i === 2 ? tr('+ Mundstück und Mundrohr', '+ mouthpiece and leadpipe') : tr(r.de, r.en), 4, y - 26, { color: colors.ink, bold: true, size: 13 });
        r.pk.forEach((p, j) => {
          if (narrow && j > 7) return;
          text(g, num(p.f / f0, 1), X(p.f), Y(p.z / 1e6) - 9, { align: 'center', color: colors.ink, halo: true });
        });
      });
    },
  };
}
