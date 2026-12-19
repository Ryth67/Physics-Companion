import type { Experiment } from "./catalog";
import { Contour } from "./Instruments";
export default {
  id: "residue",
  View: () => <Contour />,
  lesson: (t) => ({
    name: t("围道积分", "Contours"),
    subject: t("数学物理方法", "Mathematical physics"),
    question: t(
      "换到下半平面闭合，积分为什么不变号？",
      "Why does closing below leave the real integral unchanged?",
    ),
    intuition: t(
      "实轴仍从左向右。闭合方向反转时，所包围极点的留数也变号。",
      "The real line still runs left to right. Both orientation and residue reverse.",
    ),
    model: "f(z)=(z^2+1)^{-2}",
    conditions: t(
      "实轴无极点，远处按四次反幂衰减。",
      "No real poles and fourth-power decay at infinity.",
    ),
    steps: [
      t(
        "大圆弧长度与半径成正比，积分按半径的负三次方趋于零。",
        "Arc length grows linearly, so the arc integral vanishes as the inverse cube of the radius.",
      ),
      t(
        "去掉二阶极点因子后求一次导数。上、下半平面分别得到 −i/4 和 i/4。",
        "Remove the double pole and differentiate once. The residues above and below are −i/4 and i/4.",
      ),
    ],
    check: t("下半平面应乘哪个因子？", "Which multiplier applies below?"),
    answer: t(
      "顺时针乘 −2πi，结果仍是 π/2。",
      "Clockwise orientation gives −2πi and thus π/2.",
    ),
    extension: t(
      "实轴出现极点时，怎样定义积分？",
      "How should we define the integral with a real pole?",
    ),
  }),
} satisfies Experiment;
