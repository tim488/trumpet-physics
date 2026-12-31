// Change the mouthpiece and watch the whole impedance curve respond.
import { canvas, controls, slider, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes } from '../plot.js';
import { tr, num, signed } from '../lang.js';
import { instrument, sweep, peaks } from '../../physics/acoustics.js';
import { trumpetBore, mouthpieceOnly, volume, DIM } from '../../physics/trumpet.js';
import { OPTIONS, curve, fundamental } from '../model.js';

export default function mouthpiece(root, redraw) {
  const c = canvas(root, 300, 'Impedanzkurve bei verändertem Mundstück', 'Impedance curve with a modified mouthpiece');
  const start = { cupDepth: DIM.cupDepth, rThroat: DIM.rThroat };
  let d = { ...start }, s, pk, pop, V, timer;
  const compute = () => {
    const bore = trumpetBore(0, d);
    s = sweep(instrument(bore, OPTIONS), 40, 1500, 2); pk = peaks(s);
    pop = peaks(sweep(instrument(mouthpieceOnly(d), OPTIONS), 300, 1500, 8))[0].f;
    V = volume(bore, 0, d.cupDepth) * 1e6;
  };
  compute();
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { compute(); redraw(); }, 30); };
  const bar = controls(root), say = readout(root);
  const s1 = slider(bar, { de: 'Kesseltiefe', en: 'Cup depth', min: 6, max: 20, step: 0.5, value: 11.5, format: (v) => `${num(v, 1)} mm` }, (v) => { d.cupDepth = v / 1000; later(); });
  const s2 = slider(bar, { de: 'Bohrung (Seele)', en: 'Throat', min: 3, max: 5, step: 0.01, value: 3.66, format: (v) => `${num(v, 2)} mm` }, (v) => { d.rThroat = v / 2000; later(); });
  button(bar, 'Zurücksetzen', 'Reset', () => { d = { ...start }; s1.set(11.5); s2.set(3.66); later(); });
  const f0 = fundamental();
  return {
    draw() {
      const { g, w } = prepare(c), box = { x: 40, y: 34, w: w - 54, h: 214 };
      const { X, Y } = axes(g, box, { x: [40, 1500], y: [0, 200], yt: [0, 50, 100, 150, 200], xt: w < 560 ? [250, 500, 750, 1000, 1250] : [200, 400, 600, 800, 1000, 1200, 1400], xf: (v) => num(v), xl: tr('Frequenz in Hz', 'Frequency in Hz'), yl: tr('Impedanz in MPa·s/m³', 'Impedance in MPa·s/m³') });
      line(g, [[X(pop), box.y], [X(pop), box.y + box.h]], colors.ink2, { width: 1.5, dash: [6, 4] });
      text(g, tr('Mundstück allein', 'mouthpiece alone'), X(pop) + 6, box.y + 7, { halo: true });
      const o = curve();
      line(g, o.f.map((f, i) => [X(f), Y(o.z[i] / 1e6)]).filter((_, i) => o.f[i] >= 40 && o.f[i] <= 1500), colors.ink2, { width: 1.2, alpha: 0.7 });
      line(g, s.f.map((f, i) => [X(f), Y(Math.min(200, s.z[i] / 1e6))]), colors.s1);
      const dev = [2, 4, 6, 8].map((n) => `${n}: ${signed(1200 * Math.log2(pk[n - 1].f / (n * f0)))}`).join(', ');
      say(tr(
        `Kesselvolumen <b>${num(V, 2)} cm³</b>, Eigenton des Mundstücks <b>${num(pop)} Hz</b>. Abweichung der Resonanzen 2, 4, 6, 8 von der Naturtonreihe in Cent: ${dev}. Grau: Ausgangsform.`,
        `Cup volume <b>${num(V, 2)} cm³</b>, mouthpiece resonance <b>${num(pop)} Hz</b>. Deviation of resonances 2, 4, 6, 8 from the harmonic series in cents: ${dev}. Grey: original shape.`));
    },
  };
}
