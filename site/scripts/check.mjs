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
    if (!/^dist\/atomic-lab\/assets\/(report\.pdf|source\.zip|Atomic-Lab-0\.3\.0\.zip)$/.test(file))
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
  /^atomic-lab\/(index|experiment|report|source)\.html$/,
  /^atomic-lab\/assets\/(demo\.webm|Atomic-Lab-Full-Lesson\.webm|Physics-Companion-Tour\.webm|mark\.svg|single\.png|licenses\.txt|report\.pdf|source\.zip|Atomic-Lab-0\.3\.0\.zip|style\.css)$/,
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

const { pi, period } = F;
assert.deepEqual(F.counts, [2, 3, 5, 10, 20]);
for (const n of F.counts) {
  const points = F.samples(n);
  assert.equal(points.length, n);
  points.forEach(({ x, y }, i) => {
    near(x, i / (n - 1));
    near(y, x * x);
  });
}
for (let a = -14; a <= 14; a++)
  for (let b = -14; b <= 14; b++) {
    const h = F.linear(a / 10, b / 10);
    near(h(0), b / 10);
    near(h(pi / 2), a / 10);
    near(h(pi / 4), (a + b) / 10 / Math.SQRT2);
  }
// Independent numerical check over the full teaching interval.
function integral(fn) {
  const n = 32768;
  let sum = 0;
  for (let j = 0; j < n; j++) sum += fn(((j + 0.5) * period) / n);
  return (sum * period) / n;
}
for (let degrees = 0; degrees <= 180; degrees++) {
  const { angle, dot, norm, g } = F.phase(degrees);
  near(angle, degrees, 2e-6);
  near(dot, pi * Math.cos((degrees * pi) / 180));
  near(norm, Math.sqrt(pi));
  if (degrees % 15 === 0) {
    near(
      integral((x) => Math.sin(x) * g(x)),
      dot,
    );
    near(
      integral((x) => g(x) ** 2),
      pi,
    );
  }
}
assert.equal(F.phase(90).dot, 0);
for (let i = 10; i <= 60; i++) {
  const k = i / 10;
  const { dot, positive, negative, coefficient, probe } = F.projection(k);
  const product = (x) =>
    (Math.sin(x) + 0.5 * Math.sin(3 * x)) * Math.sin(k * x);
  near(
    positive,
    integral((x) => Math.max(0, product(x))),
    1e-6,
  );
  near(
    negative,
    integral((x) => Math.min(0, product(x))),
    1e-6,
  );
  near(dot, positive + negative);
  near(
    integral((x) => product(x) - coefficient * probe(x) ** 2),
    0,
    1e-7,
  );
  if (Number.isInteger(k)) {
    const c = k === 1 ? 1 : k === 3 ? 0.5 : 0;
    near(coefficient, c);
    near(dot, c * pi);
  }
}
assert(Math.abs(F.projection(1.2).dot) > 1e-4);
for (let count = 1; count <= 3; count++) {
  const reconstructed = F.partial(count);
  const residual = (x) =>
    Math.sin(x) +
    0.5 * Math.sin(3 * x) +
    0.3 * Math.cos(5 * x) -
    reconstructed(x);
  near(
    integral((x) => residual(x) ** 2),
    pi * [0.34, 0.09, 0][count - 1],
  );
}
console.log(
  "Five chapters passed: 5 vectors, 841 sums, 181 angles, 51 probes, 3 reconstructions",
);
