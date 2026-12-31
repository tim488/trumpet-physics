// Which resonances support the partials of a note.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, dot } from '../plot.js';
import { tr, num, lang } from '../lang.js';
import { noteName } from '../../physics/music.js';
import { trumpet, curve, fundamental, plainTone } from '../model.js';
import { tone } from '../audio.js';

const NOTES = [[1, 60 - 12], [2, 60], [3, 67], [4, 72], [6, 79], [8, 84]];

export default function regime(root, redraw) {
  const c = canvas(root, 300, 'Teiltöne eines Tons auf der Impedanzkurve', 'Partials of a note on the impedance curve');
  const f0 = fundamental(), cv = curve(), inst = trumpet();
  let n = 2;
  const bar = controls(root), say = readout(root);
  choice(bar, NOTES.map(([k, m]) => [k, noteName(m, 'de') + (k === 1 ? ' (Pedalton)' : ''), noteName(m, 'en') + (k === 1 ? ' (pedal note)' : '')]), n, (v) => { n = v; redraw(); }, 'Notierter Ton', 'Written note');
  button(bar, 'Anhören', 'Listen', () => {
    const a = plainTone(n * f0); if (n === 1) a[0] = 0; tone(n * f0, a);
  }, 'primary');
  return {
    draw() {
      const { g, w } = prepare(c), box = { x: 40, y: 34, w: w - 54, h: 214 };
      const { X, Y } = axes(g, box, { x: [40, 1500], y: [0, 160], yt: [0, 50, 100, 150], xt: w < 560 ? [250, 500, 750, 1000, 1250] : [200, 400, 600, 800, 1000, 1200, 1400], xf: (v) => num(v), xl: tr('Frequenz in Hz', 'Frequency in Hz'), yl: tr('Impedanz in MPa·s/m³', 'Impedance in MPa·s/m³') });
      line(g, cv.f.map((q, i) => [X(q), Y(cv.z[i] / 1e6)]).filter((_, i) => cv.f[i] >= 40 && cv.f[i] <= 1500), colors.s1, { alpha: 0.55 });
      let strong = 0;
      for (let k = 1; k * n * f0 < 1500; k++) {
        const f = k * n * f0, z = Math.hypot(...inst.inputImpedance(f)) / 1e6;
        line(g, [[X(f), Y(0)], [X(f), Y(z)]], colors.s2, { width: 3 });
        dot(g, X(f), Y(z), colors.s2, 5);
        text(g, `${k}.`, X(f), Y(z) - 14, { align: 'center', color: colors.ink, bold: true, halo: true });
        if (z > 40) strong++;
      }
      const w1 = noteName(NOTES.find((q) => q[0] === n)[1], lang);
      say(n === 1
        ? tr(`Pedalton ${w1}: Beim Grundton (${num(f0)} Hz) liegt <b>keine Resonanz</b>, sondern ein Tal. Getragen wird der Ton vom 2., 3., 4. und weiteren Teiltönen.`, `Pedal note ${w1}: there is <b>no resonance</b> at the fundamental (${num(f0)} Hz) but a valley. The note is carried by partials 2, 3, 4 and higher.`)
        : tr(`Notiert ${w1}: <b>${num(strong)}</b> ${strong === 1 ? 'Teilton trifft' : 'Teiltöne treffen'} auf eine kräftige Resonanz (über 40 MPa·s/m³).`, `Written ${w1}: <b>${num(strong)}</b> ${strong === 1 ? 'partial meets' : 'partials meet'} a strong resonance (above 40 MPa·s/m³).`));
    },
  };
}
