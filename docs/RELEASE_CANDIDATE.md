# Physics Companion 0.9.3-beta.1 人工验收记录

2026-12-18 · 基于 67618bb 的本地工作树 · **仅供内部验收，未发布**

## 2026-12-19 品牌重建

官网 v0.1.1 配套，应用版本保持不变。以下表格更新为新制品的校验值。品牌重建后执行了前端、后端、ZIP 完整性和离线页面检查。文末原始安装验收仅适用于上一批制品，本轮未重新在全新 Windows 上安装。

应用前端 10 组测试和后端 36 项通过。最终 ZIP 的前端通过 Edge 本地静态拦截验证，未启动真实后端。单文件直接打开。两版浅深标志与关闭后重开外观保持通过。合成示例重拍的七张产品图均与部署版相同。真实 AI 未调用。

## 交付范围

从项目的 release 目录取下列两个文件和 SHA256SUMS.txt。不要使用仓库根目录遗留的同名 HTML。解压前核对校验值。安装步骤见 [安装说明](INSTALLATION.md)，功能路径见 [用户手册](USER_GUIDE.md)。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| Physics-Companion-0.9.3-beta.1-windows-x64.zip | 3,312,824 | 4b5df83a97a614ce616f486cc84f731386436ae963cb6eb7eb467aa3679ace62 |
| Physics-Companion.html | 6,426,559 | 843d683c4d8414f01467fee8edc4c2296e28da6c10933d7af8c67c0f71e34694 |

这组哈希只对应本次候选文件。重打包后应重新验收和签发清单。ZIP 不含 Node、Python、个人环境文件、仓库历史或用户学习库。使用自制弹簧练习和独立示例修订号。旧 PDF 与 pages.json 在工作树原样保留。MIT 只覆盖自有部分，第三方许可随包附带，单文件在设置里查看。

## 2026-12-18 原批次验证结果

### 实际执行通过

- Windows x64，CPython 3.14.10，Node 22.16.0，npm 10.9.2。前端 npm.cmd test、run build、run offline 通过。包括访问选择、PDF 文字提取与渲染、检索、个人推导和 ZIP 回读。混合检索测试集首位 20/20、召回 23/23。词法基线分别为 18/20 和 22/23，仅限合成样本。
- 后端按项目入口运行四个 unittest 模块，36 项通过。其中涉及供应商和模型响应的部分使用替身。前端有构建块大小和 PDF.js 提示，后端有 TestClient 依赖弃用提示。
- 早期新目录测试暴露非 UTF-8 输出和缺失 frontend/src/modelIds.json。修复后将最终 ZIP 在仓库外新的中文含空格路径解压，启动器 --install-only 新建 .venv 和空密钥模板，--ocr 安装可选依赖。核心 20 项、OCR 8 项，pip check 通过。制作锁文件时另用无缓存安装报告，最终安装可复用宿主 pip 下载缓存。
- 在仅含 Windows 系统目录的 PATH 下使用原包 start-ai.cmd --no-browser 重启，未再安装依赖，保留已有空配置。确认无密钥、四条页面路由、静态资源、重复占用端口诊断、本机 OCR 灰度样本数字 12345 和 SymPy 等式检查。测试后 8765 已释放。
- Edge 临时配置运行 test-release.mjs。在候选 HTML 的测试副本追加断言，以 file 地址加载，验证首次引导、联网选项禁用、许可、弹簧周期检索和 KaTeX。测试脚本观察的应用 fetch 未见非数据地址请求。没有进行系统级断网抓包。
- 校验清单、ZIP CRC 和 83 个解压文件逐个比对通过。未命中本地历史邮箱、旧示例字节或私有文件路径。已知模式扫描无法排除所有敏感内容或替代许可证人工复核。

### 模拟通过

- Edge test-browser-context.mjs 用真实 UI、合成 PDF 和模拟 Tutor、OCR、分类接口，验证导入、检索、引用回跳、选中公式、跨页推荐、训练记录编辑和清除、390px 布局。
- 测试覆盖旧授权不继承、独立开启和撤回、目标变更、授权缺失拒绝、短摘录限制和失败降级。使用模拟传输验证普通及深度请求参数、连接测试固定内容、错误脱敏和流式处理。
- 自适应学习以合成反馈验证。批量识别测试覆盖 125 页、暂停、恢复、跳过已完成页、取消和重试。真实系统识别仅测单张合成图。

### 未实测及放行限制

- 未调用真实 DeepSeek。真实鉴权、余额、模型响应、引用修复、训练质量和实际计费均待另行授权验证。
- 尚未在零预装 Windows 虚拟机、学生设备、macOS 或 Linux 验收。未实测系统默认浏览器自动拉起、物理断网重启、全量覆盖恢复或真实课程扫描件端到端处理。
- 历史邮箱公开暂未获准。原材料、旧输出仍可能存在于已可访问的 Git 历史中。不得将本次制品检查理解成源码仓库已清理。第三方许可人工复查、漏洞库核对和私密报告渠道仍待完成。详见 [已知问题](KNOWN_ISSUES.md)。

## 建议人工验收顺序

1. 用全新浏览器配置打开单文件，进入知识库检索“振动周期”，查看第三页，导入自制文字 PDF。导出 ZIP，换空白配置合并恢复。
2. 解压 Windows ZIP，双击 start-ai.cmd。核对自动开页和首次引导。无密钥时试读、检索、导出。重启后核对记录。用 install-ocr.cmd 安装识别组件，再导入合成混合 PDF。
3. 获准联网后才使用测试密钥与合成内容。检查收件主机、独立授权、诊断、普通及深度问答、训练与引文。撤回两项授权并刷新，确认不再请求模型。
4. 反馈仅包含版本、系统、复现步骤、预期与实际现象。不要发送完整日志、密钥或个人材料。

## 变更索引

| 范围 | 文件 |
| --- | --- |
| 安装与打包 | start-ai.cmd、launcher.py、install-ocr.cmd、backend/windows-core.lock、backend/windows-ocr.lock、scripts/notices.py、scripts/package_rc.py、.env.example、.gitignore |
| 模型与权限 | backend/app.py、backend/providers.py、frontend/src/App.jsx、access.js、classification.js、tutor.js、style.css |
| 示例与构建 | frontend/make-example.mjs、pdf-fixtures.mjs、preview.mjs、package.json、package-lock.json、src/data.js、src/spring-demo.pdf、src/spring-demo.json、src/archive.js |
| 测试 | backend/test_app.py、test_providers.py、test_construction.py、test_verification.py，frontend/test.mjs、test-access.mjs、test-release.mjs、test-browser-context.mjs、test-classification.mjs、test-context.mjs |
| 文档 | LICENSE、THIRD_PARTY_NOTICES.txt、README.md、SECURITY.md、CONTRIBUTING.md、CHANGELOG.md，docs 下的安装、手册、已知问题、验收记录、项目概览、架构、数据模型、功能、设计、协作检查、开发日志及待办 |
