// Two opposite waves add up to a standing wave in a closed-open cylinder.
import { canvas, controls, choice, readout, colors } from '../figure.js';
import { prepare, text, line, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { pipeOnly, DIM } from '../../physics/trumpet.js';
import { air } from '../../physics/air.js';

export default function standing(root, redraw) {
  const c = canvas(root, 260, 'Stehende Welle als Summe zweier Wellen in einem Rohr', 'Standing wave as the sum of two waves in a tube');
  let m = 2;
  const bar = controls(root), say = readout(root), bore = pipeOnly(), Le = DIM.length + 0.6133 * DIM.rBore;
  choice(bar, [1, 2, 3, 4].map((v) => [v, `${v}.`]), m, (v) => { m = v; redraw(); }, 'Eigenschwingung', 'Mode');
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), x0 = 12, W = w - 40, mid = 96, A = 38;
      const k = ((2 * m - 1) * Math.PI) / (2 * Le), ph = t * 2.6, q = (f) => Array.from({ length: W + 1 }, (_, i) => [x0 + i, mid - A * f((i / W) * DIM.length)]);
      line(g, [[x0, mid], [x0 + W, mid]], colors.grid, { width: 1 });
      for (const s of [-1, 1]) line(g, q((x) => 2 * s * Math.cos(k * x)), colors.ink2, { width: 1, alpha: 0.5 });
      line(g, q((x) => Math.cos(k * x - ph)), colors.s2, { width: 1.5 });
      line(g, q((x) => Math.cos(k * x + ph)), colors.s3, { width: 1.5 });
      line(g, q((x) => 2 * Math.cos(k * x) * Math.cos(ph)), colors.s1, { width: 3 });
      const leg = [[colors.s2, tr('hin', 'forward')], [colors.s3, tr('zurück', 'back')], [colors.s1, tr('Summe', 'sum')]];
      let lx = x0;
      for (const [col, s] of leg) { line(g, [[lx, 9], [lx + 16, 9]], col, { width: 3 }); text(g, s, lx + 21, 9); lx += 34 + g.measureText(s).width; }
      drawTube(g, { x: x0, y: 195, w: W, h: 24 }, bore, { p: (x) => Math.cos(k * x) * Math.cos(ph), exaggerate: Math.max(1, 9 / (DIM.rBore * (W / 1.39))) });
      line(g, [[x0, 197], [x0, 217]], colors.brass, { width: 3 });
      for (let n = 0; n < m; n++) { // pressure nodes
        const x = (((2 * n + 1) * Math.PI) / 2 / k), px = x0 + Math.min(1, x / DIM.length) * W;
        text(g, tr('Knoten', 'node'), Math.min(px, x0 + W - 4), 238, { align: n === m - 1 ? 'right' : 'center' });
        line(g, [[px, 222], [px, 228]], colors.ink2, { width: 1 });
      }
      const f1 = air(30).c / (4 * Le);
      say(tr(
        `Eigenschwingung ${m}: <b>${num((2 * m - 1) * f1)} Hz</b>, das ist das <b>${2 * m - 1}-Fache</b> der tiefsten (${num(f1)} Hz).`,
        `Mode ${m}: <b>${num((2 * m - 1) * f1)} Hz</b>, <b>${2 * m - 1} times</b> the lowest one (${num(f1)} Hz).`));
    },
  };
}
