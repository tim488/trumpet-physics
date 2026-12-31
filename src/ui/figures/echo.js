// Resonance in a tube: every puff meets the echoes of the earlier ones.
import { canvas, controls, choice, slider, readout, colors, motion } from '../figure.js';
import { prepare, text, line, axes, dot, pointer, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { outgoing, pressureAt, response, R } from '../../physics/echo.js';
import { pipeOnly, DIM } from '../../physics/trumpet.js';
import { air } from '../../physics/air.js';

const SHOW = 0.09, SLOW = 150; // seconds of sound shown, slowed down

export default function echo(root, redraw) {
  const c = canvas(root, 470, 'Druckaufbau in einem Rohr und Antwortkurve', 'Pressure build-up in a tube and response curve');
  const delay = (2 * (DIM.length + 0.6133 * DIM.rBore)) / air(30).c, own = [1, 3, 5, 7].map((q) => q / (2 * delay));
  const bore = pipeOnly(), top = (1 + R) / (1 - R);
  let f = 125, start = null, trace, A;
  const at0 = (t) => outgoing(t, f, delay) - R * outgoing(t - delay, f, delay);
  const compute = () => { trace = Array.from({ length: 1400 }, (_, i) => at0((i / 1399) * SHOW)); start = null; };
  const set = (v, n = 0) => { f = v; compute(); sl.set(v); sel.set(n); redraw(); };
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, own.map((q, i) => [i + 1, `${num(q)} Hz`]), 0, (n) => set(own[n - 1], n), 'Passender Takt', 'Matching rate');
  const sl = slider(bar, { de: 'Stöße pro Sekunde', en: 'Puffs per second', min: 40, max: 480, step: 1, value: f, format: (v) => `${num(v)} Hz` }, (v) => set(v));
  compute();
  pointer(c, (x, y, down) => { c.style.cursor = y > 300 ? 'pointer' : 'default'; if (down && A && y > 300) set(Math.max(40, Math.min(480, A.inv(x)))); });
  return {
    animated: true,
    draw(t) {
      start ??= t;
      const { g, w } = prepare(c), x0 = 44, W = w - 58;
      const now = motion.on ? Math.min(SHOW, ((t - start) / SLOW) % (SHOW * 1.15)) : SHOW;
      const z = response(f, delay), lim = Math.max(2.4, z * 1.05);
      // tube with the pressure inside
      const p = Array.from({ length: 121 }, (_, i) => pressureAt(i / 120, now, f, delay) / lim), P = (x) => p[Math.min(120, Math.round((x / DIM.length) * 120))];
      const box = { x: x0, y: 30, w: W, h: 30 };
      drawTube(g, box, bore, { p: P, exaggerate: Math.max(1, 13 / (DIM.rBore * (W / DIM.length))) });
      const push = Math.sin(2 * Math.PI * f * now); // piston: moves in while it pushes
      const px = x0 - 6 + 5 * Math.sin(2 * Math.PI * f * now - Math.PI / 2);
      line(g, [[px, 33], [px, 57]], colors.ink, { width: 5 }); line(g, [[4, 45], [px, 45]], colors.ink, { width: 2 });
      text(g, tr('Pumpe', 'pump'), 4, 74, { color: push > 0 ? colors.ink : colors.ink2 });
      text(g, tr('offen', 'open'), x0 + W, 74, { align: 'right' });
      // pressure at the pump over time
      const y0 = 160, H = 48, X = (s) => x0 + (s / SHOW) * W;
      text(g, tr('Druck an der Pumpe im Verlauf der Zeit', 'Pressure at the pump over time'), 10, 101, { color: colors.ink });
      line(g, [[x0, y0], [x0 + W, y0]], colors.grid, { width: 1 });
      const pts = trace.map((v, i) => [X((i / 1399) * SHOW), y0 - (v / lim) * H]);
      line(g, pts, colors.s1, { width: 1, alpha: 0.35 });
      line(g, pts.slice(0, Math.ceil((now / SHOW) * 1399) + 1), colors.s1, { width: 2 });
      for (let k = 0; k * delay <= SHOW; k++) line(g, [[X(k * delay), y0 + 52], [X(k * delay), y0 + 58]], colors.ink2, { width: 1.5 });
      text(g, tr('Striche: ein Hin- und Rückweg, 8 ms', 'marks: one trip there and back, 8 ms'), x0, y0 + 70);
      text(g, `${num(SHOW * 1000)} ms`, x0 + W, y0 + 70, { align: 'right' });
      // response curve
      A = axes(g, { x: x0, y: 300, w: W, h: 110 }, { x: [40, 480], y: [0, 14], yt: [0, 5, 10], xt: [100, 200, 300, 400], xl: tr('Stöße pro Sekunde (Hz)', 'Puffs per second (Hz)'), yl: w < 560 ? tr('Antwort des Rohrs', 'Response of the tube') : tr('Antwort des Rohrs: Druck im Vergleich zu einem Rohr ohne Echo', 'Answer of the tube: pressure compared with a tube without echo') });
      line(g, Array.from({ length: W + 1 }, (_, i) => { const q = 40 + (i / W) * 440; return [A.X(q), A.Y(response(q, delay))]; }), colors.s1);
      line(g, [[A.X(f), A.Y(0)], [A.X(f), A.Y(z)]], colors.s2, { width: 1.5, dash: [4, 4] });
      dot(g, A.X(f), A.Y(z), colors.s2, 6);
      const good = z > 0.6 * top, bad = z < 0.35;
      say(tr(
        `<b>${num(f)} Hz:</b> Der Druck wird <b>${num(z, 1)}-mal</b> so stark wie ohne Echo. ${good ? 'Das Echo kommt jedes Mal im richtigen Moment.' : bad ? 'Das Echo löscht die Stöße fast aus.' : 'Echo und Stöße passen nur teilweise zusammen.'}`,
        `<b>${num(f)} Hz:</b> the pressure becomes <b>${num(z, 1)} times</b> as strong as without echo. ${good ? 'The echo arrives at the right moment every time.' : bad ? 'The echo almost cancels the puffs.' : 'Echo and puffs fit together only partly.'}`));
    },
  };
}
