import { useCallback, useState } from "react";
import { Pause, Play, RotateCcw, ArrowRight, BookOpen } from "lucide-react";
import { Formula, useMotion, useScene, useT } from "../ui";
import { oscillator, spacing, residueSign } from "./physics";
import { drawPlot } from "./plots";
import "../styles/lab.css";

function Instrument({ optics }: { optics: boolean }) {
  const t = useT();
  const initial = optics ? [530, 0.25, 1.6] : [1, 8, 0.65, 30];
  const [values, adjust] = useState(initial);
  const [moving, set] = useMotion();
  const render = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number, sec: number) =>
      drawPlot(g, w, h, sec, values, t, optics),
    [values, t, optics],
  );
  const { ref, time } = useScene(render, !optics && moving);
  const labels = optics
    ? [
        t("波长", "Wavelength"),
        t("双缝间距", "Slit separation"),
        t("屏距", "Screen distance"),
      ]
    : [
        t("质量", "Mass"),
        t("劲度系数", "Stiffness"),
        t("振幅", "Amplitude"),
        t("初相位", "Initial phase"),
      ];
  const units = optics ? ["nm", "mm", "m"] : ["kg", "N/m", "m", "°"];
  const vars = optics ? ["λ", "d", "L"] : ["m", "k", "A", "φ"];
  const ranges = optics
    ? [
        [400, 700, 5],
        [0.1, 0.8, 0.01],
        [0.6, 3, 0.1],
      ]
    : [
        [0.5, 5, 0.1],
        [1, 25, 0.5],
        [0.1, 1, 0.05],
        [-180, 180, 5],
      ];
  const { omega, period } = optics
    ? { omega: 0, period: 0 }
    : oscillator(values, 0);
  return (
    <>
      <div className="labHead between">
        <h2>
          {optics
            ? t("杨氏双缝干涉", "Young’s double slit")
            : t("简谐振动", "Simple harmonic motion")}
        </h2>
        <div className="pager">
          {!optics && (
            <button
              className="round toggle"
              aria-label={moving ? t("暂停", "Pause") : t("播放", "Play")}
              onClick={() => set(!moving)}
            >
              {moving ? <Pause /> : <Play />}
            </button>
          )}
          <button
            className="round reset"
            aria-label={t("重置", "Reset")}
            onClick={() => {
              time.current = 0;
              adjust([...initial]);
            }}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="apparatus">
        <canvas
          className={optics ? "optic" : ""}
          ref={ref}
          aria-label={
            optics
              ? t("干涉条纹和光强曲线", "Fringes and intensity")
              : t(
                  "弹簧振子、位移、速度、能量与相图",
                  "Spring, displacement, velocity, energy and phase portrait",
                )
          }
        />
        <aside>
          {optics ? (
            <Formula tex={"\\Delta x\\simeq\\frac{\\lambda L}{d}"} />
          ) : (
            <>
              <Formula tex={"m\\ddot{x}+kx=0"} />
              <Formula tex={"x(t)=A\\cos(\\omega t+\\varphi)"} />
            </>
          )}
          {values.map((v, i) => (
            <label className="slider" key={i}>
              <span>
                {labels[i]} <i>{vars[i]}</i>
                <output>
                  {v} {units[i]}
                </output>
              </span>
              <input
                type="range"
                min={ranges[i][0]}
                max={ranges[i][1]}
                step={ranges[i][2]}
                value={v}
                aria-label={labels[i]}
                onChange={(e) =>
                  adjust(
                    values.map((old, j) =>
                      j === i ? Number(e.target.value) : old,
                    ),
                  )
                }
              />
            </label>
          ))}
          <div className="readouts" aria-live="polite">
            {optics ? (
              <Formula
                tex={
                  "\\Delta x\\simeq " +
                  spacing(values).toFixed(3) +
                  "\\;\\mathrm{mm}"
                }
              />
            ) : (
              <>
                <Formula
                  tex={
                    "\\omega=\\sqrt{k/m}\\approx " +
                    omega.toFixed(2) +
                    "\\;\\mathrm{rad/s}"
                  }
                />
                <Formula
                  tex={
                    "T=2\\pi\\sqrt{m/k}\\approx " +
                    period.toFixed(2) +
                    "\\;\\mathrm{s}"
                  }
                />
              </>
            )}
          </div>
        </aside>
      </div>
      <p className="caption">
        {optics
          ? t(
              "假设两条窄缝同相、等强。远场且 |y| ≪ L 时，光程差约为 dy/L。图中忽略单缝衍射包络，颜色为示意，留意横轴刻度。",
              "Two narrow, equal slits radiate in phase. In the far field with |y| ≪ L, the path difference is approximately dy/L. Color is illustrative. The plot omits the single-slit envelope. Check the horizontal scale.",
            )
          : t(
              "理想轻弹簧，无阻尼。试着让质量变为四倍，保持劲度系数不变。周期如何变化？调整参数会按当前时刻重新计算整条轨迹。",
              "Ideal spring, no damping. Quadruple the mass at fixed stiffness. What happens to the period? Each change recomputes the solution at the current time.",
            )}
      </p>
      {optics ? (
        <Formula
          tex={
            "I(y)=I_{\\max}\\cos^2\\!\\left(\\frac{\\pi d y}{\\lambda L}\\right)"
          }
        />
      ) : (
        <Tutor />
      )}
    </>
  );
}

function Tutor() {
  const t = useT();
  const [mode, pick] = useState(0),
    [choice, answer] = useState(-1);
  const check = mode === 2;
  const options = check
    ? [t("向右", "Right"), t("为零", "Zero"), t("向左", "Left")]
    : ["−1.6 m/s²", "+1.6 m/s²", "+0.8 m/s²"];
  const feedback = check
    ? [
        t(
          "正确。负位移对应正的回复力，所以加速度向右。",
          "Correct. Negative displacement gives a positive restoring force, to the right.",
        ),
        t(
          "速度在转折点为零，加速度只在平衡点为零。",
          "Velocity vanishes at a turning point. Acceleration vanishes only at equilibrium.",
        ),
        t(
          "注意负号。若 x < 0，则 −kx > 0，再判断方向。",
          "Check the minus sign. When x < 0, −kx > 0. Try the direction again.",
        ),
      ]
    : [
        t(
          "先判断方向。弹簧压缩时把物块向右推。",
          "Check direction first. The compressed spring pushes to the right.",
        ),
        t(
          "这是回复力的数值，求加速度还需要除以质量。",
          "That is the numerical value of the force. Divide by the mass.",
        ),
        t(
          "正确。回复力为 +1.6 N，除以 2 kg 得 +0.8 m/s²。",
          "Correct. The force is +1.6 N. Divide by 2 kg to get +0.8 m/s².",
        ),
      ];
  return (
    <section id="tutor" className="tutor">
      <div className="eyebrow">
        AI Tutor · {t("预写对话演示", "Scripted example")}
      </div>
      <h3>
        {t(
          "为什么简谐振动的加速度总是指向平衡位置？",
          "Why does acceleration point toward equilibrium?",
        )}
      </h3>
      <div className="choices">
        {[
          t("物理直觉", "Intuition"),
          t("完整推导", "Derivation"),
          t("检查理解", "Check understanding"),
          t("相关练习", "Practice"),
        ].map((label, i) => (
          <button
            key={i}
            aria-pressed={mode === i}
            onClick={() => {
              pick(i);
              answer(-1);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="reply" aria-live="polite">
        <BookOpen />
        {mode === 0 ? (
          <p>
            {t(
              "拉向右侧时，弹簧向左拉。推向左侧时，弹簧向右推。加速度跟随合力，方向与非零位移相反。经过平衡点的瞬间，加速度为零，物块靠惯性继续运动。",
              "Stretch the spring to the right and it pulls left. Compress it and it pushes right. Acceleration follows force, opposing any nonzero displacement. At equilibrium acceleration is zero, but the mass keeps moving.",
            )}
          </p>
        ) : mode === 1 ? (
          <div>
            <p>
              {t(
                "取向右为正，原点为平衡位置。竖直方向受力平衡，水平方向用胡克定律和牛顿第二定律。",
                "Measure x to the right from equilibrium. Vertical forces balance. Apply Hooke’s law and Newton’s second law horizontally.",
              )}
            </p>
            <Formula
              tex={
                "\\begin{aligned}F_x&=-kx=ma\\\\a&=-\\frac{k}{m}x=-\\omega^2 x\\end{aligned}"
              }
            />
            <p>
              {t(
                "由于 k、m 均为正数，x 非零时，a 和 x 异号。",
                "Both k and m are positive. Hence a and x have opposite signs whenever x is nonzero.",
              )}
            </p>
          </div>
        ) : (
          <div>
            <p>
              {check
                ? t(
                    "取向右为正，物块在平衡点左侧。它的加速度朝哪里？",
                    "With right positive, the mass lies left of equilibrium. Which way is its acceleration?",
                  )
                : t(
                    "独立练习。若 m = 2 kg，k = 8 N/m，x = −0.2 m，此时加速度是多少？",
                    "Separate exercise. For m = 2 kg, k = 8 N/m and x = −0.2 m, what is the acceleration?",
                  )}
            </p>
            <div className="choices">
              {options.map((v, i) => (
                <button
                  key={i}
                  onClick={() => answer(i)}
                  aria-pressed={i === choice}
                >
                  {v}
                </button>
              ))}
            </div>
            {choice >= 0 && <p className="feedback">{feedback[choice]}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

function Contour() {
  const t = useT();
  const [upper, close] = useState(true),
    [step, set] = useState(0);
  const sign = residueSign(upper),
    z = upper ? "i" : "-i",
    factor = upper ? "" : "-";
  const steps = [
    [
      t(
        "沿实轴从左向右，再沿半径 R > 1 的半圆返回。大圆弧贡献随 R⁻³ 趋零。",
        "Follow the real axis left to right. Return along a semicircle of radius R > 1. The arc contribution vanishes as R⁻³.",
      ),
      "f(z)=\\frac{1}{(z-i)^2(z+i)^2}",
    ],
    [
      t(
        "围道内只有一个二阶极点。消去对应的二次因子，再求一阶导数。",
        "There is one double pole inside. Cancel the quadratic factor and take one derivative.",
      ),
      "z_0=" + z + ",\\quad (z-z_0)^2 f(z)=\\frac{1}{(z+z_0)^2}",
    ],
    [
      t(
        "在极点处代入导数，得到留数。",
        "Evaluate that derivative at the enclosed pole.",
      ),
      "\\mathrm{Res}_{z_0}f=\\frac{-2}{(2z_0)^3}=" + (upper ? "-" : "") + "i/4",
    ],
    [
      upper
        ? t(
            "上半平面逆时针闭合，取正号。",
            "The upper contour is counterclockwise, giving positive orientation.",
          )
        : t(
            "下半平面顺时针闭合，方向和留数都反号，结果不变。",
            "Closing below reverses both the orientation and the residue. The integral is unchanged.",
          ),
      "I=" + factor + "2\\pi i\\,\\mathrm{Res}_{z_0}f=\\frac{\\pi}{2}",
    ],
  ];
  return (
    <>
      <div className="labHead between">
        <h2>{t("留数定理", "Residue theorem")}</h2>
        <div className="choices">
          {[true, false].map((u) => (
            <button
              key={String(u)}
              onClick={() => close(u)}
              aria-pressed={upper === u}
            >
              {u ? t("上半平面", "Upper half") : t("下半平面", "Lower half")}
            </button>
          ))}
        </div>
      </div>
      <div className="apparatus contour">
        <svg
          viewBox="0 0 500 414"
          role="img"
          aria-label={
            upper
              ? t("逆时针围道包含 i", "Counterclockwise enclosing i")
              : t("顺时针围道包含负 i", "Clockwise enclosing −i")
          }
        >
          <path
            d="M26 207H468l-7 -4m7 4-7 4M250 397V14l-4 8m4-8 4 8"
            stroke="var(--sub)"
            fill="none"
          />
          <g
            transform={"translate(250 207) scale(1 " + -sign + ")"}
            fill="var(--teal)"
          >
            <path
              d="M-155 0H155 A155 155 0 0 0 -155 0"
              stroke="currentColor"
              fillOpacity=".09"
              strokeWidth="2"
            />
            <path d="M-78 -5l11 5 -11 5z M78 -5l11 5 -11 5z M7 -161l-14 6 14 6z" />
            <circle cy="-78" r="14" opacity=".17" />
            <circle cy="-78" r="5" />
            <circle cy="78" r="4" fill="var(--sub)" />
          </g>
          <g
            fill="var(--ink)"
            fontFamily="Georgia"
            fontStyle="italic"
            fontSize="17"
          >
            <text x="453" y="194">
              Re
            </text>
            <text x="264" y="24">
              Im
            </text>
            <text x="270" y="134">
              i
            </text>
            <text x="270" y="290">
              −i
            </text>
            <text x="76" y="230">
              −R
            </text>
            <text x="403" y="230">
              R
            </text>
          </g>
        </svg>
        <aside>
          <Formula tex={"I=\\int_{-\\infty}^{+\\infty}\\frac{dx}{(x^2+1)^2}"} />
          <div className="choices">
            {steps.map((_, i) => (
              <button key={i} aria-pressed={i === step} onClick={() => set(i)}>
                0{i + 1}
              </button>
            ))}
          </div>
          <p>{steps[step][0]}</p>
          <Formula tex={steps[step][1]} />
          <button className="btn" onClick={() => set((step + 1) % 4)}>
            {step === 3
              ? t("从头查看", "Start again")
              : t("下一步", "Next step")}{" "}
            <ArrowRight size={16} />
          </button>
        </aside>
      </div>
    </>
  );
}

export default function Lab() {
  const t = useT();
  const [tab, select] = useState(0);
  return (
    <div className="wrap page lab">
      <div className="eyebrow">
        {t("浏览器本地演示", "Browser experiments")}
      </div>
      <h1>{t("物理实验室", "Playground")}</h1>
      <div className="tabs">
        {[
          t("简谐振动", "Oscillation"),
          t("双缝干涉", "Interference"),
          t("围道积分", "Contours"),
        ].map((label, i) => (
          <button key={i} onClick={() => select(i)} aria-pressed={tab === i}>
            <small>0{i + 1}</small>
            {label}
          </button>
        ))}
      </div>
      {tab === 2 ? <Contour /> : <Instrument key={tab} optics={tab === 1} />}
    </div>
  );
}
