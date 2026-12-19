// All periodic examples use the real, unweighted inner product on [0, 2π].
export const pi = Math.PI;
export const period = 2 * pi;
export const counts = [2, 3, 5, 10, 20];
export const square = (x: number) => x * x;
export function samples(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    return { x, y: square(x) };
  });
}

export const linear = (a: number, b: number) => (x: number) =>
  a * Math.sin(x) + b * Math.cos(x);
export function phase(degrees: number) {
  const phi = (degrees * pi) / 180;
  const dot = degrees === 90 ? 0 : pi * Math.cos(phi);
  const norm = Math.sqrt(pi);
  const cos = Math.min(1, Math.max(-1, dot / (norm * norm)));
  return {
    g: (x: number) => Math.sin(x + phi),
    norm,
    dot,
    angle: (Math.acos(cos) * 180) / pi,
  };
}
export const signal = (x: number) => Math.sin(x) + 0.5 * Math.sin(3 * x);
export const partial = (terms: number) => (x: number) =>
  (terms === 1 ? Math.sin(x) : signal(x)) +
  (terms === 3 ? 0.3 * Math.cos(5 * x) : 0);
export const target = partial(3);

// ∫₀ˣ cos(ωt) dt, including the zero-frequency limit.
function cosineIntegral(w: number, x: number) {
  return w === 0 ? x : Math.sin(w * x) / w;
}
export function projection(k: number) {
  if (!(k > 0 && Number.isFinite(k)))
    throw new RangeError("Expected a positive frequency");
  const probe = (x: number) => Math.sin(k * x);
  const product = (x: number) => signal(x) * probe(x);
  const pair = (n: number, x: number) =>
    (cosineIntegral(n - k, x) - cosineIntegral(n + k, x)) / 2;
  const primitive = (x: number) => pair(1, x) + 0.5 * pair(3, x);
  // f = sin x (2.5 − 2 sin² x). Its only interior zero is π.
  // Split at that zero and every probe zero before adding signed areas.
  const cuts = [0, pi, period];
  for (let j = 1; j < 2 * k; j++) cuts.push((j * pi) / k);
  cuts.sort((a, b) => a - b);
  let positive = 0,
    negative = 0;
  for (let i = 1; i < cuts.length; i++) {
    const area = primitive(cuts[i]) - primitive(cuts[i - 1]);
    if (area > 0) positive += area;
    else negative += area;
  }
  const dot = Number.isInteger(k)
    ? k === 1
      ? pi
      : k === 3
        ? pi / 2
        : 0
    : primitive(period);
  const normSquared = pi - cosineIntegral(2 * k, period) / 2;
  return {
    probe,
    product,
    positive,
    negative,
    dot,
    coefficient: dot / normSquared,
  };
}
