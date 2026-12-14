# 项目概览

Physics Companion 是面向大学物理的本地学习工作台。用户可以提问，核对个人讲义，探索推导路径与公式模型，再把自己的解释整理成个人讲义。Tutor 是主要入口，资料管理和知识谱按需打开。

前端使用 React、Vite、PDF.js、Markdown-it 和 KaTeX；数据采用 IndexedDB 及 localStorage。FastAPI 后端提供 DeepSeek 网关、本机 Windows OCR 和 SymPy 局部核查。当前不依赖独立数据库或云向量服务。


| 入口 | 用途 |
|---|---|
| start.cmd | Windows Vite 开发服务 |
| start-ai.cmd | 127.0.0.1:8765 的 FastAPI 服务。首次运行及前端改动后先构建 frontend/dist |
| Physics-Companion.html | npm.cmd run offline 生成的单文件，使用哈希路由 |
| .env.example | 不含真实密钥的服务端配置模板 |

安装依赖及环境见 [README](../README.md)。同源 FastAPI 页面默认尝试在线，配置探测不等同于远端请求成功。离线版可阅读和检索，复杂模型生成需要同源后端。已保存数据随浏览器来源隔离，迁移使用应用内 ZIP。

## v0.9.2 工作区

基线 e44ba76，v0.9.1 的提交记录不等于正式验收。工作区增加提问位置识别、粘贴资料与 OCR 重试记录。分类复核默认开启，敏感资料导入前请在设置关闭。详见 README。
