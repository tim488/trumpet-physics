// Change the mouthpiece and watch the whole impedance curve respond.
import { canvas, controls, slider, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes } from '../plot.js';
import { tr, num, signed } from '../lang.js';
import { instrument, sweep, peaks } from '../../physics/acoustics.js';
import { trumpetBore, mouthpieceOnly, volume, DIM } from '../../physics/trumpet.js';
import { radiusAt } from '../../physics/bore.js';
import { OPTIONS, curve, resonances } from '../model.js';

const START = { cupDepth: DIM.cupDepth, rThroat: DIM.rThroat, funnel: false };
const DEPTH = { cup: 0.0115, same: 0.0144, deep: 0.03 }; // `same`: funnel with the volume of the cup

export default function mouthpiece(root, redraw) {
  const c = canvas(root, 402, 'Mundstück im Querschnitt und Impedanzkurve der Trompete', 'Cross-section of the mouthpiece and impedance curve of the trumpet');
  let d = { ...START }, retune = false, s, pk, pop, V, cut, timer;
  const compute = () => {
    cut = 0;
    if (retune) { // move the tuning slide until resonance 4 is back in place
      const goal = resonances()[3].f;
      for (let i = 0; i < 4; i++) cut += 1.48 * (1 - peaks(sweep(instrument(trumpetBore(-cut, d), OPTIONS), 400, 520, 4))[0].f / goal);
    }
    const bore = trumpetBore(-cut, d);
    s = sweep(instrument(bore, OPTIONS), 40, 1500, 2); pk = peaks(s);
    pop = peaks(sweep(instrument(mouthpieceOnly(d), OPTIONS), 300, 1500, 8))[0].f;
    V = volume(bore, 0, d.cupDepth) * 1e6;
  };
  compute();
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { compute(); redraw(); }, 30); };
  const bar = controls(root), say = readout(root);
  const shape = choice(bar, [['cup', 'Kessel', 'Cup'], ['same', 'Trichter, gleiches Volumen', 'Funnel, same volume'], ['deep', 'Trichter, tief', 'Funnel, deep']], 'cup', (k) => {
    d.funnel = k !== 'cup'; d.cupDepth = DEPTH[k]; s1.set(1000 * d.cupDepth); later();
  }, 'Form', 'Shape');
  const s1 = slider(bar, { de: 'Tiefe', en: 'Depth', min: 6, max: 35, step: 0.1, value: 11.5, format: (v) => `${num(v, 1)} mm` }, (v) => { d.cupDepth = v / 1000; if (d.funnel) shape.set(); later(); });
  const s2 = slider(bar, { de: 'Bohrung (Seele)', en: 'Throat', min: 3, max: 5, step: 0.01, value: 3.66, format: (v) => `${num(v, 2)} mm` }, (v) => { d.rThroat = v / 2000; if (d.funnel) shape.set(); later(); });
  const tune = button(bar, 'Nachstimmen', 'Retune', () => { retune = !retune; tune.setAttribute('aria-pressed', String(retune)); later(); });
  tune.setAttribute('aria-pressed', 'false');
  button(bar, 'Zurücksetzen', 'Reset', () => { d = { ...START }; retune = false; tune.setAttribute('aria-pressed', 'false'); shape.set('cup'); s1.set(11.5); s2.set(3.66); later(); });
  return {
    draw() {
      const { g, w } = prepare(c), box = { x: 40, y: 136, w: w - 54, h: 214 };
      // cross-section, 4 pixels per millimetre
      text(g, tr('Mundstück im Querschnitt', 'Mouthpiece in cross-section'), 12, 10, { color: colors.ink });
      const outline = (bore, side) => Array.from({ length: 141 }, (_, i) => [12 + 2 * i, 60 + side * 4000 * radiusAt(bore, i / 2000)]);
      const now = mouthpieceOnly(d), old = mouthpieceOnly(START);
      g.fillStyle = colors.s1; g.globalAlpha = 0.14; g.beginPath();
      [...outline(now, -1), ...outline(now, 1).reverse()].forEach(([x, y]) => g.lineTo(x, y));
      g.fill(); g.globalAlpha = 1;
      for (const k of [-1, 1]) { line(g, outline(old, k), colors.ink2, { width: 1.2, alpha: 0.7 }); line(g, outline(now, k), colors.s1); }

      const { X, Y } = axes(g, box, { x: [40, 1500], y: [0, 200], yt: [0, 50, 100, 150, 200], xt: w < 560 ? [250, 500, 750, 1000, 1250] : [200, 400, 600, 800, 1000, 1200, 1400], xf: (v) => num(v), xl: tr('Frequenz in Hz', 'Frequency in Hz'), yl: tr('Impedanz in MPa·s/m³', 'Impedance in MPa·s/m³') });
      line(g, [[X(pop), box.y], [X(pop), box.y + box.h]], colors.ink2, { width: 1.5, dash: [6, 4] });
      text(g, tr('Eigenton', 'own note'), X(pop) + 6, box.y + 7, { halo: true });
      const o = curve();
      line(g, o.f.map((f, i) => [X(f), Y(o.z[i] / 1e6)]).filter((_, i) => o.f[i] >= 40 && o.f[i] <= 1500), colors.ink2, { width: 1.2, alpha: 0.7 });
      line(g, s.f.map((f, i) => [X(f), Y(Math.min(200, s.z[i] / 1e6))]), colors.s1);
      const r0 = resonances();
      const shift = [2, 4, 6, 8].map((n) => `${n}: ${signed(1200 * Math.log2(pk[n - 1].f / r0[n - 1].f))}`).join(', ');
      const strong = Math.round((100 * pk[7].z) / r0[7].z);
      const mm = Math.abs(1000 * cut), slide = !retune || mm < 0.5 ? '' : cut > 0
        ? tr(` Zum Nachstimmen wurde das Rohr um ${num(mm)} mm verkürzt.`, ` To retune, the tube was shortened by ${num(mm)} mm.`)
        : tr(` Zum Nachstimmen wurde das Rohr um ${num(mm)} mm verlängert.`, ` To retune, the tube was lengthened by ${num(mm)} mm.`);
      const same = !retune && JSON.stringify(d) === JSON.stringify(START);
      say(tr(
        `Luft im Mundstück <b>${num(V, 2)} cm³</b>, Eigenton <b>${num(pop)} Hz</b>.`,
        `Air in the mouthpiece <b>${num(V, 2)} cm³</b>, own note <b>${num(pop)} Hz</b>.`) + (same ? '' : tr(
        ` Resonanz 8 ist <b>${num(strong)} %</b> so stark wie bei der ursprünglichen Form. Verschiebung in Cent: Resonanz <b>${shift}</b>.${slide}`,
        ` Resonance 8 is <b>${num(strong)}%</b> as strong as with the original shape. Shift in cents: resonance <b>${shift}</b>.${slide}`)));
    },
  };
}
