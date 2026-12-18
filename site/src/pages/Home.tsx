import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Play,
  Maximize2,
  X,
  BookOpen,
  FolderSearch,
  Route,
  History,
  HardDrive,
  BrainCircuit,
} from "lucide-react";
import { useT } from "../ui";
import Wave from "../visualizations/Wave";
import rc from "../content/release.json";

function Screenshot({ name, label }: { name: string; label: string }) {
  const t = useT();
  return (
    <div className="product">
      <button
        aria-label={t("放大截图", "Enlarge screenshot")}
        onClick={(e) =>
          e.currentTarget.parentElement!.querySelector("dialog")!.showModal()
        }
      >
        <img
          loading="lazy"
          width="1176"
          height="760"
          src={"./product/" + name + ".png"}
          alt={label}
        />
        <Maximize2 />
      </button>
      <dialog onClick={(e) => e.currentTarget.close()}>
        <button className="round" aria-label={t("关闭", "Close")}>
          <X />
        </button>
        <img src={"./product/" + name + ".png"} alt={label} loading="lazy" />
      </dialog>
    </div>
  );
}
export default function Home() {
  const t = useT();
  const [step, set] = useState(0),
    [feature, select] = useState(0);
  const steps = [
    [
      "import",
      t("导入讲义", "Import your notes"),
      t(
        "把讲义放进知识库，或粘贴一段含有公式的笔记。这里用一份自制的弹簧振子讲义示范。",
        "Bring in a PDF or paste a passage with equations. Follow along with the sample lecture on a mass and spring.",
      ),
    ],
    [
      "search",
      t("找到正在读的公式", "Locate the equation"),
      t(
        "检索“加速度”，回到第 2 页。在公式旁读一读，负号对运动方向意味着什么？",
        "Search for acceleration on page two. Read the line beside the equation. What does the minus sign say about direction?",
      ),
    ],
    [
      "ask",
      t("从这一页提问", "Ask from the page"),
      t(
        "从讲义页或搜索结果进入提问，试着问“为什么加速度总是与位移方向相反？”",
        "Ask from a page or a search result. Why does acceleration point against displacement?",
      ),
    ],
    [
      "reason",
      t("跟着式子推导", "Work through the math"),
      t(
        "水平方向只有弹簧力。用牛顿第二定律把力与加速度联系起来，再看负号从何而来。",
        "The spring provides the only horizontal force. Apply Newton’s second law and trace the minus sign back to the restoring force.",
      ),
    ],
    [
      "source",
      t("回到原文核对", "Check the original"),
      t(
        "点击出处回到对应讲义页，核对公式前提和原文。这里假设轨道光滑，弹簧形变在线性范围内。",
        "Follow the reference back to the lecture. Check the assumptions of a smooth track and a spring in its linear range.",
      ),
    ],
  ];
  const features = [
    [
      BookOpen,
      "reader",
      t("讲义上下文", "Lecture-aware AI"),
      t(
        "从选段、章节或当前页开始。授权后，Tutor 可以结合相关讲义片段解释眼前的问题。",
        "Start from a selection, section or current page. With your permission, Tutor uses relevant excerpts to answer in context.",
      ),
    ],
    [
      Route,
      "reason",
      t("数学推导", "Mathematical reasoning"),
      t(
        "跟随讲义里的定义和符号逐步展开推导。Windows 版支持有限的 SymPy 公式检查。",
        "Follow the notation of your course through each step. The Windows edition can check selected expressions with SymPy.",
      ),
    ],
    [
      BrainCircuit,
      "ask",
      t("自适应学习", "Adaptive learning"),
      t(
        "向在线 Tutor 请求十分钟训练。它会根据作答调整下一问。现在就可以在实验室体验预写的反馈。",
        "Ask the online Tutor for ten minutes of practice. Your answer informs its next question. Try scripted feedback in the playground.",
      ),
    ],
    [
      FolderSearch,
      "search",
      t("知识库", "Knowledge base"),
      t(
        "检索 PDF、DOCX、Markdown 和纯文本。安装可选组件后，Windows 可在本机识别扫描页。",
        "Search PDFs, DOCX, Markdown and text. Optional Windows OCR reads scanned pages on your device.",
      ),
    ],
    [
      History,
      "source",
      t("连续学习", "Learning continuity"),
      t(
        "回到上次阅读的位置。阅读进度和作答证据独立记录，翻完一章不会自动标记为掌握。",
        "Return to your last page. Reading position and evidence from practice are separate. Turning pages never counts as mastery.",
      ),
    ],
    [
      HardDrive,
      "settings",
      t("本地优先", "Local-first"),
      t(
        "讲义和学习记录保存在当前浏览器。可导出 ZIP 备份，在线提问和分类分别授权。",
        "Keep materials and learning records in your browser. Export ZIP backups and opt in to online tutoring and classification separately.",
      ),
    ],
  ] as const;
  return (
    <>
      <div className="wrap hero">
        <div className="intro">
          <a href="releases.html" className="status">
            <i />v{rc.version}{" "}
            <span>
              {rc.published
                ? t("已发布", "Published")
                : t("候选版", "Release candidate")}
            </span>
            <ChevronRight size={14} />
          </a>
          <h1>
            Physics
            <br />
            Companion
          </h1>
          <h2>
            {t("理解物理，建立直觉。", "Understand physics. Build intuition.")}
          </h2>
          <p>
            {t(
              "从自己的课程讲义出发，探索公式背后的物理意义，建立属于自己的知识体系。",
              "An open-source learning companion that connects your lecture notes, mathematical reasoning, and personalized AI tutoring.",
            )}
          </p>
          <div className="actions">
            <a className="btn primary" href="playground.html">
              <Play size={15} fill="currentColor" />
              {t("体验交互演示", "Try Playground")}
            </a>
            <a className="btn" href="releases.html">
              {t("查看版本", "View releases")}
              <ArrowRight size={16} />
            </a>
            <a href={rc.repo}>
              GitHub <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <Wave />
      </div>
      <section className="band">
        <div className="wrap section">
          <div className="eyebrow">{t("学习流程", "Walkthrough")}</div>
          <div className="between">
            <h2>{t("从一份讲义开始。", "Start with a lecture.")}</h2>
            <div className="pager">
              <span>
                0{step + 1} <em>/ 05</em>
              </span>
              <button
                className="round"
                aria-label={t("上一步", "Previous step")}
                onClick={() => set((step + 4) % 5)}
              >
                <ChevronLeft />
              </button>
              <button
                className="round"
                aria-label={t("下一步", "Next step")}
                onClick={() => set((step + 1) % 5)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="showcase">
            <div className="steps">
              {steps.map((s, i) => (
                <div key={i}>
                  <button aria-expanded={step === i} onClick={() => set(i)}>
                    <small>0{i + 1}</small>
                    {s[1]}
                  </button>
                  {step === i && <p>{s[2]}</p>}
                </div>
              ))}
              <small>
                {t(
                  "应用实拍 · 官网排版示例",
                  "Actual app screens · Offline example in Chinese",
                )}
              </small>
            </div>
            <Screenshot name={steps[step][0]} label={steps[step][1]} />
          </div>
        </div>
      </section>
      <section id="features" className="wrap section">
        <div className="eyebrow">{t("核心功能", "Features")}</div>
        <h2>{t("沿着自己的思路学习。", "Follow your own reasoning.")}</h2>
        <div className="showcase reverse">
          <div className="features">
            {features.map(([Icon, , title, desc], i) => (
              <div key={i}>
                <button aria-expanded={feature === i} onClick={() => select(i)}>
                  <Icon />
                  {title}
                </button>
                {feature === i && (
                  <p>
                    {desc}
                    {i === 2 && (
                      <a href="playground.html#tutor">
                        {t("体验模拟对话", "Try the scripted tutor")} →
                      </a>
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
          <Screenshot
            name={features[feature][1]}
            label={features[feature][2]}
          />
        </div>
      </section>
    </>
  );
}
