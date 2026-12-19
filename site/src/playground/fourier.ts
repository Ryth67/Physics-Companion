// Real functions on [-π,π] with inner product ∫uv / π.
export const pi = Math.PI;
export const f = (x: number) => (2 / pi) * Math.asin(Math.sin(x));
export const g = Math.cos;
export const energy = 2 / 3;
export const coordinates = (n: number) =>
  Array.from({ length: n }, (_, j) => {
    const x = -pi + (2 * pi * j) / n;
    return { x, y: f(x) };
  });
export const mix = (a: number, b: number) => (x: number) => a * f(x) + b * g(x);
export function geometry(r: number) {
  const u = Math.sqrt(energy),
    v = Math.hypot(r * u, 1),
    dot = r * energy;
  return { u, v, dot, angle: (Math.atan2(1, r * u) * 180) / pi };
}
// For any positive real frequency. Integer samples reduce to sine-series coefficients.
export function integral(w: number) {
  if (w === 0) return 0;
  if (Number.isInteger(w))
    return w % 2 === 0 ? 0 : (8 * Math.sin((w * pi) / 2)) / (pi * w) ** 2;
  return (4 * (2 * Math.sin((pi * w) / 2) - Math.sin(pi * w))) / (pi * w) ** 2;
}
export function projection(w: number) {
  const dot = integral(w),
    square = 1 - Math.sin(2 * pi * w) / (2 * pi * w);
  // Piecewise antiderivative on [0,π], using evenness of the product.
  const cuts = [0, pi / 2, pi];
  for (let n = 1; n < w; n++) cuts.push((n * pi) / w);
  cuts.sort((a, b) => a - b);
  let positive = 0,
    negative = 0;
  for (let j = 1; j < cuts.length; j++) {
    const left = cuts[j - 1],
      right = cuts[j];
    const slope = right <= pi / 2 ? 2 / pi : -2 / pi;
    const primitive = (x: number) =>
      (-f(x) * Math.cos(w * x)) / w + (slope * Math.sin(w * x)) / w ** 2;
    const area = (2 * (primitive(right) - primitive(left))) / pi;
    if (area > 0) positive += area;
    else negative += area;
  }
  return { dot, positive, negative, square, coefficient: dot / square };
}
export const spectrum = Array.from({ length: 15 }, (_, i) => integral(i + 1));
export function series(n: number) {
  const terms = spectrum.slice(0, n);
  const value = (x: number) =>
    terms.reduce((sum, c, i) => sum + c * Math.sin((i + 1) * x), 0);
  const error = Math.sqrt(
    Math.max(0, 1 - terms.reduce((sum, c) => sum + c * c, 0) / energy),
  );
  return { value, error };
}
