// The natural notes as piano strings: each one fits a whole number of times into the longest.
import { canvas, controls, choice, readout, colors } from '../figure.js';
import { prepare, text, line, pointer } from '../plot.js';
import { tr, lang } from '../lang.js';
import { noteName } from '../../physics/music.js';
import { fundamental } from '../model.js';
import { tone } from '../audio.js';

const NOTES = [48, 60, 67, 72, 76, 79, 82, 84]; // written pitch of strings 1 to 8
const TOP = 44, STEP = 33, GAP = 14; // the comparison string stands apart from the others
const rowY = (i) => TOP + i * STEP + (i ? GAP : 0);
const PART = [['', ''], ['halb', 'half'], ['ein Drittel', 'a third'], ['ein Viertel', 'a quarter'], ['ein Fünftel', 'a fifth'], ['ein Sechstel', 'a sixth'], ['ein Siebtel', 'a seventh'], ['ein Achtel', 'an eighth']];

export default function lengths(root, redraw) {
  const c = canvas(root, rowY(7) + 24, 'Saiten für die Naturtöne 1 bis 8, untereinander nach Länge', 'Strings for natural notes 1 to 8, one below the other by length');
  const f0 = fundamental();
  let n = 3;
  const pick = (k) => { n = k; sel.set(k); tone(k * f0, [1, 0.35, 0.15, 0.06]); redraw(); };
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, NOTES.map((m, i) => [i + 1, noteName(m, 'de'), noteName(m, 'en')]), n, pick, 'Saite anschlagen (notierter Ton)', 'Strike a string (written note)');
  pointer(c, (x, y, down) => {
    const k = x === null ? 0 : NOTES.findIndex((_, i) => Math.abs(y - rowY(i)) < STEP / 2) + 1;
    const hit = k > 0;
    c.style.cursor = hit ? 'pointer' : 'default';
    if (hit && down) pick(k);
  });
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), x0 = 76, W = w - x0 - 14;
      g.beginPath(); g.roundRect(1, 4, w - 2, TOP + 12, 6);
      g.globalAlpha = 0.45; g.fillStyle = colors.grid; g.fill(); g.globalAlpha = 1;
      text(g, tr('Zum Vergleich: Dieser Ton fehlt bei der Trompete', 'For comparison: this note is missing on the trumpet'), 8, 18, { color: colors.ink });
      NOTES.forEach((m, i) => {
        const k = i + 1, y = rowY(i), L = W / k, on = k === n;
        text(g, noteName(m, lang), 8, y, { color: colors.ink, bold: on });
        text(g, k === 1 ? '1' : `1/${k}`, 44, y, { color: on ? colors.ink : colors.ink2, bold: on });
        // how often this string fits into the longest one
        if (k > 1) line(g, [[x0 + L, y], [x0 + W, y]], on ? colors.s2 : colors.ink2, { width: 1.5, dash: [2, 5], alpha: on ? 1 : 0.5 });
        for (let j = 2; j <= k; j++) line(g, [[x0 + j * L, y - 5], [x0 + j * L, y + 5]], on ? colors.s2 : colors.ink2, { width: 1.5, alpha: on ? 1 : 0.5 });
        // the string itself, vibrating k times as fast as the longest
        const A = 9 * Math.cos(2 * Math.PI * 0.35 * k * t), N = Math.max(12, Math.round(L / 4));
        line(g, Array.from({ length: N + 1 }, (_, j) => [x0 + (j / N) * L, y - A * Math.sin((Math.PI * j) / N)]), on ? colors.s2 : k === 1 ? colors.ink2 : colors.s1, { width: 3 });
        for (const x of [x0, x0 + L]) line(g, [[x, y - 9], [x, y + 9]], colors.brass, { width: 4 });
      });
      const name = noteName(NOTES[n - 1], lang);
      say(n === 1
        ? tr(`Notiert <b>${name}</b>: Das ist die längste Saite. Das Klavier hat diesen Ton, bei der Trompete rastet er normalerweise nicht ein.`,
          `Written <b>${name}</b>: this is the longest string. The piano has this note; on the trumpet it normally does not lock in.`)
        : tr(`Notiert <b>${name}</b>: Die Saite ist <b>${PART[n - 1][0]}</b> so lang wie die längste und passt genau ${n}-mal hinein. Sie schwingt <b>${n}-mal</b> so schnell.${n === 7 ? ' Die Klaviertaste klingt etwas höher.' : ''}`,
          `Written <b>${name}</b>: the string is <b>${PART[n - 1][1]}</b> as long as the longest and fits into it exactly ${n} times. It vibrates <b>${n} times</b> as fast.${n === 7 ? ' The piano key sounds slightly higher.' : ''}`));
    },
  };
}
