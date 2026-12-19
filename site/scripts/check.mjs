import { strict as assert } from "node:assert";
import ts from "typescript";
import { readFileSync, readdirSync, statSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
const source = ts.transpile(read("src/playground/physics.ts"), {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
});
const { oscillator, spacing, intensity, residueSign } = await import(
  "data:text/javascript;base64," + Buffer.from(source).toString("base64")
);
const near = (x, y, tol = 1e-8) =>
  assert.ok(Math.abs(x - y) < tol, x + " vs " + y);
for (const m of [0.5, 1, 2, 5])
  for (const k of [1, 5, 16, 25])
    for (const A of [0.1, 0.6, 1])
      for (const angle of [-180, 0, 45, 90]) {
        const sample = (time) => oscillator([m, k, A, angle], time);
        const s = sample(0);
        near(s.x, A * Math.cos((angle * Math.PI) / 180));
        near(s.period, 2 * Math.PI * Math.sqrt(m / k));
        near(sample(s.period).x, s.x);
        for (let i = 0; i < 64; i++) {
          const time = (i * s.period) / 64,
            r = sample(time),
            h = 1e-5;
          near(r.kinetic + r.potential, 0.5 * k * A * A);
          near(r.x * r.x + (r.v / r.omega) ** 2, A * A);
          near((sample(time + h).x - sample(time - h).x) / (2 * h), r.v, 1e-6);
          near((sample(time + h).v - sample(time - h).v) / (2 * h), r.a, 1e-6);
          near(m * r.a + k * r.x, 0);
        }
      }
near(spacing([500, 0.25, 2]), 4);
for (const delta of [0.3, 1, 4, 21]) {
  near(intensity(delta, delta), 1);
  near(intensity(delta * 0.5, delta), 0);
}
for (const upper of [true, false]) {
  const orientation = upper ? 1 : -1;
  near((-orientation * 2 * Math.PI * residueSign(upper)) / 4, Math.PI / 2);
}
console.log(
  "192 parameter sets x 64 instants; energy, phase, derivatives, periodicity, fringes and orientations passed.",
);
const rc = JSON.parse(read("src/content/release.json"));
for (const href of [rc.windowsDownload, rc.offlineDownload]) {
  if (!rc.published) assert.equal(href, null);
  if (href) assert.ok(href.startsWith(rc.repo + "/releases/download/"));
}
function check(dir) {
  for (const name of readdirSync(dir)) {
    const file = dir + "/" + name;
    if (statSync(file).isDirectory()) {
      check(file);
      continue;
    }
    assert.doesNotMatch(name, /\.env|\.pdf$|\.zip$|\.map$|\.db$/i);
    if (!/\.(html|js|txt|css)$/.test(file)) continue;
    const text = read(file);
    assert.doesNotMatch(
      text,
      /-----BEGIN PRIVATE KEY|\bsk-[A-Za-z0-9_-]{24,}|pc-conversations|pc-derivation-notes|pc-reading|oscillator\.pdf|[A-Z]:\\+Users\\+|\/api\/(tutor|classify|ocr)/i,
    );
    if (file.endsWith(".html")) assert.doesNotMatch(text, /(?:href|src)="\//);
  }
}
check("dist");
console.log("Static output and release policy passed.");

// Keep the Pages artifact limited to the reviewed public assets.
import { lstatSync } from "node:fs";
const permitted = [
  /^(index|about|docs|releases|playground)\.html$/,
  /^(mark|mark-dark|favicon)\.svg$|^(licenses\.txt|share\.png)$/,
  /^product\/(ask|import|reader|reason|search|settings|source)\.png$/,
  /^assets\/(main|react|math)-[\w-]+\.(css|js)$/,
  /^assets\/(KaTeX_|inter-latin-|source-serif-4-latin-)[\w-]+\.(ttf|woff2?)$/,
];
for (const item of readdirSync("dist", { recursive: true })) {
  const path = "dist/" + item;
  const info = lstatSync(path);
  assert(!info.isSymbolicLink());
  if (info.isDirectory()) continue;
  assert(
    permitted.some((re) => re.test(item.replaceAll("\\", "/"))),
    item,
  );
}
for (const name of ["index", "about", "docs", "releases", "playground"]) {
  const page = read("dist/" + name + ".html");
  for (const property of ["canonical", "og:url", "og:image", "favicon.svg"])
    assert(page.includes(property));
}
console.log("Pages allowlist and metadata passed");

const analysis = ts.transpile(read("src/playground/fourier.ts"), {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
});
const F = await import(
  "data:text/javascript;base64," + Buffer.from(analysis).toString("base64")
);
const { pi, f, g } = F;
// Independent midpoint quadrature, including the 1/π normalization.
const quad = (fn) => {
  let total = 0;
  const count = 32768;
  for (let j = 0; j < count; j++)
    total += fn(-pi + ((j + 0.5) * 2 * pi) / count);
  return (total * 2) / count;
};
for (let n = 2; n <= 64; n++) {
  const a = F.coordinates(n);
  assert.equal(a.length, n);
  a.forEach(({ x, y }, i) => {
    near(x / pi, -1 + (2 * i) / n);
    near(y, Math.sign(x) * (1 - Math.abs((2 * Math.abs(x)) / pi - 1)), 1e-7);
  });
}
near(F.mix(1.25, -0.75)(pi / 2), 1.25);
near(F.mix(1.25, -0.75)(0), -0.75);
for (const r of [-1.5, -0.75, 0, 0.6, 1.5]) {
  const { u, v, dot, angle } = F.geometry(r);
  const h = (x) => r * f(x) + g(x);
  near(
    dot,
    quad((x) => f(x) * h(x)),
    1e-7,
  );
  near(
    u * u,
    quad((x) => f(x) ** 2),
    1e-7,
  );
  near(
    v * v,
    quad((x) => h(x) ** 2),
    1e-7,
  );
  near(Math.cos((pi * angle) / 180), dot / u / v);
}
near(F.geometry(0).angle, 90);
near(F.integral(0), 0);
for (let i = 5; i <= 160; i++) {
  const w = i / 20,
    test = (x) => Math.sin(w * x),
    prod = (x) => test(x) * f(x);
  const { positive, negative, dot, square, coefficient } = F.projection(w);
  near(
    positive,
    quad((x) => Math.max(0, prod(x))),
    1e-6,
  );
  near(
    negative,
    quad((x) => Math.min(0, prod(x))),
    1e-6,
  );
  near(dot, positive + negative, 1e-7);
  near(
    square,
    quad((x) => test(x) ** 2),
    1e-7,
  );
  near(
    quad((x) => (f(x) - coefficient * test(x)) * test(x)),
    0,
    1e-7,
  );
  near(F.integral(-w), -dot, 1e-7);
}
let prev = 1;
for (let n = 1; n <= 15; n++) {
  const { error, value } = F.series(n);
  assert(error <= prev);
  if (n % 2 === 0) near(error, prev);
  else assert(error < prev);
  near(
    F.integral(n),
    quad((x) => f(x) * Math.sin(n * x)),
    1e-7,
  );
  near(error, Math.sqrt(quad((x) => (value(x) - f(x)) ** 2) / F.energy), 1e-6);
  prev = error;
}
console.log(
  "Function spaces passed: 63 sample grids, geometry, 156 probe frequencies, 15 Fourier sums",
);
