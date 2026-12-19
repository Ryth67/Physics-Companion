import type { Experiment } from "./catalog";
import { Instrument } from "./Instruments";
export default {
  id: "slits",
  View: () => <Instrument optics />,
  lesson: (t) => ({
    name: t("双缝干涉", "Interference"),
    subject: t("光学", "Optics"),
    question: t(
      "为什么把两条缝拉开，亮纹反而靠得更近？",
      "Why do wider slit separations give narrower fringe spacings?",
    ),
    intuition: t(
      "缝距越大，同样的观察角变化带来的光程差变化就越大。",
      "Larger separation produces a larger change in path difference for the same change in angle.",
    ),
    model: "\\Delta x\\simeq\\lambda L/d",
    conditions: t(
      "同相等强相干窄缝，远场、小角度，忽略单缝包络。",
      "Equal coherent in-phase narrow slits, far field and small angles. The single-slit envelope is omitted.",
    ),
    steps: [
      t(
        "光程差为 d sin θ。每增加一个波长就再出现一条亮纹。",
        "The path difference is d sin θ. Each extra wavelength gives another maximum.",
      ),
      t(
        "用 x/L 近似 sin θ，取相邻亮纹坐标之差。",
        "Replace sin θ by x/L and subtract adjacent maximum positions.",
      ),
    ],
    check: t(
      "同时将屏距和缝距加倍，间距如何变化？",
      "What if both distances double?",
    ),
    answer: t(
      "近似不变，因为比值 L/d 不变。",
      "Approximately unchanged because L/d stays fixed.",
    ),
    extension: t(
      "离开近轴区域后亮纹仍然等距吗？",
      "Are off-axis maxima still equally spaced?",
    ),
  }),
} satisfies Experiment;
