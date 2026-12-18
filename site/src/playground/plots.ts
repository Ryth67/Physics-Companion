import { oscillator, spacing, intensity, tau } from "./physics";
import type { T } from "../ui";
export function drawPlot(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  params: number[],
  t: T,
  optics: boolean,
) {
  const dark = document.documentElement.dataset.theme === "dark";
  const main = dark ? "#65d6c8" : "#157b72",
    alt = dark ? "#f2b27b" : "#b76333",
    ink = dark ? "#e1efeb" : "#223b36",
    muted = dark ? "#98b7b2" : "#58716f",
    grid = dark ? "#344941" : "#dce6e3";
  const small = w < 540,
    pad = small ? 16 : 32;
  function line(
    x: number,
    y: number,
    x2: number,
    y2: number,
    color = grid,
    width = 1,
  ) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
  }
  function dot(x: number, y: number, c = main, r = 4) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
  }
  function label(
    value: string,
    x: number,
    y: number,
    color = muted,
    align: CanvasTextAlign = "left",
    size = 12,
  ) {
    g.fillStyle = color;
    g.font = size + 'px Inter, "Microsoft YaHei", sans-serif';
    g.textAlign = align;
    g.fillText(value, x, y);
  }
  function curve(
    n: number,
    x: (q: number) => number,
    y: (q: number) => number,
    c: string,
    width = 1.9,
  ) {
    g.beginPath();
    for (let i = 0; i <= n; i++) g.lineTo(x(i / n), y(i / n));
    g.strokeStyle = c;
    g.lineWidth = width;
    g.stroke();
  }
  function dash(x: number, y: number, x2: number, y2: number) {
    g.setLineDash([4, 4]);
    line(x, y, x2, y2, muted);
    g.setLineDash([]);
  }
  if (optics) {
    const [nm] = params,
      dx = spacing(params),
      width = w - 2 * pad;
    const hue =
      nm < 490
        ? 270 - (nm - 400) * 0.9
        : nm < 580
          ? 189 - (nm - 490) * 1.49
          : Math.max(0, 55 - (nm - 580) * 0.8);
    // Discrete zoom keeps adjacent fringes visible without cancelling slider movement.
    const half = dx <= 1 ? 4 : dx <= 8 ? 10 : 25;
    const pos = (q: number) => (q - 0.5) * 2 * half;
    label(
      t("观察屏 · 等强相干光", "Screen · equal coherent beams"),
      pad,
      31,
      ink,
    );
    g.fillStyle = "#061418";
    g.fillRect(pad, 52, width, 132);
    for (let i = 0; i < width; i++) {
      const I = intensity(pos(i / width), dx);
      g.fillStyle = "hsla(" + hue + ",92%,60%," + I + ")";
      g.fillRect(pad + i, 52, 1, 132);
    }
    label(t("相对光强", "Relative intensity") + "   I / Iₘₐₓ", pad, 231, ink);
    const low = h - 52,
      amp = low - 265;
    for (let j = 0; j < 5; j++) {
      const x = pad + (width * j) / 4;
      line(x, 255, x, low);
      label(pos(j / 4).toFixed(1), x, low + 19, muted, "center");
    }
    label("y  (mm)", w / 2, h - 9, muted, "center");
    line(pad, low, w - pad, low);
    line(pad, 265, w - pad, 265);
    const next = w / 2 + (dx * width) / (2 * half);
    dash(w / 2, 184, w / 2, 265);
    dash(next, 184, next, 265);
    line(w / 2, 247, next, 247, main, 2);
    label("Δx", (w / 2 + next) / 2, 237, main, "center");
    curve(
      Math.ceil(width * 1.5),
      (q) => pad + q * width,
      (q) => low - amp * intensity(pos(q), dx),
      main,
    );
    return;
  }
  const [m, k, A, deg] = params,
    s = oscillator(params, time);
  const cx = w * 0.55,
    unit = w * 0.36,
    bx = cx + s.x * unit,
    by = 85,
    r = 13 + Math.sqrt(m) * 4;
  label(t("水平无摩擦轨道", "Frictionless track"), pad, 27, ink);
  label("t = " + time.toFixed(2) + " s", w - pad, 27, main, "right");
  line(pad, by + 24, w - pad, by + 24, muted);
  line(pad, by - 30, pad, by + 24, muted, 3);
  for (let i = 0; i < 6; i++)
    line(pad - 7, by - 23 + i * 9, pad, by - 30 + i * 9, muted);
  dash(cx, 43, cx, 118);
  const coils = 13,
    span = bx - pad - r;
  curve(
    312,
    (q) => pad + q * span + Math.sin(tau * coils * q) * 3,
    (q) =>
      by + Math.cos(tau * coils * q) * Math.min(13, 5 + 2 * Math.sqrt(k / 4)),
    main,
    1.8,
  );
  g.fillStyle = main;
  g.beginPath();
  g.roundRect(bx - r, by + 24 - 2 * r, 2 * r, 2 * r, 5);
  g.fill();
  label("m", bx, by + 28 - r, dark ? "#122" : "white", "center", 14);
  label("0", cx, 127, muted, "center");
  for (const a of [-1, 1])
    label(a === 1 ? "+A" : "−A", cx + a * A * unit, 127, main, "center");
  const seconds = 6,
    start = Math.floor(time / seconds) * seconds;
  const range = w - 2 * pad,
    phi = (deg * Math.PI) / 180;
  for (let j = 0; j < 2; j++) {
    const cy = 199 + j * 110,
      lim = j ? Math.max(1, Math.ceil(s.omega)) : 1,
      c = j ? alt : main;
    const value = (q: number) =>
      A *
      (j
        ? -s.omega * Math.sin(s.omega * (start + q * seconds) + phi)
        : Math.cos(s.omega * (start + q * seconds) + phi));
    label(
      j ? t("速度", "Velocity") : t("位移", "Displacement"),
      pad,
      cy - 41,
      ink,
    );
    label(
      j ? "v = " + s.v.toFixed(2) + " m/s" : "x = " + s.x.toFixed(2) + " m",
      w - pad,
      cy - 41,
      c,
      "right",
    );
    for (let i = 0; i <= seconds; i++) {
      const x = pad + (i * range) / seconds;
      line(x, cy - 33, x, cy + 33);
      if (j) label(start + i + "s", x, cy + 48, muted, "center", 10);
    }
    line(pad, cy, w - pad, cy);
    curve(
      420,
      (q) => pad + q * range,
      (q) => cy - (33 * value(q)) / lim,
      c,
    );
    const marker = pad + ((time - start) / seconds) * range;
    dash(marker, cy - 33, marker, cy + 33);
    dot(marker, cy - ((j ? s.v : s.x) * 33) / lim, c);
  }
  line(pad, 377, w - pad, 377);
  const mid = w * (small ? 0.56 : 0.58),
    px = (mid + w - pad) / 2,
    py = 469,
    rad = Math.min(52, (w - pad - mid) * 0.39);
  label(
    t("机械能", "Energy") + "  " + (s.kinetic + s.potential).toFixed(2) + " J",
    pad,
    406,
    ink,
  );
  const space = mid - pad - 25;
  [s.kinetic, s.potential].forEach((val, i) => {
    const y = 435 + i * 49;
    label(i ? t("势能", "Potential") : t("动能", "Kinetic"), pad, y);
    label(val.toFixed(2) + " J", pad + space, y, ink, "right");
    line(pad, y + 15, pad + space, y + 15, grid, 7);
    line(
      pad,
      y + 15,
      pad + (space * val) / ((k * A * A) / 2),
      y + 15,
      i ? main : alt,
      7,
    );
  });
  label(t("相空间", "Phase space"), px, 406, ink, "center");
  const sx = rad / Math.max(1, s.omega / 3),
    sy = sx / 3;
  line(px - rad, py, px + rad, py);
  line(px, py - rad, px, py + rad);
  label("x", px + rad + 4, py + 5);
  label("v", px + 5, py - rad + 6);
  curve(
    128,
    (q) => px + A * sx * Math.cos(q * tau),
    (q) => py + A * sy * s.omega * Math.sin(q * tau),
    main,
  );
  dot(px + s.x * sx, py - s.v * sy, alt);
}
