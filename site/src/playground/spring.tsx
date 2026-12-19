import type { Experiment } from "./catalog";
import { Instrument } from "./Instruments";
export default {
  id: "spring",
  View: () => <Instrument optics={false} />,
  lesson: (t) => ({
    name: t("简谐振动", "Oscillation"),
    subject: t("力学", "Mechanics"),
    question: t(
      "振子越过平衡点时，还在加速吗？",
      "Is the mass still accelerating at equilibrium?",
    ),
    intuition: t(
      "弹簧伸得越远，拉回去的力越强。回到平衡点时，速度可以很大，回复力却为零。",
      "A greater stretch gives a stronger restoring force. At equilibrium the mass can move fast even though the force vanishes.",
    ),
    model: "m\\ddot x=-kx,\\quad \\omega=\\sqrt{k/m}",
    conditions: t(
      "水平无摩擦、弹簧线性、无驱动。",
      "Frictionless horizontal motion with a linear spring and no driving force.",
    ),
    steps: [
      t(
        "以平衡点为原点，沿运动方向的坐标轴写出回复力 −kx。",
        "Measure displacement from equilibrium. The restoring force is −kx.",
      ),
      t(
        "代入牛顿第二定律，比较余弦解的二阶导数，得到 ω² = k/m。",
        "Apply Newton’s second law and compare with the second derivative of a cosine to obtain ω² = k/m.",
      ),
    ],
    check: t(
      "把振幅加倍，周期变吗？",
      "Does doubling amplitude change the period?",
    ),
    answer: t(
      "不变。线性模型中周期仅取决于 m 和 k。",
      "No. Only m and k set the period here.",
    ),
    extension: t(
      "如果弹簧不再线性，相图还会是椭圆吗？",
      "Would a nonlinear spring still trace an ellipse?",
    ),
  }),
} satisfies Experiment;
