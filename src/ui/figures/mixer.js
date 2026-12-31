// Mix a sound from partials and see and hear the result.
import { canvas, controls, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, pointer } from '../plot.js';
import { tr, num } from '../lang.js';
import { fundamental, plainTone, loudTone } from '../model.js';
import { tone } from '../audio.js';

const N = 16;

export default function mixer(root, redraw) {
  const c = canvas(root, 360, 'Schwingungsform und Stärke der Teiltöne', 'Waveform and strength of the partials');
  const f = 2 * fundamental(), norm = (a) => { const s = a.slice(0, N), m = Math.max(...s); return s.map((v) => v / m); };
  const quiet = norm(plainTone(f)), loud = norm(loudTone(f));
  const PRESETS = { one: [1, ...Array(N - 1).fill(0)], quiet, loud, none: loud.map((v, i) => (i ? v : 0)) };
  let a = PRESETS.one.slice(), A;
  const bar = controls(root), say = readout(root);
  const sel = choice(bar, [['one', 'Nur Grundton', 'Fundamental only'], ['quiet', 'Trompete, leise', 'Trumpet, soft'], ['loud', 'Trompete, laut', 'Trumpet, loud'], ['none', 'Laut, ohne Grundton', 'Loud, no fundamental']], 'one', (v) => { a = PRESETS[v].slice(); redraw(); play(); }, 'Mischung', 'Mixture');
  const play = () => { if (a.some((v) => v > 0)) tone(f, a); };
  button(bar, 'Anhören', 'Listen', play, 'primary');
  pointer(c, (x, y, down) => {
    c.style.cursor = y > 195 ? 'pointer' : 'default';
    if (!down || !A || y < 195) return;
    const i = Math.round(A.inv(x)) - 1;
    if (i < 0 || i >= N) return;
    const v = (A.Y(0) - y) / (A.Y(0) - A.Y(1));
    a[i] = v < 0.04 ? 0 : Math.min(1, v); sel.set(''); redraw();
  });
  return {
    draw() {
      const { g, w } = prepare(c), x0 = 40, W = w - 54, mid = 92, P = 2.5;
      text(g, tr('Druck im Verlauf der Zeit', 'Pressure over time'), 6, 14);
      line(g, [[x0, mid], [x0 + W, mid]], colors.grid, { width: 1 });
      const y = Array.from({ length: W + 1 }, (_, i) => a.reduce((s, v, k) => s + v * Math.sin(2 * Math.PI * (k + 1) * (i / W) * P), 0));
      const m = Math.max(...y.map(Math.abs), 1e-6);
      line(g, y.map((v, i) => [x0 + i, mid - (v / m) * 54]), colors.s1, { width: 2.5 });
      const px = W / P; // one period
      line(g, [[x0, 160], [x0 + px, 160]], colors.ink2, { width: 1 });
      for (const q of [x0, x0 + px]) line(g, [[q, 156], [q, 164]], colors.ink2, { width: 1 });
      text(g, tr(`eine Periode: 1/${num(f)} s`, `one period: 1/${num(f)} s`), x0 + px / 2, 174, { align: 'center' });
      A = axes(g, { x: x0, y: 218, w: W, h: 100 }, { x: [0.4, N + 0.6], y: [0, 1.05], xt: Array.from({ length: N }, (_, i) => i + 1), xl: tr('Teilton', 'Partial'), yl: tr('Stärke (antippen zum Ändern)', 'Strength (tap to change)') });
      const bw = Math.min(24, (W / N) * 0.62);
      a.forEach((v, i) => {
        g.fillStyle = colors.grid; g.fillRect(A.X(i + 1) - bw / 2, A.Y(1), bw, A.Y(0) - A.Y(1));
        const h = A.Y(0) - A.Y(v);
        if (h > 0.5) { g.fillStyle = colors.s1; g.beginPath(); g.roundRect(A.X(i + 1) - bw / 2, A.Y(v), bw, h, [Math.min(4, h), Math.min(4, h), 0, 0]); g.fill(); }
      });
      const top = a.reduce((b, v, i) => (v > a[b] ? i : b), 0) + 1;
      say(a.every((v) => v === 0) ? tr('Stille.', 'Silence.') : tr(
        `Das Muster wiederholt sich ${num(f)}-mal pro Sekunde, das bestimmt die Tonhöhe. Am stärksten ist Teilton <b>${top}</b> mit ${num(top * f)} Hz.`,
        `The pattern repeats ${num(f)} times per second, which sets the pitch. The strongest partial is number <b>${top}</b> at ${num(top * f)} Hz.`));
    },
  };
}
