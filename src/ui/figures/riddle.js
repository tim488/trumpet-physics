// The opening puzzle: which notes speak without valves, on a keyboard.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, dot, pointer } from '../plot.js';
import { tr, lang } from '../lang.js';
import { noteName } from '../../physics/music.js';
import { fundamental, plainTone } from '../model.js';
import { tone } from '../audio.js';

export const NOTES = { 2: 60, 3: 67, 4: 72, 5: 76, 6: 79, 7: 82, 8: 84 };
const WHITE = [0, 2, 4, 5, 7, 9, 11];

export default function riddle(root, redraw) {
  const c = canvas(root, 132, 'Klaviatur mit den Tönen, die ohne Ventile ansprechen', 'Keyboard with the notes that speak without valves');
  const f0 = fundamental(), ns = Object.keys(NOTES).map(Number);
  let n = 2, places = [];
  const play = (k) => tone(k * f0, plainTone(k * f0));
  const pick = (k) => { n = k; sel.set(k); play(k); redraw(); };
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, ns.map((k) => [k, noteName(NOTES[k], 'de'), noteName(NOTES[k], 'en')]), n, pick, 'Ton anhören (notiert)', 'Listen to a note (written)');
  button(bar, 'Alle nacheinander', 'All in a row', () => ns.forEach((k, i) => tone(k * f0, plainTone(k * f0), { seconds: 0.55, when: i * 0.55, keep: i > 0 })), 'primary');
  pointer(c, (x, y, down) => {
    c.style.cursor = 'default';
    if (x === null) return;
    const hit = places.find((q) => Math.hypot(q.x - x, q.y - y) < 18);
    if (hit) { c.style.cursor = 'pointer'; if (down && hit.n !== n) pick(hit.n); }
  });
  return {
    draw() {
      const { g, w } = prepare(c), x0 = 10, W = w - 20, kw = W / 15, top = 10, H = 112;
      const keys = [];
      for (let m = 60, i = 0; m <= 84; m++) {
        const white = WHITE.includes(m % 12);
        keys.push({ m, white, x: white ? x0 + i * kw : x0 + i * kw - kw * 0.3, w: white ? kw : kw * 0.6, h: white ? H : H * 0.6 });
        if (white) i++;
      }
      places = [];
      for (const white of [true, false]) for (const k of keys.filter((q) => q.white === white)) {
        g.beginPath(); g.roundRect(k.x, top, k.w, k.h, [0, 0, 3, 3]);
        g.fillStyle = white ? colors.surface : colors.ink2; g.fill();
        g.strokeStyle = colors.ink2; g.lineWidth = 1; g.stroke();
      }
      for (const k of ns) {
        const q = keys.find((z) => z.m === NOTES[k]), x = q.x + q.w / 2, y = top + q.h - 16;
        dot(g, x, y, k === n ? colors.s2 : colors.s1, Math.min(8, kw * 0.26));
        places.push({ n: k, x, y });
      }
      const name = noteName(NOTES[n], lang), sound = noteName(NOTES[n] - 2, lang);
      say(tr(
        `Notiert <b>${name}</b>, klingend ${sound}.${n === 7 ? ' Dieser Ton ist hörbar zu tief und wird kaum benutzt.' : ''}`,
        `Written <b>${name}</b>, sounding ${sound}.${n === 7 ? ' This note is audibly flat and rarely used.' : ''}`));
    },
  };
}
