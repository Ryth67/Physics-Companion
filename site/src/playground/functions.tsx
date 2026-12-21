import { useState, type ReactNode } from "react";
import katex from "katex";
import { Formula, useT } from "../ui";
import type { Experiment } from "./catalog";
import { Graph, Trace, SignedArea, teal, copper, ink } from "./Graph";
import {
  counts,
  square,
  samples,
  linear,
  phase,
  period,
  signal,
  projection,
  partial,
  target,
} from "./fourier";
import "../styles/functions.css";

const tex = String.raw;
const fmt = (n: number, d = 2) =>
  (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d).replace("-", "−");
const tidy = (n: number) => String(+n.toFixed(3)).replace("-", "−");
function M({ children }: { children: string }) {
  return (
    <span
      className="inline-math"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(children, { trust: false }),
      }}
    />
  );
}

function Chapter({
  number,
  title,
  question,
  children,
}: {
  number: number;
  title: string;
  question: string;
  children: ReactNode;
}) {
  return (
    <section className="chapter" aria-labelledby={"chapter-" + number}>
      <div className="chapterQuestion">
        <span>0{number}</span>
        {question}
      </div>
      <h2 id={"chapter-" + number}>{title}</h2>
      {children}
    </section>
  );
}
function Slider({
  label,
  value,
  set,
  min,
  max,
  step = 1,
  display,
}: {
  label: string;
  value: number;
  set: (x: number) => void;
  min: number;
  max: number;
  step?: number;
  display?: string;
}) {
  return (
    <label className="lessonControl">
      <span>
        {label}
        <output>{display ?? fmt(value, 1)}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={display ?? fmt(value, 1)}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
function Takeaway({ children }: { children: ReactNode }) {
  return <p className="takeaway">{children}</p>;
}

const radians: [number, string][] = [
  [0, "0"],
  [period / 4, "π/2"],
  [period / 2, "π"],
  [(3 * period) / 4, "3π/2"],
  [period, "2π"],
];
type Line = {
  label: string;
  fn: (x: number) => number;
  color: string;
  style?: "dashed" | "dotted";
};
function Waves({
  lines,
  height = 248,
  extent = 1,
  band = false,
}: {
  lines: Line[];
  height?: number;
  extent?: number;
  band?: boolean;
}) {
  return (
    <>
      <div className="curveKeys">
        {lines.map(({ label, color, style }) => (
          <span key={label} style={{ color }} className={style}>
            <M>{label}</M>
          </span>
        ))}
      </div>
      <Graph
        label={lines.map((l) => l.label).join(", ")}
        height={height}
        xrange={[0, period]}
        yrange={[-extent * 1.15, extent * 1.15]}
        xticks={radians}
        yticks={[
          [-extent, "−" + extent],
          [0, "0"],
          [extent, String(extent)],
        ]}
      >
        {({ path, between }) => (
          <>
            {band && (
              <path
                fill={copper}
                opacity=".16"
                d={between(lines[0].fn, lines[1].fn)}
              />
            )}
            {lines.map(({ label, fn, color, style }) => (
              <Trace
                key={label}
                d={path(fn)}
                color={color}
                dashed={style === "dashed"}
                dotted={style === "dotted"}
              />
            ))}
          </>
        )}
      </Graph>
    </>
  );
}
function Sampling() {
  const t = useT();
  const [index, set] = useState(1);
  const n = counts[index],
    data = samples(n);
  return (
    <Chapter
      number={1}
      title={t("从几个数字到一条曲线", "From a few numbers to a curve")}
      question={t("函数也是向量？", "Can a function be a vector?")}
    >
      <p>
        {t("在 ", "Take ")}
        <M>{tex`f(x)=x^2,\;x\in[0,1]`}</M>
        {t(
          " 上等距取点，从左到右记下每个点的高度。拖动滑块，看看这列数字怎样变长。",
          " on the unit interval. Sample it evenly from left to right and move the slider to watch the list of heights grow.",
        )}
      </p>
      <figure>
        <Graph
          label={t(
            "区间 [0,1] 上的抛物线和采样点",
            "Parabola and samples on [0,1]",
          )}
          height={236}
          xrange={[0, 1]}
          yrange={[-0.04, 1.06]}
          xticks={[
            [0, "0"],
            [0.25, "¼"],
            [0.5, "½"],
            [0.75, "¾"],
            [1, "1"],
          ]}
          yticks={[
            [0, "0"],
            [0.5, "½"],
            [1, "1"],
          ]}
        >
          {({ x, y, path }) => (
            <>
              <Trace d={path(square)} />
              {data.map((p, i) => (
                <g key={i} className="sampleDot">
                  <line
                    x1={x(p.x)}
                    x2={x(p.x)}
                    y1={y(0)}
                    y2={y(p.y)}
                    stroke={copper}
                    strokeOpacity=".65"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={x(p.x)}
                    cy={y(p.y)}
                    r={n > 10 ? 3.6 : 4.8}
                    fill={copper}
                    stroke="var(--paper)"
                    strokeWidth="1.4"
                  />
                </g>
              ))}
            </>
          )}
        </Graph>
        <figcaption className="sampleVector" aria-live="polite">
          <M>{tex`\mathbf v_{${n}}=`}</M>
          <span className="entries">
            {data.map(({ y }, i) => (
              <span key={i}>
                {i === 0 ? "(" : ""}
                {tidy(y)}
                {i === n - 1 ? ")" : ","}
              </span>
            ))}
          </span>
        </figcaption>
      </figure>
      <Slider
        label={t("采样点数", "Sample count")}
        value={index}
        min={0}
        max={counts.length - 1}
        display={String(n)}
        set={set}
      />
      <Takeaway>
        {t(
          `这组采样值是一个 ${n} 维向量，但只看它，仍有许多曲线能穿过这些点。`,
          `The samples form a ${n}-dimensional vector. Many different curves still pass through these points.`,
        )}
      </Takeaway>
      <p>
        {t(
          "如果把区间里每个位置的高度都考虑进来呢？",
          "What if we keep the height at every position?",
        )}
      </p>
    </Chapter>
  );
}

function Addition() {
  const t = useT();
  const [a, A] = useState(1),
    [b, B] = useState(0.5);
  return (
    <Chapter
      number={2}
      title={t(
        "函数也遵循向量的运算规则",
        "Functions follow the rules of vector arithmetic",
      )}
      question={t("函数可以相加吗？", "Can we add functions?")}
    >
      <p>
        {t(
          "把每个位置的高度当作一个分量。调节两个系数，看同一位置上两种波的高度怎样相加。",
          "Treat each height as a component. Change the two weights and watch the heights add at each position.",
        )}
      </p>
      <figure>
        <Waves
          extent={2}
          lines={[
            { label: tex`f=\sin x`, fn: Math.sin, color: ink, style: "dashed" },
            {
              label: tex`g=\cos x`,
              fn: Math.cos,
              color: copper,
              style: "dotted",
            },
            { label: "h=af+bg", fn: linear(a, b), color: teal },
          ]}
        />
      </figure>
      <Slider
        label={t("正弦系数 a", "Sine weight a")}
        min={-1.4}
        max={1.4}
        step={0.1}
        value={a}
        set={A}
      />
      <Slider
        label={t("余弦系数 b", "Cosine weight b")}
        min={-1.4}
        max={1.4}
        step={0.1}
        value={b}
        set={B}
      />
      <Formula
        tex={tex`h(x)=${a.toFixed(1)}\sin x${b < 0 ? "-" : "+"}${Math.abs(b).toFixed(1)}\cos x`}
      />
      <Takeaway>
        {t(
          "向量按分量相加，函数按位置相加，结果仍是同一空间里的函数。",
          "Vectors add component by component. Functions add point by point, and their sum stays in the same space.",
        )}
      </Takeaway>
    </Chapter>
  );
}
function Geometry() {
  const t = useT();
  const [degrees, set] = useState(60);
  const { g, dot, angle } = phase(degrees);
  return (
    <Chapter
      number={3}
      title={t("函数之间也可以垂直", "Functions can be perpendicular")}
      question={t("函数也有夹角？", "Can two functions form an angle?")}
    >
      <p>
        {t(
          "把向量点积里的“对应分量相乘再求和”换成逐点相乘再积分。把相位差调到 90°，观察内积。",
          "In a dot product we multiply corresponding components and sum. For functions, multiply at each point and integrate. Try a phase shift of 90°.",
        )}
      </p>
      <figure>
        <Waves
          lines={[
            { label: tex`f=\sin x`, fn: Math.sin, color: teal },
            {
              label: tex`g=\sin(x+\varphi)`,
              fn: g,
              color: copper,
              style: "dashed",
            },
          ]}
        />
      </figure>
      <Slider
        label={t("相位差 φ", "Phase shift φ")}
        value={degrees}
        min={0}
        max={180}
        display={degrees + "°"}
        set={set}
      />
      <div className="valueLine" aria-live="polite">
        <span>
          {t("内积", "Inner product")} <strong>{fmt(dot, 3)}</strong>
        </span>
        <span>
          {t("夹角", "Angle")} <strong>{Math.round(angle)}°</strong>
        </span>
      </div>
      <Formula
        tex={tex`\langle f,g\rangle=\int_0^{2\pi}f(x)g(x)\,dx=\pi\cos\varphi`}
      />
      <div className="mathRow">
        <M>{tex`\|f\|=\sqrt{\langle f,f\rangle}=\|g\|=\sqrt\pi`}</M>
        <M>{tex`\cos\theta=\dfrac{\langle f,g\rangle}{\|f\|\|g\|}`}</M>
      </div>
      <Takeaway>
        {degrees === 90
          ? t(
              "两个函数正交，内积为零，和二维平面中两个向量垂直是同一个数学概念。",
              "The functions are orthogonal. Their inner product is zero, exactly as for perpendicular vectors in a plane.",
            )
          : t(
              "在这个完整周期里，两条波的长度保持不变，内积的正负告诉你夹角是小于还是大于 90°。",
              "Over this full cycle both lengths stay fixed. The sign of the inner product tells you which side of 90° the angle lies on.",
            )}
      </Takeaway>
    </Chapter>
  );
}

function Projection() {
  const t = useT();
  const [k, set] = useState(2);
  const { probe, product, positive, negative, dot, coefficient } =
    projection(k);
  const match = k === 1 || k === 3;
  const result =
    k === 1
      ? tex`\pi`
      : k === 3
        ? tex`\pi/2`
        : Number.isInteger(k)
          ? "0"
          : dot.toFixed(3);
  return (
    <Chapter
      number={4}
      title={t(
        "如何从函数中找到某个频率？",
        "How can we find a frequency in a wave?",
      )}
      question={t("傅里叶分解为什么用投影？", "Why use projections?")}
    >
      <p>
        {t(
          "用正弦波探测信号，把乘积在一个周期内积分，再除以探测波长度的平方。先看 k = 2 时的正负面积，再试 1 和 3。",
          "Integrate the product over one signal period, then divide by the squared length of the sine probe. Compare the areas at k = 2, then try 1 and 3.",
        )}
      </p>
      <figure>
        <Waves
          height={175}
          extent={1.2}
          lines={[
            { label: tex`f=\sin x+0.5\sin(3x)`, fn: signal, color: teal },
            {
              label: tex`g=\sin(kx)`,
              fn: probe,
              color: copper,
              style: "dashed",
            },
          ]}
        />
        <div className="productHeading">
          <M>f(x)g(x)</M>
          <span style={{ color: teal }}>
            {t("正面积", "Positive")} +{fmt(positive, 3)}
          </span>
          <span style={{ color: copper }}>
            {t("负贡献", "Negative")} {fmt(negative, 3)}
          </span>
        </div>
        <Graph
          label={t("乘积在横轴上下的面积", "Signed areas of the product")}
          height={164}
          xrange={[0, period]}
          yrange={[-1.22, 1.22]}
          xticks={radians}
          yticks={[
            [-1, "−1"],
            [0, "0"],
            [1, "1"],
          ]}
        >
          {({ x, y, height, path }) => (
            <SignedArea
              d={path(product)}
              left={x(0)}
              right={x(period)}
              zero={y(0)}
              height={height}
            />
          )}
        </Graph>
      </figure>
      <Slider
        label={t("探测频率 k", "Probe frequency k")}
        value={k}
        min={1}
        max={6}
        step={0.1}
        set={set}
      />
      <div className="mathRow integral" aria-live="polite">
        <M>{tex`\displaystyle\int_0^{2\pi}fg\,dx${Number.isInteger(k) ? "=" : tex`\approx`}${result}`}</M>
        <M>{tex`\dfrac{\langle f,g\rangle}{\|g\|^2}${Number.isInteger(k) ? "=" : tex`\approx`}${tidy(coefficient)}`}</M>
      </div>
      <Takeaway>
        {match
          ? t(
              `找到频率 ${k}，把积分除以探测波的长度平方，就读出了它的系数 ${tidy(coefficient)}。`,
              `Frequency ${k} is present. Divide the integral by the squared length of the probe to recover its coefficient, ${tidy(coefficient)}.`,
            )
          : Number.isInteger(k)
            ? t(
                "正负面积恰好抵消，因为在这个区间上，不同正整数频率的正弦波两两正交。",
                "The two areas cancel because sine waves at distinct positive integer frequencies are orthogonal on this interval.",
              )
            : t(
                "非整数频率在这段区间上不一定与原来的波正交，有投影也不代表它是原信号里单独的一项。",
                "A non-integer probe need not be orthogonal on this interval. A nonzero projection alone does not identify a separate component.",
              )}
      </Takeaway>
      <p>
        {t(
          "同一整数频率的正弦会漏掉余弦分量。把两个方向合起来，就能读出振幅和相位。",
          "A sine probe misses a cosine at the same integer frequency. Using both directions reveals amplitude and phase.",
        )}
      </p>
      <Formula tex={tex`e^{ikx}=\cos(kx)+i\sin(kx)`} />
      <p className="mathNote">
        {t("用 ", "With ")}
        <M>{"e^{-ikx}"}</M>
        {t(
          " 做积分时，实部是余弦积分，虚部是正弦积分的相反数。",
          " in the integral, the real part is the cosine integral and the imaginary part is the negative sine integral.",
        )}
      </p>
    </Chapter>
  );
}
function Reconstruction() {
  const t = useT();
  const [count, set] = useState(1);
  const terms = [tex`\sin x`, tex`0.5\sin(3x)`, tex`0.3\cos(5x)`];
  const complete = count === 3;
  return (
    <Chapter
      number={5}
      title={t(
        "不同频率的波叠加起来，会是什么？",
        "What happens when we add the waves back?",
      )}
      question={t(
        "能从频率坐标回到原来的曲线吗？",
        "Can we recover the original curve?",
      )}
    >
      <p>
        {t(
          "先画出基频，再逐项加回第三次和第五次谐波。注意两条曲线之间的阴影。",
          "Start with the fundamental. Add the third and fifth harmonics and watch the gap between the curves.",
        )}
      </p>
      <Formula tex={"f(x)=" + terms.join("+")} />
      <figure>
        <Waves
          extent={1.5}
          height={246}
          band={!complete}
          lines={[
            {
              label: t(tex`\text{原函数 } f`, tex`\text{Original }f`),
              fn: target,
              color: ink,
              style: "dashed",
            },
            {
              label: t(
                tex`\text{重构 }S_{${count}}`,
                tex`\text{Reconstruction }S_{${count}}`,
              ),
              fn: partial(count),
              color: teal,
            },
          ]}
        />
      </figure>
      <div className="rebuild">
        <button
          type="button"
          className="btn primary"
          onClick={() => set(complete ? 1 : count + 1)}
        >
          {complete
            ? t("从第一项重看", "Start again")
            : t("增加一个频率分量", "Add one frequency")}
        </button>
        <span>{count} / 3</span>
      </div>
      <div aria-live="polite" className="residual">
        <Formula
          tex={tex`f-S_{${count}}=${terms.slice(count).join("+") || "0"}`}
        />
      </div>
      <Takeaway>
        {complete
          ? t(
              "两条曲线完全重合了，同一个函数既能用各位置的高度描述，也能用三个频率分量的系数描述。",
              "The curves coincide. The same function is described by its heights or by just three frequency coefficients.",
            )
          : count === 1
            ? t(
                "基频定下了大致起伏，阴影里的细节正是还没加回去的两个分量。",
                "The fundamental sets the broad shape. The shaded difference contains the two missing components.",
              )
            : t(
                "加回第三次谐波后，剩下的差恰好是一条更快的余弦波。",
                "With the third harmonic restored, the remaining difference is a faster cosine.",
              )}
      </Takeaway>
      <div className="lessonEnd">
        <h3>
          {t("同一个函数，两种坐标", "One function, two representations")}
        </h3>
        <p>
          {t(
            "常数和各正整数频率的正弦、余弦构成一组完备的正交基。这些相互垂直的方向有无穷多个，所以这个函数空间是无限维的。",
            "Over a full period, the constant and the integer sine and cosine modes form a complete orthogonal basis. Each frequency adds independent directions. No finite-dimensional space can hold them all.",
          )}
        </p>
        <Formula
          tex={tex`f(x)=\frac{a_0}{2}+\sum_{n=1}^{\infty}\big[a_n\cos(nx)+b_n\sin(nx)\big]`}
        />
        <p className="mathNote">
          {t("这里讨论周期为 ", "For period ")}
          <M>{tex`2\pi`}</M>
          {t(
            " 的平方可积函数，级数按均方意义收敛。",
            ", this series converges in mean square for square-integrable functions on one period.",
          )}
        </p>
        <p>
          {t(
            "傅里叶级数给出离散频率的坐标。把观察周期不断拉长，允许的频率间距趋向零，便引出了连续频率的傅里叶变换。",
            "Fourier series give discrete frequency coordinates. As the period grows, the frequency spacing tends to zero, leading to the continuous Fourier transform.",
          )}
        </p>
        <Formula
          tex={tex`\widehat f(\omega)=\int_{-\infty}^{\infty}f(x)\,e^{-i\omega x}\,dx`}
        />
        <p className="mathNote">
          {t(
            "这个积分适用于实线上绝对可积的信号。换成频率坐标，描述的仍是同一个信号。",
            "This integral applies to absolutely integrable signals on the real line. The same signal is now described in frequency coordinates.",
          )}
        </p>
      </div>
    </Chapter>
  );
}
function Tutorial() {
  const t = useT();
  return (
    <article className="functions">
      <div className="lessonTitle">
        <div className="eyebrow">
          {t(
            "物理实验室　/　数学物理方法",
            "Playground　/　Mathematical physics",
          )}
        </div>
        <h1>{t("从向量到函数空间", "From Vectors to Function Spaces")}</h1>
        <p>
          {t(
            "函数为什么能看成无限维空间里的向量？换一组基底，为什么就能看见频率？",
            "How can a function be a vector in an infinite-dimensional space? Why does changing the basis reveal frequencies?",
          )}
        </p>
      </div>
      <Sampling />
      <Addition />
      <Geometry />
      <Projection />
      <Reconstruction />
    </article>
  );
}
export default {
  id: "functions",
  View: Tutorial,
  lesson: (t) => ({ standalone: true, name: t("函数空间", "Function spaces") }),
} satisfies Experiment;
