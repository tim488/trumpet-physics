// A loud wave steepens on its way through the tube; its spectrum gains high partials.
import { canvas, controls, slider, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, dot } from '../plot.js';
import { tr, num } from '../lang.js';
import { pulse, steepen, stretchedLength, shockDistance, maxSlope, harmonics } from '../../physics/steepening.js';
import { trumpetBore, bellReflection, DIM } from '../../physics/trumpet.js';
import { instrument } from '../../physics/acoustics.js';
import { trumpet, fundamental, OPTIONS } from '../model.js';
import { tone } from '../audio.js';

export default function steep(root, redraw) {
  const c = canvas(root, 480, 'Wellenform am Anfang und Ende des Rohrs und Spektrum', 'Waveform at start and end of the tube, and spectrum');
  const a = trumpet().air, bore = trumpetBore(), z = stretchedLength(bore, DIM.xBackbore), f = 2 * fundamental(), T = 1 / f, N = 1024, H = 40;
  const bell = instrument([bore.at(-1)], { ...OPTIONS, losses: false });
  const pass = Array.from({ length: H }, (_, i) => ((i + 1) * f > 3000 ? 1 : Math.sqrt(1 - bellReflection(bell, (i + 1) * f, a))));
  let P = 5000, rise = 2.5e-4, w0, w1, h0, h1, xs;
  const out = (w) => harmonics(w, H).slice(1).map((q, i) => Math.hypot(...q) * pass[i]);
  const compute = () => { w0 = pulse(P, rise, T, N); w1 = steepen(w0, T, z, a); h0 = out(w0); h1 = out(w1); xs = shockDistance(maxSlope(w0, T), a); };
  compute();
  const bar = controls(root), say = readout(root);
  slider(bar, { de: 'Druckhöhe der Welle', en: 'Height of the wave', min: 200, max: 10000, value: P, log: true, format: (v) => `${num(v / 1000, 1)} kPa` }, (v) => { P = v; compute(); redraw(); });
  slider(bar, { de: 'Anstiegszeit', en: 'Rise time', min: 0.1, max: 1, step: 0.01, value: rise * 1000, format: (v) => `${num(v, 2)} ms` }, (v) => { rise = v / 1000; compute(); redraw(); });
  button(bar, 'Ohne Aufsteilung', 'Without steepening', () => tone(f, h0));
  button(bar, 'Mit Aufsteilung', 'With steepening', () => tone(f, h1), 'primary');
  return {
    draw() {
      const { g, w } = prepare(c);
      const lim = Math.max(...w0.map(Math.abs)) * 1.1 / 1000;
      const A = axes(g, { x: 40, y: 34, w: w - 54, h: 170 }, { x: [0, T * 1000], y: [-lim, lim], yt: [0], yf: () => '0', xt: [0, 1, 2, 3, 4], xf: (v) => num(v), xl: tr('Zeit in ms', 'Time in ms'), yl: tr('Druck der laufenden Welle', 'Pressure of the travelling wave') });
      const pts = (q) => Array.from(q, (v, i) => [A.X((i / N) * T * 1000), A.Y(v / 1000)]);
      line(g, pts(w0), colors.ink2, { width: 1.5 }); line(g, pts(w1), colors.s2, { width: 2.5 });
      const leg = (y) => { let x = 40; for (const [col, s] of [[colors.ink2, tr('Mundstückseite', 'mouthpiece end')], [colors.s2, tr('am Schallbecher', 'at the bell')]]) { line(g, [[x, y], [x + 16, y]], col, { width: 3 }); text(g, s, x + 21, y); x += 36 + g.measureText(s).width; } };
      leg(258);
      const top = Math.max(...h1, ...h0), dB = (v) => Math.max(-70, 20 * Math.log10(v / top + 1e-9));
      const B = axes(g, { x: 40, y: 306, w: w - 54, h: 130 }, { x: [0.3, H + 0.7], y: [-70, 5], yt: [-60, -40, -20, 0], yf: (v) => String(v).replace('-', '−'), xt: [1, 10, 20, 30, 40], xl: tr('Teilton', 'Partial'), yl: tr('Abgestrahlter Schall in dB', 'Radiated sound in dB') });
      h0.forEach((v, i) => { if (dB(v) > -70) { line(g, [[B.X(i + 1), B.Y(-70)], [B.X(i + 1), B.Y(dB(v))]], colors.ink2, { width: 1, alpha: 0.4 }); } });
      h1.forEach((v, i) => dot(g, B.X(i + 1), B.Y(dB(v)), colors.s2, w < 560 ? 2 : 3));
      h0.forEach((v, i) => dot(g, B.X(i + 1), B.Y(dB(v)), colors.ink2, w < 560 ? 1.6 : 2.4));
      const shock = xs < z, slope = maxSlope(w0, T) / 1e6;
      say(tr(
        `Steilster Anstieg ${num(slope, 1)} kPa/ms. Für eine Stoßwelle wären <b>${num(xs, xs < 10 ? 2 : 0)} m</b> enges Rohr nötig. Die Trompete wird aber weiter und wirkt deshalb nur wie <b>${num(z, 2)} m</b>. ${shock ? '<b>Es entsteht eine Stoßwelle.</b>' : 'Es entsteht keine Stoßwelle.'}`,
        `Steepest rise ${num(slope, 1)} kPa/ms. A shock wave would need <b>${num(xs, xs < 10 ? 2 : 0)} m</b> of narrow tube. But the trumpet widens and therefore acts like only <b>${num(z, 2)} m</b>. ${shock ? '<b>A shock wave forms.</b>' : 'No shock wave forms.'}`));
    },
  };
}
