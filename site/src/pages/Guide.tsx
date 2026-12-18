import { useT } from "../ui";
import rc from "../content/release.json";

export function Docs() {
  const t = useT();
  const topics = [
    ["ai", t("AI 配置", "AI configuration")],
    ["install", t("安装", "Installation")],
    ["start", t("快速开始", "Quick start")],
    ["guide", t("用户手册", "User guide")],
    ["faq", t("常见问题", "FAQ")],
  ];
  const faq = [
    [
      t("没有 API Key 可以使用吗？", "Can I use it without an API key?"),
      t(
        "可以。两个版本都支持阅读、检索、示例讲解和备份。自由问答与交互训练需要 Windows 本地版和已授权的模型。",
        "Yes. Both editions support reading, search, sample explanations and backups. Open-ended answers and interactive coaching require the Windows edition and an authorized model.",
      ),
    ],
    [
      t(
        "为什么换个地址就看不到资料？",
        "Why is my library empty at another address?",
      ),
      t(
        "浏览器配置、端口、主机及 file 路径会影响存储位置。回到原来的入口导出 ZIP，再迁移。不要先清空站点数据。",
        "Storage depends on browser profile, host, port and file location. Return to the old location and export your ZIP before migrating. Avoid clearing site data.",
      ),
    ],
    [
      t("端口已被占用怎么办？", "What if the port is busy?"),
      t(
        "检查自己是否已启动工作台。在原终端按 Ctrl+C 停止自己的服务。不要关闭不认识的进程。",
        "Check whether your workspace is already open. Stop your own service with Ctrl+C in its terminal. Leave unfamiliar processes running.",
      ),
    ],
    [
      t("支持 macOS 或 Linux 吗？", "What about macOS or Linux?"),
      t(
        "尚未验收这些平台。当前安装器和系统 OCR 只面向 Windows。",
        "These platforms have not been validated. The current installer and system OCR target Windows only.",
      ),
    ],
    [
      t("网站能读到我的讲义吗？", "Can this site see my notes?"),
      t(
        "官网只保存语言和主题偏好。实验室不访问本地学习库，不连接模型。",
        "This site stores only your language and theme choices. The playground never reads your library or calls a model.",
      ),
    ],
  ];
  return (
    <div className="wrap page info">
      <div className="eyebrow">Physics Companion · v{rc.version}</div>
      <h1>{t("使用文档", "Documentation")}</h1>
      <div className="guide">
        <aside>
          {topics.map(([id, label]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </aside>
        <article className="prose">
          <section id="ai">
            <h2>{topics[0][1]}</h2>
            <p>
              {t(
                "在线提问需要 Windows 本地版和自己的 DeepSeek 密钥。",
                "Online tutoring requires the Windows edition and your own DeepSeek key.",
              )}{" "}
              <a href="#install">
                {t("还没安装？先看安装步骤", "Install the app first")}
              </a>
            </p>
            <ol>
              <li>
                {t(
                  "双击 start-ai.cmd 启动一次。看到工作台后，在终端按 Ctrl+C 停止服务。",
                  "Run start-ai.cmd once. When the workspace opens, press Ctrl+C in the terminal to stop the service.",
                )}
              </li>
              <li>
                {t(
                  "在解压目录用记事本打开 .env，将自己的密钥填在 ",
                  "Open .env in the extracted folder using a text editor. Paste your key after ",
                )}
                <code>DEEPSEEK_API_KEY=</code>
                {t(
                  " 后保存。保留默认模型 deepseek-flash。确认文件名没有变成 .env.txt。",
                  " and save. Keep deepseek-flash as the default model and make sure the file is still named .env.",
                )}
              </li>
              <li>
                {t(
                  "重新双击 start-ai.cmd，刷新工作台。在「用户设置」核对服务地址为 ",
                  "Restart start-ai.cmd and refresh the workspace. In Settings verify the endpoint ",
                )}
                <code>https://api.deepseek.com</code>
                {t("，确认已识别密钥。", ". Confirm the key is detected.")}
              </li>
              <li>
                {t(
                  "阅读发送范围后开启「在线 Tutor」，回到对话输入问题。仅需问答时可保持 AI 分类关闭。",
                  "Review the data shared below, enable online Tutor and ask a question. AI classification can stay off.",
                )}
              </li>
            </ol>
            <p>
              {t(
                "密钥只填在本机配置文件中。配置状态仅检查本机设置。可选的连接测试会发送固定短句，可能产生费用。",
                "Keep your key in the local configuration file. Status checks are local. The optional connection test sends a fixed phrase and may incur charges.",
              )}
            </p>
            <h3>
              {t("哪些内容会发送给模型？", "What is shared with the model?")}
            </h3>
            <ul>
              <li>
                {t(
                  "在线 Tutor 可发送问题、近期对话、学习线索、偏好、选区、推导、讲义摘录和图片识别文本。重试和复核可能额外计费。",
                  "Online Tutor can send questions, recent exchanges, learning evidence, preferences, selections, steps, excerpts and text recognized from images. Retries and review may cost extra.",
                )}
              </li>
              <li>
                {t(
                  "AI 分类可自动发送资料标题、最多 20 个章节标题和 12 段各至多 420 字符的摘录。短材料可能覆盖全文。",
                  "AI classification can send a title, up to 20 headings and 12 excerpts of up to 420 characters each. This may cover an entire short document.",
                )}
              </li>
            </ul>
            <p>
              {t(
                "两项默认关闭，分别授权。仅本地使用时保持关闭并跳过联网测试。",
                "Both are off by default. Leave them off and skip the connectivity test for fully local use.",
              )}
            </p>
          </section>
          <section id="install">
            <h2>{topics[1][1]}</h2>
            <p>
              {t(
                "从可信渠道取得文件，在 PowerShell 运行 Get-FileHash 文件名 -Algorithm SHA256，对照 SHA256SUMS.txt。",
                "Obtain files from a trusted source. In PowerShell, run Get-FileHash filename -Algorithm SHA256 and compare with SHA256SUMS.txt.",
              )}
            </p>
            <h3>Windows x64</h3>
            <ol>
              <li>
                {t(
                  "安装标准 CPython 3.14 x64，包含 pip 与启动器。无需 Node。将 ZIP 完整解压到可写目录。",
                  "Install standard CPython 3.14 x64 with pip and the launcher. No Node required. Extract the entire ZIP to a writable folder.",
                )}
              </li>
              <li>
                {t(
                  "双击 start-ai.cmd。首次联网安装依赖。保留终端窗口，浏览器未自动打开时输入本地地址",
                  "Double-click start-ai.cmd. The first setup downloads dependencies. Keep the terminal open. If the browser does not open, enter",
                )}{" "}
                <code>127.0.0.1:8765</code>
                {t("。", ".")}{" "}
              </li>
              <li>
                {t(
                  "可选 OCR。在终端按 Ctrl+C 停止服务，双击 install-ocr.cmd，核对 Windows 识别语言，重启服务。",
                  "Optional OCR. Stop the server with Ctrl+C, run install-ocr.cmd, check Windows OCR languages, then restart.",
                )}
              </li>
            </ol>
            <a href="#ai">{t("继续配置 AI", "Configure AI")} →</a>
            <h3>{t("单文件版", "Single file")}</h3>
            <p>
              {t(
                "用 Edge 打开 Physics-Companion.html，点击“开始使用”，在知识库搜索“振动周期”。仅含扫描图像的页面需要另用本地版识别。",
                "Open Physics-Companion.html in Edge. Choose 开始使用 and search the library for 振动周期 (period). Scanned pages need the Windows edition for OCR.",
              )}
            </p>
          </section>
          <section id="start">
            <h2>{topics[2][1]}</h2>
            <p>
              {t("先在", "Start in the ")}
              <a href="playground.html">{t("物理实验室", "playground")}</a>
              {t(
                "改变弹簧劲度，看看周期怎么变。所有演示都在浏览器中计算，教学对话为预写示例。",
                " and change the spring stiffness. The plots run locally and the tutor uses scripted examples.",
              )}
            </p>
            <p>
              {rc.published
                ? t(
                    "安装前请查看版本。",
                    "Check the version before you install.",
                  )
                : t(
                    "以下说明适用于已取得内部候选包的测试者，官网暂不提供下载。",
                    "The steps below are for testers with a candidate package. Public downloads are pending.",
                  )}{" "}
              <a href="releases.html">{t("查看版本", "View releases")} →</a>
            </p>
          </section>
          <section id="guide">
            <h2>{topics[3][1]}</h2>
            <h3>{t("阅读与问答", "Read and ask")}</h3>
            <p>
              {t(
                "在知识库导入 PDF、DOCX、Markdown、TXT 或粘贴文字。搜索关键词，选中公式或从当前页提问。在线时点击推荐问题会直接发送。打开回答下方的讲义引用，回到原页核对条件与符号。",
                "Import PDF, DOCX, Markdown or TXT in the library, or paste text. Search for a phrase, select an equation or ask from the page. Online suggestions send immediately when clicked. Follow the citation to check assumptions and notation.",
              )}
            </p>
            <h3>{t("训练与推导", "Practice and derivations")}</h3>
            <p>
              {t(
                "在线提问“给我十分钟简谐振动训练”。时长只用于安排节奏，可随时追问或要求直接解答。点击“显化推导”展开步骤，保存个人推导。在对话历史中查看并修改学习记录。",
                "Ask for ten minutes of oscillator practice. Time guides pacing. Interrupt with questions or ask for an answer. Expand the derivation, save your own version and review learning notes in chat history.",
              )}
            </p>
            <h3>{t("备份与迁移", "Backup and migration")}</h3>
            <p>
              {t(
                "在设置中导出 ZIP。单包上限 256 MiB，未加密，不含密钥或未完成的 OCR 任务。换设备前先在空配置试恢复。同 ID 资料在合并时跳过，完整恢复会替换现有内容。",
                "Export a ZIP in Settings. Archives are unencrypted, limited to 256 MiB and exclude keys and unfinished OCR. Try restoring in an empty profile. Merge skips matching document IDs. Full restore replaces existing content.",
              )}
            </p>
          </section>
          <section id="faq">
            <h2>{topics[4][1]}</h2>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </section>
        </article>
      </div>
    </div>
  );
}
