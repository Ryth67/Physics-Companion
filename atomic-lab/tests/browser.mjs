import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
import { chromium } from "playwright-core";
const b = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--no-proxy-server", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const p = await b.newPage();

  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(5000);
  const click = (id) => p.locator("#" + id).click(),
    wait = (ms) => p.waitForTimeout(ms);
  const shot = async (name) => {
    await wait(700);
    await p.screenshot({ path: "docs/" + name + ".png" });
    console.log(
      name,
      await p.evaluate(() => [
        innerWidth,
        document.body.scrollWidth,
        document.querySelector("#status").textContent,
      ]),
    );
  };
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto((process.env.LAB_URL || server.resolvedUrls.local[0])+"?course=1");
  await click("closest");await p.selectOption("#camera","最近接");
  await shot("single");
  await click("play");
  console.log(
    "desktop rAF/s",
    await p.evaluate(
      () =>
        new Promise((done) => {
          let n = 0;
          const start = performance.now();
          function f() {
            n++;
            if (performance.now() - start > 2200)
              done((n * 1000) / (performance.now() - start));
            else requestAnimationFrame(f);
          }
          f();
        }),
    ),
  );
  await click("closest");
  await p.selectOption("#fixed", "考虑反冲");
  await p.selectOption("#method", "Verlet 积分");
  for (const [key, num] of [
    ["energyN", "2"],
    ["bN", "60"],
  ]) {
    await p.fill("#" + key, num);
    await p.press("#" + key, "Tab");
  }
  await p.waitForFunction(() =>
    document.querySelector("#right").textContent.includes("141.51"),
  );
  await p.locator("svg[data-plot=time]").click({ position: { x: 100, y: 60 } });
  await click("closest");
  await click("rightBtn");
  await click("rightBtn");
  await click("theme");
  await click("m1");
  await wait(500);
  await click("n6");
  await p.waitForFunction(() =>
    document.querySelector("#right").textContent.includes("1,000,000"),
  );
  await shot("foil");
  await p.selectOption("#amount","20000")
  await wait(500)
  console.log("GPU sync ms",await p.evaluate(async()=>{
    const gl=document.querySelector("canvas").getContext("webgl2"), times=[],frames=[],pixel=new Uint8Array(4)
    let last=performance.now();for(let i=0;i<35;i++){
      await new Promise(r=>requestAnimationFrame(r))
      const start=performance.now()
      gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      times.push(performance.now()-start);frames.push(performance.now()-last);last=performance.now()
    }
    times.sort((a,b)=>a-b);frames.sort((a,b)=>a-b);return [times[17],times[33],frames[17],frames[33]]
  }))
  await p.selectOption("#amount","5000")
  await click("track");await wait(5400);await shot("tracking");await click("track");
  await p.selectOption("#sub", "模型对照");
  await wait(400);
  await shot("comparison");
  await p.selectOption("#sub", "圆环映射");
  await shot("ring");
  await p.setViewportSize({ width: 1920, height: 1080 });
  await click("m2");
  await click("add");
  await click("up1");
  await click("isolate");await click("allE");await p.locator("#probeRange").press("ArrowRight");
  await shot("rbs");
  await p.locator("svg[data-plot=spec]").click({ position: { x: 240, y: 50 } });
  await click("B");
  await click("zoom");
  await click("zoom");
  await click("prior");
  await click("m3");
  await click("fit");
  await wait(600);
  await click("reveal");
  await shot("inverse");
  await p.selectOption("#task", "识别元素");
  await click("enum");
  await wait(800);
  await p.selectOption("#task", "双层排序");
  await click("random");
  await click("reveal");
  await click("teach");
  for (let j = 0; j < 31; j++) {
    await click("next");
    if(j===13){await click("screen");await shot("lesson");await click("screen")}
    if(j===25)await shot("depths")
    if(j===21){
      await p.locator("#seek").evaluate(e=>{e.value=String(22*18+16);e.dispatchEvent(new Event("input"))})
      await shot("edges")
    }
  }
  await click("explore");
  await click("resume");
  await click("exit");
  await p.setViewportSize({ width: 760, height: 920 });
  await click("m0");
  await shot("tablet");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("phone");
  await click("save");
  for (const id of ["json", "csv", "svg", "png"]) {
    const event = p.waitForEvent("download");
    await click(id);
    console.log((await event).suggestedFilename());
  }
  await click("close");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.context().setOffline(true);
  await p.goto(new URL("../Atomic-Lab.html", import.meta.url).href);
  await click("m1");
  await wait(500);
  await click("n5");
  await p.waitForFunction(() =>
    document.querySelector("#right").textContent.includes("100,000"),
  );
  await click("save");
  const pending = p.waitForEvent("download");
  await click("json");
  const config = await (await pending).path();
  await click("close");
  await click("m2");
  await click("save");
  await p.setInputFiles("#file", config);
  await p.waitForFunction(() =>
    document.querySelector("#right").textContent.includes("100,000"),
  );
  console.log("file: offline worker, JSON roundtrip OK");
  console.log(
    "fps",
    await p.evaluate(
      () =>
        new Promise((done) => {
          const t = performance.now();
          let n = 0;
          function f() {
            n++;
            if (performance.now() - t > 1500)
              done((n * 1000) / (performance.now() - t));
            else requestAnimationFrame(f);
          }
          f();
        }),
    ),
  );
} finally {
  await b.close();
  server.httpServer.close();
  console.log(errors.slice(0, 4));
  if (errors.length) process.exitCode = 1;
}


