# 开发日志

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
