# 架构与模块关系

## 0.11.0

- obstacles.js 从保留的对话重算复习项。adaptive.js 选择教学策略，LearningRecords.jsx 启动单题训练。复习关联用消息 ID，按课程和领域隔离。普通问答只取一条相关提示，不额外请求模型。
- focus.js 与 contextBuilder.js 共享选段及邻文。补充检索本页较早内容和前两页的定义、条件或公式，识别到明确式号时最多回查前八页。候选按式号、条件、符号和距离排序。/api/focus 最多接收六段，每段不超过 550 字符。backend/physics.py 在原数组对应片段内逐字核对引文，最多返回四步。问题列表不合格时仍可显示有效步骤。匹配只确认文字存在，无法证明逻辑正确。
- Region.jsx 预览 PDF，documents.js 将归一化框映射至独立画布，长边至多 2200 像素。本地 OCR 读取灰度像素，在线视觉转录逐次确认后只上传框内 JPEG。recognition.js 依据字形尺寸和基线产生上下标候选，并检查转录符号，所有草稿沿用人工校对流程。

## 0.10.0

focus.js 按原文偏移截取最多 400 字前文和 240 字后文。contextBuilder.js 在选段后优先加入同页窗口。lecture.js 生成本地提示。PhysicsTools.jsx 仅在点击时调用 /api/focus 与 /api/physics-review，两者沿用 Tutor 授权。backend/physics.py 限制输出，复核引句必须见于回答，单位式交给既有隔离进程。/api/vision/status 返回独立目标，/api/vision 要求同源、客户端标记及绑定地址和模型的 vision 确认。只接收最多 4 MiB JPEG，后端转为图片消息。

## 函数空间实验

v0.1.3 由 catalog.ts 的 standalone 标记启用自有正文。Lab.tsx 继续负责地址与实验切换，各章独立持有临时状态。其他三个实验继续使用原有模板。

[functions.tsx](../site/src/playground/functions.tsx) 组织五个纵向章节，调用 [fourier.ts](../site/src/playground/fourier.ts) 的解析模型。SVG [Graph.tsx](../site/src/playground/Graph.tsx) 用 ResizeObserver 调整视口。绘图用离散折线，计算不用显示像素估算。无后端、存储或 API 变化。

## 官网 0.1.1

[实验目录](../site/src/playground/catalog.ts) 以 Experiment 注册独立 View 和双语 lesson。Lab 负责路由和统一讲解。GitHub Pages 从独立 codex/site 分支构建，仅部署 site/dist。参见 [回退流程](../site/README.md)。

## 官网边界

site 是独立的 Vite 多页应用。五个 HTML 入口共享 React 导航、双语文案与主题。首页三维波包使用 Canvas 投影。实验室的参数经 playground/physics.ts 计算后由 plots.ts 绘制，教学对话使用预写分支。官网只展示学习应用架构和经审查的示例截图，运行时不连接应用后端、IndexedDB 或外部模型。构建与托管见 [官网说明](../site/README.md)。

## 0.9.3-beta.1 本地版

start-ai.cmd 调用 launcher.py，校验固定端口，建立专用虚拟环境，按 Windows 锁文件安装，检查服务和页面后打开浏览器。无需 Node。install-ocr.cmd 是可选入口。生产资源与 API 同源。scripts/package_rc.py 仅封装显式清单中的后端、静态页及公开说明。

GET /api/status 仅检查后端配置，返回 configured、主机、默认模型和服务目标摘要或脱敏提示。前端 access.js 在每次请求前检查对应授权。后端核对 Origin、X-Physics-Client 和 X-Physics-Consent（tutor、classify 或 check 加冒号和目标摘要）。这些检查避免误发及配置错位，不是用户身份认证。切换服务地址后旧页面请求会被拒绝。POST /api/check-connection 只在用户点击后发送固定探测。普通请求显式禁用思考，deep=true 启用。密钥不返回前端。

## Tutor 教学策略

Reader 的选区在选取结束时更新，页内位置按 5% 分段并等待 240 毫秒。App 在同一来源的标签页间共享最近阅读书签。lecture.js 复用章节索引、原文页和 chunksFor，计算当前章节、小节、片段和推荐。页内比例只估计文本位置，显式选段和命中片段优先。版本失效时放弃旧定位。基础推荐不请求模型，点击后走原 send 和 questionContext。阅读器中新开的训练需要本次点击触发，恢复草稿或链接不会自动发送。

adaptive.js 从存留消息按位置重算定性状态。发送时按需加入学习线索，学习记录不能作为讲义引文。模型判断已独立达成目标时可返回 coaching.complete，服务端仅在 assess 有作答摘录、技能描述、无误区和待答题时接受该提前收束信号。

前端 adaptive.js 在检索前解析目标和轮次。当前作答通过 questionContext 复用版本定位，将目标和待答题加入检索词，仍按原预算选择讲义。发起针对性复习时只提取一条匹配的历史误区。构建专题与离线模拟保持原路径。

POST /api/tutor 可选 coaching 动作为 start、assess、finish、pause、resume、summary、direct、explain。后端按动作追加系统策略，保留引文和公式校验。模型负责辨别具体物理误区和设计下一题。教学反馈随同一次回答返回，无单独打分请求。question 必须来自回答，可回退至末行问句。仅评估或最后一题时接受带有当前输入连续摘录的反馈。前端再次核对原始输入，流式预览和失败请求不推进进度。字符匹配不能证明诊断正确。

## 运行拓扑

浏览器负责文档存储、PDF 解析、检索、会话和推导界面。FastAPI 通过同源 /api/tutor 调用 DeepSeek 并检查引用及数学表达式。/api/ocr 接收一页灰度像素，由本机 Windows OCR 识别。/api/status 检查 Provider 配置。页面路由为 /、/knowledge、/knowledge-network、/settings，离线版使用哈希。

| 层 | 源文件（前端位于 frontend/src） |
|---|---|
| 启动、导航、会话 | main.jsx、App.jsx、data.js |
| 资料管理、原页阅读与原版引用 | Library.jsx、Reader.jsx、SourceQuote.jsx |
| 文件提取、单页或批量 OCR | documents.js、Batch.jsx、batch.js |
| 片段、混合检索与上下文 | chunks.js、search.js、physicsEmbedding.js、contextBuilder.js |
| Tutor、提示词、排版、辅助信息 | tutor.js、Prompts.jsx、Rich.jsx、Context.jsx |
| 推导与可视化 | Construction.jsx、DerivationNetwork.jsx、ModelPlot.jsx、models.js、modelIds.json |
| 本地备份、统计和确认 | archive.js、backup.js、Backups.jsx、usage.js、Manage.jsx |
| 构建及单文件封装 | frontend/vite.config.js、frontend/preview.mjs |
| 服务端 | backend/app.py、providers.py、ocr.py、construction.py、citation_repair.py、verification.py、math_worker.py |

## 调用链

1. 导入后保存原始文件与逐页提取记录，使用版本检查防止旧页面覆盖已校对结果。批量 OCR 逐页写检查点，使用 Web Locks 约束并发。
2. 提问时召回精确词、符号、物理概念与相邻片段。常规最多 4 片及 2200 字符，复杂最多 8 片及 4400 字符。结合用户选择的页和有限历史建立请求，不自动发送整份 PDF。
3. 后端按文档分组并给摘录标记 S 编号。Provider 流式返回 JSON，网关转成 NDJSON preview、result 或 error。取消由前端 AbortSignal 发起，最终输出才交付完整 Markdown 排版。
4. 后端逐字核对引用。v0.8.2 中，失败项可单独交给模型修复两次，仍失败则移除并给诊断。结构化推导随引用重新编号；普通结构/数学复核另有分支。前端再核对版本与偏移后允许跳到原页。
5. construction.py 验证步骤及关系端点、推导环和模型 ID；verification.py 以有限时间调用独立的 math_worker.py。图表由注册的 JavaScript 解析式计算，AI 输出模型选择。
6. 备份在浏览器生成并校验，完整恢复需确认并写入保护副本。

源码入口见 [前端](../frontend/src/App.jsx)、[后端](../backend/app.py)、[Provider](../backend/providers.py)。

## v0.9.2 工作区

Library 和 Reader 传递文档版本、页或段、命中片段 ID 或选区偏移。Construction 提供记录、路径与步骤，Context 可追问公式。App 在发送前调用 contextBuilder.questionContext，按规则识别意图、检查位置、组织必要的步骤和关联，沿用 sourceFor 与混合检索。显式跨课程比较取消课程加权。普通请求最多一轮在线历史，指代追问最多四轮。沿用 /api/tutor，无新增接口。

classification.js 先本地分类，明确授权后调用 /api/classify 复核标题、章节及最多 12 段摘录。Batch 使用 Web Locks 和检查点处理扫描页。evidence.js 按片段匹配明确的条件、公式与结论，/api/material-check 只对有限表达式使用本地符号检查。

## v0.9.3 工作区

App 与 Reader 把阅读焦点交给 questionContext，当前提问显式选段优先，指代追问可复用上一轮位置。sourceFor 在原有预算中补入附近定义、前文或条件，识别存疑的候选降权。后端在每份讲义内部按页码和偏移排序，保留 S 编号。可选 anchors 指向回答中的唯一文本及 citations 原始序号，失效引文经修复流程重映射或剔除。Rich 在 Markdown 段落或公式结束处渲染已核对的引文链接，未匹配时放在回答末尾。模型提出的关联不构成语义证明。
