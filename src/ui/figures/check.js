// Model against measurement, computed live.
import { instrument, sweep, peaks } from '../../physics/acoustics.js';
import { trumpetBore } from '../../physics/trumpet.js';
import { both, num, signed, onLang } from '../lang.js';

// Chen, Smith & Wolfe 2012, Fig. 4: read off the published graph (about ±5 Hz)
const MEASURED = [81, 227, 340, 459, 569, 683, 789, 896, 1006];

export default function check(root) {
  const pk = peaks(sweep(instrument(trumpetBore(), { T: 25, tol: 0.04 }), 60, 1100, 2));
  const t = document.createElement('table');
  const fill = () => {
    t.innerHTML = `<thead><tr><th>${both('Resonanz', 'Resonance')}</th><th>${both('Gemessen', 'Measured')}</th><th>${both('Modell', 'Model')}</th><th>${both('Unterschied', 'Difference')}</th></tr></thead><tbody>${
      MEASURED.map((m, i) => { const d = (pk[i].f / m - 1) * 100; return `<tr><td>${i + 1}</td><td>${num(m)} Hz</td><td>${num(pk[i].f)} Hz</td><td>${signed(d, 1)} %</td></tr>`; }).join('')}</tbody>`;
  };
  fill(); onLang(fill);
  root.append(t);
  return { draw() {} };
}
