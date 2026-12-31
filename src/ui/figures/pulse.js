// One pressure pulse runs through a tube and is reflected at its end.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, pressureColor } from '../plot.js';
import { tr } from '../lang.js';

export default function pulse(root, redraw) {
  const c = canvas(root, 210, 'Druckpuls läuft durch ein Rohr und wird am Ende reflektiert', 'Pressure pulse travelling through a tube and reflected at its end');
  let end = -1, s = 0, running = true;
  const bar = controls(root), say = readout(root);
  choice(bar, [[-1, 'offen', 'open'], [1, 'geschlossen', 'closed']], end, (v) => { end = v; s = 0; running = true; redraw(); }, 'Rechtes Ende', 'Right end');
  button(bar, 'Neuer Puls', 'New pulse', () => { s = 0; running = true; });
  const G = (x) => Math.exp(-((x / 0.055) ** 2));
  const p = (x) => { // image sources; the left end (lips) reflects without inversion
    let v = 0, R = 1;
    for (let k = 0; k < 4; k++, R *= end * 0.93) v += R * (G(x - s + 2 * k + 0.12) + end * 0.93 * G(2 - x - s + 2 * k + 0.12));
    return v;
  };
  return {
    busy: () => running,
    draw(_, dt = 0) {
      if (running) { s += dt * 0.42; if (s > 4.3) running = false; }
      const { g, w } = prepare(c), x0 = 14, W = w - 70, mid = 80, y = 158, r = 13;
      line(g, [[x0, mid], [x0 + W, mid]], colors.grid, { width: 1 });
      const pts = [];
      for (let i = 0; i <= W; i++) {
        const v = p(i / W);
        pts.push([x0 + i, mid - v * 56]);
        g.fillStyle = pressureColor(v); g.fillRect(x0 + i, y - r, 1.5, 2 * r);
      }
      line(g, pts, colors.s1);
      line(g, [[x0 + W, y - r], [x0, y - r], [x0, y + r], [x0 + W, y + r]], colors.brass, { width: 2.5 });
      if (end > 0) line(g, [[x0 + W, y - r], [x0 + W, y + r]], colors.brass, { width: 4 });
      text(g, tr('Überdruck', 'above ambient'), x0, 14); text(g, tr('Unterdruck', 'below ambient'), x0, 134 - 2);
      text(g, tr('Lippen', 'lips'), x0, y + r + 16);
      text(g, end < 0 ? tr('offen', 'open') : tr('zu', 'closed'), x0 + W, y + r + 16, { align: 'right' });
      say(end < 0
        ? tr('Am offenen Ende kehrt der Puls sein Vorzeichen um: Aus Überdruck wird Unterdruck.', 'At the open end the pulse changes sign: high pressure comes back as low pressure.')
        : tr('Am geschlossenen Ende kommt der Puls mit gleichem Vorzeichen zurück.', 'At the closed end the pulse comes back with the same sign.'));
    },
  };
}
