// The same call on the trumpet and on a plain closed-open tube: only one of them has the right intervals.
import { canvas, controls, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot } from '../plot.js';
import { tr, num } from '../lang.js';
import { hzToMidi } from '../../physics/music.js';
import { DIM } from '../../physics/trumpet.js';
import { air } from '../../physics/air.js';
import { fundamental } from '../model.js';
import { tone, stop } from '../audio.js';

const CALL = [[1, 0.24], [2, 0.24], [3, 0.24], [4, 0.48], [3, 0.24], [4, 0.9]]; // position in the series, seconds
const SOUND = Array.from({ length: 12 }, (_, i) => (i + 1) ** -1.3); // the same for both, only the pitch differs
const BLACK = [1, 3, 6, 8, 10];

export default function fanfare(root, redraw) {
  const c = canvas(root, 232, 'Klaviatur mit den Tönen der Trompete darüber und denen eines einfachen Rohrs darunter', 'Keyboard with the notes of the trumpet above it and those of a plain tube below it');
  const f1 = air(30).c / (4 * (DIM.length + 0.6133 * DIM.rBore));
  const rows = [
    { f: fundamental(), ns: [2, 3, 4, 5, 6, 7, 8], y: 62, up: -1 },
    { f: f1, ns: [1, 3, 5, 7, 9, 11], y: 158, up: 1 },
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
    for (const [i, s] of CALL) { if (t < s) return i; t -= s; }
    return -1;
  };
  let active = false;
  return {
    busy: () => { const was = active; active = row >= 0 && position() >= 0; return active || was; },
    draw() {
      const { g, w } = prepare(c), lo = 33, hi = 84, X = (m) => 8 + ((m - lo) / (hi - lo)) * (w - 16), kw = X(1) - X(0);
      for (let m = lo; m < hi; m++) {
        g.beginPath(); g.rect(X(m), 88, kw, 44);
        g.fillStyle = BLACK.includes(m % 12) ? colors.ink2 : colors.surface; g.fill();
        g.strokeStyle = colors.ink2; g.lineWidth = 1; g.stroke();
      }
      const now = row >= 0 ? position() : -1;
      rows.forEach((q, r) => {
        q.ns.forEach((n, i) => {
          const x = X(hzToMidi(n * q.f) + 0.5), on = r === row && i === now;
          line(g, [[x, q.y], [x, r ? 134 : 86]], on ? colors.s2 : colors.ink2, { width: 1.5, alpha: on ? 1 : 0.5 });
          dot(g, x, q.y, on ? colors.s2 : r ? colors.s3 : colors.s1, on ? 8 : 6);
          text(g, String(n), x, q.y + 20 * q.up, { align: 'center', color: colors.ink, bold: on });
        });
      });
      text(g, tr('Trompete: Vielfache von', 'Trumpet: multiples of') + ` ${num(rows[0].f)} Hz`, 8, 16, { color: colors.ink });
      text(g, tr('Einfaches Rohr: Vielfache von', 'Plain tube: multiples of') + ` ${num(f1)} Hz`, 8, 206, { color: colors.ink });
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
