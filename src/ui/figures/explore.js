// The impedance curve and the wave inside the tube at any frequency.
import { canvas, controls, choice, slider, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, drawTube, pointer, dot } from '../plot.js';
import { tr, num, lang } from '../lang.js';
import { noteName, hzToMidi } from '../../physics/music.js';
import { DIM } from '../../physics/trumpet.js';
import { trumpet, curve, resonances, plainTone } from '../model.js';
import { tone } from '../audio.js';

export default function explore(root, redraw) {
  const c = canvas(root, 470, 'Impedanzkurve der Trompete mit Druckverlauf im Rohr', 'Impedance curve of the trumpet with the pressure along the tube');
  const inst = trumpet(), cv = curve(), pk = resonances(), bore = inst.bore;
  let f = pk[3].f, field, X, inv;
  const compute = () => { field = inst.field(f); };
  compute();
  const bar = controls(root), say = readout(root);
  const go = (v) => { f = Math.max(40, Math.min(1500, v)); const n = pk.findIndex((p) => Math.abs(p.f - f) < 1); sel.set(n + 1); sl.set(f); compute(); redraw(); };
  const sel = choice(bar, pk.slice(0, 9).map((_, i) => [i + 1, String(i + 1)]), 4, (n) => go(pk[n - 1].f), 'Resonanz', 'Resonance');
  const sl = slider(bar, { de: 'Frequenz', en: 'Frequency', min: 40, max: 1500, step: 1, value: f, format: (v) => `${num(v)} Hz` }, go);
  button(bar, 'Anhören', 'Listen', () => tone(f, plainTone(f)), 'primary');
  pointer(c, (x, y, down) => { if (down && y < 250) go(inv(x)); });
  c.style.touchAction = 'pan-y';
  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), box = { x: 40, y: 34, w: w - 54, h: 190 };
      const A = axes(g, box, { x: [40, 1500], y: [0, 150], yt: [0, 50, 100, 150], xt: w < 560 ? [250, 500, 750, 1000, 1250] : [200, 400, 600, 800, 1000, 1200, 1400], xf: (v) => num(v), xl: tr('Frequenz in Hz', 'Frequency in Hz'), yl: tr('Impedanz in MPa·s/m³', 'Impedance in MPa·s/m³') });
      ({ X, inv } = A);
      line(g, cv.f.map((q, i) => [X(q), A.Y(cv.z[i] / 1e6)]).filter((_, i) => cv.f[i] >= 40 && cv.f[i] <= 1500), colors.s1);
      const [zr, zi] = inst.inputImpedance(f), Z = Math.hypot(zr, zi) / 1e6;
      line(g, [[X(f), box.y], [X(f), box.y + box.h]], colors.ink, { width: 1.5, dash: [6, 4] });
      dot(g, X(f), A.Y(Z), colors.s1, 5.5);
      // pressure for the same flow at the lips, so valleys look small
      const amp = Z / 135, ph = t * 3, tb = { x: 12, y: 380, w: w - 24, h: 66 };
      const max = Math.max(...field.map((q) => Math.hypot(...q.p))), s = tb.w / DIM.length;
      const ex = Math.max(1, Math.min(2.2, 44 / (DIM.rBell * s))), bh = 2 * DIM.rBell * s * ex;
      const at = (x) => field[Math.min(field.length - 1, Math.max(0, field.findIndex((q) => q.x >= x)))].p;
      const now = (q) => (q[0] * Math.cos(ph) - q[1] * Math.sin(ph)) / max;
      drawTube(g, { ...tb, h: bh, y: 416 - bh / 2 }, bore, { exaggerate: ex, p: (x) => now(at(x)) * Math.min(1, amp * 1.6) });
      if (ex > 1.05) text(g, tr(`Rohrweite ${num(ex, 1)}-fach vergrößert`, `Tube width enlarged ${num(ex, 1)} times`), 12, 462);
      const mid = 316, H = 40;
      text(g, tr('Druck entlang des Rohrs', 'Pressure along the tube'), 12, mid - H - 11, { color: colors.ink });
      line(g, [[tb.x, mid], [tb.x + tb.w, mid]], colors.grid, { width: 1 });
      const sc = H * Math.min(1, amp);
      for (const k of [-1, 1]) line(g, field.map((q) => [tb.x + q.x * s, mid + (k * sc * Math.hypot(...q.p)) / max]), colors.ink2, { width: 1, alpha: 0.6 });
      line(g, field.map((q) => [tb.x + q.x * s, mid - sc * now(q.p)]), colors.s1, { width: 2.5 });
      const n = pk.findIndex((p) => Math.abs(p.f - f) < 1) + 1, m = hzToMidi(f);
      const share = (100 * Z * 1e6) / Math.max(...pk.map((p) => p.z));
      const verdict = n === 1 ? tr('Trotzdem spielt man diesen Ton normalerweise nicht, weil er nicht in die Reihe der anderen passt.', 'Even so, this note is not normally played, because it does not fit into the series of the others.')
        : n && share > 40 ? tr('Das hilft den Lippen kräftig, der Ton lässt sich leicht halten.', 'That is a strong help to the lips, and the note is easy to hold.')
          : n ? tr('Das hilft den Lippen nur noch wenig, der Ton kostet mehr Kraft.', 'That is little help to the lips, and the note takes more effort.')
            : share > 15 ? tr('Das hilft den Lippen noch, aber am leichtesten geht es auf der Spitze.', 'That still helps the lips, but it is easiest on the peak.')
              : tr('Die Lippen bekommen kaum Hilfe, hier rastet kein Ton ein.', 'The lips get hardly any help, and no note locks in here.');
      say(tr(
        `${n ? `<b>Resonanz ${n}</b>: ` : ''}<b>${num(f)} Hz</b> (klingend etwa ${noteName(m, lang)}). Das Rohr antwortet mit <b>${num(share)} %</b> der größten Stärke. ${verdict}`,
        `${n ? `<b>Resonance ${n}</b>: ` : ''}<b>${num(f)} Hz</b> (sounding about ${noteName(m, lang)}). The tube responds with <b>${num(share)}%</b> of its greatest strength. ${verdict}`));
    },
  };
}
