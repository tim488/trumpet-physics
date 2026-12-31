// Air particles in a sound wave: they swing on the spot, the pattern travels.
import { canvas, controls, slider, readout, colors } from '../figure.js';
import { prepare, text, line, arrow, dot } from '../plot.js';
import { tr, num, signed } from '../lang.js';
import { air } from '../../physics/air.js';

export default function particles(root, redraw) {
  const c = canvas(root, 230, 'Schwingende Luftteilchen und Druckverlauf', 'Oscillating air particles and pressure curve');
  let f = 466, T = 20;
  const bar = controls(root), say = readout(root);
  slider(bar, { de: 'Frequenz', en: 'Frequency', min: 230, max: 1400, value: f, log: true, format: (v) => `${num(v)} Hz` }, (v) => { f = v; redraw(); });
  slider(bar, { de: 'Lufttemperatur', en: 'Air temperature', min: 0, max: 40, step: 1, value: T, format: (v) => `${num(v)} °C` }, (v) => { T = v; redraw(); });
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = Array.from({ length: 1500 }, () => [rnd(), rnd()]);
  const W = 2; // metres shown
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c);
      const a = air(T), lambda = a.c / f, k = (2 * Math.PI) / lambda, H = 110, top = 8;
      const phase = 2 * Math.PI * t * 0.45, s = w / W;
      const amp = Math.min(0.045, 0.6 / k); // strongly exaggerated, in metres
      g.save(); g.beginPath(); g.rect(0, top, w, H); g.clip();
      g.fillStyle = colors.ink2;
      const n = w < 560 ? 700 : 1500;
      for (let i = 0; i < n; i++) {
        const x = P[i][0] * (W + 0.2) - 0.1;
        g.fillRect((x + amp * Math.sin(k * x - phase)) * s, top + P[i][1] * H, 1.8, 1.8);
      }
      g.restore();
      for (const x of [0.5, 1, 1.5]) {
        line(g, [[(x - amp) * s, top + H / 2], [(x + amp) * s, top + H / 2]], colors.s2, { width: 1.5 });
        dot(g, (x + amp * Math.sin(k * x - phase)) * s, top + H / 2, colors.s2, 5);
      }
      // pressure ∝ -∂ξ/∂x
      const mid = 178, A = 26;
      line(g, [[0, mid], [w, mid]], colors.grid, { width: 1 });
      line(g, Array.from({ length: w + 1 }, (_, i) => [i, mid + A * Math.cos(k * (i / s) - phase)]), colors.s1);
      text(g, tr('Druck', 'Pressure'), 6, mid - A - 12, { halo: true });
      const y = 220, x0 = 0.15 * s;
      if (lambda * s > 100 && lambda * s < w - x0 - 60) {
        const m = x0 + (lambda * s) / 2;
        arrow(g, m + 36, y, x0 + lambda * s, y, colors.ink2, 1.2); arrow(g, m - 36, y, x0, y, colors.ink2, 1.2);
        text(g, `λ = ${num(lambda * 100)} cm`, m, y, { align: 'center', color: colors.ink });
      }
      const cent = 1200 * Math.log2(a.c / air(20).c);
      say(tr(
        `Schallgeschwindigkeit <b>${num(a.c)} m/s</b>, Wellenlänge <b>${num(lambda * 100)} cm</b>. Tonhöhe eines Rohrs gegenüber 20 °C: <b>${signed(cent)} Cent</b>.`,
        `Speed of sound <b>${num(a.c)} m/s</b>, wavelength <b>${num(lambda * 100)} cm</b>. Pitch of a tube compared with 20 °C: <b>${signed(cent)} cents</b>.`));
    },
  };
}
