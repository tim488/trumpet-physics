// Properties of dry air. Fits from Chaigne & Kergomard, "Acoustics of Musical
// Instruments" (2016), the same ones OpenWind uses. T in °C, SI units throughout.
export const GAMMA = 1.402;
export const P_ATM = 101325;

export function air(T = 25) {
  const K = T + 273.15;
  const c = 331.45 * Math.sqrt(K / 273.15);
  const rho = 1.2929 * (273.15 / K);
  const mu = 1.708e-5 * (1 + 0.0029 * T); // viscosity
  const kappa = 0.0241 * (1 + 0.0033 * T); // thermal conductivity (W/m/K)
  const Cp = 1004.16; // J/kg/K
  return { T, c, rho, mu, kappa, Cp, gamma: GAMMA };
}
