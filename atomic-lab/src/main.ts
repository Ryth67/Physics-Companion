import {regroup,spectrumPlot} from "./spectrumPlot"
import "./style.css";
import {compareDepth,depthPanel} from "./depth"
import "katex/dist/katex.min.css";
import PhysicsWorker from "./worker?worker&inline";
import katex from "katex";
import { scene } from "./scene";
import { chart, colors, fmt, type Series } from "./plots";
import { course,titles,total,locate,timecode,notes,narration,equation } from "./guide";
import {
  base,
  collision,
  materials,
  elements,
  orbit,
  foil,foilEvent,
  ray,
  spectrum,
  observe,
  deviance,
  mystery,
  factor,
  thickness,
  D,
  He,
  type El,
  type Layer,
  type Config,
} from "./core";
import mark from "./mark.svg";
import dark from "./mark-dark.svg";

const $ = (id: string) => document.getElementById(id)!;
const btn = (id: string, s: string, active = false) =>
  '<button id="' +
  id +
  '" class="' +
  (active ? "active" : "") +
  '">' +
  s +
  "</button>";
const names = ["单粒子散射", "金箔实验", "背散射能谱", "未知材料分析"];
const formula = (s: string) =>
  katex.renderToString(s, { throwOnError: false, displayMode: true });
const options = (a: string[], v: string) =>
  a
    .map(
      (x) => "<option " + (x === v ? "selected" : "") + ">" + x + "</option>",
    )
    .join("");
const select = (key: string, label: string, a: string[], v: string) =>
  "<label>" +
  label +
  '<select id="' +
  key +
  '">' +
  options(a, v) +
  "</select></label>";
const metric = (s: string, v: string) =>
  '<div class="metric">' + s + "<strong>" + v + "</strong></div>";
const input = (
  key: string,
  label: string,
  v: number,
  min: number,
  max: number,
  step = 1,
  unit = "",
) =>
  '<div class="range"><label>' +
  label +
  '<span><input type="number" id="' +
  key +
  'N" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  v +
  '"> ' +
  unit +
  '</span></label><input type="range" aria-label="' +
  label +
  '" id="' +
  key +
  '" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  v +
  '"></div>';
const check = (key: string, label: string, on: boolean) =>
  '<label class="check"><input type="checkbox" id="' +
  key +
  '" ' +
  (on ? "checked" : "") +
  ">" +
  label +
  "</label>";
const lab = $("lab");
lab.innerHTML =
  '<header><h1><img id="logo" src="' +
  mark +
  '">Atomic Lab</h1><nav>' +
  names.map((s, i) => btn("m" + i, s)+(i===1?btn("derive","截面推导"):"")).join("") +
  btn("walkStart","散射与能谱推导") + btn("teach", "旧版演示") +
  "</nav>" +
  btn("theme", "切换主题") +
  '</header><main><aside id="left"></aside><section id="stage"><div id="hud"></div><div id="tools"></div><div id="overlay"></div><div id="lesson"></div><div id="status"></div></section><aside id="right"></aside></main><footer>' +
  btn("play", "暂停", true) +
  btn("step", "单次发射") +
  btn("reset", "重置") +
  '<select id="speed" aria-label="时间倍率">' +
  options(["0.25×", "0.5×", "1×", "2×", "5×"], "1×") +
  "</select>" +
  btn("closest", "最近接") +
  btn("view", "重置视角") +
  btn("full", "全屏") +
  '<span class="grow"></span>' +
  btn("why","能量公式") + btn("save", "导出") +
  '</footer><dialog id="explain"></dialog><dialog id="export"><h2>实验记录</h2>' +
  btn("csv", "实验数据 CSV") +
  btn("json", "参数 JSON") +
  btn("svg", "图表 SVG") +
  btn("png", "场景 PNG") +
  btn("load", "导入参数") +
  btn("close", "关闭") +
  '<input id="file" hidden type="file" accept=".json"></dialog>';
const action = (key: string, fn: () => void) => {
  if ($(key)) $(key).onclick = fn;
};
const change = (key: string, fn: (s: string) => void) => {
  if ($(key)) $(key).onchange = (e) => fn((e.target as HTMLInputElement).value);
};
function range(key: string, fn: (v: number) => void) {
  for (const k of [key, key + "N"]) {
    const el = $(k) as HTMLInputElement;
    if (!el) continue;
    const update = () => {
      const v = Math.min(+el.max, Math.max(+el.min, +el.value));
      for (const a of [key, key + "N"])
        ($(a) as HTMLInputElement).value = "" + v;
      fn(v);
    };
    if (k === key) el.oninput = update;
    else el.onchange = update;
  }
}
const view = scene($("stage"), (s) => {
  $("status").textContent = s;
});
const tabs = ["自由", "俯视", "跟随", "核中心", "最近接"];
const displays: Record<string, string> = {
  trace: "轨迹",
  guide: "几何标注",
  velocity: "速度 v",
  force: "库仑力 F",
  acc: "加速度",
  cloud: "电子云示意",
  field: "电场线",
  rings: "等势线",
  real: "核尺度",
  compare: "数值误差",
  energyPlot: "能量图",
};
const init = () => ({
  mode: 0,
  energy: 5,
  b: 54,
  db: 12,
  el: "Au" as El,
  proton: false,
  fixed: true,
  cm: false,
  numeric: false,
  width: 80,
  angle: 35,
  seed: 42,
  focus: true,
  cut: true,
  task: 1,
  sub: "装置",
  mass: 197,
  depth: 36,
  c: { ...base },
  layers: [
    { el: "Au", nm: 80 },
    { el: "Si", nm: 600 },
  ] as Layer[],
  guess: [
    { el: "Au", nm: 55 },
    { el: "Si", nm: 600 },
  ] as Layer[],
  opts: ["trace", "guide", "velocity", "force", "energyPlot"],
  n: 0,
});
let fine:number[]=[]
const compact=()=>s.mode===2&&(guide<0||free)
let magnify = false;
let s = init(),
  p = collision("Au", 5),
  path = orbit(p, 54),
  stats = foil("Au", 5, 80, 1, 42, 35 * D),
  pred = spectrum(base, s.layers),
  obs: number[] = [],
  prior: number[] = [],
  prev = NaN,
  opened = false,
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  i = 140,
  speed = 1,
  once = false,
  job: Worker | undefined,
  guide = -1,
  free = false,
  low = false,
  log = true,
  zoom = false,
  A = 1400,
  B = 1950,
  active = "A",
  note = "",
  counter = 0;
const shown = () => (s.mode === 3 ? s.guess : s.layers);
const single = () => s.mode === 0 || (s.mode === 1 && s.sub === "微观");
const geo = () => s.mode === 1 && s.sub === "圆环映射";
const elList = Object.keys(materials);
$("teach").hidden=!new URLSearchParams(location.search).has("course")
const setPlay = (v: boolean) => {
  playing = v;
  $("play").textContent = v ? "暂停" : "运行";
};

let count=5000, display="增强", tracking=false,clock=0, layout="截面", picked:ReturnType<typeof foilEvent>|undefined
function panels() {
  const lab=$("lab")
  lab.dataset.mode=String(s.mode)
  lab.dataset.layout=layout
  lab.dataset.sub=s.sub
  view.beam([])
  picked=undefined

  const m = s.mode;
  for (let j = 0; j < 4; j++) $("m" + j).classList.toggle("active", j === m && !geo());
  $("derive").classList.toggle("active",geo());
  $("closest").hidden = !single()
  $("why").hidden=m!==2

  $("step").hidden=m>=2
  $("speed").hidden=m>=2
  $("view").hidden=m>=2
  $("play").hidden=m===3
  $("tools").hidden=m>=2
  $("png").hidden=m>=2
  if(m>=2)layout=lab.dataset.layout="截面"


  $("tools").innerHTML = select(
    "camera",
    "",
    single() ? tabs : ["装置", "俯视", "自由","束流","探测器"],
    single() ? "自由" : "装置",
  );
  change("camera", (v) => {
    if (v === "最近接") closest();
    view.view(v,(s.mode===1?s.angle:s.c.angle)*D);
  });
  let h = "<h2>实验参数</h2>";
  if (m === 1 && !geo())
    h += select(
      "sub",
      "观察模式",
      ["装置", "模型对照", "微观","统计验证"],
      s.sub,
    );
  if (m < 2) {
    if (!m)
      h += select(
        "ion",
        "入射粒子",
        ["α · ⁴He", "p · 质子"],
        s.proton ? "p · 质子" : "α · ⁴He",
      );
    h +=
      input("energy", "入射能量", s.energy, 1, 10, 0.1, "MeV") +
      select("el", "靶元素", elList, s.el) +
      '<p id="atomic"></p>';
    if (single() || geo())
      h += input("b", "碰撞参数 b", s.b, 0, 220, 0.1, "fm");
    if(geo())h+=select("ion","入射粒子",["α · ⁴He","p · 质子"],s.proton?"p · 质子":"α · ⁴He")+select("fixed","靶核",["固定近似","考虑反冲"],s.fixed?"固定近似":"考虑反冲")+input("db","圆环宽度 Δb",s.db,1,50,.5,"fm")+
      '<div class="row">'+btn("thin","窄环 1 fm")+btn("wide","宽环 40 fm")+'</div><p>先拖动 b，观察球带移向哪里。再缩窄圆环，比较右侧的平均值与极限值。</p>'
    if(single())h+='<div class="row">'+btn("headon","正碰")+btn("glance","偏心入射")+btn("connect","看截面")+'</div>' 
    if (single())
      h +=
        select(
          "fixed",
          "靶核",
          ["固定近似", "考虑反冲"],
          s.fixed ? "固定近似" : "考虑反冲",
        ) +
        select(
          "frame",
          "参考系",
          ["实验室系", "质心系"],
          s.cm ? "质心系" : "实验室系",
        );
    else if (!geo())
      h +=
        input("width", "箔厚度", s.width, 1, 500, 1, "nm") +
        input("angle", "探测器角度", s.angle, 10, 174, 1, "°") +
        '<h3>累计入射数</h3><div class="row">' +
        [3, 4, 5, 6].map((k) => btn("n" + k, "10" + "³⁴⁵⁶"[k - 3])).join("") +
        "</div>";
  } else {
    if (m === 3)
      h +=
        select(
          "task",
          "样品任务",
          ["识别元素", "Au 膜厚", "双层排序"],
          ["识别元素", "Au 膜厚", "双层排序"][s.task],
        ) + btn("random", "生成新样品");
    h +=
      input("energy", "⁴He 能量", s.c.energy, 1, 4, 0.1, "MeV") +
      input("angle", "探测角", s.c.angle, 140, 179, 1, "°") +
      input("res", "能量分辨率", s.c.res, 6, 50, 1, "keV");
    h +=
      "<h3>" +
      (m === 3 ? "假设样品" : "样品结构") +
      " · nm</h3>" +
      shown()
        .map(
          (l, k) =>
            '<div class="layer"><select id="el' +
            k +
            '">' +
            options(elList, l.el) +
            '</select><input type="number" min="0" max="650" id="nm' +
            k +
            '" value="' +
            l.nm +
            '">' +
            (k ? btn("up" + k, "上移") : "") +
            (k < shown().length - 1 ? btn("rm" + k, "删除") : "") +
            "</div>",
        )
        .join("");
    if (shown().length < 4) h += btn("add", "添加表层");
    if(m===2&&shown().length>1)h+=input("filmNm","表层厚度",s.layers[0].nm,0,650,1,"nm")
    if(m===3)h+=
        '<div class="row">' +
        btn("fit", "拟合厚度") +
        btn("enum", "枚举元素") +
        btn("reveal", opened ? "隐藏真值" : "揭晓") +
        "</div>";
    h += "<p>教学近似阻止本领 · 不用于定量测厚</p>";
  }
  if(m===1&&!geo()&&!single())h+='<div class="row">'+btn("track",tracking?"返回束流":"追踪背散射")+(tracking?btn("micro","转入微观"):"")+'</div>'

  $("left").innerHTML = h; if(stopIndex>=0)$("left").prepend(tour);

  if(m===2&&$("filmNm"))range("filmNm",v=>{
    const fraction=s.depth/Math.max(1,s.layers[0].nm)
    const wasInside=fraction<=1
    s.layers[0].nm=v
    ;($("nm0") as HTMLInputElement).value=String(v)
    s.depth=wasInside?Math.round(v*fraction*10)/10:Math.min(s.depth,thickness(s.layers))
    for(const key of ["depth","depthN"]){
      const field=$(key) as HTMLInputElement
      if(!field)continue
      field.max=String(thickness(s.layers));field.value=String(s.depth)
    }
    setPlay(false);recompute()
  })
  action("connect",derive)
  for(const [id,value] of [["headon",0],["glance",90],["thin",1],["wide",40]] as const)
    action(id,()=>{if(geo())s.db=value;else s.b=value;refresh();if(single())closest()})


  action("track",()=>{tracking=!tracking;clock=0;if(tracking)display="增强";refresh();setPlay(true)})
  action("micro",()=>{if(!picked){$("status").textContent="请先追踪背散射";return}
  s.b=picked.impactParameter;s.sub="微观";s.fixed=false;refresh();setPlay(true)})

  for (const key of [
    "b",
    "db",
    "seed",
    "width",
    "angle",
    "energy",
    "tilt",
    "res",
    "sr",
    "dose",
    "mass",
    "depth",
  ])
    range(key, (v) => {
      if (m > 1 && key in s.c)
        s.c[key as keyof Config] = key === "dose" ? v * 1e9 : v;
      else Object.assign(s, { [key]: v });
      if (key === "depth" || key === "mass") {
        if(key==="depth"){ i=200;setPlay(false);zoom=false }
        note = "";
        output();
      } else recompute();
    });
  change("el", (v) => {
    s.el = v as El;
    recompute();
  });
  change("sub", (v) => {
    s.sub = v;
    refresh();
  });
  change("task", (v) => {
    s.task = ["识别元素", "Au 膜厚", "双层排序"].indexOf(v);
    s.guess =
      s.task === 0
        ? [{ el: "Si", nm: 600 }]
        : s.task === 1
          ? init().guess
          : [{ el: "Cu", nm: 55 }, ...init().guess];
    opened = false;
    refresh();
  });
  change("ion", (v) => {
    s.proton = v.startsWith("p");
    recompute();
  });
  change("fixed", (v) => {
    s.fixed = v === "固定近似";
    recompute();
  });
  change("frame", (v) => {
    s.cm = v === "质心系";
    recompute();
  });
  change("method", (v) => {
    s.numeric = v !== "解析解";
    recompute();
  });
  for (const key of Object.keys(displays))
    change(key, () => {
      s.opts = s.opts.includes(key)
        ? s.opts.filter((k) => k !== key)
        : [...s.opts, key];
      drawScene();
      output();
    });
  change("low", () => {
    low = !low;
    view.quality(low);
  });
  change("cut", () => {
    s.cut = !s.cut;
    drawScene();
  });
  change("focus", () => {
    s.focus = !s.focus;
    recompute();
  });
  for (let k = 3; k <= 6; k++)
    action("n" + k, () => {
      setPlay(false);
      batch(10 ** k);
    });
  action("random", () => {
    s.seed = (s.seed % 999999) + 1;
    opened = false;
    refresh();
  });
  const ls = shown();
  ls.forEach((l, k) => {
    change("el" + k, (v) => {
      l.el = v as El;
      model();
    });
    change("nm" + k, (v) => {
      l.nm = Math.min(
        650,
        Math.max(k === ls.length - 1 ? 1 : 0, Math.round(+v)),
      );
      model();
    });
    action("up" + k, () => {
      [ls[k - 1], ls[k]] = [ls[k], ls[k - 1]];
      model();
    });
    action("rm" + k, () => {
      ls.splice(k, 1);
      model();
    });
  });
  action("add", () => {
    ls.unshift({ el: "Ti", nm: 40 });
    model();
  });
  action("fit", () => fit(false));
  action("enum", () => fit(true));
  action("reveal", () => {
    opened = !opened;
    output();
  });
}
function fit(enumerate: boolean) {
  setPlay(false);
  job?.terminate();
  job = new PhysicsWorker();
  $("status").textContent = "搜索候选结构…";
  job.onmessage = (e) => {
    s.guess = e.data;
    model();
  };
  job.postMessage({ kind: "fit", y: obs, c: s.c, ls: s.guess, enumerate });
}
function batch(n: number) {
  job?.terminate();
  job = new PhysicsWorker();
  if(!tracking&&!s.n)$("status").textContent = "计算 " + n.toLocaleString() + " 个事件…";
  job.onmessage = (e) => {
    stats = e.data;
    s.n = n;
    job?.terminate();
    job = undefined;
    if(!s.n || !$("hud").dataset.ready)drawScene();
    $("hud").dataset.ready="1";
    output();
  };
  job.postMessage({ ...s, n, angle: s.angle * D });
}
function model() {
  setPlay(false);
  job?.terminate();
  job = undefined;
  prev = s.mode === 3 ? deviance(obs, pred.total) : NaN;
  s.depth = Math.min(s.depth, thickness(s.layers));
  panels();
  recompute(false);
}
function recompute(reset = true) {
  job?.terminate();
  job = undefined;
  counter = 0;
  p = collision(s.el, s.energy, s.proton, s.fixed);
  if (s.mode < 2)
    $("atomic").textContent =
      "Z = " + materials[s.el][0] + "    /    " + p.M + " u";
  if (single()) path = orbit(p, s.b, s.cm, s.numeric);
  else if (s.mode === 1 && !geo()) {
    delete $("hud").dataset.ready;
    s.n = 0;
    batch(10000);
    return;
  } else if (s.mode >= 2) {
    if(compact()){
      const dense=spectrum(s.c,shown(),1)
      fine=dense.total
      pred={samples:dense.samples,total:regroup(fine),parts:dense.parts.map(regroup)}
    }else pred = spectrum(s.c, shown());
    if (reset || s.mode === 2) {
      prev = NaN;
      const y =
        s.mode === 2
          ? pred.total
          : spectrum(s.c, mystery(s.task, s.seed)).total;
      obs = observe(y, s.seed);
      note = "";
    }
  }
  if(!compact())drawScene();
  output();
}
function drawScene() {
  const m = s.mode;
  if (single()) view.single(path, p, s.b, s.el, s.opts, s.cm);
  else if (geo()) view.geometry(p, s.b, s.db, s.opts.includes("trace"),guide>=0&&!free?course[guide].k:-1);
  else
    view.device(
      (m === 1 ? s.angle : s.c.angle) * D,
      m === 1 ? 0 : s.c.tilt * D,
      m > 1,
      s.cut,
      [],
      s.opts.includes("trace"),
    );
  let msg=""
  if(m===1&&!geo()&&!single()){
    const rows=foil(s.el,s.energy,s.width,count,s.seed,s.angle*D,display!=="真实比例",count).tracks
    const n=tracking?rows.findIndex(r=>r[2]>Math.PI/2):-1
    picked=n<0?undefined:foilEvent(rows[n],n,s.el,s.energy,s.angle*D)
    view.beam(rows,s.sub==="模型对照",n,display==="累积")
    msg=count+" α · 装置与时间示意 · "+(display==="真实比例"?"面积采样":"稀有事件增强显示，画面比例不代表真实发生概率。")
    if(picked)msg+= (picked.detectorHit?" 命中":" 未命中")+" "+s.el+" · b "+fmt(picked.impactParameter)+" fm · θ "+fmt(picked.scatteringAngle/D)+"° · "+s.energy+" → "+fmt(picked.exitEnergy)+" MeV"
    if(tracking&&!picked)msg+=" 本批未找到背散射"
  }else view.beam([])
  $("hud").innerHTML =
    "<b>0" +
    (m + 1) +
    " &nbsp; / &nbsp; " +
    (geo() ? "微分截面 · CM" : names[m]) +
    '</b><span id="time"></span>';
  $("status").textContent = single()
    ? "长度 fm · " +
      (s.opts.includes("real")
        ? "核半径 ≈ 1.2 A⅓ fm"
        : "核与入射粒子放大示意") +
      " · 绿 v / 红 F / 蓝 a"
    : geo()
      ? "入射圆环 → 出射球带 · 角度映射示意"
      : m === 1
        ? msg
        : "装置示意 · 探测方向选通 · ⁴He";
}
function refresh() {
  panels();
  recompute();
  view.view(single() ? "自由" : "装置");
}
function closest() {
  setPlay(false);
  i = 200;
  view.draw(i);
  tick();
}
function plotClick(id: string, fn: (v: number) => void) {
  const el = document.querySelector<SVGSVGElement>('[data-plot="' + id + '"]');
  if (!el) return;
  let initial=el.getBoundingClientRect()
  const run = (e: PointerEvent) => {
    const r = initial,
      lo = Number(el.dataset.lo);
    if(el.dataset.left){
      const x=(e.clientX-r.left)*el.viewBox.baseVal.width/r.width
      const f=(x-Number(el.dataset.left))/(Number(el.dataset.right)-Number(el.dataset.left))
      fn(lo+Math.max(0,Math.min(1,f))*(Number(el.dataset.hi)-lo))
      return
    }
    fn(
      lo +
        Math.min(
          1,
          Math.max(0, (((e.clientX - r.left) * 340) / r.width - 54) / 272),
        ) *
          (Number(el.dataset.hi) - lo),
    );
  };
  el.onpointerdown = (e) => {
    initial=el.getBoundingClientRect()
    run(e);
    window.onpointermove = (m) => {
      if (m.buttons) run(m);
    };
    window.onpointerup = () => (window.onpointermove = null);
  };
}
function tick() {
  if ($("sampleDot")) {
    const curve = $("samplePath") as unknown as SVGPathElement;
    if($("probe")){
      for(const n of [0,2]){
        const path=$("track"+n) as unknown as SVGPathElement
        const point=path.getPointAtLength(path.getTotalLength()*i/400)
        $("pin"+n).setAttribute("transform","translate("+(point.x+85+n*170)+" "+point.y+")")
      }
    }
    const length=curve.getTotalLength()
    const pt = curve.getPointAtLength((length * i) / 400);
    $("sampleDot").setAttribute("transform",$("probe")?"translate(255 0)":"translate(0 0)")
    $("sampleDot").setAttribute("cx", "" + pt.x);
    $("sampleDot").setAttribute("cy", "" + pt.y);
  }
  if (!single() || !$("time") || !$("energies")) return;
  const q = path[i];
  $("time").textContent = fmt(q.time, 0) + " ys";
  $("energies").textContent =
    "r " +
    fmt(q.r) +
    " fm   ·   K " +
    fmt(q.K, 3) +
    "   U " +
    fmt(q.U, 3) +
    "   E " +
    fmt(q.total, 3);
  document
    .querySelectorAll("[data-plot=time] .bar0,[data-plot=r] .bar0")
    .forEach((el) => {
      for (const k of ["x1", "x2"])
        el.setAttribute(k, "" + (54 + (272 * i) / 400));
    });
}
function pickEnergy(v:number){
    setPlay(false);
    if (active === "A") A = v;
    else B = v;
    if (s.mode === 2) {
      const matches = pred.samples.filter(
        (q) => Math.abs(q.out - v) < s.c.res / 2 + 2.5,
      );
      const ranges = shown().map((l, k) => {
        const start = thickness(shown().slice(0, k));
        const a = matches.filter(
          (q) => q.el === l.el && q.depth >= start && q.depth < start + l.nm,
        );
        return a.length
          ? l.el +
              " " +
              fmt(a[0].depth, 0) +
              "–" +
              fmt(a.at(-1)!.depth, 0) +
              " nm"
          : "";
      });
      note = matches.length
        ? "可能来源 · " + [...new Set(ranges.filter(Boolean))].join(" / ")
        : "未匹配 · 分辨率窗口内无贡献";
      if (matches.length) {
        i=200; s.depth = matches.reduce((a, b) =>
          Math.abs(a.out - v) < Math.abs(b.out - v) ? a : b,
        ).depth;
        if(!compact())panels();
      }
    }
    output();
  }
function renderSpectrum(){
  const box=$("spectrumBox")
  if(!box||!compact())return
  const {rays}=compareDepth(s.c,s.layers,s.depth)
  box.innerHTML=spectrumPlot(box.clientWidth,box.clientHeight,fine,obs,rays.map(r=>r.out),zoom)
  plotClick("spec",pickEnergy)
}
new ResizeObserver(()=>renderSpectrum()).observe($("right"))
function output() { walkValue();
  let h = "",
    o = "";
  if (single()) {
    const a = p.cm(s.b),
      xs = path.map((q) => q.time),
      bs = Array.from({ length: 111 }, (_, k) => k * 2);
    h =
      "<h2>散射测量</h2>" +
      metric("θ · 实验室", fmt(p.lab(a) / D) + "°") +
      metric("θ · 质心系", fmt(a / D) + "°") +
      metric("最近接距离", fmt(p.min(s.b)) + " fm") +
      metric("质心能量", fmt(p.ec, 4) + " MeV") +
      formula("b=\\frac{\\kappa}{2E_{cm}}\\cot\\frac{\\theta_{cm}}{2}") +
      '<details class="idea"><summary>散射角是怎么来的？</summary><p>转到质心系。入射和出射的相对动量大小都为 P，两个方向相差 θ，它们的矢量差就是合冲量。</p>'+
      formula("|Δ P|=2P\\sin(θ/2)")+
      '<p>设相对速度为 v，角动量 L = Pb。沿冲量方向投影，垂直分量互相抵消。用角动量守恒把时间换成方位角。</p>'+
      formula("dt=\\frac{μ r^2}{L}dφ")+
      formula("|Δ P|=\\frac{κ μ}{L}\\,2\\cos(θ/2)")+
      '<p>这里 φ 从轨道的对称轴量起，积分范围是 ±(π−θ)/2。令两式相等，再代入 P² = 2μE，得到上式。正碰取 b 趋零的极限。</p></details>'+
      '<details class="idea"><summary>最近接距离从哪里量？</summary><p>在最近点，径向相对速度为零，切向动量为 Pb/r。用能量守恒解出正根。</p>'+
      formula("E=E b^2/r^2+κ/r")+
      formula("r_{min}=a+\\sqrt{a^2+b^2}")+
      metric("a = κ / (2Ecm)",fmt(p.a)+" fm")+'</details>'+
      '<h3>轨道读数 · MeV</h3><p id="energies"></p>';
    if (s.opts.includes("energyPlot"))
      h += chart(
        "time",
        xs,
        [
          ["K₁", path.map((q) => q.K)],
          ["U", path.map((q) => q.U)],
          ["系统 E", path.map((q) => q.total)],
        ],
        "ys",
        xs[i],
      );
    h +=
      chart("r", xs, [["核间距 / fm", path.map((q) => q.r)]], "ys", xs[i]) +
      "<p>拖动时间游标回放。最近接时径向相对速度为零。</p>" +
      chart(
        "angle",
        bs,
        [
          ["θ lab / °", bs.map((b) => p.lab(p.cm(b)) / D)],
          ["θ cm", bs.map((b) => p.cm(b) / D)],
        ],
        "b / fm",
        s.b,
      ) +
      chart("min", bs, [["r min / fm", bs.map(p.min)]], "b / fm", s.b);
    if (s.opts.includes("compare")) {
      const num = orbit(p, s.b, s.cm, true),
        exact = orbit(p, s.b, s.cm);
      h += metric(
        "最大位置差",
        fmt(
          Math.max(
            ...num.map((q, k) =>
              Math.hypot(q.x - exact[k].x, q.y - exact[k].y),
            ),
          ),
          5,
        ) + " fm",
      );
    }
  } else if (geo()) {
      const area=Math.PI*s.db*(2*s.b+s.db),theta=p.cm(s.b),lo=p.cm(s.b+s.db)
      const omega=2*Math.PI*(Math.cos(lo)-Math.cos(theta))
      const diff=(p.a/2)**2/Math.sin(theta/2)**4
      h='<h2>从面积到散射截面</h2><p>同一批粒子从圆环出发，落到球带上。以下均在质心系。</p>'+
      '<div class="proof gold"><b>金色圆环 · 入射面积</b>'+formula("Δσ=π[(b+Δ b)^2-b^2]")+
      metric("环面积",fmt(area)+" fm²")+'</div>'+
      '<div class="proof teal"><b>青色球带 · 接收范围</b>'+formula("ΔΩ=2π(\\cos θ_1-\\cos θ_2)")+
      metric(fmt(lo/D,1)+"° – "+fmt(theta/D,1)+"°",fmt(omega,5)+" sr")+'</div>'+
      metric("面积 ÷ 立体角",fmt(area/omega)+" fm²/sr")+
      '<p>把圆环缩窄。周长乘宽度给出面积，单位球面上纬圈周长乘角宽给出立体角。</p>'+
      formula("\\frac{dσ}{dΩ}=\\frac{2π b |db|}{2π\\sin θ |dθ|}")+
      metric("内缘处极限",fmt(diff)+" fm²/sr")+
      '<details class="idea" open><summary>代入轨道关系</summary>'+formula("a=\\frac{κ}{2E_{cm}},\\quad b=a\\cot(θ/2)")+
      formula("\\left|\\frac{db}{dθ}\\right|=\\frac{a}{2\\sin^2(θ/2)}")+
      formula("\\frac{dσ}{dΩ}=\\frac{a^2}{4\\sin^4(θ/2)}")+'</details>'+
      chart(
        "ring",
        Array.from({ length: 221 }, (_, j) => j),
        [["θ cm / °", Array.from({ length: 221 }, (_, j) => p.cm(j) / D)]],
        "b / fm",
        s.b,
        false,
        s.b + s.db,
      );
  } else if (s.mode === 1) {
    const { bins, hits, N, area, detected, raw, back } = stats,
      x = bins.map((q) => q.angle);
    h =
      "<h2>金箔统计 " +
      btn("log", log ? "对数" : "线性") +
      "</h2>" +
      metric("实际模拟", N.toLocaleString()) +
      metric("原始命中 / 加权", raw + " / " + fmt(detected, 4)) +
      metric("加权背散射", fmt(back, 4)) +
      metric(
        "理论背散射",
        fmt(
          bins.slice(45).reduce((u, b) => u + b.expected, 0),
          4,
        ),
      ) +
      '<p>探测锥半角 6° · 命中投影（至多 600 点）</p><svg viewBox="0 0 300 108"><circle cx="150" cy="54" r="51" fill="#17292e"/>' +
      hits
        .map(
          ([x, y]) =>
            '<circle cx="' +
            (150 + x * 50) +
            '" cy="' +
            (54 - y * 50) +
            '" r="1.6" fill="#64dbbf"/>',
        )
        .join("") +
      "</svg>";
    h += chart(
      "hist",
      x,
      [
        ["加权计数", bins.map((q) => q.count)],
        ["理论", bins.map((q) => q.expected)],
      ],
      "θ lab / °",
      s.angle,
      log,
    );
    h += chart(
      "sigma",
      x,
      [
        [
          "截面",
          bins.map((q) => (q.count * area) / (N || 1) / q.omega),
          colors[0],
          bins.map(
            (q) =>
              (Math.sqrt(Math.max(0, q.sum2 - (q.count * q.count) / (N || 1))) *
                area) /
              (N || 1) /
              q.omega,
          ),
        ],
        ["理论", bins.map((q) => q.cross)],
      ],
      "fm²/sr · °",
      s.angle,
      log,
    );
    h +=
      chart(
        "prob",
        x,
        [["概率密度", bins.map((q) => q.count / (N || 1) / q.omega)]],
        "sr⁻¹ · °",
        s.angle,
        log,
      ) +
      formula(
        "\\frac{d\\sigma}{d\\Omega_{cm}}=\\frac{(\\kappa/4E_{cm})^2}{\\sin^4(\\theta_{cm}/2)}",
      ) +
      "<p>每档 2°，全方位积分。零值对数显示下限 10⁻⁶。第一档含前向截断。误差为抽样标准误估计。</p>";
    if (s.sub === "模型对照") {
      o =
        '<div class="pair">' +
        ["汤姆孙 · 弥散球", "卢瑟福 · 核式"]
          .map(
            (v, k) =>
              "<div>" +
              v +
              '<svg viewBox="0 0 320 100"><circle cx="132" cy="50" r="' +
              (k ? 4 : 38) +
              '" fill="#ffbc6866"/>' +
              stats.tracks
                .map((track, j) => {
                  const angle = track[k ? 2 : 3],
                    y = 50 - 115 * Math.sin(angle) * Math.cos(track[1]);
                  return (
                    '<path d="M8 50H132L' +
                    (132 + 115 * Math.cos(angle)) +
                    " " +
                    y +
                    '" stroke="' +
                    (j ? "#67d9cc" : "#ffb969") +
                    '" opacity=".58" fill="none"/>'
                  );
                })
                .join("") +
              "</svg>" +
              chart(
                "model" + k,
                x,
                [
                  [
                    "同束流加权计数",
                    bins.map((q) => (k ? q.count : q.thomson)),
                  ],
                ],
                "°",
                undefined,
                log,
              ) +
              "</div>",
          )
          .join("") +
        "</div>";
      h +=
        metric(
          "汤姆孙背散射",
          fmt(bins.slice(45).reduce((a, q) => a + q.thomson, 0)),
        ) +
        "<p>均匀正电球半径 10⁵ fm，外部点电荷场。直线冲量近似，不计电子碰撞或多重散射。</p>";
    }
  } else if(compact()){
      o=depthPanel(s.c,s.layers,s.depth)

      h='<div class="specHead"><b>背散射能谱</b><span>计数 / 5 keV</span><span class="keyLine">理论</span><span class="keyDot">模拟计数</span>'+btn("isolate",zoom?"显示全谱":"放大本层")+'</div>'+
        '<div id="spectrumBox"></div><div class="specFoot"><span>'+(note||'三条标线对应上方三个深度')+'</span><b>能量 / keV</b></div>'
      if(!$("dismiss")){
        const proof='<details class="idea"><summary>从动量守恒到返回能量</summary><p>记入射粒子质量为 m，靶核质量为 M，碰撞前后动量为 p、p′。靶核获得的动量等于二者的矢量差。</p>'+
        formula("P_R^2=p^2+p'^2-2pp'\\cos θ")+
        formula("\\frac{p^2-p'^2}{2m}=\\frac{P_R^2}{2M}")+
        '<p>消去反冲动量，令 x = p′/p，取本实验的正根。</p>'+
        formula("(M+m)x^2-2m x\\cos θ+m-M=0")+
        formula("K=x^2,\\quad E_{det}=K(E_0-Δ E_{in})-Δ E_{out}")+'</details>'
        $("explain").innerHTML=proof.replace('<details class="idea">','<details open>')+btn("dismiss","关闭")
      action("dismiss",()=>($("explain") as HTMLDialogElement).close())
      }
  } else {
    const c = s.c,
      ls = shown(),
      q = ray(c, ls, Math.min(s.depth, thickness(ls))),
      unknown = s.mode === 3;
    if (Math.min(A, B) > obs.length * 5 - 10) {
      A = obs.length * 3;
      B = obs.length * 4.9;
      zoom = false;
    }
    const observationOnly=guide>=0&&!free&&course[guide].id==="7-0"
    const L = zoom ? Math.min(A, B) - 40 : 0,
      H = zoom ? Math.max(A, B) + 40 : 1e6;
    const x = obs.map((_, j) => j * 5 + 2.5),
      sub = (y: number[]) => y.filter((_, j) => x[j] >= L && x[j] <= H);
    const curves: Series[] = [
      ["观测", sub(obs), "#849eaf"],
      [unknown ? "预测" : "期望", sub(pred.total), colors[0]],
    ];
    if(observationOnly)curves.pop()
    if (!observationOnly)
      pred.parts.forEach((a, j) =>
        curves.push([ls[j].el, sub(a), colors[j + 1]]),
      );
    if (prior.length)
      curves.push(["上批", sub(x.map((_, j) => prior[j] || 0)), "#c084d3"]);
    const lo = Math.min(A, B),
      hi = Math.max(A, B),
      integral = obs.reduce(
        (a, n, j) => a + (x[j] >= lo && x[j] <= hi ? n : 0),
        0,
      );
    h =
      "<h2>能谱 · Counts</h2>" +
      chart(
        "spec",
        sub(x),
        curves,
        "keV",
        A,
        false,
        B,
        unknown ? undefined : q.out,
      ) +
      '<div class="row">' +
      btn("A", "A " + fmt(A, 0), active === "A") +
      btn("B", "B " + fmt(B, 0), active === "B") +
      btn("zoom", zoom ? "全谱" : "放大") +
      btn("prior", prior.length ? "移除上批" : "记录上批") +
      "</div>" +
      metric("区间积分", integral + " counts") +
      metric(
        "最陡下降边",
        fmt(
          5 *
            (1 +
              obs
                .map((v, j) => v - (obs[j + 1] || 0))
                .reduce((k, v, j, a) => (v > a[k] ? j : k), 0)),
          0,
        ) + " keV",
      );
    if (unknown&&!observationOnly) {
      const score = deviance(obs, pred.total);
      h +=
        chart(
          "resid",
          sub(x),
          [["观测 − 预测", sub(obs.map((v, j) => v - pred.total[j]))]],
          "keV",
        ) +
        metric("Poisson 偏差 D", fmt(score)) +
        metric("上一次 D", isNaN(prev) ? "—" : fmt(prev)) +
        "<p>先编辑右侧假设。拟合固定末层厚度，可能收敛到局部解。相近质量与能损可能互相补偿。</p>";
      if (opened) {
        const real = mystery(s.task, s.seed);
        h +=
          "<h3>揭晓 · 按层序比较</h3>" +
          real
            .map((v, k) =>
              metric(
                v.el + " " + v.nm + " nm",
                ls[k] ? ls[k].el + " Δ " + (ls[k].nm - v.nm) + " nm" : "缺层",
              ),
            )
            .join("");
      }
    } else if(!unknown) {
      const test = factor(s.mass, c.angle * D);
      if($("kin"))$("kin").textContent =
        "表面散射 K = " +
        fmt(test, 4) +
        " · " +
        fmt(test * c.energy * 1000, 1) +
        " keV";
      const v = Math.sqrt(q.K),
        px = 1 - v * Math.cos(c.angle * D),
        py = -v * Math.sin(c.angle * D);
      h +=
        "<p>青绿游标为所选深度的探测能量。" +
        note +
        "</p><h3>" +
        q.el +
        " · " +
        fmt(q.depth, 1) +
        " nm</h3>" +
        metric("入射 E₀", fmt(c.energy * 1000) + " keV") +
        metric("入射能损", fmt(c.energy * 1000 - q.pre) + " keV") +
        metric("碰撞前 E₁", fmt(q.pre) + " keV") +
        metric("散射后 K E₁", fmt(q.post) + " keV") +
        metric("反冲能", fmt(q.recoil) + " keV") +
        metric("出射能损", fmt(q.post - q.out) + " keV") +
        metric("探测 E", fmt(q.out) + " keV") +
        chart(
          "path",
          q.path.map((a) => a[0]),
          [["路径能量 / keV", q.path.map((a) => a[1])]],
          "nm",
        ) +
        metric("K", fmt(q.K, 5)) +
        '<svg viewBox="0 0 320 93"><text fill="#849da0" x="10" y="15">动量闭合 · p₁ = p₂ + P</text>' +
        [
          [148, 69, 228, 69],
          [148, 69, 228 - px * 80, 69 + py * 80],
          [228 - px * 80, 69 + py * 80, 228, 69],
        ]
          .map(
            ([x, y, a, b], k) =>
              '<g stroke="' +
              colors[k] +
              '"><line x1="' +
              x +
              '" x2="' +
              a +
              '" y1="' +
              y +
              '" y2="' +
              b +
              '"/><path fill="' +
              colors[k] +
              '" d="M0 0L-7 3V-3Z" transform="translate(' +
              a +
              " " +
              b +
              ") rotate(" +
              Math.atan2(b - y, a - x) / D +
              ')"/></g>',
          )
          .join("") +
        "</svg>" +
        metric("反冲动量 / p₁", "(" + fmt(px) + ", " + fmt(py) + ")") +
        metric(
          "能量闭合误差",
          fmt(
            Math.abs(
              q.pre -
                q.post -
                ((q.pre * He) / materials[q.el][1]) * (px * px + py * py),
            ),
          ) + " keV",
        );
    }
    if (!unknown) {
      const masses = Array.from({ length: 101 }, (_, j) => 10 + j * 2);
      h += chart(
        "massCurve",
        masses,
        [
          [
            "表面能量 / keV",
            masses.map((v) => factor(v, c.angle * D) * 1000 * c.energy),
          ],
        ],
        "M / u",
        s.mass,
      );
    }
    h +=
      formula(
        "K=\\left(\\frac{\\sqrt{M^2-m^2\\sin^2\\theta}+m\\cos\\theta}{m+M}\\right)^2",
      ) + "<p>教学阻止本领近似 · 低于 100 keV 的出射事件不计。5 keV 一道。</p>";
    const section = (layers: Layer[], editable: boolean) => {
      let d = 0;
      const sum = thickness(layers),
        y = (s.depth / sum) * 105 + 22;
      return (
        '<svg style="height:' +
        (magnify ? 300 : 155) +
        'px" preserveAspectRatio="none" class="sample" ' +
        (editable ? 'id="slice"' : "") +
        ' viewBox="0 0 400 145">' +
        layers
          .map((l, k) => {
            const t = d;
            d += (105 * l.nm) / sum;
            return (
              '<rect x="10" y="' +
              (22 + t) +
              '" width="380" height="' +
              (d - t) +
              '" fill="' +
              colors[k + 1] +
              '" opacity=".54"/><text x="' +
              (22 + k * 78) +
              '" y="15">' +
              l.el +
              " " +
              l.nm +
              "</text>" +
              (k < layers.length - 1
                ? '<path data-edge="' +
                  k +
                  '" stroke="white" stroke-width="4" d="M10 ' +
                  (22 + d) +
                  'H390"/>'
                : "")
            );
          })
          .join("") +
        (!unknown
          ? '<path id="samplePath" stroke="#ffdf88" stroke-width="2" fill="none" d="M' +
            (190 - (y - 22) * Math.tan(c.tilt * D)) +
            " 22L190 " +
            y +
            "L" +
            (190 + (y - 22) * Math.tan((180 - c.angle - c.tilt) * D)) +
            ' 22"/><circle cx="190" cy="' +
            y +
            '" r="4" fill="#fff"/><circle id="sampleDot" r="4" fill="#ffe080"/><path stroke="white" stroke-dasharray="4 4" d="M10 ' +
            y +
            'H390"/>'
          : "") +
        "</svg>"
      );
    };
    o =
      '<div class="slice">' +
      btn("mag", magnify ? "缩小" : "放大") +
      " <b>" +
      (unknown
        ? "假设结构" + (opened ? " / 真实结构" : "")
        : "样品截面 · 拖动界面或选择深度") +
      ' / nm</b><div class="row">' +
      section(ls, true) +
      (opened && unknown ? section(mystery(s.task, s.seed), false) : "") +
      "</div></div>";
  }
  const expanded=new Map(Array.from($("right").querySelectorAll<HTMLDetailsElement>("details.idea")).map(el=>[el.querySelector("summary")?.textContent,el.open]))
  $("right").innerHTML = h;
  $("right").querySelectorAll<HTMLDetailsElement>("details.idea").forEach(el=>{el.open=expanded.get(el.querySelector("summary")?.textContent)??el.open})
  const previous=$("probeRange") as HTMLInputElement|null
  const overlay=$("overlay")
  if(previous&&o.includes('id="probeRange"')){
    const template=document.createElement("div")
    template.innerHTML=o
    const fresh=template.querySelector<HTMLInputElement>("#probeRange")!
    previous.max=fresh.max;previous.value=fresh.value
    for(const selector of [".probe",".loss b",".loss span",".loss div",".loss small"]){
      const old=overlay.querySelectorAll(selector)
      template.querySelectorAll(selector).forEach((el,n)=>old[n].replaceWith(el))
    }
  }else overlay.innerHTML=o
  if($("probe")){
    const {index,start,end,rays}=compareDepth(s.c,s.layers,s.depth)
    const moveDepth=(d:number)=>{
      note="";s.depth=d;setPlay(false);i=200
  
      output()
    }
    const bar=$("probeRange") as HTMLInputElement
    bar.oninput=()=>moveDepth(+bar.value)
    overlay.querySelectorAll<HTMLButtonElement>("[data-layer]").forEach(el=>el.onclick=()=>{
      const k=Number(el.dataset.layer)
      zoom=false;moveDepth(thickness(s.layers.slice(0,k))+s.layers[k].nm/2)
    })
    $("probe").onpointerdown=e=>{
      const svg=$("probe") as unknown as SVGSVGElement
      const inverse=svg.getScreenCTM()!.inverse()
      const drag=(ev:PointerEvent)=>{
        const pt=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(inverse)
        const f=pt.y<40?Math.max(0,Math.min(2,Math.floor(pt.x/170)))/2:(pt.y-59)/86
        moveDepth(Math.min(end,Math.max(start+(index ? .1 : 0),Math.round((start+f*(end-start))*10)/10)))
      }
      drag(e)
      window.onpointermove=v=>{if(v.buttons)drag(v)}
      window.onpointercancel=window.onpointerup=()=>window.onpointermove=null
    }
    action("isolate",()=>{zoom=!zoom;output()})
    renderSpectrum()
  }
  if(s.mode===2&&$("slice")){
    const e=ray(s.c,s.layers,s.depth)
    $("slice").parentElement!.insertAdjacentHTML("beforebegin",'<div class="reading">'+e.el+' · '+fmt(e.depth,1)+' nm　'+[s.c.energy*1000,e.pre,e.post,e.out].map(v=>fmt(v,1)).join(" → ")+' keV</div>')
    if(note.startsWith("可能来源")){
      const v=active==="A"?A:B
      const total=thickness(s.layers)
      $("slice").insertAdjacentHTML("beforeend",pred.samples.filter(pt=>Math.abs(pt.out-v)<s.c.res/2+2.5).map(pt=>'<rect pointer-events="none" fill="#7effd4" opacity=".6" x="235" width="152" y="'+(22+105*pt.depth/total)+'" height="'+Math.max(1,210/total)+'"/>').join(""))
    }
  }
  for(const svg of document.querySelectorAll<SVGSVGElement>('[data-plot="spec"],[data-plot="resid"]')){
    if(svg.dataset.left)continue
    svg.setAttribute("preserveAspectRatio","none")
    const ratio=svg.clientHeight*340/(svg.clientWidth*141)
    if(ratio>0&&isFinite(ratio))svg.querySelectorAll("text").forEach(t=>{
      const x=Number(t.getAttribute("x"))
      t.setAttribute("transform","translate("+x+",0) scale("+ratio+",1) translate("+(-x)+",0)")
    })
  }
  tick();
  for (const id of ["time", "r"])
    plotClick(id, (v) => {
      setPlay(false);
      i = Math.round(200 + (v / path[400].time) * 200);
      tick();
    });
  plotClick("massCurve", (v) => {
    s.mass = Math.round(v);
    panels();
    output();
  });
  for (const id of ["angle", "min", "ring"])
    plotClick(id, (v) => {
      s.b = +v.toFixed(1);
      panels();
      recompute();
    });
  action("log", () => {
    log = !log;
    output();
  });
  action("zoom", () => {
    zoom = !zoom;
    output();
  });
  action("prior", () => {
    prior = prior.length ? [] : obs.slice();
    output();
  });
  for (const k of ["A", "B"])
    action(k, () => {
      active = k;
      output();
    });
  if(!compact())plotClick("spec",pickEnergy)
  action("mag", () => {
    magnify = !magnify;
    output();
  });
  if ($("slice"))
    $("slice").onpointerdown = (e) => {
      setPlay(false);
      const k = (e.target as HTMLElement).dataset.edge,
        ls = shown(),
        sum = thickness(ls),
        rect = $("slice").getBoundingClientRect();
      const drag = (evt: PointerEvent) => {
        const z = Math.round(
          Math.min(
            1,
            Math.max(
              0,
              (((evt.clientY - rect.top) / rect.height) * 145 - 22) / 105,
            ),
          ) * sum,
        );
        if (k !== undefined) {
          ls[+k].nm = Math.min(
            650,
            Math.max(1, z - thickness(ls.slice(0, +k))),
          );
          model();
        } else if (s.mode === 2) {
          s.depth = z;
          note = "";
          panels();
          output();
        }
      };
      drag(e);
      window.onpointermove = (v) => {
        if (v.buttons) drag(v);
      };
      window.onpointerup = () => (window.onpointermove = null);
    };
}
function switchTo(m: number) {
  tracking=false;layout="截面";clock=0; note=""
  lab.classList.remove("leftOff","rightOff")
  magnify = false;
  A = 1400;
  B = 1950;
  active = "A";
  s = { ...init(), mode: m, fixed: m === 0 };
  prior = [];
  opened = false;
  zoom = false;
  i = 140;
  once = false;
  setPlay(false);
  refresh();
}
let study=false, subtitles=true, hold=false
function updateReading(){
  $("lab").classList.toggle("readingMode",study)
  $("lab").classList.toggle("noCaptions",!subtitles)
  $("captions").textContent=subtitles?"字幕开":"字幕关"
  $("captions").setAttribute("aria-pressed",String(subtitles))
  $("advance").textContent=hold?"逐幕":"连续"
  $("advance").setAttribute("aria-pressed",String(hold))
}
let elapsed=0, auto=true, rate=1,part=-1
function teach(run = true) {
  $("lab").classList.toggle("cinema",guide>=0&&!free)
  if(guide<0||free||!$("deck"))$("lab").classList.remove("quiet")

  $("teach").classList.toggle("active", guide >= 0);
  const panel = $("lesson");
  if (guide < 0) {
    panel.innerHTML = "";
    return;
  }
  if (free) {
    panel.innerHTML = btn("resume", "恢复教学");
    action("resume", () => {
      free = false;
      const saved=elapsed;teach();elapsed=saved
    });
    return;
  }
  const step=course[guide],{j,k}=step, [scene,actionIndex]=step.scene
  if(run){
    elapsed=0;part=-1
    switchTo([1,1,0,1,0,2,2,3][j])
    i=0
    tracking=scene===1&&actionIndex===1
    display=j===0&&k<2?"真实比例":"增强"
    s.sub=j<2&&actionIndex===2?"模型对照":j===3&&k<4?"圆环映射":"装置"
    s.fixed=j===4?!k:false
    s.cm=j===4&&k===2
    s.b=j===2&&k===5?0:60
    if(j===3&&k<4)s.db=k===0?1:12
    if(j===2&&k<3){
      const replay=foil(s.el,s.energy,s.width,count,s.seed,s.angle*D,true,count).tracks.find(row=>row[2]>Math.PI/2)
      if(replay)s.b=replay[0]
    }
    if(j===2&&k===1)s.opts=["trace","force"]
    if(j===2&&k===2)s.opts.push("acc")
    if(j===2&&k===0)s.opts=["inertia"]
    if(j===2&&k===3)s.opts.push("family")
    if(j===4&&(k===1||k===2))s.el="C"
    if(j===5){s.layers=[{el:"Au",nm:600}];s.depth=0}
    if(j===6)s.depth=[0,40,79,60][k]
    opened=j===7&&k===3
    refresh()
    if(j===7&&k>=2)fit(false)
    view.view(j===3?"装置":step.camera)
    $("lab").dataset.chapter=String(j)
    $("lab").dataset.step=step.id
  }
  // Keep the scrubber attached when a drag crosses chapter boundaries.
  const activeDeck=$("deck")
  part=-1
  const nextPanel=document.createElement("div")
  nextPanel.innerHTML=`<div id="scaleScene"></div><div id="cue"><small>ATOMIC LAB　 /　 0${j+1}　${step.title}</small><h1>${step.heading}</h1><span id="caption"></span><aside id="extra">${notes[j]}</aside><div id="math"></div><div id="eq"></div></div>
  <div id="deck"><input aria-label="课程进度" type="range" id="seek" min="0" max="${total}" step=".1" value="${course[guide].start+elapsed}"><div class="row"><select aria-label="讲解方式" id="reading"><option value="show">课堂演示</option><option value="study" ${study?"selected":""}>自主学习</option></select>${btn("captions","字幕")}${btn("advance","连续")}<select aria-label="章节" id="chapter">${titles.map((t,n)=>'<option '+(n===j?'selected':'')+' value="'+n+'">'+(n+1)+' '+t+'</option>').join("")}</select>
  ${btn("prev","←")}${btn("pause",auto?"暂停":"播放",true)}${btn("next","→")}${btn("again","重播")}<select id="rate">${[.5,1,1.5,2].map(v=>'<option '+(v===rate?'selected':'')+' value="'+v+'">'+v+'×</option>').join("")}</select><span id="stamp"></span>${btn("explore","接管")}${btn("screen","全屏")}${btn("hide","隐藏")}${btn("exit","退出")}</div></div>`
  if(activeDeck){
    $("cue").replaceWith(nextPanel.querySelector("#cue")!)
    $("scaleScene").replaceWith(nextPanel.querySelector("#scaleScene")!)
    ;($("chapter") as HTMLSelectElement).value=String(j)
    $("pause").textContent=auto?"暂停":"播放"
  }else panel.replaceChildren(...Array.from(nextPanel.children))
  if(j===6){
    $("scaleScene").innerHTML='<svg viewBox="0 0 560 245"><g id="film"></g></svg>'
  }
  if(scene===0&&actionIndex===1){
    $("scaleScene").innerHTML='<svg viewBox="-350 -230 700 460"><defs><radialGradient id="cloud"><stop stop-color="#fed894"/><stop offset=".12" stop-color="#6ddac6" stop-opacity=".65"/><stop offset="1" stop-color="#6ddac6" stop-opacity=".03"/></radialGradient></defs><g id="lattice">'+Array.from({length:225},(_,q)=>'<circle cx="'+((q%15-7)*54)+'" cy="'+((Math.floor(q/15)-7)*54)+'" r="27" fill="url(#cloud)"/>').join("")+'</g><g id="nucleons">'+Array.from({length:79},(_,q)=>'<circle cx="'+(12*Math.sqrt(q)*Math.cos(q*2.4))+'" cy="'+(12*Math.sqrt(q)*Math.sin(q*2.4))+'" r="8" fill="'+(q%2?"#92b7cd":"#e98a63")+'"/>').join("")+'</g></svg>'
  }
  updateReading()
  action("captions",()=>{subtitles=!subtitles;updateReading()})
  action("advance",()=>{hold=!hold;updateReading()})
  change("reading",v=>{
    study=v==="study";hold=study;subtitles=true;updateReading()
  })
  change("chapter",v=>{guide=course.findIndex(t=>t.j===+v);teach()})
  change("rate",v=>rate=parseFloat(v))
  const seek=$("seek") as HTMLInputElement
  seek.oninput=()=>{
    auto=false
    const {g,offset}=locate(+seek.value)
    if(g!==guide){guide=g;teach()}
    elapsed=offset
    $("pause").textContent="播放"
  }
  seek.onpointerdown=()=>{auto=false;$("pause").textContent="播放"}
  $("deck").onpointerenter=()=>$("lab").classList.remove("quiet")
  action("pause",()=>{
    if(!auto&&elapsed>=course[guide].duration){guide=(guide+1)%course.length;auto=true;teach();return}
    auto=!auto;$("pause").textContent=auto?"暂停":"播放"})
  action("hide",()=>$("lab").classList.toggle("quiet"))
  action("screen",()=>$("full").click())
  action("prev",()=>{guide=Math.max(0,guide-1);teach()})
  action("next",()=>{if(guide+1<course.length){guide++;if(hold)auto=true;teach()}})
  action("again",()=>{auto=true;teach()})
  action("explore", () => {
    if(s.opts.includes("inertia")||s.opts.includes("family"))s.opts=init().opts
    free = true;
    refresh();
    teach(false);
  });
  action("exit", () => {
    if(s.opts.includes("inertia")||s.opts.includes("family"))s.opts=init().opts
    guide = -1;
    refresh();
    teach();
  });
}
for (let j = 0; j < 4; j++)
  action("m" + j, () => {
    guide = -1;
    teach();
    switchTo(j);
  });
function derive(){
  guide=-1; free=false;teach()
  lab.classList.remove("rightOff","leftOff")
  const current=single()?{energy:s.energy,el:s.el,b:s.b,proton:s.proton,fixed:s.fixed}:null
  switchTo(1)
  Object.assign(s,{fixed:false},current,{sub:"圆环映射"})
  refresh();setPlay(!matchMedia("(prefers-reduced-motion: reduce)").matches)
}
action("derive",derive)
action("teach", () => {
  guide = 0;auto=true;
  free = false;
  teach();
});
action("play", () => {
  once = false;
  setPlay(!playing);
});
action("step", () => {
  if (s.mode === 1 && !single() && !geo()) {
    setPlay(false);
    clock+=.08;batch(Math.min(1e6, stats.N + 1));
  } else {
    i = 0;
    once = true;
    setPlay(true);
  }
});
action("reset", () => {
  i = 0;clock=0;
  setPlay(false);
  if(compact()){switchTo(2);return}
  if (s.mode === 1 && !single() && !geo()) batch(0);
  else {
    prior = [];
    refresh();
  }
});
action("closest", closest);
action("view", () => {
  view.view(single() ? "自由" : "装置");
  ($("camera") as HTMLSelectElement).selectedIndex = 0;
});
action("full", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else lab.requestFullscreen();
});
for (const key of ["left", "right"])
  action(key+"Btn",()=>{
    const off=lab.classList.toggle(key+"Off")
    $(key+"Btn").setAttribute("aria-expanded",String(!off))
    output()
  })
action("theme", () => {
  const isDark = lab.classList.toggle("dark");
  ($("logo") as HTMLImageElement).src = isDark ? dark : mark;
});
change("speed", (v) => (speed = parseFloat(v)));
const dialog = $("export") as HTMLDialogElement;
action("why",()=>($("explain") as HTMLDialogElement).showModal());
action("save", () => dialog.showModal());
action("close", () => dialog.close());
function download(name: string, data: string, mime = "text/plain") {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([data], { type: mime }));
  a.download = "atomic-" + name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
action("png", () => {
  view.draw(i);
  const a = document.createElement("a");
  a.download = "atomic.png";
  a.href = view.canvas.toDataURL();
  a.click();
});
action("svg", () => {
  if(compact()&&$("spectrumBox")){
    const svg=$("spectrumBox").querySelector("svg")!.cloneNode(true) as SVGSVGElement
    svg.setAttribute("color","#334e59")
    download("spectrum.svg",svg.outerHTML,"image/svg+xml");return
  }
  const plots = [...document.querySelectorAll("#right svg[data-plot]")];
  const graphs = plots.map(
    (el, k) =>
      '<g transform="translate(0 ' +
      k * 174 +
      ')"><text x="10" y="14" font-size="10" fill="#345">' +
      el.previousElementSibling?.textContent +
      "</text>" +
      el.outerHTML.replace("<svg ", '<svg width="340" height="141" y="20" ') +
      "</g>",
  );
  download(
    "charts.svg",
    '<svg xmlns="http://www.w3.org/2000/svg" width="680" height="' +
      plots.length * 348 +
      '" viewBox="0 0 340 ' +
      plots.length * 174 +
      '"><rect width="100%" height="100%" fill="white"/>' +
      graphs.join("") +
      "</svg>",
    "image/svg+xml",
  );
});
action("json", () =>
  download("config.json", JSON.stringify(s, null, 2), "application/json"),
);
action("csv", () => {
  let rows: (number | string)[][];
  if (single())
    rows = [
      [
        "time_ys",
        "x_fm",
        "y_fm",
        "target_x",
        "target_y",
        "vx_c",
        "vy_c",
        "target_vx",
        "target_vy",
        "r_fm",
        "K_MeV",
        "U_MeV",
        "recoil",
        "E_MeV",
        "L",
        "F_MeV_fm",
      ],
      ...path.map((q) => Object.values(q)),
    ];
  else if (s.mode === 1)
    rows = geo()
      ? [
          ["b_fm", "theta_cm_deg"],
          ...[s.b, s.b + s.db].map((b) => [b, p.cm(b) / D]),
        ]
      : [
          [
            "theta_lab_deg",
            "count",
            "thomson",
            "sum_w2",
            "expected",
            "sr",
            "theory_fm2_sr",
            "mc_fm2_sr",
          ],
          ...stats.bins.map((q) => [
            ...Object.values(q),
            (q.count * stats.area) / (stats.N || 1) / q.omega,
          ]),
        ];
  else
    rows = [
      [
        "energy_keV",
        "observed",
        "prediction",
        "residual",
        ...shown().map((l) => l.el + "_" + l.nm + "nm"),
      ],
      ...obs.map((v, j) => [
        5 * j + 2.5,
        v,
        pred.total[j],
        v - pred.total[j],
        ...pred.parts.map((a) => a[j]),
      ]),
    ];
  download("data.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv");
});
action("load", () => $("file").click());
change("file", async () => {
  const f = $("file") as HTMLInputElement;
  try {
    const obj = JSON.parse(await f.files![0].text());
    function valid(a: any, b: any): boolean {
      return (
        a !== null &&
        typeof a === typeof b &&
        (typeof b === "object"
          ? Array.isArray(a) === Array.isArray(b) &&
            Object.keys(b).every((k) => valid(a[k], b[k]))
          : typeof a !== "number" || Number.isFinite(a))
      );
    }
    if (!obj || typeof obj !== "object") throw Error();
    const t = init();
    for (const key of ["layers", "guess"] as const) {
      const a = obj[key];
      if (
        !Array.isArray(a) ||
        !a.length ||
        a.length > 4 ||
        a.some(
          (l) =>
            !elList.includes(l.el) ||
            !Number.isFinite(l.nm) ||
            l.nm < 0 ||
            l.nm > 650,
        ) ||
        a.at(-1).nm < 1
      )
        throw Error();
      t[key] = a;
    }
    if (!Array.isArray(obj.opts) || obj.opts.length > 12) throw Error();
    t.opts = obj.opts;
    const inside = (v: number, l: number, h: number) =>
      Number.isFinite(v) && v >= l && v <= h;
    if (
      !inside(obj.angle, 10, 174) ||
      !inside(obj.mass, 10, 210) ||
      !inside(obj.seed, 1, 999999) ||
      !valid(obj, t) ||
      !Array.isArray(obj.opts) ||
      !obj.opts.every((k: string) => Object.hasOwn(displays, k)) ||
      !elList.includes(obj.el) ||
      ![0, 1, 2, 3].includes(obj.mode) ||
      ![0, 1, 2].includes(obj.task) ||
      !["微观", "圆环映射","统计验证", "模型对照", "装置"].includes(obj.sub) ||
      !inside(obj.c.angle, 140, 179) ||
      !inside(obj.c.energy, 1, 4) ||
      !inside(obj.c.res, 6, 50) ||
      !inside(obj.c.tilt, -25, 25) ||
      !inside(obj.c.sr, 0.5, 8) ||
      !inside(obj.c.dose, 1e9, 3e11) ||
      !inside(obj.depth, 0, thickness(obj.layers)) ||
      !inside(obj.energy, 1, 10) ||
      !inside(obj.width, 1, 500) ||
      !inside(obj.b, 0, 220) ||
      !inside(obj.db, 1, 50) ||
      !inside(obj.n, 0, 1000001)
    )
      throw Error();
    const requested = obj.n;
    s = obj;
    setPlay(false);
    opened = false;
    prior = [];
    guide = -1;
    teach();
    refresh();
    if (s.mode === 1 && !single() && !geo()) batch(requested);
    dialog.close();
  } catch {
    alert("参数文件无效，请选择本实验导出的 JSON");
  } finally {
    f.value = "";
  }
});
let slowFrames=0,last = performance.now(),
  phase = i;
let visible = true;
new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(
  $("stage"),
);
document.addEventListener("keydown",e=>{
 if(guide<0||free)return
 if((e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) && e.code.startsWith("Arrow"))return
 const id:Record<string,string>={Space:"pause",KeyC:"captions",KeyH:"hide",ArrowRight:"next",ArrowLeft:"prev",KeyF:"screen",KeyR:"again",Escape:document.fullscreenElement?"screen":"exit"}
 if(id[e.code]){e.preventDefault();$(id[e.code]).click()}
})
function lessonFrame(dt:number){
 if(auto)elapsed+=dt*rate
 const duration=course[guide].duration
 if(elapsed>=duration&&auto){
   if(hold||guide===course.length-1){
     elapsed=duration;auto=false
     $("pause").textContent=guide===course.length-1?"从头播放":"下一幕"
   }else{
     const remainder=elapsed-duration
     guide++;teach();elapsed=remainder
   }
 }
 const {j,k,scene:[scene,actionIndex]}=course[guide]
 const u=Math.min(.999999,elapsed/course[guide].duration)
 const text=narration(guide,elapsed)
 $("cue").classList.toggle("silent",!text)
 if($("caption").textContent!==text)$("caption").textContent=text
 const tex=equation(guide,u)
 if($("math").dataset.tex!==tex){
   $("math").dataset.tex=tex
   $("math").innerHTML=tex?formula(tex):""
 }
 if(scene===0&&actionIndex===1){
   $("scaleScene").style.opacity=String(Math.min(1,u*4))
   $("lattice").setAttribute("transform","scale("+Math.exp(Math.max(0,u-.23)*6)+")")
   $("nucleons").setAttribute("opacity",String(Math.max(0,(u-.7)*4)))
 }
 const n=Math.min(5,Math.floor(u*(j===2&&k===3?6:5)))
 if(n!==part){
 part=n
 $("eq").innerHTML=""
 const masked=k&&n<4
 if(j===5)$("eq").innerHTML+=["Si","Ti","Cu","Ag","Au" ].slice(0,Math.min(5,n+1)).map(el=>'<p>'+(masked?"?":el)+'　'+fmt(2000*factor(materials[el as El][1],170*D),1)+' keV</p>').join("")
 if(scene===0&&actionIndex===1)view.view(n<2?"装置":"核中心")
 if(j===3&&k===0)view.view(n<2?"俯视":"装置")
 if(scene===0&&actionIndex===1)$("eq").innerHTML+="层次示意 · 非等比　"+["mm","μm","nm","pm","fm","fm"][n]
 if(j===2&&k===3){s.b=[200,100,60,30,10,0][Math.min(5,Math.floor(u*6))];recompute()}
 if(j===3&&k===1){s.db=40-7*n;recompute();view.view(n<2?"束流":"装置")}
 if(j===3&&k===3){s.db=[12,12,10,6,2][n];recompute()}
 if(j===3&&k===4)batch([1000,5000,10000,50000,100000,100000][n])
 if(j===6){
   if(k===3){s.layers[0].nm=80+n*30;recompute()}
   const width=s.layers[0].nm
   const points=[0,width/2,width-1].map(z=>ray(s.c,s.layers,z))
   const scale=135/220
   const filmBottom=60+width*scale
   $("film").innerHTML='<rect x="0" y="60" width="560" height="'+width*scale+'" fill="#906e3c"/><rect x="0" y="'+filmBottom+'" width="560" height="'+(245-filmBottom)+'" fill="#365979"/><text x="9" y="80">Au</text><text x="9" y="'+(filmBottom+21)+'">Si</text>'+
    points.slice(0,k+1).map((q,t)=>{
      const x=86+t*173,y=60+scale*q.depth,color=["#ffcb73","#76edcf","#95c3ff"][t]
      return '<g stroke="'+color+'" stroke-width="2"><path id="route'+t+'" d="M'+x+' 29V'+y+'L'+(x+(y-29)*Math.tan(10*D))+' 29" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="'+color+'"/><circle id="ion'+t+'" r="5" fill="white"/></g><text x="'+(x-39)+'" y="19">'+fmt(q.out,1)+' keV</text>'
    }).join("")

   $("eq").innerHTML+=points.slice(0,k+1).map((q,t)=>'<div style="font-size:15px;color:'+['#ffcb73','#76edcf','#95c3ff'][t]+'">'+q.depth+' nm　'+[q.pre,q.post,q.out].map(e=>fmt(e,1)).join(' → ')+' keV</div>').join('')
 }
 if(j===5){
   const es:El[]=["Si","Ti","Cu","Ag","Au"]
   const current=es[Math.min(4,n)]
   s.layers=[{el:current,nm:600}];recompute()
   $("eq").innerHTML+='<svg width="405" height="84" viewBox="0 0 405 84"><path d="M5 48H400" stroke="#8faeb7"/>'+es.slice(0,n+1).map(el=>{
     const x=10+(2000*factor(materials[el][1],170*D)-1000)*.43
     return '<path stroke="#7edccc" stroke-width="3" d="M'+x+' 48v-27"/><text text-anchor="middle" font-size="14" fill="white" x="'+x+'" y="70">'+(masked?"?":el)+'</text>'
   }).join("")+'</svg>'
 }
 }
 if(j===6)for(let t=0;t<=Math.min(k,2);t++){
   const route=$("route"+t) as unknown as SVGPathElement
   const xy=route.getPointAtLength(route.getTotalLength()*(u*2%1))
   $("ion"+t).setAttribute("transform","translate("+xy.x+" "+xy.y+")")
 }
 clock=tracking?Math.min(.975,elapsed<5?.31+.124*elapsed:elapsed<12?.93:.03+(elapsed-12)*.115)
   :j===0?(course[guide].start+elapsed)/2.6
   :j===1&&k<2?(course[guide].start-43)/4+elapsed/4:u*4
 i=j===2&&(k===4||k===6)?Math.min(200,Math.round(u*400)):Math.round(u*400)
 if(j===3&&k<4)i=Math.round(400*Math.min(1,(elapsed%7)/5))
 if(j===2&&k===3)i=Math.round(400*((u*6)%1))
 tick()
 ;($("seek") as HTMLInputElement).value=String(course[guide].start+elapsed)
 $("stamp").textContent=(guide+1)+" / "+course.length+" · "+timecode(course[guide].start+elapsed)+" / "+timecode(total)
}
import {stops} from "./stops"
let stopIndex=-1, walkTime=0, rolling=false, checkpoint=-1, manualWalk=false
const tour=document.createElement("section")
tour.id="walk"
tour.innerHTML='<div class="walkRow"><b id="walkCount"></b>'+btn("leaveWalk","退出")+'</div><select aria-label="选择推导" id="walkSelect">'+stops.map((v,n)=>'<option value="'+n+'">'+(n+1)+' · '+v[1]+'</option>').join("")+'</select><progress id="walkBar" max="360"></progress><div class="walkRow">'+btn("walkBack","上一步")+btn("walkRun","暂停推导",true)+btn("walkNext","下一步")+'</div><div id="walkText"></div><strong id="walkValue"></strong>'
function pauseWalk(){
  rolling=false;setPlay(false)
  $("walkRun").textContent=walkTime>=20?"重播":"继续推导"
}
function leaveWalk(){
  if(stopIndex<0)return
  pauseWalk();stopIndex=-1;tour.remove()
  $("walkStart").classList.remove("active")
}
function goWalk(n:number,run:boolean){
  if(n<0||n>=stops.length)return
  guide=-1;free=false;teach()
  const [mode,,goal,text,first,lastEq]=stops[n]
  manualWalk=false;delete tour.dataset.fitted;stopIndex=n;walkTime=0;rolling=run;checkpoint=-1
  tracking=false;layout="截面";clock=0;note="";magnify=false;zoom=false
  lab.classList.remove("leftOff","rightOff")
  prior=[];opened=false;once=false;i=200;A=1400;B=1950;active="A"
  s={...init(),mode,energy:2,cm:true,fixed:false,b:n===0?0:60,db:n<=7?40:1}
  if(mode===1)s.sub="圆环映射"
  Object.assign(s.c,{energy:2,angle:170,tilt:0,res:n===17?15:6})
  s.layers[0]={el:n===12?"Cu":"Au",nm:n===16?160:80}
  s.depth=n===14?40:n===15?79:n===16?159:0
  setPlay(run&&mode<2)
  refresh()
  $("walkStart").classList.add("active")
  $("walkCount").textContent=["单粒子散射","微分截面","背散射能谱","盲样分析"][mode]+" · "+(n+1)+" / "+stops.length
  $("walkText").innerHTML="<p><b>实验目的</b>　"+goal+"</p>"+formula(first)+"<p><b>推导依据</b>　"+text+"</p>"+'<div id="walkResult">'+formula(lastEq)+'</div>'
  $("walkRun").textContent=run?"暂停推导":"继续推导"
  ;($("walkSelect") as HTMLSelectElement).value=String(n)
  ;($("walkBack") as HTMLButtonElement).disabled=n===0
  ;($("walkNext") as HTMLButtonElement).disabled=n===stops.length-1
  $("left").scrollTop=0
  walkFrame(0)
}
function walkFrame(dt:number){
  const n=stopIndex
  walkTime+=dt
  if(walkTime>=20){
    if(n<stops.length-1)return goWalk(n+1,true)
    walkTime=20;pauseWalk()
  }
  ;($("walkBar") as HTMLProgressElement).value=n*20+walkTime
  $("walkResult").hidden=walkTime<6&&rolling
  const f=Math.min(1,Math.max(0,(walkTime-3)/10))
  const k=Math.round(f*(n===15?10:40))
  if(checkpoint===k)return
  checkpoint=k
  if(n===4||n===7){
    if(n===4)s.b=60+1.5*k
    else s.db=Math.max(1,40-k)
    panels();recompute()
  }
  if(n===13||n===14){s.depth=(n===13?0:40)+k*(n===13?1:.975);output()}
  if(n===15){s.layers[0].nm=80+8*k;s.depth=s.layers[0].nm-1;panels();recompute()}
  if(n===16&&k>=20&&s.c.res===6){s.c.res=30;panels();recompute()}
  if(n===17){
    if(k>=16&&!tour.dataset.fitted){tour.dataset.fitted="yes";fit(false)}
    if(k>=40&&!opened){opened=true;output()}
  }
  walkValue()
}
function walkValue(){
  if(stopIndex<0)return
  const q=s.mode===2?ray(s.c,s.layers,s.depth):null
  $("walkValue").textContent=single()?"b = "+s.b+" fm · θ = "+fmt(p.cm(s.b)/D)+"°":geo()?"b = "+s.b+" fm · Δb = "+s.db+" fm":q?q.el+" · "+fmt(q.depth,1)+" nm → "+fmt(q.out,1)+" keV":"预测厚度 "+s.guess[0].nm+" nm"+(opened?" · 真值 "+mystery(s.task,s.seed)[0].nm+" nm":"")
}
action("walkStart",()=>stopIndex<0?goWalk(0,true):leaveWalk())
tour.querySelector("#walkSelect")!.addEventListener("change",e=>goWalk(+(e.target as HTMLSelectElement).value,rolling))
tour.addEventListener("click",e=>{
  const id=(e.target as HTMLElement).id
  if(id==="leaveWalk")leaveWalk()
  if(id==="walkBack"||id==="walkNext")goWalk(stopIndex+(id==="walkBack"?-1:1),rolling)
  if(id==="walkRun"){
    if(rolling){pauseWalk();$("walkResult").hidden=false}
    else if(walkTime>=20)goWalk(0,true)
    else if(manualWalk)goWalk(stopIndex,true)
    else {rolling=true;setPlay(s.mode<2);$("walkRun").textContent="暂停推导"}
  }
})
lab.addEventListener("click",e=>{
  if(stopIndex<0)return
  const target=e.target as HTMLElement
  if(target.closest("nav button:not(#walkStart),#reset,#load"))leaveWalk()
  else if(!target.closest("#walk")&&target.closest("main button,footer button"))pauseWalk()
},true)
for(const name of ["pointerdown","input","change"])lab.addEventListener(name,e=>{
  if(stopIndex<0)return
  const target=e.target as HTMLElement
  if(!target.closest("#walk")&&target.closest("main,footer")){
    pauseWalk();manualWalk=true;$("walkRun").textContent="重播本段";$("walkResult").hidden=false
  }
},true)
document.addEventListener("keydown",e=>{
  if(stopIndex<0||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
  if(e.code==="Escape"&&!document.fullscreenElement)leaveWalk()
  else if(e.code==="ArrowLeft"||e.code==="ArrowRight"){e.preventDefault();goWalk(stopIndex+(e.code==="ArrowLeft"?-1:1),rolling)}
})

function loop(now: number) {
  const dt = Math.min(guide>=0&&!free?1:0.1, (now - last) / 1000);
  last = now; if(rolling&&!document.hidden)walkFrame(dt);
  if (!document.hidden && (visible || layout==="能谱")) {
    if(playing&&guide<0&&s.mode===1&&visible&&!geo()&&!single()&&count>1000){
      slowFrames=dt>.042?slowFrames+1:Math.max(0,slowFrames-1)
      if(slowFrames>50){
        count=count===20000?5000:1000;slowFrames=0
        
        drawScene()
      }
    }
    if(guide>=0&&!free)lessonFrame(dt)
    else if (playing) {
      clock+=dt*speed/(tracking?9:2.6)
      if (Math.abs(phase - i) > 1) phase = i;
      phase += dt * 58 * speed;
      if (phase >= 400) {
        phase = once ? 400 : 0;
        if (once) setPlay(false);
      }
      i = Math.round(phase);
      tick();
      counter += dt * speed;
      if (counter > 0.7 && !job) {
        counter = 0;
        if (s.mode === 1 && !geo() && !single() && stats.N < 1e6)
          batch(Math.min(1e6, stats.N + 10000));
        if (!once && s.mode >= 2 && !compact() && s.c.dose < 3e11) {
          s.c.dose = Math.min(3e11, s.c.dose + 1e9);
          for (const key of ["dose", "doseN"]) if($(key))
            ($(key) as HTMLInputElement).value = "" + s.c.dose / 1e9;
          recompute();
        }
      }
    }
    if(visible&&!compact())view.draw(i,clock,s.mode===1&&s.sub==="模型对照");
  }
  requestAnimationFrame(loop);
}
setPlay(playing);
refresh();
requestAnimationFrame(loop);







