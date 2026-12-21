export const materials = {
  C: [6, 12.011, 1.7],
  Al: [13, 26.982, 2.699],
  Si: [14, 28.085, 2.33],
  Ti: [22, 47.867, 4.54],
  Fe: [26, 55.845, 7.874],
  Cu: [29, 63.546, 8.96],
  Ag: [47, 107.868, 10.5],
  Au: [79, 196.967, 19.32],
  Pb: [82, 207.2, 11.35],
};
export type El = keyof typeof materials;
export const elements = Object.keys(materials) as El[],
  D = Math.PI / 180,
  He = 4.002602;
export const density = (el: El) =>
  (materials[el][2] * 602.214076) / materials[el][1]; // nm^-3
export function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let n = Math.imul(a ^ (a >>> 15), a | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
export function collision(el: El, E: number, proton = false, fixed = false) {
  const [Z, M] = materials[el],
    m = proton ? 1.007276 : He,
    k = 1.43996455 * Z * (proton ? 1 : 2),
    ratio = fixed ? 0 : m / M,
    f = 1 / (1 + ratio),
    ec = E * f,
    a = k / (2 * ec),
    mu = m * f * 931.494,
    v = Math.sqrt((2 * ec) / mu);
  const cm = (b: number) => 2 * Math.atan2(a, b);
  const lab = (x: number) => Math.atan2(Math.sin(x), Math.cos(x) + ratio);
  const inverse = (t: number) => t + Math.asin(ratio * Math.sin(t));
  const impact = (t: number) => a / Math.tan(inverse(t) / 2);
  const sigma = (t: number) => {
    const x = inverse(t),
      u = 1 + ratio ** 2 + 2 * ratio * Math.cos(x);
    return (
      (((a / 2) ** 2 / Math.sin(x / 2) ** 4) * u ** 1.5) /
      (1 + ratio * Math.cos(x))
    );
  };
  return {
    m,
    M,
    k,
    f,
    ratio,
    ec,
    a,
    mu,
    v,
    cm,
    lab,
    inverse,
    impact,
    sigma,
    min: (b: number) => a + Math.hypot(a, b),
  };
}
export type Pair = ReturnType<typeof collision>;
export function orbit(p: Pair, b: number, cm = false, numeric = false) {
  const { a, v, f, mu, k } = p,
    q = Math.hypot(a, b),
    hMax = Math.acosh(1 + 480 / q);
  const time = (h: number) => (q * Math.sinh(h) + a * h) / v;
  const T = time(hMax);
  function exact(h: number) {
    const c = Math.cosh(h),
      s = Math.sinh(h),
      r = a + q * c;
    return [
      (-a * (q + a * c) + b * b * s) / q,
      (b * (q + a * c) + a * b * s) / q,
      (((-a * a * s + b * b * c) / q) * v) / r,
      (((b * a * s + a * b * c) / q) * v) / r,
    ];
  }
  const initial = exact(-hMax);
  let [x, y, u, w] = initial,
    t = -T;
  return Array.from({ length: 401 }, (_, i) => {
    const goal = (T * (i - 200)) / 200;
    if (numeric) {
      while (t < goal) {
        const r = Math.hypot(x, y),
          dt = Math.min(goal - t, (0.002 * r) / v),
          g = (dt * k) / (2 * mu * r ** 3);
        u += x * g;
        w += y * g;
        x += u * dt;
        y += w * dt;
        const j = (dt * k) / (2 * mu * Math.hypot(x, y) ** 3);
        u += x * j;
        w += y * j;
        t += dt;
      }
    } else {
      let h = Math.asinh((goal * v) / q);
      for (let j = 0; j < 8; j++)
        h -= ((time(h) - goal) * v) / (q * Math.cosh(h) + a);
      [x, y, u, w] = exact(h);
    }
    const drift = cm ? 0 : (1 - f) * v,
      X = cm ? 0 : (1 - f) * initial[0] + drift * (goal + T),
      Y = cm ? 0 : (1 - f) * initial[1];
    const r = Math.hypot(x, y),
      vx = f * u + drift,
      vy = f * w,
      wx = vx - u,
      wy = vy - w;
    const K = 0.5 * p.m * 931.494 * (vx * vx + vy * vy),
      U = k / r,
      R = p.ratio ? 0.5 * p.M * 931.494 * (wx * wx + wy * wy) : 0;
    return {
      time: goal * 3.33564095,
      x: X + f * x,
      y: Y + f * y,
      tx: X + (f - 1) * x,
      ty: Y + (f - 1) * y,
      vx,
      vy,
      wx,
      wy,
      r,
      K,
      U,
      R,
      total: K + U + R,
      L: mu * (x * w - y * u),
      force: k / r ** 2,
    };
  });
}
export type Path = ReturnType<typeof orbit>;
export function factor(M: number, t: number) {
  if (M <= He) throw RangeError("此模型限重靶");
  return (
    ((Math.sqrt(M * M - He * He * Math.sin(t) ** 2) + He * Math.cos(t)) /
      (M + He)) **
    2
  );
}
export function foil(
  el: El,
  E: number,
  width: number,
  N: number,
  seed: number,
  det: number,
  focus = true, limit = 32,
) {
  const p = collision(el, E),
    area = 1e12 / (density(el) * width),
    B = Math.sqrt(area / Math.PI),
    cut = Math.min(B, 12 * p.a),
    rand = rng(seed);
  const bins = Array.from({ length: 90 }, (_, i) => {
    const lo = i * 2 * D,
      hi = lo + 2 * D,
      omega = 2 * Math.PI * (Math.cos(lo) - Math.cos(hi)),
      s =
        Math.PI *
        (Math.min(B, p.impact(lo)) ** 2 - Math.min(B, p.impact(hi)) ** 2);
    return {
      angle: i * 2 + 1,
      count: 0,
      thomson: 0,
      sum2: 0,
      expected: (N * s) / area,
      omega,
      cross: s / omega,
    };
  });
  const hits: number[][] = [],
    tracks: number[][] = [];
  let detected = 0,
    back = 0,
    raw = 0;
  for (let i = 0; i < N; i++) {
    const b = (focus && rand() < 0.5 ? cut : B) * Math.sqrt(rand()),
      phi = rand() * 2 * Math.PI;
    const weight = focus ? 2 / (1 + (b <= cut ? (B / cut) ** 2 : 0)) : 1;
    const t = p.lab(p.cm(b)),
      u = Math.min(1, b / 1e5);
    const tt = p.lab(
      2 * Math.atan((p.a * (1 - (1 - u * u) ** 1.5)) / Math.max(b, 1e-12)),
    );
    const bin = bins[Math.min(89, Math.floor(t / D / 2))];
    bin.count += weight;
    bin.sum2 += weight ** 2;
    bins[Math.floor(tt / D / 2)].thomson += weight;
    if (i < limit) tracks.push([b, phi, t, tt]);
    if (t >= Math.PI / 2) back += weight;
    const z = Math.sin(t) * Math.sin(phi),
      y = Math.sin(t) * Math.cos(phi),
      x = Math.cos(t);
    if (x * Math.cos(det) + y * Math.sin(det) >= Math.cos(6 * D)) {
      detected += weight;
      raw++;
      if (hits.length < 600)
        hits.push([
          (-x * Math.sin(det) + y * Math.cos(det)) / Math.sin(6 * D),
          z / Math.sin(6 * D),
          weight,
        ]);
    }
  }
  return { bins, hits, tracks, detected, raw, back, N, area, B };
}
export type Layer = { el: El; nm: number };
export type Config = {
  energy: number;
  angle: number;
  tilt: number;
  res: number;
  sr: number;
  dose: number;
};
export const base: Config = {
  energy: 2,
  angle: 170,
  tilt: 0,
  res: 15,
  sr: 3,
  dose: 1e11,
};
export const stop = (el: El) =>
  0.22 * ((density(el) * materials[el][0]) / 700) ** 0.55;
export const loss = (el: El, E: number, x: number) =>
  Math.max(0, Math.sqrt(E) - (stop(el) * x) / (2 * Math.sqrt(2000))) ** 2;
export const thickness = (ls: Layer[]) => ls.reduce((a, l) => a + l.nm, 0);
export function ray(c: Config, ls: Layer[], depth: number, index = -1) {
  const t = c.angle * D,
    ci = Math.cos(c.tilt * D),
    co = Math.cos((180 - c.angle - c.tilt) * D);
  if (ci <= 0 || co <= 0) throw RangeError("出射方向错误");
  let E = c.energy * 1000,
    x = 0,
    d = 0,
    i = 0;
  const path = [[0, E]],
    segments: Layer[] = [];
  for (const l of ls) {
    const nm = Math.min(depth - d, l.nm);
    segments.push({ ...l, nm });
    x += nm / ci;
    E = loss(l.el, E, nm / ci);
    path.push([x, E]);
    d += nm;
    if (i === index || (index < 0 && depth <= d && l.nm > 0)) break;
    i++;
  }
  const el = segments.at(-1)!.el,
    K = factor(materials[el][1], t),
    pre = E;
  E *= K;
  path.push([x, E]);
  for (const l of segments.reverse()) {
    x += l.nm / co;
    E = loss(l.el, E, l.nm / co);
    path.push([x, E]);
  }
  return {
    path,
    el,
    K,
    pre,
    post: K * pre,
    recoil: (1 - K) * pre,
    out: E,
    depth,
  };
}
export const binSize = 5;
export function spectrum(c: Config, ls: Layer[], channel:1|5=binSize) {
  const len = (Math.ceil(c.energy * 200) + 30)*5/channel,
    total = Array<number>(len).fill(0),
    samples: ReturnType<typeof ray>[] = [];
  let d = 0;
  const parts = ls.map(({ el, nm }, i) => {
    const a = total.map(() => 0),
      n = Math.ceil(nm / (channel === 1 ? 0.5 : 2)),
      dx = nm / n / Math.cos(c.tilt * D);
    for (let j = 0; j < n; j++) {
      const q = ray(c, ls, d + ((j + 0.5) * nm) / n, i);
      if (q.out < 100) continue;
      samples.push(q);
      const w =
        c.dose *
        density(el) *
        dx *
        1e-12 *
        collision(el, q.pre / 1000).sigma(c.angle * D) *
        c.sr *
        0.001;
      const scale = c.res / 2.35482 / channel,
        mid = q.out / channel - 0.5;
      let sum = 0;
      const lo = Math.floor(mid - 5 * scale),
        hi = Math.ceil(mid + 5 * scale);
      const g = (k: number) => Math.exp(-0.5 * ((k - mid) / scale) ** 2);
      for (let k = lo; k <= hi; k++) sum += g(k);
      for (let k = Math.max(lo, 0); k <= Math.min(hi, len - 1); k++)
        a[k] += (w * g(k)) / sum;
    }
    d += nm;
    a.forEach((v, j) => (total[j] += v));
    return a;
  });
  return { total, parts, samples };
}
export function observe(y: number[], seed: number) {
  return y.map((mean, i) => {
    const random = rng(seed + Math.imul(i, 0x9e3779b9));
    let n = 0,
      s = 0;
    while ((s -= Math.log(1 - random())) <= mean) n++;
    return n;
  });
}
export function deviance(y: number[], model: number[]) {
  return (
    2 *
    y.reduce((a, n, i) => {
      const m = Math.max(model[i], 1e-12);
      return a + m - n + (n ? n * Math.log(n / m) : 0);
    }, 0)
  );
}
export function mystery(task: number, seed: number): Layer[] {
  const r = rng(seed + 12345),
    pick = (a: El[]) => a[Math.floor(r() * a.length)],
    si: Layer = { el: "Si", nm: 600 };
  if (task === 0) return [{ el: pick(elements), nm: 600 }];
  const gold: Layer = { el: "Au", nm: 30 + Math.floor(r() * 100) };
  return task === 1
    ? [gold, si]
    : [
        gold,
        { el: pick(["Ti", "Cu", "Ag"]), nm: 30 + Math.floor(r() * 100) },
        si,
      ];
}
export function fit(
  y: number[],
  c: Config,
  guess: Layer[],
  enumerate: boolean,
) {
  const ls = structuredClone(guess),
    score = () => deviance(y, spectrum(c, ls).total);
  let best = score();
  for (const step of [40, 20, 10, 5, 2, 1])
    for (let round = 0; round < 3; round++) {
      let changed = false;
      for (const l of ls.slice(0, ls.length === 1 ? 1 : -1)) {
        const old = { ...l },
          choice = { ...l };
        for (const el of enumerate ? elements : [old.el])
          for (const nm of ls.length === 1
            ? [old.nm]
            : [old.nm - step, old.nm, old.nm + step]) {
            if (nm < 1 || nm > 650) continue;
            Object.assign(l, { el, nm });
            const val = score();
            if (val < best) {
              Object.assign(choice, l);
              best = val;
              changed = true;
            }
          }
        Object.assign(l, choice);
      }
      if (!changed) break;
    }
  return ls;
}

// Lab angles are radians, energies MeV and distances fm for foil events.
export function foilEvent(row:number[],eventId:number,targetElement:El,incidentEnergy:number,det:number){
  const [impactParameter,phi,scatteringAngle]=row
  const projection=Math.cos(scatteringAngle)*Math.cos(det)+Math.sin(scatteringAngle)*Math.cos(phi)*Math.sin(det)
  return {eventId,targetElement,incidentEnergy,impactParameter,phi,scatteringAngle,
    detectorHit:projection>=Math.cos(6*D),exitEnergy:incidentEnergy*factor(materials[targetElement][1],scatteringAngle)}
}
