// The trumpet to scale, folded and unrolled. The tube keeps its true length and width;
// only its curvature is taken away. The air inside is coloured by the part it is in.
import { canvas, controls, toggle, valveKeys, legend, readout, colors } from '../figure.js';
import { prepare, text, line, mix } from '../plot.js';
import { tr, num } from '../lang.js';
import { trumpetBore, DIM } from '../../physics/trumpet.js';
import { radiusAt } from '../../physics/bore.js';
import { trumpetPath, EXTRA, BYPASS, LOWER } from '../trumpet-path.js';

const ALL = trumpetPath([1, 2, 3]);
// colour of the air in every part, in the order in which it meets them
const PART = { mouthpiece: 's5', leadpipe: 's1', slide: 's4', valves: 's3', bell: 's2', rest: 'grid' };
const SLIDE = [0.39, 0.65]; // the bow at the front with its two legs; the leadpipe reaches up to it

export default function unroll(root, redraw) {
  const view = controls(root); // above the drawing: changes only how it is shown
  view.classList.add('view');
  const c = canvas(root, 350, 'Trompete im richtigen Maßstab mit dem Weg der Luft, gefaltet und abgewickelt', 'Trumpet to scale with the path of the air, folded and unrolled');
  let t = 0, goal = 0, pressed = [], extra = 0, bore = trumpetBore();
  toggle(view, 'Rohr abwickeln', 'Unroll the tube', (on) => { goal = Number(on); });
  legend(root, 'Farbe der Luft:', 'Colour of the air:', [
    [PART.mouthpiece, 'Mundstück', 'Mouthpiece'], [PART.leadpipe, 'Mundrohr', 'Leadpipe'], [PART.slide, 'Stimmzug', 'Tuning slide'],
    [PART.valves, 'Ventile', 'Valves'], [PART.bell, 'Schallstück', 'Bell section'], [PART.rest, 'Verbindungsrohr', 'Connecting tube'],
  ]);
  const bar = controls(root), say = readout(root);
  const keys = valveKeys(bar, [1, 2, 3], (v) => {
    pressed = pressed.includes(v) ? pressed.filter((q) => q !== v) : [...pressed, v].sort();
    extra = pressed.reduce((s, q) => s + EXTRA[q], 0); bore = trumpetBore(extra); redraw();
  }, 'green');

  return {
    animated: true,
    busy: () => t !== goal,
    draw(time, dt = 0) {
      if (t !== goal) t = goal > t ? Math.min(goal, t + dt / 2.2) : Math.max(goal, t - dt / 2.2);
      keys.forEach((b, i) => b.setAttribute('aria-pressed', String(pressed.includes(i + 1))));
      const small = c.parentElement.clientWidth < 560, { g, w, h } = prepare(c, small ? 250 : 350);
      const e = t * t * (3 - 2 * t), fold = 1 - e, near = Math.max(0, 1 - 3 * e); // `near`: valves fade early
      const { pts, start, length } = trumpetPath(pressed, fold);
      const r = pts.map((p) => radiusAt(bore, Math.min(p[3], length)));
      const x0 = Math.min(...pts.map((p) => p[0])) - 0.03, x1 = Math.max(...pts.map((p) => p[0])) + 0.03;
      const y0 = Math.min((LOWER - 0.135) * fold, ...pts.map((p, i) => p[1] - r[i])), y1 = Math.max((LOWER + 0.056) * fold, ...pts.map((p, i) => p[1] + r[i]));
      const s = Math.min((w - 20) / (x1 - x0), (h - 110) / (y1 - y0));
      const X = (x) => w / 2 + (x - (x0 + x1) / 2) * s, Y = (y) => h / 2 + 4 + (y - (y0 + y1) / 2) * s;
      const at = (m) => { const i = pts.findIndex((p) => p[3] >= m - 1e-9); return i < 0 ? pts.length - 1 : i; };
      const edge = (i, side) => {
        const [x, y, a] = pts[i], q = Math.max(r[i], (e > 0.5 ? 2.3 : 1.1) / s) * side; // never thinner than the colour needs
        return [X(x - Math.sin(a) * q), Y(y + Math.cos(a) * q)];
      };
      const wall = small ? 1.6 : 2.4, tint = (part) => mix(colors[PART[part]], colors.surface, 0.65);
      // a piece of changing width
      const body = (from, to, part) => {
        const a = at(from), b = at(to), sides = [-1, 1].map((q) => pts.slice(a, b + 1).map((_, i) => edge(a + i, q)));
        g.beginPath(); [...sides[0], ...[...sides[1]].reverse()].forEach((p) => g.lineTo(...p)); g.closePath();
        g.fillStyle = tint(part); g.fill();
        for (const q of sides) line(g, q, colors.brass, { width: wall });
      };
      // a piece of constant width, drawn as a thick line so that tight corners stay clean
      const pipe = (list, fill, alpha = 1) => {
        const p = list.map(([x, y]) => [X(x), Y(y)]), wide = Math.max(4.6, 2 * DIM.rBore * s);
        g.save(); g.globalAlpha = alpha; g.lineCap = 'butt';
        for (const [col, lw] of [[colors.brass, wide + wall], [fill, Math.max(3, wide - wall)]]) {
          g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.stroke();
        }
        g.restore();
      };

      // the bell section is joined to the first valve; it starts to widen a little later (DIM.xBell)
      // arrowheads that move along the tube with the air
      const xBell = start[1] + BYPASS[1] + (pressed.includes(1) ? EXTRA[1] : 0), gap = (small ? 20 + 14 * e : 34) / s;
      const arrows = (from, to) => {
        const long = small ? 6 : 10;
        for (let m = (time * 0.07) % gap; m < to; m += gap) {
          if (m < from) continue;
          const i = at(m), [x, y, a] = pts[i], q = Math.min(small ? 3.5 : 5, Math.max(small ? 1.7 : 2, 0.55 * r[i] * s));
          g.save(); g.translate(X(x), Y(y)); g.rotate(a);
          g.beginPath(); g.moveTo(long / 2, 0); g.lineTo(-long / 2, -q); g.lineTo(-0.22 * long, 0); g.lineTo(-long / 2, q); g.closePath();
          g.fillStyle = colors.ink; g.fill(); g.restore();
        }
      };

      body(xBell, length, 'bell');
      arrows(xBell, length); // before the valves, which stand in front
      line(g, [edge(pts.length - 1, -1), edge(pts.length - 1, 1)], colors.brass, { width: 3 });
      if (near > 0) { // valve casings, and the tubing of the valves that are not pressed
        for (const v of [1, 2, 3]) if (!pressed.includes(v)) pipe(ALL.pts.filter((p) => p[4] === v), colors.surface, 0.45 * near);
        g.globalAlpha = near;
        for (const v of [1, 2, 3]) {
          const [x, y, a] = pts[at(start[v])], mid = BYPASS[v] / 2, down = pressed.includes(v) ? 0.012 : 0;
          g.save(); g.translate(X(x + Math.cos(a) * mid), Y(y + Math.sin(a) * mid)); g.rotate(a - Math.PI);
          g.fillStyle = colors.surface; g.strokeStyle = colors.brass; g.lineWidth = 1.8;
          g.beginPath(); g.roundRect(-0.0115 * s, -0.108 * s, 0.023 * s, 0.128 * s, 3); g.fill(); g.stroke();
          line(g, [[0, (-0.125 + down) * s], [0, -0.108 * s]], colors.brass, { width: 2, alpha: near });
          g.beginPath(); g.roundRect(-0.008 * s, (-0.131 + down) * s, 0.016 * s, 0.006 * s, 2); g.fillStyle = colors.brass; g.fill();
          g.restore();
        }
        g.globalAlpha = 1;
      }
      const piece = (from, to, part) => pipe(pts.slice(at(from), at(to) + 1), tint(part));
      piece(SLIDE[1], xBell, 'rest');
      piece(...SLIDE, 'slide');
      for (const v of [3, 2, 1]) piece(start[v], start[v] + BYPASS[v] + (pressed.includes(v) ? EXTRA[v] : 0), 'valves');
      body(DIM.xBackbore, SLIDE[0], 'leadpipe');
      body(0, DIM.xBackbore, 'mouthpiece');
      arrows(0, xBell);

      // labels on short leader lines; `more` is a second line of text
      const note = (x, y, dy, str, { align = 'center', more } = {}) => {
        line(g, [[x, y], [x, y + dy]], colors.ink2, { width: 1 });
        const d = Math.sign(dy), rows = more && d < 0 ? [more, str] : [str, more], tx = align === 'left' ? Math.max(8, x - 8) : x;
        rows.filter(Boolean).forEach((q, i) => text(g, q, tx, y + dy + d * (9 + 15 * i), { align, color: q === more ? colors.ink2 : colors.ink, halo: true }));
      };
      const on = (m, side) => { const i = at(m), [x, y, a] = pts[i]; return [X(x), Y(y + side * r[i] * Math.abs(Math.cos(a))) + side * 4]; };
      const cm = (m) => `${num(100 * m)} cm`;
      if (e < 0.02) {
        note(...on(0.01, 1), 18, tr('Mundstück', 'Mouthpiece'));
        note(...on(0.1, -1), small ? -20 : -34, `${tr('Mundrohr', 'Leadpipe')}, ${cm(SLIDE[0] - DIM.xBackbore)}`);
        note(X(0.45), Y(LOWER + DIM.rBore) + 4, 14, tr('Stimmzug', 'Tuning slide'));
        note(...on(length - 0.09, -1), -18, tr('Schallbecher', 'Bell'));
        for (const v of [1, 2, 3]) text(g, String(v), X(ALL.pts[0][0] + 0.47 - (0.145 + { 1: 0.035, 2: 0, 3: -0.035 }[v])), Y(LOWER - 0.131) - 9, { align: 'center', color: colors.ink });
        text(g, tr('Ventile', 'Valves'), X(0.325), Y(LOWER - 0.131) - 25, { align: 'center', color: colors.ink });
      } else if (e > 0.98) {
        note(...on(0.02, 1), 26, tr('Mundstück', 'Mouthpiece'), { align: 'left', more: cm(DIM.xBackbore) });
        note(...on((DIM.xBackbore + SLIDE[0]) / 2, -1), -26, tr('Mundrohr', 'Leadpipe'), { more: cm(SLIDE[0] - DIM.xBackbore) });
        note(...on((SLIDE[0] + SLIDE[1]) / 2, -1), small ? -60 : -26, tr('Stimmzug', 'Tuning slide'), { more: cm(SLIDE[1] - SLIDE[0]) });
        note(...on((start[3] + xBell) / 2, 1), 26, tr('Ventile 3, 2, 1', 'Valves 3, 2, 1'), { more: extra ? `+ ${cm(extra)}` : '' });
        const [bx, by] = on((xBell + length) / 2, 1);
        note(Math.min(bx, w - 46), by, 26, tr('Schallstück', 'Bell section'), { more: cm(length - xBell) });
        text(g, tr(`Gesamtlänge ${num(length, 2)} m`, `Total length ${num(length, 2)} m`), w - 8, h - 14, { align: 'right' });
      }
      const len = 0.1 * s;
      line(g, [[12, h - 14], [12 + len, h - 14]], colors.ink2, { width: 2 });
      text(g, '10 cm', 18 + len, h - 14);
      const list = pressed.join(' + ');
      say(pressed.length
        ? tr(`Ventil <b>${list}</b> gedrückt: Die Luft macht einen Umweg von <b>${num(100 * extra, 1)} cm</b> (grün). Das ganze Rohr ist jetzt <b>${num(length, 2)} m</b> lang.`,
          `Valve <b>${list}</b> pressed: the air takes a detour of <b>${num(100 * extra, 1)} cm</b> (green). The whole tube is now <b>${num(length, 2)} m</b> long.`)
        : tr('Kein Ventil gedrückt: Die Luft läuft durch Mundstück, Mundrohr und Stimmzug, dann gerade durch die Ventile 3, 2 und 1 und weiter ins Schallstück.',
          'No valve pressed: the air runs through mouthpiece, leadpipe and tuning slide, then straight through valves 3, 2 and 1 and on into the bell section.'));
    },
  };
}
