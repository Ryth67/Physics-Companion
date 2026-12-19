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
import { lstatSync } from 'node:fs';
const permitted = [
  /^(index|about|docs|releases|playground)\.html$/,
  /^(mark|mark-dark|favicon)\.svg$|^(licenses\.txt|share\.png)$/,
  /^product\/(ask|import|reader|reason|search|settings|source)\.png$/,
  /^assets\/(main|react|math)-[\w-]+\.(css|js)$/,
  /^assets\/(KaTeX_|inter-latin-|source-serif-4-latin-)[\w-]+\.(ttf|woff2?)$/
];
for (const item of readdirSync('dist',{recursive:true})) {
 const path = 'dist/'+item;
 const info = lstatSync(path);
 assert(!info.isSymbolicLink());
 if (info.isDirectory()) continue;
 assert(permitted.some(re=>re.test(item.replaceAll('\\','/'))),item);
}
for (const name of ['index','about','docs','releases','playground']){
 const page=read('dist/'+name+'.html')
 for(const property of ['canonical','og:url','og:image','favicon.svg']) assert(page.includes(property));
}
console.log('Pages allowlist and metadata passed');
