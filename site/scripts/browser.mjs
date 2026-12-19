import { chromium, request } from "playwright-core";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("qa", { recursive: true });
const online = process.argv.includes("--online");
const server = online
  ? null
  : await preview({
      base: "/Physics-Companion/",
      preview: { port: 5220, strictPort: true, host: "127.0.0.1" },
    });
const root = online
  ? "https://ryth67.github.io/Physics-Companion/"
  : "http://127.0.0.1:5220/Physics-Companion/";
const browser = await chromium.launch({ channel: "msedge" });
const requests = await request.newContext();
const errors = [],
  links = new Set();
try {
  console.log("Edge", browser.version());
  for (const width of [1440, 768, 390]) {
    const height = width === 390 ? 844 : width === 768 ? 1024 : 960;
    const p = await browser.newPage({
      locale: width === 768 ? "en-US" : "zh-CN",
      viewport: { width, height },
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(online ? 30000 : 5000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    p.on("request", (r) => {
      if (!r.url().startsWith(root) && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    const loc = (s) => p.locator(s),
      click = async (s, i = 0) => loc(s).nth(i).click();
    const snap = async (name, fullPage = false) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(170);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + width + " overflow",
      );
      assert.equal(await loc(".katex-error").count(), 0);
      await p.screenshot({
        path: (online ? "qa/live-" : "qa/") + name + "-" + width + ".png",
        fullPage,
      });
    };
    const go = async (file) => {
      await p.goto(root + file);
      await p.waitForSelector("h1");
      await p.evaluate(() => scrollTo(0, 0));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(240);
      const found = await loc("a").evaluateAll((els) => els.map((a) => a.href));
      for (const href of found) links.add(href);
      assert.equal(await loc('a[download],a[href*="/download/"]').count(), 0);
    };
    await go("");
    const language = width === 768 ? "en" : "zh-CN";
    assert.equal(await loc("html").getAttribute("lang"), language);
    await snap("home");
    await p.emulateMedia({ colorScheme: "dark" });
    await p.waitForSelector("html[data-theme=dark]");
    await p.emulateMedia({ colorScheme: "light" });
    await p.waitForSelector("html[data-theme=light]");
    const still = () =>
      p.evaluate(() =>
        document
          .querySelector("canvas")
          .toDataURL()
          .split("")
          .reduce((hash, c) => (Math.imul(31, hash) + c.charCodeAt(0)) | 0, 0),
      );
    const a = await still();
    await p.waitForTimeout(140);
    assert.equal(await still(), a);
    await click(".wave button");
    await p.waitForTimeout(320);
    await click(".wave button");
    assert.notEqual(await still(), a);
    await click(".language");
    await click(".utilities .icon");
    await p.reload();
    await p.waitForSelector("h1");
    assert.notEqual(await loc("html").getAttribute("lang"), language);
    assert.equal(await loc("html").getAttribute("data-theme"), "dark");
    await snap("dark");
    await click(".utilities .icon");
    await click(".language");
    if (width < 941) {
      await click(".burger");
      assert(await loc("nav").isVisible());
      await p.keyboard.press("Escape");
      assert(!(await loc("nav").isVisible()));
      await click(".burger");
    }
    await click("nav a", 1);
    await p.waitForURL("**/#features");
    await p.locator(".steps button").first().click();
    await p.evaluate(() => scrollTo(0, 0));
    await snap("overview", true);
    for (const [s, count] of [
      [".steps", 5],
      [".features", 6],
    ]) {
      for (let i = 0; i < count; i++) {
        await click(s + " button", i);
        assert.equal(await loc(s + " button[aria-expanded=true]").count(), 1);
        const product = loc(s + " + .product >button");
        await product.scrollIntoViewIfNeeded();
        await product.locator("img").evaluate((el) => el.decode());
        assert.equal(
          await product.locator("img").evaluate((el) => el.naturalWidth),
          1176,
        );
      }
    }
    await click(".features button", 2);
    assert(await loc('a[href="playground.html#tutor"]').isVisible());
    await click(".pager button", 1);
    await click(".pager button");
    await click(".product>button");
    await p.waitForSelector("dialog[open]");
    await click("dialog[open] button");
    await p.evaluate(() => scrollTo(0, 0));
    await snap("tour", true);
    await click(".intro .primary");
    await p.waitForURL("**/playground.html");
    await go("playground.html");
    await snap("oscillator", true);
    assert(
      (await loc(".apparatus .katex-html").first().locator(".accent").count()) >
        0,
    );
    await click(".toggle");
    await p.waitForTimeout(200);
    await click(".toggle");
    const sliders = async (n) => {
      for (let i = 0; i < n; i++) {
        const slider = loc("input[type=range]").nth(i);
        const before = await slider.inputValue(),
          frame = await still();
        await slider.press("ArrowRight");
        await p.waitForTimeout(130);
        assert.notEqual(await slider.inputValue(), before);
        assert.notEqual(await still(), frame);
      }
      await click(".reset");
    };
    await sliders(4);
    for (let i = 0; i < 4; i++) {
      await click(".tutor>.choices button", i);
      if (i === 1) assert.equal(await loc(".reply .katex").count(), 1);
      if (i >= 2)
        for (let j = 0; j < 3; j++) {
          await click(".reply button", j);
          assert(await loc(".feedback").isVisible());
        }
    }
    await click(".tabs button", 1);
    await sliders(3);
    assert((await loc(".readouts").innerText()).includes("3.392"));
    await p.evaluate(() => scrollTo(0, 0));
    await snap("optics", true);
    await click(".tabs button", 2);
    await p.goBack();
    await p.waitForSelector(".optic");
    await p.goForward();
    await p.waitForSelector(".contour");
    for (let i = 0; i < 2; i++) {
      await click(".labHead .choices button", i);
      for (let j = 0; j < 4; j++) await click(".contour .choices button", j);
      await click(".contour .btn");
    }
    await click(".contour .choices button", 2);
    await p.evaluate(() => scrollTo(0, 0));
    await snap("contour", true);
    await click(".tabs button", 0);
    for (const id of ["spring", "slits", "residue"]) {
      await go("playground.html?experiment=" + id);
      assert.equal(
        await loc(".inquiry a").getAttribute("href"),
        "playground.html?experiment=" + id,
      );
      await click(".study summary");
      await click(".study summary", 1);
      assert.equal(await loc(".study details[open]").count(), 2);
    }
    await go("about.html");
    for (let i = 0; i < 7; i++) await click(".diagram button", i);
    await p.evaluate(() => scrollTo(0, 0));
    await snap("about", true);
    await go("docs.html");
    for (let i = 0; i < 5; i++) {
      await click(".guide aside a", i);
      await click("summary", i);
    }
    await p.evaluate(() => scrollTo(0, 0));
    await snap("docs", true);
    await go("releases.html");
    assert(await loc('a[href="docs.html#ai"]').isVisible());
    assert.equal(await loc(".unavailable").count(), 2);
    await snap("releases", true);
    for (const file of [
      "",
      "docs.html",
      "about.html",
      "playground.html",
      "releases.html",
    ]) {
      await go(file);
      await click(".language");
      await click(".utilities .icon");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        file + " alternate overflow",
      );
      await click(".language");
      await click(".utilities .icon");
    }
    assert(
      await p.evaluate(() =>
        Object.keys(localStorage).every((k) => k.startsWith("pc-site-")),
      ),
    );
    console.log(width, "OK");
    await p.close();
  }
  for (const url of links) {
    if (url.startsWith("https://github.com/Ryth67/Physics-Companion")) continue;
    assert(url.startsWith(root), url);
    const res = online ? await requests.get(url) : await fetch(url);
    assert.equal(online ? res.status() : res.status, 200, url);
  }
  console.log(links.size, "links checked");
  assert.deepEqual(errors, []);
} finally {
  await requests.dispose();
  await browser.close();
  await server?.close();
}
