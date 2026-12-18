import { useState } from "react";
import {
  ArrowRight,
  Monitor,
  FileText,
  ArrowUpRight,
  ArrowDown,
} from "lucide-react";
import { useT } from "../ui";
import rc from "../content/release.json";
import "../styles/info.css";
export { Docs } from "./Guide";

function Edition({ windows }: { windows: boolean }) {
  const t = useT();
  const href: string | null = windows ? rc.windowsDownload : rc.offlineDownload;
  const items = [
    [t("讲义阅读与本地检索", "Read and search"), t("支持", "Included")],
    [
      "AI Tutor",
      windows
        ? t("自备密钥并授权", "Own key + opt-in")
        : t("不支持", "Unavailable"),
    ],
    [
      t("Windows 文字识别", "Windows OCR"),
      windows ? t("可选安装", "Optional") : t("不支持", "Unavailable"),
    ],
    [
      t("SymPy 数学检查", "SymPy checks"),
      windows ? t("支持", "Included") : t("不支持", "Unavailable"),
    ],
  ];
  return (
    <article>
      {windows ? <Monitor /> : <FileText />}
      <h3>
        {windows
          ? t("Windows 本地版", "Windows local edition")
          : t("单文件离线版", "Offline HTML")}
      </h3>
      <p>
        {windows
          ? t(
              "Windows x64 · 标准 Python 3.14 x64。首次安装依赖需要网络。",
              "Windows x64 and standard Python 3.14 x64. First setup requires internet.",
            )
          : t(
              "直接在浏览器中打开 HTML。无需 Python、Node 或密钥。",
              "Open in a browser. No Python, Node or API key required.",
            )}
      </p>
      <dl>
        {items.map(([label, val]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>
      {rc.published &&
      typeof href === "string" &&
      String(href).startsWith(rc.repo + "/releases/download/") ? (
        <a className="btn primary" href={href}>
          {t("下载", "Download")}
        </a>
      ) : (
        <span className="unavailable">
          {t("暂未提供公开下载", "No public download yet")}
        </span>
      )}
    </article>
  );
}
export function Releases() {
  const t = useT();
  return (
    <div className="wrap page info">
      <div className="eyebrow">{t("版本更新", "Releases")}</div>
      <h1>v{rc.version}</h1>
      <p className="lead">
        {rc.published
          ? t(
              "已发布。请在安装前核对发行校验值。",
              "Published. Check the release hashes before installing.",
            )
          : t(
              "候选版正在本地验收，尚未发布。你可以先在浏览器中体验物理实验室。",
              "This release candidate is in local testing. Try the playground while public downloads are pending.",
            )}
      </p>
      <div className="actions">
        <a className="btn primary" href="playground.html">
          {t("体验实验室", "Try Playground")}
          <ArrowRight size={16} />
        </a>
        <a className="btn" href="docs.html#ai">
          {t("AI 配置与安装指南", "AI setup & installation")}
        </a>
      </div>
      <div className="editions">
        <Edition windows />
        <Edition windows={false} />
      </div>
      <section className="prose">
        <h2>{t("版本记录", "Changelog")}</h2>
        <h3>v{rc.version}</h3>
        <ul>
          <li>
            {t(
              "Windows 本地包内含预构建页面，按锁文件安装依赖。OCR 可独立安装。",
              "Windows includes the prebuilt interface and installs pinned dependencies. OCR is optional.",
            )}
          </li>
          <li>
            {t(
              "首次启动默认离线。新增原创弹簧讲义，旧版示例引用可能失效。",
              "First launch is offline. A new spring lecture replaces the previous sample. Old sample references may expire.",
            )}
          </li>
          <li>
            {t(
              "在线问答和分类复核分别授权。可单独测试连接，区分普通与深度思考。",
              "Separate consent for Tutor and classification. Optional connection diagnostics and distinct thinking settings.",
            )}
          </li>
        </ul>
        <p>
          {t(
            "候选包的真实模型联调和零预装系统验收尚未完成。",
            "Live model testing and installation on a bare Windows machine are still pending for this candidate.",
          )}
        </p>
        <a href={rc.repo + "/releases"}>
          GitHub Releases <ArrowUpRight size={15} />
        </a>
      </section>
    </div>
  );
}

export function About() {
  const t = useT();
  const [node, focus] = useState(0);
  const nodes = [
    [
      t("课程讲义", "Lecture materials"),
      t("浏览器", "Browser"),
      "PDF · DOCX · Markdown · TXT",
      t(
        "从课程资料或粘贴的文字出发，保留原件与页码或段落定位。",
        "Start from a lecture or pasted text. Keep originals with their page or paragraph locations.",
      ),
    ],
    [
      t("资料处理", "Document processing"),
      t("浏览器 + 本机", "Browser + local service"),
      "PDF.js · Windows OCR",
      t(
        "浏览器提取文字层，扫描页可交给本地 Python 服务识别。可选在线分类另需授权。",
        "The browser extracts text. The local service can recognize scans. Online classification requires separate consent.",
      ),
    ],
    [
      t("本地知识库", "Local knowledge base"),
      t("浏览器", "Browser"),
      "IndexedDB · localStorage",
      t(
        "讲义、片段索引与学习记录留在当前浏览器。ZIP 用于手动迁移。",
        "Documents, search fragments and learning records stay in the browser. Export ZIP files to move them.",
      ),
    ],
    [
      t("讲义上下文", "Lecture Context Engine"),
      t("浏览器", "Browser"),
      "React · Vite",
      t(
        "按照选段、当前页、步骤和近期话题组织相关片段，并在本机生成推荐。",
        "Selections, pages, steps and recent topics inform retrieval and local suggestions.",
      ),
    ],
    [
      t("自适应学习", "Adaptive learning"),
      t("浏览器与可选在线反馈", "Browser and optional model feedback"),
      "Adaptive Learning",
      t(
        "向导师作答后，按作答证据更新定性记录。阅读进度不计入掌握判断。",
        "Practice answers provide evidence for qualitative learning notes. Reading progress stays separate.",
      ),
    ],
    [
      "AI Tutor",
      t("本机服务 → 外部模型", "Local gateway → external model"),
      "FastAPI · DeepSeek API",
      t(
        "仅授权后通过本机后端转发问题与相关上下文。密钥由后端读取。外部模型可能收费。",
        "After opt-in, the local gateway forwards questions and context. It reads your key locally. Provider charges may apply.",
      ),
    ],
    [
      t("阅读与推导", "Learning experience"),
      t("浏览器 + 本机", "Browser + local service"),
      "KaTeX · SymPy",
      t(
        "浏览器排版数学表达式。本机服务可核对引文并检查部分符号关系，仍需自己审视论证。",
        "The browser typesets math. The local service checks quotes and selected identities. Review the physical reasoning yourself.",
      ),
    ],
  ];
  const item = (i: number) => (
    <button aria-pressed={node === i} onClick={() => focus(i)}>
      {nodes[i][0]}
    </button>
  );
  return (
    <div className="wrap page info">
      <div className="eyebrow">{t("关于项目", "About")}</div>
      <h1>{t("为什么做 Physics Companion？", "Why Physics Companion?")}</h1>
      <div className="prose story">
        <p>
          {t(
            "这个项目从我作为物理专业学生的日常学习开始。读讲义时，遇到一个不熟悉的等号，我常常要在教材、笔记、搜索工具和 AI 对话之间来回切换。等找到解释，还要回头确认它用的是不是老师的那套符号。",
            "I started Physics Companion as a physics student. A single unfamiliar equality would send me back and forth between a textbook, my notes, search and an AI chat. Then I still had to check that the explanation used the conventions of my course.",
          )}
        </p>
        <p>
          {t(
            "我希望把这些动作放在同一条思路里。你能从原文提问，沿着假设重建推导，再写下自己的理解。AI 可以给出另一条路径，最终留下的个人推导由你决定。",
            "I wanted to follow one line of thought. Ask from the lecture, reconstruct the argument from its assumptions, then write your own interpretation. AI can suggest another route. What goes into your notes stays up to you.",
          )}
        </p>
        <a href={rc.repo}>
          {t("在 GitHub 查看开源项目", "Explore the project on GitHub")} ↗
        </a>
      </div>
      <section id="architecture">
        <div className="eyebrow">{t("技术架构", "Architecture")}</div>
        <h2>
          {t("一份讲义如何成为上下文？", "How does a lecture become context?")}
        </h2>
        <div className="flow">
          <div className="diagram">
            {[0, 1, 2, 3].map((i) => (
              <div key={i}>
                {item(i)}
                <ArrowDown />
              </div>
            ))}
            <div className="fork">
              {item(4)}
              {item(5)}
            </div>
            <ArrowDown />
            {item(6)}
          </div>
          <aside aria-live="polite">
            <div className="eyebrow">0{node + 1} / 07</div>
            <h3>{nodes[node][0]}</h3>
            <small>{nodes[node][1]}</small>
            <p>{nodes[node][3]}</p>
            <b>{nodes[node][2]}</b>
          </aside>
        </div>
      </section>
    </div>
  );
}
