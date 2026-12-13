# 项目概览

Physics Companion 是面向大学物理的本地学习工作台。用户可以提问，核对个人讲义，探索推导路径与公式模型，再把自己的解释整理成个人讲义。Tutor 是主要入口，资料管理和知识谱按需打开。

前端使用 React、Vite、PDF.js、Markdown-it 和 KaTeX；数据采用 IndexedDB 及 localStorage。FastAPI 后端提供 DeepSeek 网关、本机 Windows OCR 和 SymPy 局部核查。当前不依赖独立数据库或云向量服务。

最终核对的本地 Git HEAD 为 b989d31（v0.8.2），前端包版本同为 v0.8.2。审计开始时的 HEAD 为 aedac3c（v0.8.1），期间业务改动已进入本地提交。见 [开发日志](DEVELOPMENT_LOG.md)。

| 入口 | 用途 |
|---|---|
| start.cmd | Windows Vite 开发服务 |
| start-ai.cmd | 127.0.0.1:8765 的 FastAPI 服务。首次运行及前端改动后先构建 frontend/dist |
| Physics-Companion.html | npm.cmd run offline 生成的单文件，使用哈希路由 |
| .env.example | 不含真实密钥的服务端配置模板 |

安装依赖及环境见 [README](../README.md)。同源 FastAPI 页面默认尝试在线，配置探测不等同于远端请求成功。离线版可阅读和检索，复杂模型生成需要同源后端。已保存数据随浏览器来源隔离，迁移使用应用内 ZIP。

## v0.8.3 讲义自动分类

v0.8.3 的知识库导入接受 PDF、DOCX、Markdown 和 TXT，自动生成领域、章节和待确认状态。讲义默认在本机分类，可主动选择把有限摘录交给 DeepSeek 复核。
