# 架构与模块关系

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

classification.js 先本地分类，默认调用 /api/classify 复核标题、章节及最多 12 段摘录。Batch 使用 Web Locks 和检查点处理扫描页。evidence.js 按片段匹配明确的条件、公式与结论，/api/material-check 只对有限表达式使用本地符号检查。
