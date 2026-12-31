// What a fourth valve adds: a perfect fourth for the low gap, or a quarter tone.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot, pointer } from '../plot.js';
import { tr, num } from '../lang.js';
import { lowered } from '../../physics/family.js';
import { plainTone } from '../model.js';
import { tone } from '../audio.js';

const STEP = { 1: 2, 2: 1, 3: 3 }, F = 233.08; // written C4
const SETS = ['', '2', '1', '12', '23', '13', '123'];

export default function fourth(root, redraw) {
  const c = canvas(root, 236, 'Mit Ventilen erreichbare Tonhöhen zwischen Naturton 2 und Pedalton', 'Pitches reachable with valves between natural note 2 and the pedal note');
  let kind = 'fourth', on = new Set([4]), spots = [];
  const step = (v) => (v === '4' ? (kind === 'quarter' ? 0.5 : 5) : STEP[v]);
  const down = (set) => lowered([...set].map((v) => step(String(v))));
  const bar = controls(root), say = readout(root);
  choice(bar, [['three', 'Drei Ventile', 'Three valves'], ['fourth', '4. Ventil: Quarte', '4th valve: fourth'], ['quarter', '4. Ventil: Viertelton', '4th valve: quarter tone']], kind, (v) => { kind = v; if (v === 'three') on.delete(4); else on.add(4); show(); }, 'Bauart', 'Design');
  const keys = [1, 2, 3, 4].map((v) => button(bar, `Ventil ${v}`, `Valve ${v}`, () => { if (on.has(v)) on.delete(v); else on.add(v); play(); show(); }));
  const play = () => { const f = F * 2 ** (-down(on) / 12); tone(f, plainTone(f)); };
  button(bar, 'Anhören', 'Listen', play, 'primary');
  const show = () => { keys.forEach((k, i) => { k.setAttribute('aria-pressed', String(on.has(i + 1))); k.hidden = i === 3 && kind === 'three'; }); redraw(); };
  keys.forEach((k, i) => k.setAttribute('aria-pressed', String(on.has(i + 1))));
  pointer(c, (x, y, press) => {
    if (x === null) return;
    const hit = spots.find((q) => Math.hypot(q.x - x, q.y - y) < 14);
    c.style.cursor = hit ? 'pointer' : 'default';
    if (hit && press && hit.set !== [...on].sort().join('')) { on = new Set([...hit.set].map(Number)); play(); show(); }
  });
  return {
    draw() {
      const { g, w } = prepare(c), x0 = 24, W = w - 48, X = (s) => x0 + (s / 12) * W, y3 = 84, y4 = 144;
      for (let s = 0; s <= 12; s++) {
        line(g, [[X(s), 50], [X(s), 172]], colors.grid, { width: 1 });
        text(g, String(s), X(s), 188, { align: 'center' });
        if (kind === 'quarter' && s < 12) line(g, [[X(s + 0.5), 50], [X(s + 0.5), 172]], colors.grid, { width: 1, dash: [3, 4] });
      }
      text(g, tr('Halbtöne unter dem Naturton 2', 'Semitones below natural note 2'), x0, 208);
      text(g, tr('Naturton 2', 'natural note 2'), x0 - 12, 16, { color: colors.ink });
      text(g, tr('Pedalton', 'pedal note'), x0 + W + 12, 16, { align: 'right', color: colors.ink });
      for (const s of [0, 12]) line(g, [[X(s), 26], [X(s), 50]], colors.brass, { width: 4 });
      const all = kind === 'three' ? SETS : [...SETS, ...SETS.map((q) => `${q}4`)];
      const low = Math.max(...all.map((q) => down(q)));
      g.fillStyle = colors.grid; g.globalAlpha = 0.55; g.fillRect(X(low) + 9, 56, X(12) - X(low) - 14, 110); g.globalAlpha = 1;
      if (X(12) - X(low) > 60) text(g, tr('Lücke', 'gap'), (X(low) + X(12)) / 2, 111, { align: 'center', color: colors.ink });
      spots = [];
      const cur = [...on].sort().join('');
      all.forEach((q) => {
        const four = q.includes('4'), y = four ? y4 : y3, x = X(down(q)), sel = q === cur;
        dot(g, x, y, sel ? colors.s2 : four ? colors.s3 : colors.s1, sel ? 7 : 5.5);
        spots.push({ set: q, x, y });
        if (w >= 560 || sel) text(g, q || '0', x, y - 16, { align: 'center', color: sel ? colors.ink : colors.ink2, bold: sel, halo: true });
      });
      if (!all.includes(cur)) dot(g, X(down(cur)), on.has(4) ? y4 : y3, colors.s2, 7);
      const st = down(on), plan = [...on].reduce((x, v) => x + step(String(v)), 0), off = Math.round(100 * (plan - st));
      const name = [...on].sort().join(' + ') || tr('leer', 'open');
      say(tr(
        `Griff <b>${name}</b>: <b>${num(st, 2)}</b> Halbtöne tiefer.${off > 1 ? ` Gedacht sind ${num(plan, plan % 1 ? 1 : 0)}, der Ton ist also ${off} Cent zu hoch.` : ''}`,
        `Fingering <b>${name}</b>: <b>${num(st, 2)}</b> semitones lower.${off > 1 ? ` It is meant to be ${num(plan, plan % 1 ? 1 : 0)}, so the note is ${off} cents sharp.` : ''}`));
    },
  };
}
