// The coupled simulation: lips, air flow and air column.
import { canvas, controls, choice, slider, button, readout, colors } from '../figure.js';
import { prepare, text, line, arrow, pressureColor } from '../plot.js';
import { tr, num, lang } from '../lang.js';
import { play, threshold, frequencyOf, modalImpedance } from '../../physics/lips.js';
import { harmonics } from '../../physics/steepening.js';
import { noteName, hzToMidi } from '../../physics/music.js';
import { trumpet, modes, resonances, radiated } from '../model.js';
import { tone } from '../audio.js';

const PRESETS = [2, 3, 4, 5, 6, 8];
const PERIODS = 3;

export default function lips(root, redraw) {
  const c = canvas(root, 500, 'Querschnitt der Lippen und Verlauf von Lippenöffnung, Luftstrom und Druck', 'Cross-section of the lips with opening, air flow and pressure over time');
  const res = resonances(), rho = trumpet().air.rho, Z = (f) => modalImpedance(modes(), f);
  let fLip, pm, r;
  const preset = (n) => { fLip = res[n - 1].f * (n === 8 ? 0.96 : 0.94); pm = threshold(Z, fLip, { rho }).pm * 2.6; };

  const compute = () => {
    const th = threshold(Z, fLip, { rho });
    const s = play(modes(), { fLip, pm: (t) => pm * Math.min(1, t / 0.03), seconds: 0.7, rho });
    const tail = s.p.subarray(-6000), swing = Math.max(...tail) - Math.min(...tail);
    const f = swing > 40 ? frequencyOf(s.p, s.rate) : 0;
    r = { th, f, silent: swing <= 40 };
    if (!r.silent) {
      const T = s.rate / (f || 100), n = Math.round(T * PERIODS), end = s.p.length - 1;
      // start where the lips begin to open
      let a = end - n - Math.ceil(T);
      let low = a; for (let i = a; i < a + T; i++) if (s.h[i] < s.h[low]) low = i;
      a = Math.min(low, end - n);
      Object.assign(r, { h: s.h.subarray(a, a + n), u: s.u.subarray(a, a + n), p: s.p.subarray(a, a + n), n, T });
      r.flow = r.u.reduce((x, y) => x + y, 0) / n;
      if (f) {
        // resample one period, then harmonics inside and outside
        const N = 512, one = Float64Array.from({ length: N }, (_, i) => { const x = (i / N) * T, j = Math.floor(x); return r.p[j] + (x - j) * (r.p[j + 1] - r.p[j]); });
        const inside = harmonics(one, 24).slice(1).map((q) => Math.hypot(...q));
        r.out = radiated(f, inside);
        r.level = 10 * Math.log10(r.out.reduce((x, y) => x + y * y, 0) / (4 * Math.PI) / 1e-12);
      }
    }
  };
  preset(4); compute();
  let timer; const later = () => { clearTimeout(timer); timer = setTimeout(() => { compute(); redraw(); }, 40); };
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, PRESETS.map((n) => [n, String(n)]), 4, (n) => { preset(n); s1.set(fLip); s2.set(pm); compute(); redraw(); }, 'Naturton', 'Natural note');
  const s1 = slider(bar, { de: 'Lippenspannung (Eigenfrequenz)', en: 'Lip tension (natural frequency)', min: 90, max: 1050, value: fLip, log: true, format: (v) => `${num(v)} Hz` }, (v) => { fLip = v; sel.set(0); later(); });
  const s2 = slider(bar, { de: 'Blasdruck', en: 'Blowing pressure', min: 500, max: 20000, value: pm, log: true, format: (v) => `${num(v / 1000, 1)} kPa` }, (v) => { pm = v; sel.set(0); later(); });
  button(bar, 'Anhören', 'Listen', () => { if (r.out) tone(r.f, r.out); }, 'primary');

  return {
    animated: true,
    draw(t) {
      const { g, w } = prepare(c), cy = 92, narrow = w < 560;
      const i = r.silent ? 0 : Math.floor(((t * 0.22) % 1) * r.n);
      const h = r.silent ? 0.09 / fLip : r.h[i], u = r.silent ? 0 : r.u[i], p = r.silent ? 0 : r.p[i];
      const scale = 42 / Math.max(6e-4, r.silent ? 0 : Math.max(...r.h)), gap = Math.max(0, h) * scale;
      const lx = Math.min(w * 0.34, 230), rx = lx + 56, cupEnd = Math.min(w - 30, rx + 190), H = 74;
      const sw = (gap / 42) * 13; // lips swing outward as they open
      // mouth and mouthpiece filled with their pressures (common scale)
      const ref = Math.max(pm, 1000);
      g.fillStyle = pressureColor(pm / ref); g.fillRect(0, cy - H, lx + 26, 2 * H);
      g.fillStyle = pressureColor(p / ref);
      g.beginPath(); g.moveTo(lx + 20, cy - H); g.lineTo(rx + 40, cy - H);
      g.bezierCurveTo(rx + 110, cy - H, rx + 100, cy - 12, rx + 130, cy - 10); g.lineTo(cupEnd, cy - 12); g.lineTo(cupEnd, cy + 12); g.lineTo(rx + 130, cy + 10);
      g.bezierCurveTo(rx + 100, cy + 12, rx + 110, cy + H, rx + 40, cy + H); g.lineTo(lx + 20, cy + H); g.fill();
      for (const k of [-1, 1]) {
        g.beginPath(); g.moveTo(rx + 14, cy + k * (H + 3)); g.lineTo(rx + 40, cy + k * (H + 1));
        g.bezierCurveTo(rx + 110, cy + k * H, rx + 100, cy + k * 13, rx + 130, cy + k * 11); g.lineTo(cupEnd, cy + k * 13);
        g.strokeStyle = colors.brass; g.lineWidth = 3; g.stroke();
        // lip
        const y = cy + k * (gap / 2 + 0.5), b = cy + k * H;
        g.beginPath(); g.moveTo(lx - 2, b); g.bezierCurveTo(lx - 4, cy + k * 34, lx + 8 + sw, y, lx + 28 + sw, y);
        g.bezierCurveTo(lx + 52 + sw, y, rx + 6, cy + k * 34, rx + 6, b); g.closePath();
        g.fillStyle = colors.lip; g.fill(); g.strokeStyle = colors.surface; g.lineWidth = 1.5; g.stroke();
      }
      const um = r.silent ? 0 : Math.max(...r.u);
      if (u > 0 && um > 0) arrow(g, lx + 26, cy, lx + 34 + 95 * (u / um), cy, colors.ink, 2.5);
      const ink = { color: colors.ink, halo: true };
      text(g, tr('Mund', 'Mouth'), 10, cy - H + 14, ink);
      text(g, `${num(pm / 1000, 1)} kPa`, 10, cy - H + 31, ink);
      text(g, narrow ? tr('Mundstück', 'Cup') : tr('Mundstück', 'Mouthpiece'), rx + 30, cy - H - 10, ink);
      if (!narrow) text(g, tr('zum Rohr', 'to the tube'), cupEnd, cy - 26, { align: 'right' });

      const rows = [
        [r.h, 1e3, tr('Lippenöffnung in mm', 'Lip opening in mm'), colors.s3, 2],
        [r.u, 1e3, tr('Luftstrom in l/s', 'Air flow in l/s'), colors.s2, 1],
        [r.p, 1e-3, tr('Druck im Mundstück in kPa', 'Pressure in mouthpiece in kPa'), colors.s1, 1],
      ];
      rows.forEach(([d, k, label, col, dig], j) => {
        const y = 210 + j * 96, bh = 62, x = 44, W = w - 56;
        text(g, label, x - 34, y - 12, { color: colors.ink });
        if (r.silent) { line(g, [[x, y + bh / 2], [x + W, y + bh / 2]], colors.grid, { width: 1 }); return; }
        const lo = Math.min(0, ...d), hi = Math.max(...d), Y = (v) => y + bh - ((v - lo) / (hi - lo || 1)) * bh;
        line(g, [[x, Y(0)], [x + W, Y(0)]], colors.grid, { width: 1 });
        text(g, '0', x - 7, Y(0), { align: 'right' }); text(g, num(hi * k, dig), x - 7, Y(hi), { align: 'right' });
        if (lo < -0.15 * hi) text(g, num(lo * k, dig), x - 7, Y(lo), { align: 'right' });
        const pts = []; for (let q = 0; q < d.length; q++) pts.push([x + (q / (d.length - 1)) * W, Y(d[q])]);
        line(g, pts, col);
        line(g, [[x + (i / r.n) * W, y - 2], [x + (i / r.n) * W, y + bh + 2]], colors.ink, { width: 1 });
      });
      if (!r.silent) text(g, tr(`${num((r.n / 44100) * 1000, 1)} ms`, `${num((r.n / 44100) * 1000, 1)} ms`), w - 12, 210 + 2 * 96 + 78, { align: 'right' });

      const thr = r.th ? tr(`Bei dieser Spannung beginnt der Ton ab <b>${num(r.th.pm / 1000, 1)} kPa</b>.`, `At this tension the note starts at <b>${num(r.th.pm / 1000, 1)} kPa</b>.`)
        : tr('Mit dieser Lippenspannung spricht kein Ton an, weil knapp darüber keine passende Resonanz liegt.', 'No note speaks at this lip tension: no resonance lies suitably above it.');
      if (r.silent) say(tr(`<b>Kein Ton.</b> ${thr}`, `<b>No sound.</b> ${thr}`));
      else if (!r.f) say(tr(`<b>Unregelmäßige Schwingung</b>, kein klarer Ton. ${thr}`, `<b>Irregular vibration</b>, no clear note. ${thr}`));
      else {
        const n = res.reduce((b, q, j) => (Math.abs(Math.log(q.f / r.f)) < Math.abs(Math.log(res[b].f / r.f)) ? j : b), 0), off = 1200 * Math.log2(r.f / res[n].f);
        const locked = Math.abs(off) < 160;
        say(tr(
          `Es klingt <b>${num(r.f)} Hz</b> (etwa ${noteName(hzToMidi(r.f), lang)})${locked ? `, ${num(Math.abs(off))} Cent ${off > 0 ? 'über' : 'unter'} Resonanz ${n + 1}` : ', keine Resonanz in der Nähe'}. Luftverbrauch <b>${num(r.flow * 1000, 2)} l/s</b>, Schallpegel in 1 m Abstand etwa ${num(r.level)} dB. ${thr}`,
          `Sounding at <b>${num(r.f)} Hz</b> (about ${noteName(hzToMidi(r.f), lang)})${locked ? `, ${num(Math.abs(off))} cents ${off > 0 ? 'above' : 'below'} resonance ${n + 1}` : ', no resonance nearby'}. Air use <b>${num(r.flow * 1000, 2)} l/s</b>, sound level at 1 m about ${num(r.level)} dB. ${thr}`));
      }
    },
  };
}
