// The trumpet to scale, folded and unrolled. The tube keeps its true length and width;
// only its curvature is taken away.
import { canvas, controls, button, colors } from '../figure.js';
import { prepare, text, line } from '../plot.js';
import { tr } from '../lang.js';
import { trumpetBore, DIM } from '../../physics/trumpet.js';
import { radiusAt } from '../../physics/bore.js';

const R1 = 0.032, R2 = 0.042, BACK = 0.32, LEAD = 0.42;
const BENDS = [[LEAD, LEAD + Math.PI * R1, 1 / R1], [LEAD + Math.PI * R1 + BACK, LEAD + Math.PI * (R1 + R2) + BACK, 1 / R2]];
// valves in the middle of the loop, i.e. halfway along the straight lower tube
const MID = LEAD + Math.PI * R1 + BACK / 2, VALVES = [MID - 0.035, MID, MID + 0.035];

export default function unroll(root) {
  const c = canvas(root, 330, 'Trompete im richtigen Maßstab, gefaltet und abgewickelt', 'Trumpet to scale, folded and unrolled');
  const bore = trumpetBore(), L = DIM.length, N = 700;
  let t = 0, goal = 0;
  const bar = controls(root);
  button(bar, 'Abwickeln', 'Unroll', () => { goal = 1; }, 'primary');
  button(bar, 'Zusammenfalten', 'Fold up', () => { goal = 0; });

  // each bend covers a whole number of steps; scale so that it turns exactly half a circle
  const steps = new Map(BENDS.map((b) => [b, Array.from({ length: N + 1 }, (_, i) => (i / N) * L).filter((s) => s >= b[0] && s < b[1]).length]));
  const turn = (b) => (Math.PI * N) / (b[2] * L * steps.get(b));

  const path = (k) => {
    const pts = [];
    let x = 0, y = 0, a = 0;
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * L;
      pts.push([x, y, a, s]);
      const b = BENDS.find(([p, q]) => s >= p && s < q);
      if (b) a += (b[2] * k * L) / N * turn(b);
      x += (Math.cos(a) * L) / N; y += (Math.sin(a) * L) / N;
    }
    return pts;
  };

  return {
    busy: () => t !== goal,
    draw(_, dt = 0) {
      if (t !== goal) t = goal > t ? Math.min(goal, t + dt / 2.2) : Math.max(goal, t - dt / 2.2);
      const { g, w, h } = prepare(c, c.parentElement.clientWidth < 560 ? 250 : 330);
      const at = (m) => Math.round((m / L) * N);
      const e = t * t * (3 - 2 * t), pts = path(1 - e);
      const r = pts.map((p) => radiusAt(bore, p[3]));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs) - 0.03, x1 = Math.max(...xs) + 0.03;
      const vy = pts[at(VALVES[1])][1], fold = 1 - e; // the valves need room as well
      const y0 = Math.min(vy - 0.131 * fold, ...ys.map((y, i) => y - r[i])), y1 = Math.max(vy + 0.02 * fold, ...ys.map((y, i) => y + r[i]));
      const s = Math.min((w - 20) / (x1 - x0), (h - 110) / (y1 - y0));
      const X = (x) => w / 2 + (x - (x0 + x1) / 2) * s, Y = (y) => h / 2 + 4 + (y - (y0 + y1) / 2) * s;
      const edge = (i, side) => {
        const [x, y, a] = pts[i], q = Math.max(r[i], 1.1 / s) * side;
        return [X(x - Math.sin(a) * q), Y(y + Math.cos(a) * q)];
      };
      const body = (from, to) => {
        g.beginPath();
        for (let i = from; i <= to; i++) g.lineTo(...edge(i, -1));
        for (let i = to; i >= from; i--) g.lineTo(...edge(i, 1));
        g.closePath(); g.fillStyle = colors['brass-fill']; g.fill();
        for (const q of [-1, 1]) line(g, pts.slice(from, to + 1).map((_, i) => edge(from + i, q)), colors.brass, { width: 1.8 });
      };
      body(at(0.5), N); body(0, at(0.505));
      line(g, [edge(N, -1), edge(N, 1)], colors.brass, { width: 3 });
      if (e < 1) { // the valve casings belong to the folded instrument
        g.globalAlpha = 1 - e;
        for (const v of VALVES) {
          const [x, y, a] = pts[at(v)];
          g.save(); g.translate(X(x), Y(y)); g.rotate(a - Math.PI);
          g.fillStyle = colors.surface; g.strokeStyle = colors.brass; g.lineWidth = 1.8;
          g.beginPath(); g.roundRect(-0.0115 * s, -0.108 * s, 0.023 * s, 0.128 * s, 3); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(-0.008 * s, -0.131 * s, 0.016 * s, 0.006 * s, 2); g.fillStyle = colors.brass; g.fill();
          line(g, [[0, -0.125 * s], [0, -0.108 * s]], colors.brass, { width: 2 });
          g.restore();
        }
        g.globalAlpha = 1;
      }
      // label next to a point of the tube, on a short leader line
      const note = (x, y, dx, dy, str, align = 'center') => {
        line(g, [[x, y], [x + dx, y + dy]], colors.ink2, { width: 1 });
        text(g, str, x + dx + (align === 'left' ? 5 : 0), y + dy + (dy ? Math.sign(dy) * 9 : 0), { align, color: colors.ink, halo: true });
      };
      const on = (m, side) => { const [x, y, a] = pts[at(m)]; return [X(x), Y(y + side * (radiusAt(bore, m) * Math.abs(Math.cos(a)))) + side * 4]; };
      if (e < 0.02) {
        note(...on(0.005, 1), 0, 18, tr('Mundstück', 'Mouthpiece'), 'center');
        note(...on(0.16, 1), 0, 10, tr('Mundrohr', 'Leadpipe'));
        note(X(pts[at(VALVES[1])][0]), Y(vy + 0.022), 0, 12, tr('Ventile', 'Valves'));
        note(...on(LEAD + Math.PI * R1 + 0.02, 1), 0, 14, tr('Stimmzug', 'Tuning slide'));
        note(...on(1.3, -1), 0, -18, tr('Schallbecher', 'Bell'));
      } else if (e > 0.98) {
        note(...on(0.02, 1), 0, 22, tr('Mundstück', 'Mouthpiece'), w < 560 ? 'left' : 'center');
        note(...on(0.2, -1), 0, -22, tr('Mundrohr, konisch', 'Leadpipe, tapered'));
        note(...on(0.6, 1), 0, 22, tr('Zylinder, 11,7 mm weit', 'Cylinder, 11.7 mm bore'));
        note(...on(1.1, -1), 0, -22, tr('Schallbecher', 'Bell'));
      }
      const len = 0.1 * s;
      line(g, [[12, h - 16], [12 + len, h - 16]], colors.ink2, { width: 2 });
      text(g, '10 cm', 18 + len, h - 16);
      if (e > 0.98) text(g, tr('Gesamtlänge 1,39 m', 'Total length 1.39 m'), w - 8, h - 16, { align: 'right' });
    },
  };
}
