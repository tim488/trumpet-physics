// Two languages. Static text sits in index.html as neighbouring lang="de" / lang="en"
// elements; CSS hides one of them. Scripts use tr(de, en) and redraw on change.
const listeners = new Set();
const read = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
export let lang = 'de';

export function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('lang', l); } catch { /* private mode */ }
  document.title = tr('Wie eine Trompete funktioniert', 'How a trumpet works');
  for (const b of document.querySelectorAll('[data-set-lang]')) {
    b.setAttribute('aria-pressed', String(b.dataset.setLang === l));
  }
  listeners.forEach((f) => f());
}
export const tr = (de, en) => (lang === 'de' ? de : en);
export const onLang = (f) => listeners.add(f);
export const initialLang = () =>
  new URLSearchParams(location.search).get('lang') ?? read() ?? (navigator.language.startsWith('de') ? 'de' : 'en');

// number with the right decimal sign
export const num = (x, digits = 0) =>
  x.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−');
// the same with an explicit sign; zero stays plain
export const signed = (x, digits = 0) => {
  const s = num(Math.abs(x), digits);
  return /[1-9]/.test(s) ? (x < 0 ? '−' : '+') + s : s;
};
export const both = (de, en) => `<span lang="de">${de}</span><span lang="en">${en}</span>`;
