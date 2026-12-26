# 项目概览

[正式官网 v0.1.3](https://ryth67.github.io/Physics-Companion/) · [部署与回退](../site/README.md) · [新增实验](../site/PLAYGROUND.md)。官网独立发布，学习应用 v0.11.0 为源码验收版。

## 独立官网 0.1.3

[官网运行说明](../site/README.md) · [本地验收](../site/ACCEPTANCE.md)。在 site 目录独立安装和构建。仅 site/dist 用于静态托管。开发、预览与实验均无需启动学习应用。

Physics Companion 是面向大学物理的本地学习工作台。用户可以提问，核对个人讲义，探索推导路径与公式模型，再把自己的解释整理成个人讲义。Tutor 是主要入口，资料管理和知识谱按需打开。

## 0.9.3-beta.1 内部验收

[安装说明](INSTALLATION.md) · [已知问题](KNOWN_ISSUES.md) · [构建与测试](../CONTRIBUTING.md)。学生 ZIP 包含预构建页面。独立 HTML 不依赖 Python。公开发布仍受历史身份信息和原示例授权限制。

## 自适应教学验收

个性化学习入口见 [用户手册](USER_GUIDE.md)。test-context.mjs 通过三组本地课程样本检查章节、选区、推荐与证据状态。test-browser-context.mjs 在独立来源验证阅读恢复、选中数学公式后的单击提问和自由输入。

在线 Tutor 复用对话和检索，入口位于原输入框。前端测试包含 test-adaptive.mjs，覆盖光学相干叠加、正交投影的权函数及原子跃迁的光子能量。构建离线 HTML 后在 frontend 运行 node test-browser-context.mjs 可用独立 Edge 配置和模拟服务检查引用、训练与标注。后端 test_app 对照普通 Tutor 和教学请求。以上验证不评估真实模型教学成效。

前端使用 React、Vite、PDF.js、Markdown-it 和 KaTeX；数据采用 IndexedDB 及 localStorage。FastAPI 后端提供 DeepSeek 网关、本机 Windows OCR 和 SymPy 局部核查。当前不依赖独立数据库或云向量服务。


| 入口 | 用途 |
|---|---|
| start.cmd | Windows Vite 开发服务 |
| start-ai.cmd | 127.0.0.1:8765 的 FastAPI 服务。首次运行及前端改动后先构建 frontend/dist |
| Physics-Companion.html | npm.cmd run offline 生成的单文件，使用哈希路由 |
| .env.example | 不含真实密钥的服务端配置模板 |

安装依赖及环境见 [README](../README.md)。同源 FastAPI 页面默认离线，配置探测不等同于远端请求成功。离线版可阅读和检索，复杂模型生成需要同源后端。已保存数据随浏览器来源隔离，迁移使用应用内 ZIP。

## v0.9.2 工作区

基线 e44ba76，v0.9.1 的提交记录不等于正式验收。工作区增加提问位置识别、粘贴资料与 OCR 重试记录。beta.1 起分类复核需单独选择开启。详见 README。

## v0.9.3 工作区

本轮基线 90bcd34。工作区版本 0.9.3 优先整合定位、直接引用、讲义顺序和分层教学。单文件用 npm.cmd run offline 生成。
