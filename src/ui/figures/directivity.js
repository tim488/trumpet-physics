// Seen from above: how loud one partial is in each direction around the bell.
import { canvas, controls, slider, readout, colors } from '../figure.js';
import { prepare, text, line } from '../plot.js';
import { tr, num } from '../lang.js';
import { midiToHz } from '../../physics/music.js';
import { DIM } from '../../physics/trumpet.js';
import { air } from '../../physics/air.js';
import { directivity } from '../../physics/radiation.js';

const FLOOR = -30, F0 = midiToHz(58), STEPS = 90; // written C4

const levels = (n) => {
  const d = directivity((2 * Math.PI * n * F0 * DIM.rBell) / air(20).c), front = d(0);
  return Array.from({ length: STEPS + 1 }, (_, i) => 10 * Math.log10(d((i * Math.PI) / STEPS) / front));
};

export default function directivityFigure(root, redraw) {
  const c = canvas(root, 370, 'Lautstärke eines Teiltons in jeder Richtung um den Schallbecher, von oben gesehen', 'Level of one partial in every direction around the bell, seen from above');
  let n = 8, now = levels(n);
  const low = levels(1), bar = controls(root), say = readout(root);
  slider(bar, { de: 'Teilton', en: 'Partial', min: 1, max: 14, step: 1, value: n, format: (v) => `${v}. (${num(v * F0)} Hz)` }, (v) => { n = v; now = levels(n); redraw(); });
  return {
    draw() {
      const { g, w } = prepare(c), R = Math.min(150, w / 2 - 46), x0 = w / 2, y0 = 186;
      const at = (db, a) => { const r = R * Math.max(0, 1 - db / FLOOR); return [x0 + r * Math.cos(a), y0 - r * Math.sin(a)]; };
      const ring = (list) => Array.from({ length: 2 * STEPS + 1 }, (_, i) => at(list[i <= STEPS ? i : 2 * STEPS - i], (i * Math.PI) / STEPS));
      for (const db of [0, -10, -20]) {
        g.beginPath(); g.arc(x0, y0, R * (1 - db / FLOOR), 0, 7); g.strokeStyle = colors.grid; g.lineWidth = 1; g.stroke();
      }
      const shape = ring(now);
      g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.save(); g.globalAlpha = 0.18; g.fillStyle = colors.s2; g.fill(); g.restore();
      line(g, ring(low), colors.ink2, { width: 1.5, dash: [5, 4] });
      line(g, shape, colors.s2, { width: 3 });
      // the trumpet, bell at the centre
      line(g, [[x0 - 62, y0], [x0 - 12, y0]], colors.brass, { width: 4 });
      g.beginPath(); g.moveTo(x0 - 16, y0 - 2); g.quadraticCurveTo(x0 - 4, y0 - 3, x0, y0 - 11); g.lineTo(x0, y0 + 11); g.quadraticCurveTo(x0 - 4, y0 + 3, x0 - 16, y0 + 2); g.closePath(); g.fillStyle = colors.brass; g.fill();
      for (const db of [-10, -20]) { const [x, y] = at(db, (118 * Math.PI) / 180); text(g, `${num(db)} dB`, x, y, { align: 'center', halo: true }); }
      text(g, tr('vorn', 'front'), x0 + R + 8, y0, { color: colors.ink });
      text(g, tr('hinten', 'back'), x0 - R - 8, y0, { align: 'right', color: colors.ink });
      text(g, tr('Seite', 'side'), x0, y0 - R - 12, { align: 'center', color: colors.ink });
      text(g, tr('Seite', 'side'), x0, y0 + R + 14, { align: 'center', color: colors.ink });
      const side = -now[STEPS / 2], back = -now[STEPS];
      if (side < 1) { say(tr(`Der ${n}. Teilton ist in allen Richtungen <b>fast gleich laut</b>.`, `Partial ${n} is <b>almost equally loud</b> in all directions.`)); return; }
      const [de, en] = side < 3 ? ['Der Unterschied ist noch klein.', 'The difference is still small.']
        : side < 9 ? ['Vorn ist er deutlich lauter.', 'It is clearly louder in front.'] : ['Er geht vor allem nach vorn.', 'It goes mainly forward.'];
      say(tr(
        `Der ${n}. Teilton ist an der Seite <b>${num(side)} dB</b> und hinten <b>${num(back)} dB</b> leiser als vorn. ${de}`,
        `Partial ${n} is <b>${num(side)} dB</b> softer at the side and <b>${num(back)} dB</b> softer at the back than in front. ${en}`));
    },
  };
}
