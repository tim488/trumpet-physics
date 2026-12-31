// A guitar string next to an air column: same idea, different ends.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { pipeOnly, DIM } from '../../physics/trumpet.js';
import { tone } from '../audio.js';

const F = 110; // open A string

export default function string(root, redraw) {
  const c = canvas(root, 392, 'Schwingende Saite und schwingende Luftsäule im Vergleich', 'Vibrating string and vibrating air column compared');
  let n = 2;
  const play = () => tone(n * F, [1, 0.35, 0.15, 0.06]);
  const bar = controls(root), say = readout(root), bore = pipeOnly();
  choice(bar, [1, 2, 3, 4, 5, 6].map((v) => [v, `${v}.`]), n, (v) => { n = v; redraw(); }, 'Eigenschwingung', 'Mode');
  button(bar, 'Saite anhören', 'Listen to the string', play, 'primary');
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), x0 = 24, W = w - 48, ph = Math.cos(t * 2.4);
      const wave = (y, A, f) => Array.from({ length: W + 1 }, (_, i) => [x0 + i, y - A * f(i / W)]);
      // string
      const ys = 72, s = (x) => Math.sin(n * Math.PI * x);
      text(g, tr('Saite: an beiden Enden fest', 'String: fixed at both ends'), x0, 14, { color: colors.ink });
      for (const k of [-1, 1]) line(g, wave(ys, 34 * k, s), colors.ink2, { width: 1, alpha: 0.4 });
      line(g, wave(ys, 34 * ph, s), colors.s1, { width: 3 });
      for (const x of [x0, x0 + W]) line(g, [[x, ys - 16], [x, ys + 16]], colors.brass, { width: 5 });
      if (n > 1) {
        const x = x0 + W / n;
        dot(g, x, ys, colors.s2, 6);
        text(g, w < 560 ? tr('hier antippen', 'touch here') : tr('hier leicht berühren: Flageolett', 'touch lightly here: harmonic'), x, ys + 50, { align: n < 3 || w >= 560 ? 'center' : 'left', color: colors.ink, halo: true });
      }
      // air column
      const yt = 206, k = (n - 0.5) * Math.PI, p = (x) => Math.cos(k * x);
      text(g, tr('Rohr: links geschlossen, rechts offen (Druck)', 'Tube: closed on the left, open on the right (pressure)'), x0, 150, { color: colors.ink });
      for (const q of [-1, 1]) line(g, wave(yt, 30 * q, p), colors.ink2, { width: 1, alpha: 0.4 });
      line(g, wave(yt, 30 * ph, p), colors.s1, { width: 3 });
      drawTube(g, { x: x0, y: 246, w: W, h: 20 }, bore, { p: (x) => p(x / DIM.length) * ph, exaggerate: Math.max(1, 8 / (DIM.rBore * (W / DIM.length))) });
      line(g, [[x0, 247], [x0, 265]], colors.brass, { width: 4 });
      // which multiples of the lowest frequency exist
      const lx = w < 560 ? 72 : 90, X = (m) => lx + ((m - 1) / 11) * (w - lx - 26);
      text(g, tr('Vielfaches der tiefsten Frequenz', 'Multiple of the lowest frequency'), x0, 296, { color: colors.ink });
      for (let m = 1; m <= 12; m++) {
        line(g, [[X(m), 312], [X(m), 366]], colors.grid, { width: 1 });
        text(g, String(m), X(m), 380, { align: 'center' });
      }
      [[tr('Saite', 'string'), 322, (m) => m], [tr('Rohr', 'tube'), 354, (m) => 2 * m - 1]].forEach(([name, y, f]) => {
        text(g, name, x0, y, { color: colors.ink });
        for (let m = 1; f(m) <= 12; m++) dot(g, X(f(m)), y, m === n ? colors.s2 : colors.s1, 5.5);
      });
      say(tr(
        `Eigenschwingung ${n}: Die Saite schwingt mit dem <b>${n}-Fachen</b> ihrer tiefsten Frequenz (${num(n * F)} Hz auf der A-Saite), das Rohr mit dem <b>${2 * n - 1}-Fachen</b> seiner eigenen.`,
        `Mode ${n}: the string sounds at <b>${n} times</b> its lowest frequency (${num(n * F)} Hz on the A string), the tube at <b>${2 * n - 1} times</b> its own.`));
    },
  };
}
