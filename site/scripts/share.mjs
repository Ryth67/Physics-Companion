// Render an original social banner using the site's wordmark and motion-reduced wave.
import { chromium } from "playwright-core";
import { preview } from "vite";
import { copyFileSync } from "node:fs";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5240, strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    locale: "en-US",
    reducedMotion: "reduce",
    colorScheme: "light",
    viewport: { width: 1200, height: 630 },
  });
  await p.goto("http://127.0.0.1:5240/");
  await p.addStyleTag({
    content:
      'header,.intro p,.actions,.status,.band,.wave button{display:none}.hero{height:630px;padding:0}.intro:before{content:"";display:block;width:68px;height:68px;background:url(./mark.svg) center/contain no-repeat}.intro h2{font-size:25px}.wave figcaption{margin:0}',
  });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({ path: "public/share.png" });
  copyFileSync("public/share.png", "dist/share.png");
} finally {
  await browser.close();
  await server.close();
}
