// Valves: tube lengths, the fingering of every note, and the tuning error of combinations.
import { canvas, controls, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, dot, pointer } from '../plot.js';
import { tr, num, signed, lang } from '../lang.js';
import { FINGERINGS, noteName, midiToHz } from '../../physics/music.js';
import { VALVE_SEMITONES, slideOf } from '../../physics/valves.js';
import { DIM } from '../../physics/trumpet.js';
import { plainTone } from '../model.js';
import { tone } from '../audio.js';

const ratio = (s) => 2 ** (s / 12) - 1;
// added length in units of the open tube when each valve is exact on its own
const added = (v) => [...v].reduce((sum, k) => sum + ratio(VALVE_SEMITONES[k]), 0);
const comboError = (e) => 1200 * Math.log2(2 ** (e.semitones / 12) / (1 + added(e.valves)));
const partialError = (n) => 1200 * Math.log2(n) - 100 * Math.round(12 * Math.log2(n));
export const totalError = (e) => partialError(e.n) + comboError(e);

export default function valves(root, redraw) {
  const c = canvas(root, 340, 'Stimmungsabweichung aller Griffe', 'Tuning deviation of every fingering');
  let i = FINGERINGS.findIndex((e) => e.midi === 62), X;
  const bar = controls(root), say = readout(root);
  const press = [1, 2, 3].map((v) => button(bar, `Ventil ${v}`, `Valve ${v}`, () => {
    const cur = FINGERINGS[i], set = new Set(cur.valves);
    if (set.has(String(v))) set.delete(String(v)); else set.add(String(v));
    let key = [...set].sort().join(''); if (key === '3') key = '12'; // same three semitones; 1+2 is the usual fingering
    const same = FINGERINGS.findIndex((e) => e.n === cur.n && e.valves === key);
    const any = FINGERINGS.map((e, j) => [Math.abs(e.n - cur.n), j]).filter(([, j]) => FINGERINGS[j].valves === key).sort((a, b) => a[0] - b[0])[0];
    i = same >= 0 ? same : any[1]; redraw();
  }, 'valve'));
  button(bar, 'Tiefer', 'Lower', () => { i = Math.max(0, i - 1); redraw(); });
  button(bar, 'Höher', 'Higher', () => { i = Math.min(FINGERINGS.length - 1, i + 1); redraw(); });
  button(bar, 'Erst Trompete, dann temperiert', 'Trumpet, then equal-tempered', () => {
    const e = FINGERINGS[i], f = midiToHz(e.midi - 2);
    tone(f * 2 ** (totalError(e) / 1200), plainTone(f), { seconds: 1.1 });
    tone(f, plainTone(f), { seconds: 1.1, when: 1.15, keep: true });
  }, 'primary');
  pointer(c, (x, y, down) => { if (down) { const j = Math.round(((x - X.x) / X.w) * (FINGERINGS.length - 1)); i = Math.max(0, Math.min(FINGERINGS.length - 1, j)); redraw(); } });
  c.style.touchAction = 'pan-y';
  return {
    draw() {
      const { g, w } = prepare(c), e = FINGERINGS[i];
      press.forEach((b, k) => b.setAttribute('aria-pressed', String(e.valves.includes(String(k + 1)))));
      // tube lengths, to scale with one another
      const L = 1.45, tot = L * 2 ** 0.5, s = (w - 20) / (tot * 1.02), cols = { 1: colors.s1, 2: colors.s3, 3: colors.s2 };
      let x = 10; const seg = (len, col) => { g.fillStyle = col; g.fillRect(x, 26, len * s - 2, 12); x += len * s; };
      text(g, tr('Wirksame Rohrlänge', 'Effective tube length'), 10, 12, { color: colors.ink });
      seg(L, colors['brass-fill']);
      for (const v of e.valves) { const x0 = x; seg(L * ratio(VALVE_SEMITONES[v]), cols[v]); text(g, v, (x0 + x) / 2 - 1, 50, { align: 'center', color: colors.ink }); }
      const need = 10 + L * 2 ** (e.semitones / 12) * s;
      if (e.semitones) { line(g, [[need, 20], [need, 58]], colors.ink, { width: 1.5 }); text(g, tr('nötig', 'needed'), Math.min(need, w - 26), 66, { align: 'center', color: colors.ink }); }

      const box = { x: 40, y: 104, w: w - 60, h: 178 }; X = box;
      const A = axes(g, box, { x: [0, FINGERINGS.length - 1], y: [-20, 60], yt: [-20, 0, 20, 40, 60], yf: (v) => (v > 0 ? `+${v}` : String(v).replace('-', '−')), yl: tr('Abweichung in Cent', 'Deviation in cents') });
      line(g, [[box.x, A.Y(0)], [box.x + box.w, A.Y(0)]], colors.ink2, { width: 1 });
      const p = FINGERINGS.map((q, j) => [A.X(j), A.Y(totalError(q))]);
      p.forEach(([a, b], j) => { line(g, [[a, A.Y(0)], [a, b]], colors.s1, { width: 2, alpha: 0.35 }); dot(g, a, b, j === i ? colors.s2 : colors.s1, j === i ? 6.5 : 4); });
      const every = w < 560 ? 6 : 1;
      FINGERINGS.forEach((q, j) => { if (j % every === 0 && Math.abs(j - i) * box.w / 30 > (every > 1 ? 34 : 0)) text(g, noteName(q.midi, lang), A.X(j), box.y + box.h + (every === 1 && j % 2 ? 28 : 13), { align: 'center', size: 11 }); });
      const [a] = p[i]; text(g, noteName(e.midi, lang), a, box.y + box.h + (every === 1 && i % 2 ? 28 : 13), { align: 'center', color: colors.ink, bold: true, size: 11, halo: true });
      text(g, tr('notierter Ton', 'written note'), box.x + box.w, box.y + box.h + 44, { align: 'right' });
      const d = totalError(e), missing = (2 ** (e.semitones / 12) - 1 - added(e.valves)) * L * 100;
      say(tr(
        `Notiert <b>${noteName(e.midi, 'de')}</b> (klingend ${noteName(e.midi - 2, 'de')}): Naturton ${e.n}, Griff <b>${e.valves ? [...e.valves].join(' + ') : 'leer'}</b>. Naturton ${signed(partialError(e.n))} Cent, Ventile ${signed(comboError(e))} Cent, zusammen <b>${signed(d)} Cent</b>.${missing > 0.05 ? ` Es fehlen <b>${num(missing, 1)} cm</b> Rohr. Um das auszugleichen, müsste der ${slideOf(e.valves)}. Zug <b>${num(missing / 2, 1)} cm</b> heraus.` : ''}`,
        `Written <b>${noteName(e.midi, 'en')}</b> (sounding ${noteName(e.midi - 2, 'en')}): natural note ${e.n}, fingering <b>${e.valves ? [...e.valves].join(' + ') : 'open'}</b>. Natural note ${signed(partialError(e.n))} cents, valves ${signed(comboError(e))} cents, together <b>${signed(d)} cents</b>.${missing > 0.05 ? ` <b>${num(missing, 1)} cm</b> of tube are missing. To make up for this, the ${slideOf(e.valves) === '3' ? 'third' : 'first'} slide would have to come out by <b>${num(missing / 2, 1)} cm</b>.` : ''}`));
    },
  };
}
