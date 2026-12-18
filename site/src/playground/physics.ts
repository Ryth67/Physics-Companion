export const tau = 2 * Math.PI;
export function oscillator([m, k, A, degrees]: number[], t: number) {
  const omega = Math.sqrt(k / m),
    angle = omega * t + (degrees * Math.PI) / 180;
  const x = A * Math.cos(angle),
    v = -omega * A * Math.sin(angle);
  return {
    x,
    v,
    a: (-k * x) / m,
    omega,
    period: tau / omega,
    kinetic: (m * v * v) / 2,
    potential: (k * x * x) / 2,
  };
}
// Wavelength in nm, separation and screen coordinates in mm, distance in m.
export function spacing([nm, d, L]: number[]) {
  return (nm * L) / d / 1000;
}
export function intensity(y: number, delta: number) {
  return Math.cos((Math.PI * y) / delta) ** 2;
}
export function residueSign(upper: boolean) {
  return upper ? -1 : 1;
}
