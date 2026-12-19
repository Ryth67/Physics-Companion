import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { Experiment } from "./catalog";
import { Formula, useT } from "../ui";
import {
  Graph,
  Trace,
  SignedArea,
  Arrow,
  teal,
  copper,
  sub,
  ink,
} from "./Graph";
import {
  pi,
  f,
  g,
  mix,
  coordinates,
  geometry,
  projection,
  series,
  spectrum,
  integral,
} from "./fourier";
import "../styles/functions.css";

const num = (x: number, d = 3) =>
  (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace("-", "−");
const ticks: [number, string][] = [
  [-pi, "−π"],
  [-pi / 2, "−π/2"],
  [0, "0"],
  [pi / 2, "π/2"],
  [pi, "π"],
];
const symmetric = (max: number): [number, string][] => [
  [-max, "−" + max],
  [0, "0"],
  [max, String(max)],
];
const triangle = String.raw`f(x)=\tfrac{2}{\pi}\arcsin(\sin x)`;
function Slider({
  label,
  min,
  max,
  step = 1,
  v,
  set,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  v: number;
  set: (n: number) => void;
}) {
  return (
    <label className="slider">
      <span>
        {label}
        <output>{num(v, step === 1 ? 0 : 2)}</output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={v}
        step={step}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
function Plane({
  a,
  b,
  geometryMode = false,
}: {
  a: number;
  b: number;
  geometryMode?: boolean;
}) {
  const t = useT();
  const u = geometryMode ? Math.sqrt(2 / 3) : 1;
  const x = 85 * a * u,
    y = -85 * b;
  const angle = Math.atan2(-y, x);
  return (
    <svg
      className="vecPlane"
      viewBox="-180 -144 360 288"
      role="img"
      aria-label={
        geometryMode
          ? t("函数夹角与垂直投影", "Angle and orthogonal projection")
          : t("两个向量首尾相接", "Tip-to-tail vector addition")
      }
    >
      <path d="M-154 0H154M0 -134V134" stroke={sub} strokeOpacity=".5" />
      <path
        d={`M0 ${y}H${x}V0`}
        fill="none"
        stroke={sub}
        strokeDasharray="4 4"
      />
      {geometryMode ? (
        <>
          <path
            d={`M34 0A34 34 0 0 0 ${34 * Math.cos(angle)} ${-34 * Math.sin(angle)}`}
            fill="none"
            stroke={ink}
          />
          <text
            x={50 * Math.cos(angle / 2)}
            y={-50 * Math.sin(angle / 2) + 3}
            fill={ink}
          >
            θ
          </text>
          <Arrow x={85 * u} y={0} color={teal} label="f" />
          <Arrow x={x} y={y} color={copper} label="h" />
          <circle cx={x} cy={0} r="4" fill={copper} />
          <text x={x} y={22} textAnchor="middle" fill={copper} fontSize={16}>
            rf
          </text>
          {a === 0 && <path d="M12 0V-12H0" stroke={teal} fill="none" />}
        </>
      ) : (
        <>
          <Arrow x={x} y={0} color={teal} label={y ? "au" : ""} />
          <g transform={`translate(${x} 0)`}>
            <Arrow x={0} y={y} color={copper} label="" />
          </g>
          <Arrow x={x} y={y} color={ink} label="s" />
          {Math.abs(y) > 38 && (
            <text
              x={x + (x > 0 ? 10 : -10)}
              y={y / 2 + 4}
              textAnchor={x > 0 ? "start" : "end"}
              fill={copper}
            >
              bv
            </text>
          )}
        </>
      )}
      <circle r="3" fill={ink} />
    </svg>
  );
}

function FunctionSpace() {
  const t = useT();
  const [stage, jump] = useState(0),
    [n, N] = useState(8),
    [a, A] = useState(1),
    [b, B] = useState(0.6),
    [r, R] = useState(0.6),
    [w, W] = useState(2),
    [m, M] = useState(1);
  const [focus, point] = useState(2);
  function go(to: number) {
    jump(to);
    document
      .querySelector<HTMLElement>(".pathSteps")
      ?.scrollIntoView({ block: "start" });
  }
  const titles = [
    t("采样与维度", "Sampling"),
    t("线性运算", "Linearity"),
    t("内积与夹角", "Geometry"),
    t("频率投影", "Projection"),
    t("傅里叶重构", "Reconstruction"),
  ];
  const samples = coordinates(n),
    stats = geometry(r),
    probe = projection(w),
    approx = series(m);
  const combination = mix(a, b),
    h = mix(r, 1),
    test = (x: number) => Math.sin(w * x);
  const max = stage === 1 ? 3 : stage === 2 ? 2 : 1;
  const label = t("原函数", "Original");
  const steps = [
    t(
      "拖动采样数。只看这些数，你能判断曲线在两点之间怎样变化吗？",
      "Change the sample count. Can these numbers tell you what happens between samples?",
    ),
    t(
      "改变 a 和 b，比较箭头的相加与每个位置上函数值的相加。",
      "Vary a and b. Compare adding arrows with adding values at each x.",
    ),
    t(
      "试着把夹角调到 90°。两条曲线需要处处错开吗？",
      "Make the angle 90°. Do the curves have to be disjoint?",
    ),
    t(
      "试试频率 1、2 和 3。哪一次正负面积恰好抵消？",
      "Try frequencies 1, 2 and 3. When do the signed areas cancel?",
    ),
    t(
      "每次加入一个正弦基函数。为什么有些步数并不改变曲线？",
      "Add one sine mode at a time. Why do some steps leave the curve unchanged?",
    ),
  ];
  const controls = [
    <Slider
      label={t("采样点数 N", "Samples N")}
      v={n}
      min={2}
      max={64}
      set={(v) => {
        N(v);
        point(Math.min(focus, v - 1));
      }}
    />,
    <>
      <Slider
        label={t("三角波系数 a", "Triangle weight a")}
        v={a}
        min={-1.5}
        max={1.5}
        step={0.05}
        set={A}
      />
      <Slider
        label={t("余弦系数 b", "Cosine weight b")}
        v={b}
        min={-1.5}
        max={1.5}
        step={0.05}
        set={B}
      />
    </>,
    <Slider
      label={t("混入 f 的系数 r", "Weight of f · r")}
      v={r}
      min={-1.5}
      max={1.5}
      step={0.05}
      set={R}
    />,
    <>
      <Slider
        label={t("探测角频率 ω", "Probe frequency ω")}
        v={w}
        min={0.25}
        max={8}
        step={0.05}
        set={W}
      />
      <div className="probeKeys">
        {[1, 2, 3, 5].map((v) => (
          <button key={v} aria-pressed={w === v} onClick={() => W(v)}>
            ω = {v}
          </button>
        ))}
      </div>
    </>,
    <Slider
      label={t("正弦基函数数目 M", "Sine modes M")}
      min={1}
      max={15}
      v={m}
      set={M}
    />,
  ];
  const captions = [
    t(
      "采样向量属于 ℝᴺ。增大 N 可以加密观测，任意有限个样本仍无法唯一确定一般连续函数。",
      "The vector lives in ℝᴺ. More samples give finer observations, but finitely many values cannot determine an arbitrary continuous function.",
    ),
    t(
      "取 u=(1,0)、v=(0,1)。三角波与余弦在 x=π/2、0 这两点的采样恰好是 u、v。",
      "Take u=(1,0) and v=(0,1). Sampling the triangle and cosine at π/2 and 0, in that order, gives exactly u and v.",
    ),
    t(
      "图中的平面由 f 和余弦张成。内积为零意味着乘积的正负积分抵消。",
      "The plane is spanned by f and the cosine. A zero inner product means the signed contributions to the integral cancel.",
    ),
    t(
      "先逐点相乘，再将面积带符号相加。投影系数还需要除以探测波范数的平方。",
      "Multiply pointwise and add signed areas. Divide by the squared norm of the probe to get the projection coefficient.",
    ),
    t(
      "三角波是奇函数，只需正弦项。灰色表示未加入的频率。误差由正交性精确计算。",
      "This odd triangle needs only sine terms. Grey modes are still excluded. Orthogonality gives the exact error.",
    ),
  ];
  return (
    <section className="functions">
      <div className="labHead between">
        <h2>{t("从向量到函数空间", "From Vectors to Function Spaces")}</h2>
        <button
          className="round"
          aria-label={t("重置当前步骤", "Reset current step")}
          onClick={() =>
            [
              () => {
                N(8);
                point(2);
              },
              () => {
                A(1);
                B(0.6);
              },
              () => R(0.6),
              () => W(2),
              () => {
                M(1);
                W(2);
              },
            ][stage]()
          }
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <div className="pathSteps">
        {titles.map((name, i) => (
          <button
            key={i}
            onClick={() => jump(i)}
            aria-label={name}
            aria-current={stage === i ? "step" : undefined}
          >
            <span>0{i + 1}</span>
            <b>{name}</b>
          </button>
        ))}
      </div>
      <p className="promptLine">{steps[stage]}</p>
      <div className="functionDesk">
        <div className="figures">
          <div className="plotKey">
            <span style={{ color: stage === 4 ? sub : teal }}>
              {[label + " f", "a f", "f", "f", label + " f"][stage]}
            </span>
            {stage > 0 && stage < 4 && (
              <span style={{ color: copper }}>
                {["", "b cos x", "h", "sin(ωx)"][stage]}
              </span>
            )}
            {stage === 1 && <span>{t("和", "Sum")} s</span>}
            {stage === 4 && (
              <span style={{ color: teal }}>
                {t("重构", "Sum")} S<sub>{m}</sub>
              </span>
            )}
            {stage === 0 && (
              <span style={{ color: copper }}>
                x<sub>{focus}</sub> = {num(samples[focus].x / pi, 2)}π
              </span>
            )}
          </div>
          <Graph
            label={titles[stage]}
            xrange={[-pi, pi]}
            yrange={[-max * 1.1, max * 1.1]}
            xticks={ticks}
            yticks={symmetric(max)}
            height={stage === 0 ? 253 : 182}
          >
            {({ x, y, path }) => (
              <>
                <Trace
                  d={path(stage === 1 ? (v) => a * f(v) : f)}
                  color={stage === 4 ? sub : teal}
                  dashed={stage === 4}
                />
                {stage === 0 &&
                  samples.map((s, i) => (
                    <g
                      key={i}
                      onPointerEnter={() => point(i)}
                      onClick={() => point(i)}
                    >
                      <line
                        x1={x(s.x)}
                        x2={x(s.x)}
                        y1={y(0)}
                        y2={y(s.y)}
                        stroke={i === focus ? copper : teal}
                        opacity=".55"
                      />
                      <circle
                        cx={x(s.x)}
                        cy={y(s.y)}
                        r={i === focus ? 5 : n > 32 ? 2 : 3.5}
                        fill={i === focus ? copper : teal}
                      />
                    </g>
                  ))}
                {stage > 0 && stage < 4 && (
                  <Trace
                    d={path(
                      stage === 1 ? (v) => b * g(v) : stage === 2 ? h : test,
                    )}
                    color={copper}
                    dashed
                  />
                )}
                {stage === 1 && <Trace d={path(combination)} color={ink} />}
                {stage === 4 && <Trace d={path(approx.value)} />}
              </>
            )}
          </Graph>
          {stage === 0 && (
            <>
              <div className="plotKey">
                {t("向量分量 · 点击定位", "Vector entries · select a sample")}{" "}
                <strong>
                  ℝ<sup>{n}</sup>
                </strong>
              </div>
              <div className="samples">
                {samples.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => point(i)}
                    aria-pressed={focus === i}
                    aria-label={"f(x" + i + ") = " + num(s.y, 2)}
                  >
                    {num(s.y, 2)}
                  </button>
                ))}
              </div>
            </>
          )}
          {stage === 1 && (
            <>
              <div className="plotKey">
                {t("二维向量", "2D vectors")} · s = ({num(a, 2)}, {num(b, 2)})
              </div>
              <Plane a={a} b={b} />
            </>
          )}
          {stage === 2 && (
            <>
              <div className="plotKey">
                {t("函数张成的平面", "Plane spanned by the functions")} · θ ={" "}
                {num(stats.angle, 1)}°
              </div>
              <Plane a={r} b={1} geometryMode />
            </>
          )}
          {stage === 3 && (
            <>
              <div className="plotKey">
                {t("乘积", "Product")} · f(x) sin(ωx)
              </div>
              <Graph
                label={t("正负积分面积", "Signed areas")}
                xrange={[-pi, pi]}
                yrange={[-1.05, 1.05]}
                xticks={ticks}
                yticks={symmetric(1)}
                height={168}
              >
                {({ x, y, path, height }) => (
                  <SignedArea
                    d={path((v) => f(v) * test(v))}
                    left={x(-pi)}
                    right={x(pi)}
                    zero={y(0)}
                    height={height}
                  />
                )}
              </Graph>
            </>
          )}
          {stage === 4 && (
            <>
              <div className="plotKey">
                {t(
                  "有符号频谱 · 点击选择阶数",
                  "Signed spectrum · select a cutoff",
                )}{" "}
                bₙ
              </div>
              <Graph
                label={t("离散正弦系数", "Discrete sine coefficients")}
                xrange={[0.4, 15.6]}
                yrange={[-0.18, 0.88]}
                xticks={[1, 3, 5, 7, 9, 11, 13, 15].map((i) => [i, "" + i])}
                yticks={[
                  [-0.1, "−0.1"],
                  [0, "0"],
                  [0.4, "0.4"],
                  [0.8, "0.8"],
                ]}
                height={160}
              >
                {({ x, y }) => (
                  <>
                    {spectrum.map((c, i) => (
                      <g
                        key={i}
                        style={{ cursor: "pointer" }}
                        onClick={() => M(i + 1)}
                        fill={i >= m ? sub : c < 0 ? copper : teal}
                        opacity={i < m ? 1 : 0.45}
                      >
                        <rect
                          x={x(i + 0.52)}
                          width={x(1) - x(0.04)}
                          y={0}
                          height={160}
                          fill="transparent"
                        />
                        <rect
                          x={x(i + 0.82)}
                          width={x(1) - x(0.64)}
                          y={Math.min(y(0), y(c))}
                          height={Math.abs(y(c) - y(0))}
                        />
                        <circle
                          cx={x(i + 1)}
                          cy={y(c)}
                          r={i === m - 1 ? 4 : 2.4}
                        />
                      </g>
                    ))}
                  </>
                )}
              </Graph>
            </>
          )}
        </div>

        <aside>
          <div className="operation" key={stage}>
            {controls[stage]}
          </div>
          <div className="explain">
            {stage === 0 && (
              <>
                <Formula tex={triangle} />
                <Formula tex={String.raw`x_j=-\pi+\frac{2\pi j}{N}`} />
                <p>j = 0, …, {n - 1}</p>
                <Formula
                  tex={String.raw`\mathbf f_N=(f(x_0),\ldots,f(x_{N-1}))`}
                />
                <strong>
                  f(x<sub>{focus}</sub>) = {num(samples[focus].y)}
                </strong>
                <p>
                  {n === 2
                    ? t(
                        "两个样本全为零，曲线却没有消失。",
                        "Both samples vanish. The curve is still there.",
                      )
                    : t(
                        "把 N 拉回 2，看哪些变化从样本中消失了。",
                        "Try N = 2. Which variations disappear from the samples?",
                      )}
                </p>
              </>
            )}
            {stage === 1 && (
              <>
                <Formula tex={"s(x)=a f(x)+b\\cos x"} />
                <Formula tex={"a\\mathbf u+b\\mathbf v=(a,b)"} />
                <p>
                  s(π/2) = {num(a, 2)}　 s(0) = {num(b, 2)}
                </p>
              </>
            )}
            {stage === 2 && (
              <>
                <Formula tex={"h(x)=r f(x)+\\cos x"} />
                <Formula
                  tex={String.raw`\cos\theta=\frac{\langle f,h\rangle}{\|f\|\|h\|}`}
                />
                <p>
                  ‖f‖ = {num(stats.u)}　 ‖h‖ = {num(stats.v)}
                </p>
                <strong>
                  ⟨f, h⟩ = {num(stats.dot)} ·{" "}
                  {r === 0
                    ? t("正交", "Orthogonal")
                    : r < 0
                      ? t("钝角", "Obtuse")
                      : t("锐角", "Acute")}
                </strong>
                <Formula
                  tex={String.raw`\operatorname{proj}_f h=\frac{\langle h,f\rangle}{\|f\|^2}f=rf`}
                />
                <div className="probeKeys">
                  <button onClick={() => R(0)}>r = 0</button>
                </div>
              </>
            )}
            {stage === 3 && (
              <>
                <Formula
                  tex={String.raw`c=\frac{\langle f,p\rangle}{\langle p,p\rangle},\quad p=\sin(\omega x)`}
                />
                <p>
                  {t("归一化面积", "Areas divided by π")}
                  <br />
                  <span style={{ color: teal, marginRight: 16 }}>
                    +{num(probe.positive, 4)}
                  </span>
                  　
                  <span style={{ color: copper }}>
                    {num(probe.negative, 4)}
                  </span>
                </p>
                <p>
                  ⟨f, p⟩ = {num(probe.dot, 4)}
                  <br />
                  ‖p‖² = {num(probe.square, 4)}
                </p>
                <strong>c = {num(probe.coefficient, 4)}</strong>
                <Formula tex={String.raw`\operatorname{proj}_p f=c\,p`} />
                <p>
                  {Number.isInteger(w)
                    ? t(
                        "整数频率的正弦波已归一化。",
                        "The integer sine modes have unit norm.",
                      )
                    : t(
                        "这是单个方向的投影。任意频率之间未必正交。",
                        "This projects onto one direction. Arbitrary frequencies need not be orthogonal.",
                      )}
                </p>
              </>
            )}
            {stage === 4 && (
              <>
                <Formula tex={String.raw`S_M=\sum_{n=1}^M b_n\sin(nx)`} />
                <Formula
                  tex={String.raw`b_n=\frac{8\sin(n\pi/2)}{\pi^2 n^2}`}
                />
                <p>
                  b<sub>{m}</sub> = {num(spectrum[m - 1], 5)}
                </p>
                <strong>
                  {t("相对 L² 误差", "Relative L² error")} ·{" "}
                  {num(100 * approx.error, 3)}%
                </strong>
                <Formula
                  tex={String.raw`\varepsilon_M=\frac{\|f-S_M\|}{\|f\|}`}
                />
                <progress
                  max={1}
                  value={approx.error}
                  aria-label={t("相对误差", "Relative error")}
                />
                <p>
                  {m % 2 === 0
                    ? t(
                        "偶次投影为零，误差保持不变。",
                        "This even mode has zero projection. The error stays the same.",
                      )
                    : t(
                        "新的非零投影解释了部分剩余误差。",
                        "This mode accounts for part of the remaining error.",
                      )}
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
      <p className="explanation">{captions[stage]}</p>
      {stage >= 2 && stage <= 3 && (
        <Formula
          tex={String.raw`\langle u,v\rangle=\frac1\pi\int_{-\pi}^{\pi}u(x)v(x)\,dx`}
        />
      )}
      {stage === 4 && (
        <div className="bridge">
          <h3>
            {t(
              "从离散坐标到连续频率",
              "From discrete coordinates to continuous frequency",
            )}
          </h3>
          <p>
            {t(
              "把三角波周期延拓，得到上面的傅里叶级数。现在改为在区间外补零，记为 F。让探测频率连续滑动，观察正弦内积曲线如何穿过整数处的系数。",
              "Periodically extending the triangle gives the series above. Instead, set it to zero outside this interval and call the result F. Sweep the probe continuously to see how the sine inner product passes through the coefficients at integer frequencies.",
            )}
          </p>
          <Slider
            label={t("连续角频率 ω", "Continuous frequency ω")}
            v={w}
            min={0.25}
            max={8}
            step={0.05}
            set={W}
          />
          <Graph
            label={t(
              "连续正弦内积及整数频点",
              "Continuous sine inner product and integer samples",
            )}
            height={178}
            xrange={[0, 8]}
            yrange={[-0.16, 1]}
            xticks={[0, 2, 4, 6, 8].map((i) => [i, "" + i])}
            yticks={[
              [0, "0"],
              [0.5, "0.5"],
              [1, "1"],
            ]}
          >
            {({ x, y, path }) => (
              <>
                <Trace d={path(integral)} />
                {spectrum.slice(0, 8).map((v, i) => (
                  <circle key={i} cx={x(i + 1)} cy={y(v)} fill={ink} r={3} />
                ))}
                <path stroke={copper} d={`M${x(w)} ${y(0)}V${y(probe.dot)}`} />
                <circle cx={x(w)} cy={y(probe.dot)} fill={copper} r={5} />
              </>
            )}
          </Graph>
          <strong>−Im F̂(ω) / π = {num(probe.dot, 4)}</strong>
          <Formula
            tex={String.raw`\widehat F(\omega)=\int_{\mathbb R} F(x)e^{-i\omega x}\,dx`}
          />
          <Formula tex={String.raw`=-i\pi\langle f,\sin(\omega x)\rangle`} />
          <p>
            {t(
              "这里 F 是实奇函数，所以余弦部分为零。一般信号需要同时保留幅度与相位。傅里叶变换把位置表示换成连续频率表示，实线上的复指数是广义基函数，并非平方可积的单位向量。",
              "F is real and odd, so its cosine component vanishes. In general both magnitude and phase matter. The Fourier transform changes from position to continuous frequency coordinates. Complex exponentials on the line form a generalized basis, not unit vectors in L².",
            )}
          </p>
        </div>
      )}
      <div className="fsNav">
        <button disabled={stage === 0} onClick={() => go(stage - 1)}>
          <ChevronLeft size={16} />
          {t("上一步", "Back")}
        </button>
        <button className="btn primary" onClick={() => go((stage + 1) % 5)}>
          {stage === 4 ? t("回到采样", "Back to sampling") : titles[stage + 1]}
          <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}
export default {
  id: "functions",
  View: FunctionSpace,
  lesson: (t) => ({
    name: t("函数空间", "Function spaces"),
    subject: t("数学物理方法", "Mathematical physics"),
    question: t(
      "一条曲线怎样成为向量？它在某个频率方向上有多长？",
      "How can a curve be a vector, and how much of it lies along one frequency?",
    ),
    intuition: t(
      "同一个函数，可以用位置上的取值描述，也可以用一组正交方向上的投影描述。",
      "A function can be described by its values in position or by projections onto orthogonal directions.",
    ),
    model: String.raw`\frac{2}{N}\sum_j u(x_j)v(x_j)\to\langle u,v\rangle`,
    conditions: t(
      "这里取连续实函数，在 [−π,π] 等距采样，内积用积分除以 π。一般 L² 元素按几乎处处相等来识别，不能直接指定点值。",
      "We sample continuous real functions uniformly on [−π,π] and divide the integral by π. General L² elements are equivalence classes up to equality almost everywhere, with no intrinsic point values.",
    ),
    steps: [
      t(
        "用间距 2π/N 加权点积，再除以 π，就得到内积的黎曼和。",
        "Weight the dot product by 2π/N and divide by π to obtain a Riemann sum.",
      ),
      t(
        "正整数频率的正弦函数两两正交且范数为 1。无限多个这样的方向说明空间无限维。",
        "The positive integer sine modes form an infinite orthonormal set, proving infinite dimensionality.",
      ),
      t(
        "三角波在半周期后反号，偶次项抵消。分段积分得奇次系数。由勾股关系，残差范数平方等于 2/3 减去已用系数的平方和。",
        "Half-period antisymmetry removes even harmonics. Integrating by parts on each segment gives the odd coefficients. Pythagoras gives the squared residual as 2/3 minus the sum of squared retained coefficients.",
      ),
    ],
    check: t(
      "在某个方向上投影为零，函数一定是零吗？",
      "Does one vanishing projection imply a zero function?",
    ),
    answer: t(
      "不一定。三角波与二次谐波正交，但在基频方向上有非零分量。",
      "No. The triangle is orthogonal to the second harmonic but has a nonzero fundamental.",
    ),
    extension: t(
      "如果整体平移一个周期信号，它的幅度谱与相位谱会怎样变化？",
      "How does shifting a periodic signal affect its magnitude and phase spectra?",
    ),
  }),
} satisfies Experiment;
