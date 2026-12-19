import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
mkdirSync("public/product", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const p = await browser.newPage({
  viewport: { width: 1176, height: 760 },
  locale: "zh-CN",
});
p.setDefaultTimeout(6500);
await p.route(/^https?:/, (r) => r.abort());
import { lecture } from "./lecture.mjs";
const base = await lecture(browser);
const click = async (s) => p.locator(s).first().click();
const shot = async (name) => {
  await p.waitForTimeout(650);
  if (["reader", "source", "import", "search"].includes(name)) {
    await p
      .locator(".textLayer")
      .nth(1)
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await p.waitForTimeout(250);
  }
  await p.screenshot({ path: "public/product/" + name + ".png" });
  console.log(name);
};
try {
  await p.goto(pathToFileURL(resolve("../release/Physics-Companion.html")).href);
  await p.waitForSelector(".welcome svg");
  await p.screenshot({path:"qa/app-start.png"});
  await p.goto(base);
  await click(".firstUse button");
  await p
    .locator('[aria-label="物理问题"]')
    .fill("为什么简谐振动中，加速度总是与位移方向相反？");
  await shot("ask");
  await click(".send");
  await p.waitForSelector(".tutorAnswer");
  await shot("reason");
  await click(".lectureLink");
  await shot("source");
  await click("[title=关闭阅读器]");
  await click("[title=用户设置]");
  await p
    .getByText("导出 ZIP", { exact: true })
    .first()
    .scrollIntoViewIfNeeded();
  await shot("settings");
  await p.goto(base + "#/knowledge");
  await p.reload();
  await p.waitForSelector(".centerReader .textLayer span");
  await shot("reader");
  await click(".library nav .upload");
  await shot("import");
  await click("[title=检索讲义]");
  await p.locator("input[type=search]").first().fill("加速度");
  await shot("search");
} finally {
  await browser.close();
}
