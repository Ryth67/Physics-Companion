import { preview } from "vite";
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const server = await preview({
  base: "/Physics-Companion/",
  preview: { host: "127.0.0.1", port: 5255, strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    locale: "zh-CN",
    colorScheme: "light",
  });
  await p.addInitScript(() => {
    window.framesLog = [];
    const original = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      window.framesLog.push(performance.now());
      return original.apply(this, args);
    };
  });
  for (const file of ["", "playground.html"]) {
    await p.goto("http://127.0.0.1:5255/Physics-Companion/" + file);
    await p.waitForTimeout(1300);
    await p.evaluate(() => (window.framesLog = []));
    await p.waitForTimeout(5000);
    const stats = await p.evaluate(() => {
      const f = window.framesLog;
      const dt = f
        .slice(1)
        .map((v, i) => v - f[i])
        .sort((a, b) => a - b);
      return {
        count: f.length,
        seconds: (f.at(-1) - f[0]) / 1000,
        fps: (1000 * dt.length) / (f.at(-1) - f[0]),
        p95: dt[Math.floor(dt.length * 0.95)],
      };
    });
    console.log(file || "wave", stats);
    await p.setViewportSize({width:1440,height:360});
    const baseline = await p.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((ok) => setTimeout(ok, 300));
      window.framesLog = [];
      let count = 0;
      const start = performance.now();
      const elapsed = await new Promise((resolve) => {
        const sample = (now) => {
          count++;
          if (now - start < 2000) requestAnimationFrame(sample);
          else resolve(now - start);
        };
        requestAnimationFrame(sample);
      });
      return {
        baselineFps: (count * 1000) / elapsed,
        offscreenDraws: window.framesLog.length,
      };
    });
    console.log(baseline);
    await p.setViewportSize({width:1440,height:960});
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(180);
    await p.screenshot({ path: "qa/" + (file ? "lab" : "wave") + ".png" });
  }
} finally {
  await browser.close();
  await server.close();
}
