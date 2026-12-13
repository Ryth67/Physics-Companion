# Physics Companion

面向大学物理课程的本地学习工作台。你可以导入讲义，在原文与 Tutor 对话之间切换，核对公式、推导和资料出处。从本地服务进入时默认使用在线 DeepSeek。无需 API Key 即可阅读与检索。

## 核心功能

- 工作台支持多课程、章节切换、对话草稿、Markdown、LaTeX、公式及代码复制。
- 聊天框保留 Beginner、Standard、Expert 三档学习强度，教学方式在设置中选择。只有主动触发深度分析才使用高级模型。
- 独立知识库支持 PDF、DOCX、Markdown 和 TXT。可按课程、章节、类型筛选，按关键词、符号和术语检索。点击结果在新标签页定位，保留原搜索列表。
- PDF 支持翻页、跳转、缩放、文字选择和匹配高亮。点击示例第 2 页可预览原件，搜索“振动周期”可定位第 3 页。扫描件可在页面关联里识别与校对。DOCX 只提取正文，按段落引用。
- 提示词支持全局、课程和单次偏好。修改前可预览，确认后才应用。离线模式采用规则检索与示例回答，不能自由生成任意问题的答案。

## 技术栈与结构

前端使用 React 19、Vite 6、KaTeX、Markdown-it、PDF.js、fflate 和 idb-keyval。可选后端使用 Python、FastAPI、Uvicorn 和 HTTPX，调用 OpenAI 兼容的对话接口。当前版本使用浏览器存储，不要求安装数据库或向量服务。

~~~text
frontend/
  index.html              Vite 入口
  src/
    main.jsx, App.jsx     React 挂载、路由和会话
    tutor.js, Prompts.jsx 回答策略和提示词
    Library.jsx, Reader.jsx, documents.js, search.js
                          资料管理、原文阅读、提取和检索
    Context.jsx           工作台与知识库关联
    Rich.jsx, style.css   数学排版与样式
    data.js, pages.json, oscillator.pdf
                          内置示例与原文
  package.json, package-lock.json, vite.config.js
  test.mjs, preview.mjs   回归测试和离线打包
backend/
  app.py                  同源接口与静态文件服务
  requirements.txt        后端依赖
  test_app.py             路由和模拟模型测试
docs/GITHUB-READY.md      文件分类、安全检查和协作边界
.env.example              空白配置模板
start.cmd, start-ai.cmd   Windows 启动脚本
~~~

## 环境与安装

建议使用 Node.js 22.16 或兼容的新版本及 npm。启用后端时使用 Python 3.11 以上，当前已在 Python 3.14 验证。协作需要 Git。建议使用近期版本的 Edge 或 Chrome。以下命令以仓库根目录为起点，Windows 使用 PowerShell。全新克隆不含本机便携工具和依赖。

### 1. 安装并启动前端

~~~powershell
cd frontend
npm.cmd ci
npm.cmd run dev
~~~

打开终端显示的本机地址，通常为 http://127.0.0.1:5173/ 。按 Ctrl+C 停止。Windows 安装依赖后也可双击根目录的 start.cmd。macOS 和 Linux 使用 npm 代替 npm.cmd。

### 2. 构建离线版或后端需要的静态文件

~~~powershell
cd frontend
npm.cmd run build
~~~

构建结果位于 frontend/dist。需要可双击的单文件时，改用 npm.cmd run offline，它会重新构建并生成根目录 Physics-Companion.html。离线版使用哈希路由，不启用在线 AI。直接打开源码 frontend/index.html 无法替代 Vite 服务。

### 3. 安装可选后端

先完成前端构建。推荐使用独立虚拟环境，以下命令无需激活环境。

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
~~~

macOS 和 Linux 使用 python3 -m venv .venv，后续将解释器路径替换为 .venv/bin/python。

## API 配置与启动

只做本地阅读时可以跳过配置。若要调用模型，在项目根目录创建自己的 .env。以下命令保留已有文件。

~~~powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
~~~

- DEEPSEEK_API_KEY 只填在本地 .env 或后端进程环境变量。不要填写到 .env.example、前端源码、VITE_ 变量、命令行参数、提交记录或截图中。
- DEEPSEEK_BASE_URL 默认为 https://api.deepseek.com 。只使用你信任的 HTTPS 服务根地址，密钥会随请求发送到该地址。后端自动追加 /chat/completions。
- 后端在启动时读取根目录 .env。已有进程环境变量优先。修改后重启服务。不要把 .env 放入 frontend 或 dist。

~~~powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8765
~~~

访问 http://127.0.0.1:8765/ ，在设置中填入账户支持的模型名称，主动启用在线 AI。前端的服务商和地址字段仅供预览，生效地址由后端配置。Windows 的 start-ai.cmd 使用当前 PATH 中的 Python，依赖安装到虚拟环境时可先激活它。当前开发机另有 .tools/api 便携依赖，按上面的显式解释器命令可避免混用。

在线请求会发送问题、偏好、必要的上一轮节选和最多 4400 字符的匹配资料。提示词在线优化会发送提问及修改要求，不自动附带原文。基础校验检查逐字引文、页码、公式分隔符、部分符号冲突和推导步骤。失败时最多再请求一次。请核对物理结论，模型请求可能收费，当前未接入真实费用统计。

## 个人数据与知识库

- IndexedDB 中的 physics-companion / documents 保存导入原件与索引。相同课程、章节、类别和 SHA-256 的材料复用索引。重新分析、删除和新导入会更新本地资料库。
- localStorage 保存提示词偏好、最近 60 条问题索引及来源定位。对话和草稿保存在本浏览器，并纳入知识库备份。在线开关仅在当前标签页生效。
- 缓存按浏览器及来源隔离。不同端口、localhost 与 127.0.0.1、单文件版和服务器版可能看不到彼此的数据。清理站点数据会删除缓存，请另外保留原件。单文件模式能否跨标签同步取决于浏览器。
- 不要将个人讲义、导出的聊天记录或浏览器配置复制到项目源码中。需要在项目下暂存时放入已忽略的 local-data/。不要用 Git 分享学习数据。内置示例 PDF 和对应 pages.json 是程序依赖，不能替换成个人文件后提交。

## 测试与验收

在 frontend 运行 npm.cmd test，检查渲染、资料解析、引用、高亮、提示词、课程切换和模拟模型请求。运行 npm.cmd run build 后，在根目录执行以下命令。后端页面测试依赖构建产物。

~~~powershell
.\.venv\Scripts\python.exe -m unittest -v backend.test_app
~~~

请额外手动检查新标签页跳转、原文定位、草稿恢复和深浅色切换。用内置示例复现问题，避免把同学的资料贴进 Issue。

## GitHub 协作

首次公开或邀请同学前先检查 [提交范围与协作说明](docs/GITHUB-READY.md)。由一位维护者执行初始化；如已有仓库则跳过初始化，并先检查现有历史与远程地址。

| 分支 | 用途 |
| --- | --- |
| main | 已验收的稳定版本，通过发布 PR 更新 |
| dev | 两人集成与回归测试 |
| feature/* | 从最新 dev 创建的单项功能分支 |

开发者 A 主要负责 Tutor、提示词、推导策略及后端校验。开发者 B 主要负责知识库、文档提取、PDF 阅读与检索。App.jsx、Context.jsx、style.css、数据结构及跨模块测试由两人提前约定改动范围。本次保留现有结构。

日常开发示例，先确保工作区没有未保存的修改。

~~~bash
git switch dev
git pull --ff-only origin dev
git switch -c feature/tutor-hints
# 开发并完成测试后，只暂存本任务的文件
git add frontend/src/tutor.js
git diff --cached
git commit -m "完善分级提示"
git push -u origin feature/tutor-hints
~~~

在 GitHub 创建目标为 dev 的 Pull Request，附变更说明、测试结果和风险，由另一人评审。集成验收后再从 dev 向 main 提交发布 PR。建议为 main、dev 启用分支保护，禁止强制推送。锁文件随依赖声明一起提交。

## 常见问题

- **找不到 npm 或 Python**　安装相应运行环境并重开终端。Windows 可用 npm.cmd 避免 PowerShell 脚本策略影响。
- **页面空白或后端返回 404**　确认在 frontend 完成构建，重启 FastAPI。修改前端源码后需要重新构建才能在 8765 看到更新。
- **启用 AI 后请求失败**　检查是否在 FastAPI 同源页面、后端是否读取了 .env、模型名称和服务地址是否有效。不要在日志里打印密钥。
- **找不到已导入材料**　先检查浏览器、协议、域名和端口。扫描件没有文字层时请查看原件。
- **前端测试缺少 Canvas**　确保未省略 npm 可选依赖，使用锁文件执行 npm ci --include=optional。PDF.js 的 Node 测试可能报告标准字体或 Worker 取消警告，请同时核对退出码与断言。
- **Git 忽略了示例 PDF**　检查 .gitignore 中对 frontend/src/oscillator.pdf 的精确例外，不要强制添加整个 PDF 目录。


## AI Provider 与流式对话

在根目录复制 .env.example，填写 DEEPSEEK_API_KEY，保持 AI_PROVIDER=deepseek。
普通聊天与提示词优化默认使用 DEEPSEEK_MODEL。设置页中的模型字段可以覆盖默认值，高级模型仍由深度分析按钮主动触发。
启动 FastAPI 并在设置中启用在线 AI。在线聊天会附带当前会话最近六轮在线问答，逐步渲染 Markdown 与 LaTeX。
流式预览在回答校验通过后才写入会话。网络失败时保留问题草稿。原文检索、引用和回答复核继续由 Tutor 层处理。
backend/providers.py 定义 AIProvider、ChatOptions 和实现注册表。接入其他服务时实现 complete 与 stream，并注册后通过 AI_PROVIDER 选择。当前只有 deepseek。
如果账号已停用 deepseek-chat，请将 DEEPSEEK_MODEL 设置为账号支持的模型 ID。

## 逐页识别与校对

Windows 用户可在项目根目录运行以下命令安装可选依赖，系统需有 OCR 语言包。

```powershell
python -m pip install --target .tools/api -r backend/requirements-ocr.txt
```

用 start-ai.cmd 启动，进入知识库，打开自己导入的 PDF，在「页面关联」中选择「识别与校对本页」。点击「本地 OCR 识别」仅将当前页灰度像素发送到本机服务，不需要 API Key。校对公式、符号和分栏顺序后确认更新索引。单文件 HTML 也支持手工校对，但其浏览器存储与本地服务分开。

原文件不变，校对文本用于检索和 Tutor 片段。保存会更新整份讲义的版本，既有引用将显示失效。重新分析会保留已校对的页面。使用在线 Tutor 时匹配的校对片段也可能发给模型。

## v0.4.0 全文档学习

- 在知识库打开个人 PDF，点击顶部 OCR 开始整份识别。关闭页面后可从最后一次完成的页面继续。暂停在当前页完成后生效，取消会保存已完成页，失败页可单独重试。识别文本在人工确认前标为待校对。校对或 OCR 保存时生成新版本，旧引用失效。
- 阅读时选中一页内的文字，点击「选段提问」。通过「+ 本页」依次固定最多 8 页，再点击「提问」。新标签页展示提问依据，输入问题并发送后才调用已启用的模型。
- 索引按文档版本在内存中派生，每片最多 550 字符。普通问题选 4 片以内，推导、比较、深度分析或多页问题最多 8 片。优先匹配同课程已校对资料，按需加入相关讲义、前置知识和相邻片段。全库搜索不受当前课程限制。
- 在线模式会将提问、近期在线历史、偏好及匹配片段和必要元数据发送至配置的模型。引用逐字校验只能确认文本和来源，不能证明推理正确。扫描图本身没有可定位文字层时可跳页，需对照原图校核。
- 前端在 frontend 运行 npm test，后端在配置好 Python 环境的根目录运行 python -m unittest backend.test_app backend.test_providers backend.test_verification。测试使用本地样本和模拟模型，不需要在线密钥。

## v0.5.0 数据保护和验证

在设置中打开「知识库备份与恢复」。导出后确认 ZIP 实际出现在下载目录。若浏览器拦截自动下载，可在最近副本旁选「另存为」。ZIP 未加密，包含已持久化文档、解析及 OCR 文本、人工校对版本、片段索引、长期提示偏好与最近问题记录。不会包含 .env、完整会话、草稿、未提交的 OCR 队列或目录授权。请勿提交给 Git 或放入公共同步目录。

- 同一浏览器来源下直接沿用 v0.4 的 physics-companion/documents。新校对写入 corrections，旧版只有当前文本时从该版本开始记录。衍生检索索引在使用时重建，不迁移原始文件。
- 独立的 pc-local-protection/snapshots 保留最近 4 份副本、设置和可选目录句柄。默认在删除、重新分析、校对、批量识别结果提交前备份，恢复前强制备份。每日、每周定时检查仅在打开页面时运行。目录权限会过期，发现警告后重新选择目录。清除浏览器数据会删除浏览器内的恢复点。
- 迁移前先验证备份。新环境点击「检查与恢复」，默认合并按文件内容哈希、课程、章、类型组成的 ID 跳过已存在资料。完整恢复需输入确认词，将替换当前持久库、问题及长期偏好，建议先关掉其他工作页。ZIP schema 1 只接受本应用生成的无压缩包，单包上限 256 MiB。SHA-256 用于发现损坏，不提供身份认证。仅恢复可信文件。
- 独立的 physics-ocr/tasks 逐页保存队列、结果、失败原因和版本。关闭应用后在原浏览器、原地址的知识库选择「OCR · 可恢复」。已完成的页面无需重新识别。中断时未完成的那一页可能重算。校对或变更版本使旧任务失效。批量任务和恢复需要 Web Locks，建议本机 Edge 或 Chrome。
- 检索在精确匹配之上加入本地双语物理概念向量，不使用外部模型或网络。显式提出“跨课程”“跨学科”“所有课程”“全部课程”时 Tutor 扩大检索范围。在线提问会将选中的其他课程片段一起发送给已配置的模型。
- 本地服务依赖新增 SymPy 1.14.0，按原安装说明更新 backend/requirements.txt 的依赖。仅检查模型回答中独立美元符号块的显式等式，最多 5 项，每个最多 240 字符，子进程单批超时 5 秒。只支持有限实标量算术、一元低次多项式方程、显式求导与不定积分、小矩阵乘法、有限双侧极限、边界代入和部分 SI 单位。无法验证不代表错误。具体范围和测试见 [v0.5 验收记录](docs/v0.5-verification.md)。

## v0.6.0 从问题开始

运行 start-ai.cmd 后打开工作台，直接输入问题。Enter 发送，Shift + Enter 换行。检索自动覆盖全部已导入课程，尽可能使用校对后的讲义。未使用讲义引文时，答案会显示“无讲义依据 · 模型知识”。使用在线 AI 时，问题、匹配片段、近期问答和偏好会发送至后端配置的模型。

引用按钮在当前对话中打开原始 PDF。学习辅助区可按需打开，聚合相关概念、讲义引文及模型提供的公式定义和适用条件。模型生成的公式解释需要结合推导核对。点选建议会立即发送问题。支持停止生成、修改上一问、重新回答和复制。

图片附件采用 Windows 本地 OCR。在线提问只发送识别文字，图形和没有识别出来的公式需要手动补充。直接打开离线 HTML 可使用知识库和本地检索。需要模型时通过 start-ai.cmd 打开本地服务。首次连接检查仅确认后端配置，认证和网络可用性以实际请求为准。

## 推导工作台

输入专题后可点「构建推导专题」，也可从现有回答展开。工作台将定义与条件、推导步骤、结论分别排为 A、B、C。可切换路径、查看整条推导、回到讲义对应页或追问单步。

步骤和关系带来的讲义引文需要通过逐字校验。AI 对关系的可信程度自评及灵感中的数学判断仍需核对。自动图仅限满足条件的夫琅禾费双缝和周期奇方波部分和，采用固定公式及参数范围。

保存把个人解释、知识关联和补充网络资料与 AI 推导分开放在本机。在「对话历史」中可重开个人推导，或导出 Markdown 讲义。知识库备份会包含个人推导。已有讲义和文档索引无需迁移。

## v0.8.0 动态知识构建

输入问题后点「显化推导」，也可从现有回答展开。Tutor 内可切换线性步骤、局部知识谱和路径比较。独立知识谱链接定位到同一浏览器的历史专题。用 start-ai.cmd 进入主页，每次重新载入都会开始空白对话，原对话可从历史打开。

模型定义位于 frontend/src/models.js，前后端共用 frontend/src/modelIds.json 的允许清单。模型用固定 JavaScript 解析式进行采样，用户可调范围内的参数。行波和无色散波包支持播放。模型的公式、假设、轴标签和初值显示在对应推导附近。

保存路径时，个人步骤、解释、关系、灵感和补充资料保存在个人推导记录。可随知识库备份迁移，并导出为 Markdown。推导网络只展示显式提供并通过结构校验的关系，关系可信程度是 AI 的自评。未找到具体讲义证据的步骤可继续阅读并追问。
