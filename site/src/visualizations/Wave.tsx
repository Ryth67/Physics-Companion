import { useRef, useCallback } from "react";
import { Pause, Play } from "lucide-react";
import { Formula, useMotion, useScene, useT } from "../ui";

// cos(phase - wt) = cos(phase) cos(wt) + sin(phase) sin(wt)
function lattice(n: number, m: number) {
  const re = new Float32Array((n + 1) * (m + 1)),
    im = new Float32Array(re.length);
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = 10 * (i / n - 0.5),
        v = 8 * (j / m - 0.5),
        k = j * (n + 1) + i;
      const envelope = 2.82 * Math.exp(-(u * u + v * v) / 7.3),
        phase = 3.42 * u - 0.83 * v;
      re[k] = envelope * Math.cos(phase);
      im[k] = envelope * Math.sin(phase);
    }
  const row = () => new Float32Array(n + 1);
  return { n, m, re, im, X: row(), Y: row(), oldX: row(), oldY: row() };
}
export default function Wave() {
  const mesh = useRef<ReturnType<typeof lattice> | null>(null);
  const t = useT(),
    [playing, set] = useMotion();
  const aim = useRef([0, 0]),
    angle = useRef([0, 0]);
  const draw = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const dark = document.documentElement.dataset.theme === "dark";
      const dense = w > 540;
      if (mesh.current?.n !== (dense ? 116 : 76))
        mesh.current = dense ? lattice(116, 84) : lattice(76, 54);
      const { n, m, re, im, X, Y, oldX, oldY } = mesh.current;
      const ct = Math.cos(time * 1.05),
        st = Math.sin(time * 1.05);
      const ink = dark ? "112,226,204" : "9,129,118";
      const [a, b] = (angle.current = angle.current.map(
        (v, i) => v + 0.044 * (aim.current[i] - v),
      ));
      const yaw = 0.48 + a,
        pitch = 0.415 + b,
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      const scale = w / 12.35;
      g.translate(w * 0.502, h * 0.536);
      g.lineJoin = "round";
      const axis = (dx: number, dy: number, label: string) => {
        g.save();
        g.lineWidth = 0.8;
        g.strokeStyle = dark ? "#78a9a1" : "#7b9e99";
        g.setLineDash([3, 5]);
        g.beginPath();
        g.moveTo(-dx * 0.82, -dy * 0.82);
        g.lineTo(dx, dy);
        g.stroke();
        g.setLineDash([]);
        g.translate(dx, dy);
        g.save();
        g.rotate(Math.atan2(dy, dx));
        g.beginPath();
        g.moveTo(-6, -2.5);
        g.lineTo(0, 0);
        g.lineTo(-6, 2.5);
        g.stroke();
        g.restore();
        g.fillStyle = dark ? "#a4dad3" : "#396961";
        g.font = "italic " + (w < 480 ? 14 : 18) + "px Georgia";
        g.fillText(label, dx ? -2 : 9, dy < 0 ? -6 : 17);
        g.restore();
      };
      axis(0, -h * 0.464, "ψ");
      axis(c * w * 0.51, s * pitch * w * 0.51, "x");
      axis(-s * w * 0.55, c * pitch * w * 0.55, "y");
      // Traverse the lattice from back to front. Height in world units, then orthographic projection.
      const fade = g.createLinearGradient(-w / 2, 0, w / 2, 0);
      for (const [p, k] of [
        [0, 0],
        [0.09, 0.16],
        [0.28, 0.78],
        [0.45, 0.96],
        [0.68, 0.88],
        [0.91, 0.23],
        [1, 0],
      ])
        fade.addColorStop(p, "rgba(" + ink + "," + k + ")");
      const surface = g.createLinearGradient(-w * 0.44, 0, w * 0.44, 0);
      const tint = dark ? "19,51,48" : "218,241,235";
      for (const [p, k] of [
        [0, 0],
        [0.34, 0.72],
        [0.56, 0.94],
        [0.97, 0],
      ])
        surface.addColorStop(p, "rgba(" + tint + "," + k + ")");
      for (let j = 0; j <= m; j++) {
        const v = 8 * (j / m - 0.5);
        for (let i = 0; i <= n; i++) {
          const u = 10 * (i / n - 0.5);
          const k = j * (n + 1) + i,
            z = re[k] * ct + im[k] * st;
          X[i] = scale * (u * c - v * s);
          Y[i] = scale * ((u * s + v * c) * pitch - z);
        }
        const depth = Math.min(1, Math.min(j, m - j) / (m * 0.27));
        if (j) {
          g.beginPath();
          g.moveTo(X[0], Y[0]);
          for (let i = 1; i <= n; i++) g.lineTo(X[i], Y[i]);
          for (let i = n; i >= 0; i--) g.lineTo(oldX[i], oldY[i]);
          g.globalAlpha = depth * 0.94;
          g.fillStyle = surface;
          g.fill();
          g.beginPath();
          for (let i = 0; i <= n; i++) {
            g.moveTo(oldX[i], oldY[i]);
            g.lineTo(X[i], Y[i]);
          }
          g.strokeStyle = fade;
          g.globalAlpha = depth * 0.65;
          g.lineWidth = 0.78;
          g.stroke();
        }
        g.beginPath();
        for (let i = 0; i <= n; i++) g.lineTo(X[i], Y[i]);
        g.globalAlpha = depth * 0.84;
        g.strokeStyle = fade;
        g.lineWidth = 0.83;
        g.stroke();
        oldX.set(X);
        oldY.set(Y);
      }
    },
    [],
  );
  const { ref } = useScene(draw, playing);
  return (
    <figure className="wave">
      <canvas
        ref={ref}
        aria-label={t(
          "高斯包络内传播的二维余弦波",
          "Cosine wave moving through a Gaussian envelope",
        )}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" && playing)
            aim.current = [
              (e.nativeEvent.offsetX / e.currentTarget.clientWidth - 0.5) *
                0.16,
              (e.nativeEvent.offsetY / e.currentTarget.clientHeight - 0.5) *
                0.1,
            ];
        }}
        onPointerLeave={() => (aim.current = [0, 0])}
      />
      <figcaption>
        <Formula
          tex={String.raw`\psi(x,y,t) = A\,e^{-\frac{x^2+y^2}{2\sigma^2}}\cos(k_x x+k_y y-\omega t)`}
        />
        <button
          className="round"
          onClick={() => set(!playing)}
          aria-label={
            playing ? t("暂停波包", "Pause wave") : t("播放波包", "Play wave")
          }
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
      </figcaption>
    </figure>
  );
}
