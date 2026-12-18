import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
import { createServer } from "vite";
const server = await createServer({
  server: { port: 5210, host: "127.0.0.1", hmr: false },
});
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
const p = await browser.newPage({
  locale: "en-US",
  reducedMotion: "reduce",
  colorScheme: "light",
});
p.on("pageerror", (e) => console.log(e.message));
for (const width of [1440, 390, 768]) {
  await p.setViewportSize({ width, height: width === 1440 ? 960 : 900 });
  await p.goto("http://127.0.0.1:5210/");
  await p.waitForTimeout(1100);
  await p.screenshot({ path: "qa/test" + width + ".png" });
}
await browser.close();
await server.close();
