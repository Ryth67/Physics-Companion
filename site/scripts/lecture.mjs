import katex from "katex";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
export async function lecture(browser) {
  const p = await browser.newPage();
  const pages = JSON.parse(
    readFileSync("../frontend/src/spring-demo.json", "utf8"),
  );
  const formulas = [
    String.raw`F=-kx`,
    String.raw`ma=-kx\qquad\Longrightarrow\qquad a=-\frac{k}{m}x`,
    String.raw`\omega^2=\frac{k}{m}\qquad T=\frac{2\pi}{\omega}=2\pi\sqrt{\frac{m}{k}}`,
  ];
  await p.setContent(
    `<style>@page{size:960px 536px;margin:0}body{margin:0;color:#182f34;font:19px "Microsoft YaHei";-webkit-print-color-adjust:exact}article{padding:42px 75px;box-sizing:border-box;height:536px;break-after:page}header{font:600 14px Arial;letter-spacing:2px;color:#167d73;border-bottom:1px solid #bdd6d1;padding-bottom:14px}b{float:right}h1{font-size:32px;margin:24px 0 18px}p{margin:10px 0}section{background:#eff7f5;color:#12695f;font-size:25px;padding:1px;margin:22px 0;border-left:3px solid #168476}</style>` +
      pages
        .map((s, i) => {
          const [title, ...lines] = s
            .split("\n")
            .filter((l) => !l.includes("="));
          const paragraph = (x) => "<p>" + x + "</p>";
          return `<article><header>PHYSICS COMPANION　 /　 MECHANICS<b>0${i + 1}　/　03</b></header><h1>${title}</h1>${lines.slice(0, -2).map(paragraph).join("")}<section>${katex.renderToString(formulas[i], { displayMode: true, output: "html" })}</section>${lines.slice(-2).map(paragraph).join("")}</article>`;
        })
        .join(""),
  );
  const css = readFileSync(
    "node_modules/katex/dist/katex.min.css",
    "utf8",
  ).replace(
    /url\(fonts\/([^)]+)\)/g,
    (_, f) =>
      "url(data:font/woff2;base64," +
      readFileSync("node_modules/katex/dist/fonts/" + f).toString("base64") +
      ")",
  );
  await p.addStyleTag({ content: css });
  await p.evaluate(() => document.fonts.ready);
  const pdf = await p.pdf({ printBackground: true, preferCSSPageSize: true });
  await p.close();
  mkdirSync("qa", { recursive: true });
  writeFileSync("qa/lecture.pdf", pdf);
  const old = readFileSync("../frontend/src/spring-demo.pdf").toString(
    "base64",
  );
  const original = readFileSync("../release/Physics-Companion.html", "utf8");
  if (!original.includes(old)) throw Error("Unexpected sample");
  writeFileSync(
    "qa/sample-preview.html",
    original.replace(old, pdf.toString("base64")),
  );
  return pathToFileURL(resolve("qa/sample-preview.html")).href;
}
