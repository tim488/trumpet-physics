// One note from the first puff to the steady sound. The opening of the lips is given
// (shape from the lip simulation); air flow and pressure are computed together.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, dot, drawTube } from '../plot.js';
import { tr, num } from '../lang.js';
import { play, threshold, modalImpedance, frequencyOf, respond, lipFlow } from '../../physics/lips.js';
import { trumpetBore, DIM } from '../../physics/trumpet.js';
import { trumpet, modes, resonances, fundamental } from '../model.js';

const SHOW = 0.05, RATE = 44100, SLOW = 200;

export default function onset(root, redraw) {
  const c = canvas(root, 390, 'Die ersten 50 Millisekunden eines Tons', 'The first 50 milliseconds of a note');
  // players sound slightly above the resonance, here by 40 cents
  const f0 = fundamental(), f = 2 * f0 * 2 ** (40 / 1200), trip = 1 / f0, rho = trumpet().air.rho, bore = trumpetBore();
  // steady lip motion from the simulation of natural note 2, replayed at the pitch of the note
  const fLip = resonances()[1].f * 0.94, pm = threshold((q) => modalImpedance(modes(), q), fLip, { rho }).pm * 2.6;
  const s = play(modes(), { fLip, pm: (t) => pm * Math.min(1, t / 0.03), seconds: 0.7, rho });
  const T = RATE / frequencyOf(s.p, RATE);
  let a = s.h.length - Math.ceil(3 * T); // start where the lips open
  while (!(s.h[a] <= 0 && s.h[a + 1] > 0) && a < s.h.length - 2 * T) a++;
  const n = Math.round(SHOW * RATE), opening = (i) => { const x = (((i / RATE) * f) % 1) * T, j = Math.floor(x); return s.h[a + j] + (x - j) * (s.h[a + j + 1] - s.h[a + j]); };
  const { p, u } = respond(modes(), (i, P) => lipFlow(opening(i), pm, P, rho), n, RATE);
  const swingAt = (t) => { const i = Math.round(t * RATE), q = p.subarray(Math.max(0, i), Math.min(n, i + Math.round(RATE / f))); return Math.max(...q) - Math.min(...q); };
  const full = swingAt(SHOW - 1 / f - 1e-3), um = Math.max(...u), lo = Math.min(...p), hi = Math.max(...p);
  const STEPS = [0.0008, trip / 2, trip, 0.014, 0.042];
  let step = 1, clock = 0, last = null, running = false;
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, STEPS.map((_, i) => [i + 1, String(i + 1)]), 1, (v) => { step = v; clock = STEPS[v - 1]; running = false; redraw(); }, 'Schritt', 'Step');
  button(bar, 'Ablaufen lassen', 'Play', () => { clock = 0; running = true; last = null; }, 'primary');
  clock = STEPS[0];
  const TEXTS = () => [
    tr('<b>1. Der erste Stoß.</b> Die Lippen öffnen sich, ein Luftstoß tritt ins Mundstück. Der Druck dort steigt.', '<b>1. The first puff.</b> The lips open and a puff enters the mouthpiece. The pressure there rises.'),
    tr(`<b>2. Am Schallbecher.</b> Nach gut ${num(1000 * trip / 2)} Tausendstelsekunden ist die Front angekommen. Der Becher wirft tiefe Teiltöne fast ganz zurück und lässt hohe hinaus.`, `<b>2. At the bell.</b> After just over ${num(1000 * trip / 2)} thousandths of a second the front has arrived. The bell throws low partials back almost completely and lets high ones out.`),
    tr('<b>3. Das erste Echo.</b> Erst jetzt spüren die Lippen, wie lang das Rohr ist. Bis hierher mussten sie die Tonhöhe allein treffen.', '<b>3. The first echo.</b> Only now do the lips feel how long the tube is. Until now they had to find the pitch on their own.'),
    tr(`<b>4. Aufschaukeln.</b> Jeder neue Stoß trifft auf passende Echos. Nach gut drei Schwingungen schwankt der Druck schon zu ${num((100 * swingAt(STEPS[3])) / full)} % so stark wie am Ende.`, `<b>4. Build-up.</b> Each new puff meets matching echoes. After just over three vibrations the pressure already swings ${num((100 * swingAt(STEPS[3])) / full)}% as strongly as at the end.`),
    tr('<b>5. Der Ton steht.</b> Jede Schwingung führt so viel Energie zu, wie an der Rohrwand und durch den Becher verloren geht. Was der Becher hinauslässt, hören wir.', '<b>5. The note is steady.</b> Each vibration supplies as much energy as is lost at the tube wall and through the bell. What the bell lets out is what we hear.'),
  ];
  return {
    busy: () => running,
    draw(_, dt = 0) {
      if (running) {
        clock += dt / SLOW;
        step = STEPS.filter((q) => q <= clock).length || 1;
        sel.set(step);
        if (clock >= SHOW) { clock = STEPS[4]; running = false; }
      }
      const { g, w } = prepare(c), x0 = 44, W = w - 58, sc = W / DIM.length;
      const ex = Math.max(1, Math.min(2.2, 40 / (DIM.rBell * sc)));
      const k = (clock / trip) % 1, pos = (k < 0.5 ? 2 * k : 2 - 2 * k) * DIM.length, trips = Math.floor(clock / trip);
      const tube = drawTube(g, { x: x0, y: 62, w: W, h: 2 }, bore, { exaggerate: ex }), fx = tube.X(pos);
      if (trips < 3) {
        line(g, [[fx, 24], [fx, 102]], colors.s2, { width: 2.5, alpha: 1 - 0.3 * trips });
        text(g, k < 0.5 ? tr('Front läuft hin →', 'front going out →') : tr('← Echo läuft zurück', '← echo coming back'), Math.max(x0 + 60, Math.min(x0 + W - 60, fx)), 14, { align: 'center', color: colors.ink, halo: true });
      } else text(g, tr('Echos und neue Stöße bilden eine stehende Welle', 'echoes and new puffs form a standing wave'), x0 + W / 2, 14, { align: 'center', color: colors.ink });
      const X = (q) => x0 + (q / SHOW) * W, now = Math.min(n - 1, Math.round(clock * RATE));
      const row = (d, y, h, l, m, col, label) => {
        const Y = (v) => y + h - ((v - l) / (m - l)) * h;
        text(g, label, 10, y - 14, { color: colors.ink });
        line(g, [[x0, Y(0)], [x0 + W, Y(0)]], colors.grid, { width: 1 });
        text(g, '0', x0 - 7, Y(0), { align: 'right' });
        const pts = Array.from(d, (v, i) => [X(i / RATE), Y(v)]);
        line(g, pts, col, { width: 1, alpha: 0.35 }); line(g, pts.slice(0, now + 1), col, { width: 2 });
      };
      row(u, 156, 46, 0, um, colors.s2, tr('Luftstöße der Lippen', 'Puffs from the lips'));
      row(p, 244, 84, lo, hi, colors.s1, tr('Druck im Mundstück', 'Pressure in the mouthpiece'));
      line(g, [[X(clock), 146], [X(clock), 336]], colors.ink, { width: 1 });
      STEPS.forEach((q, i) => { dot(g, X(q), 352, i + 1 === step ? colors.s2 : colors.ink2, 5); text(g, String(i + 1), X(q), 368, { align: 'center', color: colors.ink, bold: i + 1 === step }); });
      text(g, `${num(SHOW * 1000)} ms`, x0 + W, 384, { align: 'right' });
      say(TEXTS()[step - 1]);
    },
  };
}
