// How far waves of different frequency get into the bell, and what is reflected.
import { canvas, controls, choice, slider, readout, colors } from '../figure.js';
import { prepare, text, line, axes, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { instrument, sweep, peaks } from '../../physics/acoustics.js';
import { trumpetBore, hornFunction, bellReflection, BELLS, DIM } from '../../physics/trumpet.js';
import { OPTIONS, trumpet } from '../model.js';

export default function bell(root, redraw) {
  const c = canvas(root, 400, 'Schallwelle im Schallbecher mit Umkehrpunkt und Barriere', 'Sound wave in the bell with turning point and barrier');
  const a = trumpet().air, from = 0.95, made = {};
  // everything about one bell shape, worked out when it is first chosen
  const shape = (id) => (made[id] ??= (() => {
    const bore = trumpetBore(0, BELLS[id]), whole = id === 'trumpet' ? trumpet() : instrument(bore, OPTIONS);
    const fc = (x) => (a.c * Math.sqrt(hornFunction(bore, x))) / (2 * Math.PI);
    const pk = peaks(sweep(whole, 160, 760, 2)).map((q) => q.f); // resonances 2 to 6
    return {
      bore, whole, fc, series: pk.slice(0, 5).map((q) => (4 * q) / pk[2]),
      lossless: instrument([bore.at(-1)], { ...OPTIONS, losses: false }),
      top: Math.max(...Array.from({ length: 400 }, (_, i) => fc(DIM.length - i * 0.001))),
    };
  })());
  let f = 466, field, now = shape('trumpet');
  const compute = () => { field = now.whole.field(f).filter((q) => q.x >= from - 0.01); };
  compute();
  const bar = controls(root), say = readout(root);
  choice(bar, [['early', 'öffnet früh', 'opens early'], ['trumpet', 'Trompete', 'trumpet'], ['late', 'öffnet spät', 'opens late']], 'trumpet', (id) => { now = shape(id); compute(); redraw(); }, 'Form des Schallbechers', 'Shape of the bell');
  slider(bar, { de: 'Frequenz', en: 'Frequency', min: 120, max: 2400, value: f, log: true, format: (v) => `${num(v)} Hz` }, (v) => { f = v; compute(); redraw(); });
  return {
    animated: true,
    draw(t) {
      const { bore, fc } = now;
      const { g, w } = prepare(c), box = { x: 46, y: 6, w: w - 60, h: 172 };
      const max = Math.max(...field.map((q) => Math.hypot(...q.p))), ph = t * 3;
      const co = Math.cos(ph), si = Math.sin(ph);
      const at = (x) => {
        let i = field.findIndex((q) => q.x >= x); if (i < 1) i = i < 0 ? field.length - 1 : 1;
        const A = field[i - 1], B = field[i], u = Math.max(0, Math.min(1, (x - A.x) / (B.x - A.x || 1)));
        return [0, 1].map((j) => A.p[j] + u * (B.p[j] - A.p[j]));
      };
      const s = box.w / (DIM.length - from), ex = Math.min(1.25, box.h / 2 / (DIM.rBell * s));
      const T = drawTube(g, box, bore, { from, exaggerate: ex, p: (x) => { const [r, i] = at(x); return ((r * co - i * si) / max) * 1.15; } });
      // turning point: first place where the local cutoff exceeds f
      let xt = null;
      for (let x = from; x < DIM.length; x += 0.001) if (fc(x) > f) { xt = x; break; }
      const p2 = axes(g, { x: 46, y: 226, w: w - 60, h: 130 }, {
        x: [from, DIM.length], y: [0, 2500], yt: [0, 500, 1000, 1500, 2000, 2500], xt: [1, 1.1, 1.2, 1.3], xf: (v) => num(v, 1),
        yf: (v) => num(v), xl: tr('Abstand vom Mundstück in m', 'Distance from mouthpiece in m'), yl: tr('Örtliche Grenzfrequenz in Hz', 'Local cutoff frequency in Hz'),
      });
      const hill = (h) => { const pts = []; for (let x = from; x <= DIM.length; x += 0.0015) pts.push([p2.X(x), p2.Y(h(x))]); return pts; };
      const pts = hill(fc);
      if (now !== made.trumpet) line(g, hill(made.trumpet.fc), colors.ink2, { width: 1.5, alpha: 0.6 });
      g.save(); g.globalAlpha = 0.12; g.fillStyle = colors.s2; g.beginPath(); g.moveTo(p2.X(from), p2.Y(0)); pts.forEach((q) => g.lineTo(...q)); g.lineTo(pts.at(-1)[0], p2.Y(0)); g.fill(); g.restore();
      line(g, pts, colors.s2);
      if (f <= 2500) line(g, [[46, p2.Y(f)], [w - 14, p2.Y(f)]], colors.s1, { width: 1.5, dash: [6, 4] });
      if (xt !== null) {
        line(g, [[T.X(xt), 8], [T.X(xt), p2.Y(f)]], colors.ink, { width: 1.5, dash: [6, 4] });
        text(g, tr('Umkehrpunkt', 'turning point'), T.X(xt) - 7, 16, { align: 'right', color: colors.ink, halo: true });
      }
      const R = bellReflection(now.lossless, f, a) * 100;
      const series = now.series.map((v) => num(v, 2)).join(' – ');
      say(tr(
        `Bei ${num(f)} Hz wirft der Schallbecher <b>${num(R)} %</b> der ankommenden Schallleistung zurück. Der Rest, also <b>${num(100 - R)} %</b>, gelangt nach außen. ${f > now.top ? 'Die Welle kommt über den Berg hinweg. ' : ''}Resonanzen 2 bis 6, bezogen auf die vierte: <b>${series}</b>.`,
        `At ${num(f)} Hz the bell sends back <b>${num(R)}%</b> of the arriving sound power; <b>${num(100 - R)}%</b> leaves the trumpet. ${f > now.top ? 'The wave passes over the hill. ' : ''}Resonances 2 to 6, relative to the fourth: <b>${series}</b>.`));
    },
  };
}
