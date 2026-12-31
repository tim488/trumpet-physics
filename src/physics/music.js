// Note names. The trumpet is written a whole tone higher than it sounds.
const NAMES = {
  en: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
  de: ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'],
};
export const midiToHz = (m, a4 = 440) => a4 * 2 ** ((m - 69) / 12);
export const hzToMidi = (f, a4 = 440) => 69 + 12 * Math.log2(f / a4);

export function noteName(midi, lang = 'en') {
  const m = Math.round(midi), name = NAMES[lang][((m % 12) + 12) % 12], oct = Math.floor(m / 12) - 1;
  if (lang === 'en') return name + oct;
  // German octaves: C D E small letters with primes from c' = C4
  if (oct >= 3) return name.toLowerCase() + '′'.repeat(oct - 3);
  return oct === 2 ? name : name + '₁';
}

// Standard fingerings: written note (MIDI) -> [partial, valves].
export const FINGERINGS = (() => {
  const combos = { 0: '', 1: '2', 2: '1', 3: '12', 4: '23', 5: '13', 6: '123' };
  const top = [[2, 60, 6], [3, 67, 6], [4, 72, 4], [5, 76, 3], [6, 79, 2], [8, 84, 4]];
  const out = [];
  for (const [n, open, down] of top) {
    for (let s = down; s >= 0; s--) out.push({ midi: open - s, n, semitones: s, valves: combos[s] });
  }
  return out;
})();
