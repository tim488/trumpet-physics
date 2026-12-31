// Resonance in everyday life: a swing pushed at regular intervals.
import { canvas, controls, slider, readout, colors, motion } from '../figure.js';
import { prepare, text, line, arrow } from '../plot.js';
import { tr, num } from '../lang.js';
import { pushedSwing } from '../../physics/echo.js';

const PERIOD = 2.5, SECONDS = 32;

export default function swing(root, redraw) {
  const c = canvas(root, 350, 'Schaukel, die in regelmäßigem Abstand angestoßen wird', 'Swing pushed at regular intervals');
  let every = 1.8, s, start = null;
  const compute = () => { s = pushedSwing({ period: PERIOD, every, seconds: SECONDS }); s.end = Math.max(...s.x.subarray(-Math.round(8 / s.dt)).map(Math.abs)); start = null; };
  compute();
  const bar = controls(root), say = readout(root);
  slider(bar, { de: 'Ein Stoß alle …', en: 'One push every …', min: 1.2, max: 5.4, step: 0.05, value: every, format: (v) => `${num(v, 2)} s` }, (v) => { every = v; compute(); redraw(); });
  return {
    animated: true,
    draw(t) {
      start ??= t;
      const { g, w } = prepare(c), now = motion.on ? (t - start) % SECONDS : SECONDS - s.dt * 2;
      const x = s.x[Math.floor(now / s.dt)], cx = w / 2, cy = 14, len = 178, ang = (x / 3.3) * 0.95;
      const sx = cx + Math.sin(ang) * len, sy = cy + Math.cos(ang) * len;
      line(g, [[cx - 60, cy], [cx + 60, cy]], colors.brass, { width: 4 });
      line(g, [[cx, cy], [cx, cy + len]], colors.grid, { width: 1, dash: [4, 4] });
      line(g, [[cx, cy], [sx, sy]], colors.ink2, { width: 2 });
      g.save(); g.translate(sx, sy); g.rotate(-ang); // rider on the seat, facing right
      line(g, [[-15, 0], [15, 0]], colors.brass, { width: 4 });
      line(g, [[-6, -5], [-4, -32]], colors.s1, { width: 9 });
      line(g, [[-5, -5], [13, -5], [19, 13]], colors.s1, { width: 7 });
      line(g, [[-4, -28], [1, -36]], colors.s1, { width: 4 });
      g.beginPath(); g.arc(-5, -47, 8, 0, 7); g.fillStyle = colors.s1; g.fill();
      g.restore();
      const last = s.pushes.filter((p) => p.t <= now).at(-1);
      if (last && now - last.t < 0.45) {
        const col = last.along ? colors.s3 : colors.s2;
        arrow(g, sx - 78, sy - 14, sx - 26, sy - 14, col, 4);
        text(g, last.along ? tr('mit', 'with') : tr('gegen', 'against'), sx - 52, sy - 30, { align: 'center', color: colors.ink, halo: true });
      }
      const x0 = 12, W = w - 24, y0 = 278, X = (q) => x0 + (q / SECONDS) * W, Y = (v) => y0 - (v / 3.3) * 40;
      text(g, tr('Ausschlag im Verlauf der Zeit', 'Deflection over time'), x0, y0 - 54, { color: colors.ink, halo: true });
      line(g, [[x0, y0], [x0 + W, y0]], colors.grid, { width: 1 });
      const pts = [], step = Math.max(1, Math.floor(s.x.length / W / 2));
      for (let i = 0; i < s.x.length; i += step) pts.push([X(i * s.dt), Y(s.x[i])]);
      line(g, pts, colors.s1, { width: 1.5, alpha: 0.35 });
      line(g, pts.slice(0, Math.floor(now / s.dt / step) + 1), colors.s1, { width: 2 });
      for (const p of s.pushes) line(g, [[X(p.t), y0 + 48], [X(p.t), y0 + 57]], p.along ? colors.s3 : colors.s2, { width: 2.5 });
      text(g, tr('Stöße', 'pushes'), x0, y0 + 67); text(g, `${SECONDS} s`, x0 + W, y0 + 67, { align: 'right' });
      const along = s.pushes.filter((p) => p.along).length, k = every / PERIOD, near = (q) => Math.abs(k - q) < 0.045 * q;
      const why = near(1) ? tr('Jeder Stoß kommt genau im Eigentakt an.', 'Every push arrives exactly in time with the swing.')
        : near(2) ? tr('Auch jeder zweite Schwung genügt, nur bleibt der Ausschlag kleiner.', 'Every second swing is enough too, only the deflection stays smaller.')
          : tr(`Stöße mit der Bewegung: ${along} von ${s.pushes.length}.`, `Pushes with the motion: ${along} of ${s.pushes.length}.`);
      say(tr(`Am Ende schwingt sie <b>${num(s.end, 1)}-mal</b> so weit wie nach einem einzelnen Stoß. ${why}`, `In the end it swings <b>${num(s.end, 1)} times</b> as far as after a single push. ${why}`));
    },
  };
}
