// The same call on the trumpet and on a plain closed-open tube: only one of them has the right intervals.
import { canvas, controls, button, readout, colors } from '../figure.js';
import { prepare, text, line } from '../plot.js';
import { tr, num } from '../lang.js';
import { DIM } from '../../physics/trumpet.js';
import { air } from '../../physics/air.js';
import { fundamental } from '../model.js';
import { tone, stop } from '../audio.js';

const CALL = [[1, 0.24], [2, 0.24], [3, 0.24], [4, 0.48], [3, 0.24], [4, 0.9]]; // position in the series, seconds
const SOUND = Array.from({ length: 12 }, (_, i) => (i + 1) ** -1.3); // the same for both, only the pitch differs
const TOTAL = CALL.reduce((sum, [, s]) => sum + s, 0);
const LINES = [[0, 'Start', 'start'], [5, 'Quarte', 'fourth'], [7, 'Quinte', 'fifth'], [12, 'Oktave', 'octave']]; // semitones

export default function fanfare(root, redraw) {
  const c = canvas(root, 314, 'Tonhöhen der Fanfare im Verlauf der Zeit, auf der Trompete und auf einem einfachen Rohr', 'Pitches of the fanfare over time, on the trumpet and on a plain tube');
  const f1 = air(30).c / (4 * (DIM.length + 0.6133 * DIM.rBore));
  const rows = [
    { f: fundamental(), ns: [2, 3, 4, 5, 6], color: 's1', side: 1 },
    { f: f1, ns: [1, 3, 5, 7, 9], color: 's3', side: -1 },
  ];
  let row = -1, begin = 0;
  const play = (r) => {
    stop();
    row = r; begin = performance.now();
    let when = 0;
    for (const [i, s] of CALL) { tone(rows[r].ns[i] * rows[r].f, SOUND, { seconds: s, when, keep: true }); when += s; }
    redraw();
  };
  const bar = controls(root), say = readout(root);
  button(bar, 'Fanfare auf der Trompete', 'Fanfare on the trumpet', () => play(0), 'primary');
  button(bar, 'Dieselbe Fanfare auf dem einfachen Rohr', 'The same fanfare on the plain tube', () => play(1), 'primary');
  const position = () => {
    let t = (performance.now() - begin) / 1000;
    return CALL.findIndex(([, s]) => (t -= s) < 0);
  };
  let active = false;
  return {
    busy: () => { const was = active; active = row >= 0 && position() >= 0; return active || was; },
    draw() {
      const { g, w } = prepare(c), x0 = 66, W = w - x0 - 10, y0 = 262, H = 196;
      const X = (t) => x0 + (t / TOTAL) * W, Y = (semis) => y0 - (semis / 20) * H;
      text(g, tr('Höhe über dem ersten Ton', 'Height above the first note'), 8, 14);
      rows.forEach((q, r) => {
        const x = 8 + r * 96;
        line(g, [[x, 36], [x + 16, 36]], colors[q.color], { width: 5 });
        text(g, r ? tr('einfaches Rohr', 'plain tube') : tr('Trompete', 'trumpet'), x + 24, 36, { color: colors.ink });
      });
      for (const [semis, de, en] of LINES) {
        line(g, [[x0, Y(semis)], [x0 + W, Y(semis)]], colors.grid, { width: 1 });
        text(g, tr(de, en), x0 - 10, Y(semis), { align: 'right' });
      }
      line(g, [[x0, y0 - H], [x0, y0 + 28], [x0 + W, y0 + 28]], colors.ink2, { width: 1 });
      text(g, tr('Zeit', 'time'), x0 + W, y0 + 43, { align: 'right' });
      const now = row >= 0 ? position() : -1;
      rows.forEach((q, r) => {
        const notes = [];
        let t = 0;
        CALL.forEach(([i, s], k) => {
          const semis = 12 * Math.log2(q.ns[i] / q.ns[CALL[0][0]]);
          notes.push({ n: q.ns[i], a: X(t) + 4, b: X(t + s) - 4, y: Y(semis) + (k ? 0 : 3.5 * q.side), on: r === row && k === now });
          t += s;
        });
        line(g, notes.flatMap((z) => [[z.a, z.y], [z.b, z.y]]), colors[q.color], { width: 1.5, alpha: 0.5 });
        for (const z of notes) {
          line(g, [[z.a, z.y], [z.b, z.y]], z.on ? colors.s2 : colors[q.color], { width: z.on ? 8 : 5 });
          text(g, String(z.n), (z.a + z.b) / 2, z.y + 14 * q.side, { align: 'center', color: colors.ink, bold: z.on, halo: true });
        }
      });
      if (row < 0) say(tr('Spiele beide nacheinander ab und achte auf die Abstände.', 'Play one after the other and pay attention to the gaps.'));
      else {
        const q = rows[row], used = [1, 2, 3, 4].map((i) => q.ns[i]);
        const steps = used.slice(1).map((n, i) => Math.round(12 * Math.log2(n / used[i])));
        say(tr(
          `${row ? 'Einfaches Rohr' : 'Trompete'}: Töne <b>${used.join(', ')}</b>. Die Abstände betragen rund <b>${steps[0]}, ${steps[1]} und ${steps[2]}</b> Halbtöne.`,
          `${row ? 'Plain tube' : 'Trumpet'}: notes <b>${used.join(', ')}</b>. The gaps are about <b>${steps[0]}, ${steps[1]} and ${steps[2]}</b> semitones.`));
      }
    },
  };
}
