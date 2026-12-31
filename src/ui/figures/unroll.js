// The trumpet to scale, folded and unrolled, with the way the air takes. The tube keeps
// its true length and width; only its curvature is taken away.
import { canvas, controls, button, readout, colors } from '../figure.js';
import { prepare, text, line } from '../plot.js';
import { tr, num } from '../lang.js';
import { trumpetBore, DIM } from '../../physics/trumpet.js';
import { radiusAt } from '../../physics/bore.js';
import { trumpetPath, EXTRA, BYPASS, LOWER } from '../trumpet-path.js';

const ALL = trumpetPath([1, 2, 3]);

export default function unroll(root, redraw) {
  const c = canvas(root, 350, 'Trompete im richtigen Maßstab mit dem Weg der Luft, gefaltet und abgewickelt', 'Trumpet to scale with the path of the air, folded and unrolled');
  let t = 0, goal = 0, pressed = [], extra = 0, bore = trumpetBore();
  const bar = controls(root), say = readout(root);
  button(bar, 'Abwickeln', 'Unroll', () => { goal = 1; }, 'primary');
  button(bar, 'Zusammenfalten', 'Fold up', () => { goal = 0; });
  const keys = [1, 2, 3].map((v) => button(bar, `Ventil ${v}`, `Valve ${v}`, () => {
    pressed = pressed.includes(v) ? pressed.filter((q) => q !== v) : [...pressed, v].sort();
    extra = pressed.reduce((s, q) => s + EXTRA[q], 0); bore = trumpetBore(extra); redraw();
  }, 'valve'));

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
        const [x, y, a] = pts[i], q = Math.max(r[i], 1.1 / s) * side;
        return [X(x - Math.sin(a) * q), Y(y + Math.cos(a) * q)];
      };
      // a piece of changing width, tinted
      const body = (from, to, tint) => {
        const a = at(from), b = at(to), sides = [-1, 1].map((q) => pts.slice(a, b + 1).map((_, i) => edge(a + i, q)));
        g.beginPath(); [...sides[0], ...[...sides[1]].reverse()].forEach((p) => g.lineTo(...p)); g.closePath();
        g.fillStyle = colors.surface; g.fill();
        g.globalAlpha = small ? 0.75 : 0.45; g.fillStyle = tint; g.fill(); g.globalAlpha = 1;
        for (const q of sides) line(g, q, colors.brass, { width: 1.8 });
      };
      // a piece of constant width, drawn as a thick line so that tight corners stay clean
      const pipe = (list, fill, alpha = 1) => {
        const p = list.map(([x, y]) => [X(x), Y(y)]), wide = Math.max(2.2, 2 * DIM.rBore * s);
        g.save(); g.globalAlpha = alpha; g.lineCap = 'butt';
        for (const [col, lw] of [[colors.brass, wide + 1.8], [fill, Math.max(1, wide - 1.8)]]) {
          g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.stroke();
        }
        g.restore();
      };

      // arrows along the way of the air
      const gap = small ? 0.06 : 0.045;
      const arrows = (from, to) => {
        for (let m = (time * 0.12) % gap; m < to; m += gap) {
          if (m < from) continue;
          const i = at(m), [x, y, a] = pts[i], q = Math.min(4, Math.max(1.8, r[i] * s * 0.6)), px = X(x), py = Y(y);
          const tip = (d) => [px - q * Math.cos(a) + d * q * Math.sin(a), py - q * Math.sin(a) - d * q * Math.cos(a)];
          line(g, [tip(1), [px + q * 0.5 * Math.cos(a), py + q * 0.5 * Math.sin(a)], tip(-1)], colors.ink, { width: 1.6 });
        }
      };

      const xBell = DIM.xBell + extra;
      body(xBell, length, colors.s3);
      arrows(xBell, length); // before the valves, which stand in front
      line(g, [edge(pts.length - 1, -1), edge(pts.length - 1, 1)], colors.brass, { width: 3 });
      if (near > 0) { // valve casings, and the tubing of the valves that are not pressed
        for (const v of [1, 2, 3]) if (!pressed.includes(v)) pipe(ALL.pts.filter((p) => p[4] === v), colors.surface, 0.4 * near);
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
      pipe(pts.slice(at(DIM.xLeadEnd), at(xBell) + 1), colors['brass-fill']);
      for (const v of pressed) { const i = at(start[v]); pipe(pts.slice(i, at(start[v] + EXTRA[v] + BYPASS[v]) + 1), colors.s2); }
      body(DIM.xBackbore, DIM.xLeadEnd, colors.s1);
      body(0, DIM.xBackbore, colors.ink2);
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
        note(...on(0.1, -1), small ? -20 : -34, `${tr('Mundrohr', 'Leadpipe')}, ${cm(DIM.xLeadEnd - DIM.xBackbore)}`);
        note(X(0.45), Y(LOWER + DIM.rBore) + 4, 14, tr('Stimmzug', 'Tuning slide'));
        note(...on(length - 0.09, -1), -18, tr('Schallbecher', 'Bell'));
        for (const v of [1, 2, 3]) text(g, String(v), X(ALL.pts[0][0] + 0.47 - (0.145 + { 1: 0.035, 2: 0, 3: -0.035 }[v])), Y(LOWER - 0.131) - 9, { align: 'center', color: colors.ink });
        text(g, tr('Ventile', 'Valves'), X(0.325), Y(LOWER - 0.131) - 25, { align: 'center', color: colors.ink });
      } else if (e > 0.98) {
        note(...on(0.02, 1), 26, tr('Mundstück', 'Mouthpiece'), { align: 'left', more: cm(DIM.xBackbore) });
        note(...on((DIM.xBackbore + DIM.xLeadEnd) / 2, -1), -26, tr('Mundrohr', 'Leadpipe'), { more: cm(DIM.xLeadEnd - DIM.xBackbore) });
        note(...on(start[2] + 0.01, -1), -26, tr('Ventile 3, 2, 1', 'Valves 3, 2, 1'));
        note(...on((DIM.xLeadEnd + xBell) / 2, 1), 26, tr('zylindrisches Rohr', 'cylindrical tube'), { more: cm(xBell - DIM.xLeadEnd) });
        const [bx, by] = on((xBell + length) / 2, 1);
        note(Math.min(bx, w - 46), by, 26, tr('Schallstück', 'Bell section'), { more: cm(length - xBell) });
        text(g, tr(`Gesamtlänge ${num(length, 2)} m`, `Total length ${num(length, 2)} m`), w - 8, h - 14, { align: 'right' });
      }
      const len = 0.1 * s;
      line(g, [[12, h - 14], [12 + len, h - 14]], colors.ink2, { width: 2 });
      text(g, '10 cm', 18 + len, h - 14);
      const list = pressed.join(' + ');
      say(pressed.length
        ? tr(`Ventil <b>${list}</b> gedrückt: Die Luft macht einen Umweg von <b>${num(100 * extra, 1)} cm</b> (orange). Das ganze Rohr ist jetzt <b>${num(length, 2)} m</b> lang.`,
          `Valve <b>${list}</b> pressed: the air takes a detour of <b>${num(100 * extra, 1)} cm</b> (orange). The whole tube is now <b>${num(length, 2)} m</b> long.`)
        : tr('Kein Ventil gedrückt: Die Luft läuft durch Mundstück, Mundrohr und Stimmzug, dann gerade durch die Ventile 3, 2 und 1 und weiter ins Schallstück.',
          'No valve pressed: the air runs through mouthpiece, leadpipe and tuning slide, then straight through valves 3, 2 and 1 and on into the bell section.'));
    },
  };
}
