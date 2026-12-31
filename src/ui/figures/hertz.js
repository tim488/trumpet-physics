// The same natural notes on a scale of vibrations per second: evenly spaced, the first one missing.
import { canvas, controls, choice, readout, colors } from '../figure.js';
import { prepare, text, line, dot, pointer } from '../plot.js';
import { tr, num, lang } from '../lang.js';
import { noteName } from '../../physics/music.js';
import { fundamental, plainTone } from '../model.js';
import { tone } from '../audio.js';
import { NOTES } from './riddle.js';

export default function hertz(root, redraw) {
  const c = canvas(root, 108, 'Naturtöne auf einer Skala der Schwingungen pro Sekunde, in gleichen Abständen', 'Natural notes on a scale of vibrations per second, evenly spaced');
  const f0 = fundamental(), ns = Object.keys(NOTES).map(Number), Y = 40;
  let n = 2, X = () => 0;
  const pick = (k) => { n = k; sel.set(k); tone(k * f0, plainTone(k * f0)); redraw(); };
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, ns.map((k) => [k, noteName(NOTES[k], 'de'), noteName(NOTES[k], 'en')]), n, pick, 'Ton anhören (notiert)', 'Listen to a note (written)');
  pointer(c, (x, y, down) => {
    const hit = x === null ? undefined : ns.find((k) => Math.hypot(X(k) - x, Y - y) < 18);
    c.style.cursor = hit ? 'pointer' : 'default';
    if (hit && down) pick(hit);
  });
  return {
    draw() {
      const { g, w } = prepare(c);
      X = (k) => 16 + (k / 8.5) * (w - 32);
      line(g, [[X(0), Y], [X(8.5), Y]], colors.ink2, { width: 1 });
      text(g, '0', X(0), Y + 22, { align: 'center' });
      // the place of the missing first note
      dot(g, X(1), Y, colors.ink2, 6);
      g.beginPath(); g.arc(X(1), Y, 4, 0, 7); g.fillStyle = colors.surface; g.fill();
      text(g, tr('fehlt', 'missing'), X(1), Y - 22, { align: 'center' });
      text(g, num(f0), X(1), Y + 22, { align: 'center' });
      text(g, '1 ×', X(1), Y + 44, { align: 'center' });
      for (const k of ns) {
        const on = k === n, color = on ? colors.ink : colors.ink2;
        dot(g, X(k), Y, on ? colors.s2 : colors.s1, 6);
        text(g, noteName(NOTES[k], lang), X(k), Y - 22, { align: 'center', color, bold: on });
        text(g, num(k * f0), X(k), Y + 22, { align: 'center', color, bold: on });
        text(g, `${k} ×`, X(k), Y + 44, { align: 'center', color, bold: on });
      }
      const name = noteName(NOTES[n], lang), f = num(n * f0);
      say(tr(`Naturton <b>${n}</b>, notiert ${name}: <b>${f}</b> Hertz, also ${n} × ${num(f0, 1)}.`, `Natural note <b>${n}</b>, written ${name}: <b>${f}</b> hertz, that is ${n} × ${num(f0, 1)}.`));
    },
  };
}
