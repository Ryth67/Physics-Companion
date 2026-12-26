# 开发日志

## 2026-12-27 · v0.11.0 跨会话复习、跨页推导与局部转录

- frontend/src/obstacles.js 按现存作答和人工标注生成复习队列。adaptive、LearningRecords、App、lecture 与 archive 接入复习关联、换题和个性化提示。避免另存个人档案，清除记录后重算。
- focus、contextBuilder、PhysicsTools 与 backend/physics.py 共用讲义片段顺序，优先找式号和定义，核对每步短引文。预测问句不合格时保留有效推导。Region、Library、documents、recognition 与 style 支持 PDF 框选、本机与在线草稿、字形提示和符号变化检查。
- 前端 npm test、Vite 生产构建、离线嵌入、候选包检查通过，后端 41 项测试通过。Chromium 模拟接口回归通过。另用合成弦振动 PDF 验证框选、取消授权、仅发送框内 JPEG、局部替换与保存，用模拟学习记录验证单题复习和作答回写。未上传个人材料。
- 归类依赖关键词和已有记录。短引文匹配无法校验物理逻辑，复杂排版仍需人工看原页。未调用付费服务或实测 Windows OCR。下一步参照 TODO 用真实课程样本评估错因关联、跨页推理及符号识别。

## 2026-12-27 · v0.10.0 公式学习与物理复核

- frontend/src 的 focus、lecture、contextBuilder 与 PhysicsTools 共享选区窗口。App、Reader、Library、documents 支持图片转录、人工校对与阅读转录。backend/app.py、physics.py 使用按需模型请求，视觉服务独立配置。同步环境模板、打包清单、版本和手册。官网和 Atomic Lab 未变动。
- Node 24 前端测试、生产与离线构建、候选包检查、Python 3.12 后端 40 项测试通过。先完成构建再运行后端页面测试。Chromium 143 使用模拟模型跑通选段分析、提问、复核、单页校对后选公式及切回原页。混合 PDF 用例曾一次未检出第 4 页，后续连续回归通过，原因待查。Chromium 131 缺少 PDF.js 所需的 toHex，建议使用较新浏览器。
- backend/evaluate_physics.py 提供三科 30 题与人工评分。尚未运行付费模型、真实 Windows OCR 或干净 Windows 复装。下一步按 PHYSICS_EVAL.md 检查推理、长公式和多栏扫描件。

## 2026-12-21 · Atomic Lab 散射与能谱推导

atomic-lab/src/stops.ts 与 main.ts 将 18 段拆为实验目的、起式、推导依据和结果，保留原有计时和参数。更新 Atomic-Lab.html。物理测试、模拟播放、类型检查与构建通过。尚未实测窄屏，下一步核对长标题和公式换行。

## 2026-12-20 · 官网 0.1.3 从向量到函数空间

- 将此前 v0.1.2 分步实验改为单栏连续五章。site/src/playground 下的 functions.tsx、fourier.ts、Graph.tsx、Lab.tsx、catalog.ts 和 site/src/styles 调整教学结构与交互。保留独立访问地址、原三实验和 About。应用和个人数据无改动。
- 同步 site 的版本文件、scripts/check.mjs、scripts/browser.mjs、PLAYGROUND、README、ACCEPTANCE 及项目架构、设计、功能、数据模型、待办。0.1.2 的提交 3394a33 与此次 b2e823e 都仅在 codex/site，主分支没有推送。
- [线上验收](../site/ACCEPTANCE.md) 通过。五章按解析公式计算，单独数值积分核验。Edge 通过三档完整视口、320 像素宽度复测和 390 像素触控模拟。线上 27 个链接检查完成，静态 ZIP 已校验。未做真实设备和学生理解度测试，后续请首次接触函数空间的学生复述投影与抵消的关系。

## 2026-12-19 · 官网 v0.1.1 正式上线，应用品牌 RC 本地重建

- .github/workflows/website.yml、site 的入口、public、src/playground、检查脚本和 README 已更新。官网发布分支 codex/site 由无父提交 80d0b70 建立。原仓库主分支和公开历史未修改，旧示例及历史身份信息的公开风险仍在。只发布 site/dist。首次环境拒绝部署后为该分支增加规则，重跑成功。[线上验收](../site/ACCEPTANCE.md)。
- README、frontend/index.html、App.jsx、style.css 统一标志及主题。发现重开后恢复浅色，新增本机外观偏好。同步 BRAND、RELEASE_CANDIDATE、架构、数据模型、交互文档与 TODO。保留应用 RC，无安装包外发。Playground 模块接口和九项储备见 [指南](../site/PLAYGROUND.md)。
- 线上 Edge 1440、768、390 像素，26 个链接，三实验、脚本 Tutor 和深链接通过。前端十组测试、双构建及后端 36 项通过。最终 ZIP 解包前端用拦截方式提供静态文件，单文件直接打开。两者通过浅深标志和重开检查，七张重拍截图与官网逐字节相同。ZIP 与 SHA-256 复核通过。
- 未测试真实 AI、全新机器安装、实体手机或生产回滚。下一步独立环境验证和社交抓取检查。

## 2026-12-19 · 官网展示与指南调整

site/scripts/lecture.mjs 和 capture.mjs 在临时副本中重排示例并重新截图。调整 main、Home、Guide、Information 和 browser 测试，增加理念导航，移除底部跳转，先讲 AI 配置。构建、数学、Edge 三档视口及 20 个链接检查通过。未测试真实模型。下一步人工复核，未部署。

## 2026-12-19 · 官网 v0.1.0 本地验收

- 新增 site 下五个 HTML 入口、src、public、scripts、构建配置、预览入口和文档。同步项目概览、架构、数据模型、功能、设计与待办。未改动学习应用业务或发行制品。
- 采用独立静态构建、相对路径、Canvas 三维投影和本地数学模型。产品展示由隔离环境的单文件 RC 与原创弹簧示例生成。Tutor 使用预写交互，无联网模型请求。
- 生产构建、192 组振子参数、双缝与留数检查通过。Edge 模拟 390、768、1440 像素视口通过。波包和振子分别测得 56.58、56.66 FPS，滚出视区后绘制为零。[完整验收](../site/ACCEPTANCE.md)。
- 尚未验证稳定 60 FPS、真机、跨浏览器及线上分享。下一步先人工确认网站与发布范围，再决定提交及部署。

## 2026-12-18 · v0.9.3-beta.1 内部候选，未发布

- 基线 67618bb。保留已存在的两份未跟踪审计文档、原讲义与个人配置。采用授权的 MIT 署名，新增 LICENSE、第三方声明、发布与安全文档，自制 spring-demo 使用独立版本号。
- start-ai.cmd、launcher.py、install-ocr.cmd 和 Windows 锁文件支持预构建本地包。App、access、classification、tutor、app.py 和 providers.py 分开管理授权，默认本地，模型思考参数与服务地址同步校验。备份 schema 1 不变。
- scripts/ 下生成声明与白名单制品。首次独立测试发现西文输出编码失败、遗漏 modelIds.json，均已修复并重新解压验证。前端测试和构建、Edge、后端 36 项与真实系统 OCR 通过。完整边界见 [RC 验收记录](RELEASE_CANDIDATE.md)。
- 后续待处理历史公开范围、依赖与授权复审、零预装系统和真实 DeepSeek。无 Git 提交、改写、推送或发布。

## 2026-12-14 · v0.9.3 个性化学习体验，工作区未发布

- 在 HEAD 90bcd34 的未提交工作上增量开发。新增 frontend/src/lecture.js，更新同目录 App.jsx、Library.jsx、Reader.jsx、LearningRecords.jsx、contextBuilder.js、adaptive.js、archive.js、style.css，backend/app.py、backend/test_app.py，frontend/test-adaptive.mjs、test-context.mjs、test-backup.mjs、test-browser-context.mjs。同步 README、用户手册、概览、架构、数据模型、功能状态、设计系统、待办和本日志。
- 讲义选段、章节和近况驱动最多三个本地推荐。阅读器和 Tutor 共用入口，显式点击才发起请求。Edge 验收发现选区变化后旧推荐短暂保留，已将选区更新提前，滚动仍防抖。书签独立保存，按实际作答证据计算学习状态，支持提前收束训练。
- 前端 npm.cmd test、run build、run offline 通过，生成 Physics-Companion.html，构建提示部分包超过 500 kB。后端四套 unittest 共 34 项通过。独立 Edge 临时配置通过合成 PDF 引用、数学选区首条证据、章节切换、重开恢复、输入不绑定上次阅读、390px 推荐位置与溢出检查。ZIP 读回包含书签。光学、数学物理方法、原子物理使用本地样本与模拟作答，无真实模型调用。
- 局限与下一步。页内滚动比例只能近似定位，重复误区按文本归一后匹配。继续验证多栏 PDF 和跨行公式，用公开讲义评估真实模型的诊断与节奏。

## 2026-12-14 · 用户使用手册

新增 docs/USER_GUIDE.md，更新 README.md 和 docs/TODO.md。按学习任务组织入口、示例与排障，说明在线数据范围、记录清除与恢复风险。对照前端控件和启动脚本核对说明。仅改文档，未重新运行应用测试。后续随入口变化同步更新。

## 2026-12-14 · v0.9.3 自适应学习与主动教学补充，未发布

- 保留 HEAD 90bcd34 上已有的未提交改动。新增 frontend/src/adaptive.js、LearningRecords.jsx、frontend/test-adaptive.mjs。调整 frontend/src/App.jsx、contextBuilder.js、archive.js、style.css、frontend/package.json、test-backup.mjs、test-browser-context.mjs、backend/app.py 和 backend/test_app.py。同步 README、项目概览、架构、数据模型、功能状态、设计系统、待办及本日志。
- 在线 Tutor 按自然语言决定起题、诊断、暂停、接回原题、总结或给答案。训练目标与待答题参与检索。沿用讲义分组、引文核验及流式接口，无额外模型请求。定性记录随对话本地保存，允许个人修订、清除和显式请求的同课程易错点复习。
- frontend 的 npm.cmd test、run build、run offline 通过，生成 Physics-Companion.html 并验证内嵌 PDF、worker、字体。构建有体积提示。后端四套 unittest 共 34 项通过。独立 Edge 临时配置执行 test-browser-context.mjs 通过，合成 PDF 第四页定位高亮、模拟训练、作答、修改和清除标注均通过。
- 光学反相干涉、数理方法正交权重、原子物理跃迁能量采用模拟反馈。对照普通 Tutor 检查了教学指令、讲义传递和引用，未调用真实 DeepSeek，未验证实际教学收益。意图依赖中文规则，诊断依赖模型，跨会话只选一条匹配误区。下一步用公开讲义盲评真实模型并检查已解决误区的处理。

## 2026-12-14 · v0.9.3 工作区，未发布

- 以 90bcd34 为基线。App、Reader、Construction、contextBuilder、tutor 复用原检索预算，保持选段和步骤连续性，四种策略区分定义、讲义顺序、数学条件与路径比较。Rich、style 与 backend/app.py 连接引文锚点，按原始序号修复后映射。更新 archive、包版本、README、项目文档及 test_app、test-context、test-browser-context。
- frontend 运行 npm.cmd test、npm.cmd run build、npm.cmd run offline 均退出 0，混合检索 23/23，普通检索 22/23。node test-browser-context.mjs 使用独立 Edge 和合成 PDF，搜索提问后点击引用命中第 4 页 Acceleration 高亮，退出 0。OCR、分类和 Tutor 响应均为模拟。
- 从根目录运行 python -m unittest backend.test_app backend.test_providers backend.test_verification backend.test_construction，31 项通过，退出 0。真实 DeepSeek、Windows OCR 和多轮教学效果未验。Vite 大包警告仍在。下一步用公开讲义对照四种模式并人工检查语义支持。

## 2026-12-14 · v0.9.2 工作区，未发布

- 基线 e44ba76。backend/app.py、前端 App、Construction、Context、Reader、contextBuilder 统一位置与意图判断，复用现有混合检索。Library、documents、evidence、archive、batch、style 增加粘贴资料和 OCR 尝试记录。更新包版本、README 和项目文档。
- frontend 的 test.mjs、test-context.mjs 和 test-browser-context.mjs 覆盖交互、定位、降级与资料恢复。npm.cmd test、npm.cmd run build、npm.cmd run offline 均退出 0。单文件内嵌资源检查通过，Vite 大包警告仍在。
- 独立临时 Edge 配置运行 node test-browser-context.mjs 退出 0。使用真实 IndexedDB 保存、重开、删除合成粘贴资料，混合 PDF 通过模拟 OCR 后进入模拟分类。仓库根目录 python -m unittest backend.test_app backend.test_providers backend.test_verification backend.test_construction 通过 30 项。
- 意图采用规则，复杂指代仍可能误判。下一步用公开资料验证 Windows OCR 和真实 DeepSeek。v0.9.1 不补记正式验收。

按时间倒序追加。每条记录包含日期/版本、改动、文件、技术决策、验证结果、已知问题和下一步。同步维护 [TODO](TODO.md)。

## 2026-12-14 · v0.8.3 智能讲义分类

- 导入表单改为选文件后自动解析、分类和索引。保留原始文件和引用。分类结果可确认、修改、按领域筛选，旧资料可主动重新分类。
- 涉及前端 Library、classification、documents、chunks、search、Context、archive 与测试入口，后端 app 和 test_app，项目版本与专题文档。
- 分类字段独立于文档内容版本。正文术语是定类门槛，标题、目录、公式和文件名用于辅助。分类更改即时参与检索。DeepSeek 复核由用户开启，最多发送 12 个短摘录。初次导入最多尝试 6 页本机 OCR，其余沿用批量队列。
- 前端回归、后端 29 项测试、生产与离线构建通过。无提示文件名的实际样本识别出光学、数学物理方法、原子物理，以及光学与数学物理方法交叉领域。光学和交叉样本的文字映射异常分别触发 5 页和 6 页真实 Windows OCR。纯图像变体标记为待 OCR，短文和文件名噪声留待确认。
- 线上模型使用模拟响应验证接口与失败路径。下一步补充真实模型复核与更多学科的独立标注样本。

## 2026-12-14 · 文档体系

- 修改范围为根 AGENTS.md 和 docs/ 下七份专题文档，业务代码沿用现有工作树。
- 决策是以源码和可复现检查为事实依据，区分 Git 基线、工作树、测试结果及发布状态。README 继续承担入门。
- 验证核查文件清单、路由、存储键、Provider 注册表及构建测试入口。新增文档的本地链接均可解析。最终审计基线为 b989d31（v0.8.2）。
- 下轮先接续 v0.8.2 的最终验收缺口。

## 上一轮交接 · v0.8.2

- 上轮结束前已实现，本轮收尾时核对到本地提交 b989d31。该版本包含讲义/会话删除、统计排序、教材式公式排版和局部引文修复。
- 涉及 backend/app.py、citation_repair.py、test_app.py、test_construction.py；frontend/src/App.jsx、Library.jsx、Manage.jsx、usage.js、Rich.jsx、archive.js、backup.js、style.css；前端 package 文件、test.mjs 和 test-backup.mjs。
- 决策为同批文档使用版本检查与事务删除，个人推导独立于普通历史。统计使用时间衰减，随 ZIP 迁移。定向修复失败引文并保留正文和有效引用。
- 上一轮前端套件和 27 项后端测试曾通过，部分结果早于最后工作树调整。中断后取回真实联调结果，公开光学题完成流式输出；受控错误引文一次调用修复并命中第 2 页，正文保持一致。
- 下一步复查最终工作树、隔离浏览器验收及离线产物；引用修复和回答复核的总体调用预算仍需统一验证。

## 历史报告

[v0.8 模型验证](v0.8-models.md) · [v0.5 验收](v0.5-verification.md) · [GitHub 协作准备](GITHUB-READY.md)
