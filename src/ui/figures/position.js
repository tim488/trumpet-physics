// Where the valves sit in the standing wave: rotary and piston trumpets.
import { canvas, controls, choice, readout, colors } from '../figure.js';
import { prepare, text, line, dot, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { noteName } from '../../physics/music.js';
import { DIM, VALVES_AT, pressureShare } from '../../physics/trumpet.js';
import { trumpet, resonances } from '../model.js';

const NOTES = [[2, 60], [3, 67], [4, 72], [5, 76], [6, 79], [8, 84]]; // natural note, written pitch

export default function position(root, redraw) {
  const c = canvas(root, 330, 'Druckverlauf im Rohr mit den Stellen, an denen Dreh- und Périnetventile sitzen', 'Pressure along the tube with the places where rotary and piston valves sit');
  const inst = trumpet();
  let n = 4, field, max;
  const compute = () => {
    field = inst.field(resonances()[n - 1].f);
    max = Math.max(...field.filter((q) => q.x > 0.1 && q.x < 0.9).map((q) => Math.hypot(...q.p)));
  };
  compute();
  const bar = controls(root), say = readout(root);
  choice(bar, NOTES.map(([k, m]) => [k, noteName(m, 'de'), noteName(m, 'en')]), n, (k) => { n = k; compute(); redraw(); }, 'Ausgangston (notiert)', 'Starting note (written)');
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), x0 = 12, W = w - 24, s = W / DIM.length, X = (x) => x0 + x * s, mid = 118, H = 58, ph = t * 3;
      const seen = field.filter((q) => q.x > 0.1); // the pressure in the mouthpiece is higher still
      const now = (q) => (q.p[0] * Math.cos(ph) - q.p[1] * Math.sin(ph)) / max;
      line(g, [[x0, mid], [x0 + W, mid]], colors.grid, { width: 1 });
      const ex = Math.max(1, Math.min(2.2, 44 / (DIM.rBell * s))), bh = 2 * DIM.rBell * s * ex, cy = 256;
      const at = (x) => field[Math.max(0, field.findIndex((q) => q.x >= x))];
      drawTube(g, { x: x0, y: cy - bh / 2, w: W, h: bh }, inst.bore, { exaggerate: ex, p: (x) => now(at(x)) });
      for (const k of [-1, 1]) line(g, seen.map((q) => [X(q.x), mid + (k * H * Math.hypot(...q.p)) / max]), colors.ink2, { width: 1, alpha: 0.6 });
      line(g, seen.map((q) => [X(q.x), mid - H * now(q)]), colors.s1, { width: 2.5 });
      const share = {};
      for (const [k, color, name] of [['rotary', colors.s2, tr('Drehventile', 'Rotary valves')], ['piston', colors.s3, tr('Périnetventile', 'Piston valves')]]) {
        const x = VALVES_AT[k]; share[k] = pressureShare(field, x);
        line(g, [[X(x), 40], [X(x), cy + 14]], color, { width: 1.5, dash: [5, 4] });
        text(g, name, X(x), 12, { align: 'center', color: colors.ink, bold: true });
        text(g, `${num(100 * x)} cm`, X(x), 28, { align: 'center' });
        for (const q of [-1, 1]) dot(g, X(x), mid + q * H * share[k], color, 5);
      }
      text(g, tr('Druck entlang des Rohrs', 'Pressure along the tube'), x0 + W, 192, { align: 'right', color: colors.ink });
      const word = (q) => (q < 0.4 ? tr('nahe am Druckknoten, Bindung eher weich', 'near a pressure node, slur rather smooth') : q > 0.7 ? tr('nahe am Druckbauch, Bindung eher klar getrennt', 'near a pressure antinode, slur rather distinct') : tr('dazwischen', 'in between'));
      say(tr(
        `Druckschwankung an den Drehventilen: <b>${num(100 * share.rotary)} %</b> des größten Werts im Rohr, ${word(share.rotary)}. An den Périnetventilen: <b>${num(100 * share.piston)} %</b>, ${word(share.piston)}.`,
        `Pressure variation at the rotary valves: <b>${num(100 * share.rotary)}%</b> of the largest value in the tube, ${word(share.rotary)}. At the piston valves: <b>${num(100 * share.piston)}%</b>, ${word(share.piston)}.`));
    },
  };
}
