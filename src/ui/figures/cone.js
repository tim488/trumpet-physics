// From cylinder to cone: how the series of resonances changes.
import { canvas, controls, choice, slider, readout, colors } from '../figure.js';
import { prepare, text, line, dot } from '../plot.js';
import { tr, num } from '../lang.js';
import { coneMode } from '../../physics/family.js';

export default function coneFigure(root, redraw) {
  const c = canvas(root, 300, 'Übergang vom Zylinder zum Kegel und die zugehörigen Resonanzen', 'Transition from cylinder to cone with its resonances');
  let ratio = 1;
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, [[1, 'Zylinder', 'Cylinder'], [0.3, 'Dazwischen', 'In between'], [0.02, 'Kegel', 'Cone']], 1, (v) => { ratio = v; sl.set(100 * v); redraw(); }, 'Form', 'Shape');
  const sl = slider(bar, { de: 'Enges Ende im Vergleich zum weiten', en: 'Narrow end compared with the wide one', min: 2, max: 100, step: 1, value: 100, format: (v) => `${num(v)} %` }, (v) => { ratio = v / 100; sel.set(ratio); redraw(); });
  return {
    draw() {
      const { g, w } = prepare(c), x0 = 24, W = w - 48, cy = 62, R = 36, r = Math.max(1, R * ratio);
      g.beginPath(); g.moveTo(x0, cy - r); g.lineTo(x0 + W, cy - R); g.lineTo(x0 + W, cy + R); g.lineTo(x0, cy + r); g.closePath(); g.fillStyle = colors['brass-fill']; g.fill();
      for (const k of [-1, 1]) line(g, [[x0, cy + k * r], [x0 + W, cy + k * R]], colors.brass, { width: 2 });
      line(g, [[x0, cy - r], [x0, cy + r]], colors.brass, { width: 5 });
      text(g, tr('geschlossen (Lippen)', 'closed (lips)'), x0, 116); text(g, tr('offen', 'open'), x0 + W, 116, { align: 'right' });
      const X = (v) => x0 + (v / 6.3) * W, y1 = 186, y2 = 236;
      text(g, tr('Resonanzen dieses Rohrs', 'Resonances of this tube'), x0, y1 - 28, { color: colors.ink });
      for (let v = 1; v <= 6; v++) { line(g, [[X(v), y1 - 12], [X(v), y2 + 12]], colors.grid, { width: 1 }); text(g, String(v), X(v), y2 + 26, { align: 'center' }); }
      line(g, [[X(0), y1], [X(6.2), y1]], colors.ink2, { width: 1, alpha: 0.5 }); line(g, [[X(0), y2], [X(6.2), y2]], colors.ink2, { width: 1, alpha: 0.5 });
      const f = [1, 2, 3, 4, 5, 6].map((n) => coneMode(n, ratio));
      for (const v of f) dot(g, X(v), y1, colors.s2, 6);
      for (let v = 1; v <= 6; v++) dot(g, X(v), y2, colors.s1, 5);
      text(g, tr('Zum Vergleich: eine Saite', 'For comparison: a string'), x0, y2 - 20, { color: colors.ink, halo: true });
      text(g, tr('1 = Schallgeschwindigkeit geteilt durch die doppelte Länge', '1 = speed of sound divided by twice the length'), x0, 290);
      say(tr(
        `Die ersten vier Resonanzen liegen bei <b>${f.slice(0, 4).map((v) => num(v, 2)).join(' – ')}</b>. ${ratio === 1 ? 'Sie verhalten sich wie 1 : 3 : 5 : 7.' : ratio < 0.05 ? 'Sie verhalten sich fast genau wie 1 : 2 : 3 : 4.' : 'Die tiefste ist am weitesten gewandert.'}`,
        `The first four resonances lie at <b>${f.slice(0, 4).map((v) => num(v, 2)).join(' – ')}</b>. ${ratio === 1 ? 'Their ratio is 1 : 3 : 5 : 7.' : ratio < 0.05 ? 'Their ratio is almost exactly 1 : 2 : 3 : 4.' : 'The lowest one has moved the furthest.'}`));
    },
  };
}
