# 发布检查与协作边界

**当前只允许内部验收。** 历史邮箱公开范围和旧资料权利仍未解决。不要直接上传工作区、旧归档或 Git 历史。请查看 [RC 验收记录](RELEASE_CANDIDATE.md) 与 [贡献说明](../CONTRIBUTING.md)。

本清单面向当前的本地学习工作台。只列出路径和处理建议，不含密钥、用户资料或机器绝对路径。

## A　运行、构建和验收所需

| 路径 | 用途 |
| --- | --- |
| frontend/index.html、frontend/src/main.jsx、frontend/src/App.jsx | 页面入口、React 挂载和共享状态 |
| frontend/src 下的 JSX、JS、CSS | Tutor、知识库、阅读器、检索、提示词、富文本与样式 |
| frontend/src/spring-demo.pdf、frontend/src/spring-demo.json | 当前示例由 frontend/make-example.mjs 生成。旧 oscillator.pdf 与 pages.json 仅保留原件，不进入发行包 |
| frontend/package.json、frontend/package-lock.json、frontend/vite.config.js | 依赖、版本锁定和构建配置 |
| frontend/test.mjs、frontend/preview.mjs | 自动化回归和离线版生成 |
| backend/app.py、backend/requirements.txt、backend/test_app.py | 可选模型服务、Python 依赖与测试 |
| start.cmd、start-ai.cmd | Windows 本地启动入口。新环境按 README 安装依赖 |

## B　建议提交

- README.md、docs/GITHUB-READY.md、.gitignore 和根目录 .env.example。
- backend/.gitkeep 为空占位文件。目录已有代码，无需依赖它也能保留目录；本次保留，可随目录提交。

## C　个人数据，只保留在本地

- local-data/、uploads/ 和个人讲义、教材、笔记、聊天导出、学习记录、索引和数据库。个人 TXT、Markdown、JSON 也可能含课程内容，放入 local-data/，不要直接放在源码目录。
- 现有应用把用户材料与索引保存在浏览器 IndexedDB，问题索引和长期偏好保存在 localStorage。Git 不会自动包含浏览器存储，也不要手工导出到仓库。
- local-data/ 在本次检查时为空。未发现项目内用户数据库、个人课程原件或对话导出。此结论不涵盖浏览器个人资料、仓库外的文件或外部历史。

## D　依赖、生成物及敏感信息，不提交

- .env 及本地变体、私钥、含令牌的配置和个人开发环境。只有根目录 .env.example 可作为空白模板。
- .tools/ 内的便携运行环境、依赖、安装包、本地生成脚本和渲染预览。frontend/node_modules/、Python 虚拟环境、缓存、日志及编辑器状态。
- frontend/dist/ 和根目录 Physics-Companion.html 可从源码重新打包。release/ 与 output/ 的本地文件不提交。
- README.html 为额外 HTML 文件，未被启动脚本、源码或构建引用。用途未确认，暂时保留在本地。若需要公开 HTML 文档，先检查内容、来源与更新方式。
- .tools/make.py 是本地示例制作工具，正常启动不需要。若决定提供可重复生成示例的能力，另行核对字体许可和路径可移植性。

不整体忽略 data、assets、config、JSON、Markdown 或 TXT。忽略规则只影响未跟踪文件，不能代替审查暂存内容。不要使用 git add -f 绕过资料规则。

## 首次初始化与发布

以下命令是维护者确认后的操作指南。本次未执行初始化、提交、建远程或推送。

1. 安装 Git，核对提交身份和邮箱是否可公开。确认项目根目录没有已有 Git 历史。确认内置示例、嵌入字体、讲义文字及代码的共享权限。建议先用私有仓库，由两人商定许可。
2. 从项目根目录初始化，并检查候选文件。若已有 Git 仓库，跳过 git init，先看 git status、git branch --show-current 和 git remote -v。远程地址若包含凭据不要复制给他人。

~~~bash
git init -b main
git status --short --untracked-files=all
git check-ignore -v .env local-data/example.md uploads/example.pdf frontend/dist/index.html
git add .gitignore .env.example README.md docs/GITHUB-READY.md start.cmd start-ai.cmd
git add frontend/index.html frontend/package.json frontend/package-lock.json frontend/vite.config.js frontend/preview.mjs frontend/test.mjs
git add frontend/src/App.jsx frontend/src/Context.jsx frontend/src/Library.jsx frontend/src/Prompts.jsx frontend/src/Reader.jsx frontend/src/Rich.jsx
git add frontend/src/data.js frontend/src/documents.js frontend/src/main.jsx frontend/src/search.js frontend/src/tutor.js frontend/src/style.css
git add frontend/src/oscillator.pdf frontend/src/pages.json
git add backend/.gitkeep backend/app.py backend/requirements.txt backend/test_app.py
git diff --cached --name-only
git diff --cached --check
git diff --cached
~~~

3. 核对清单，二进制原件需单独打开检查。确认只有一份示例 PDF、无密钥和个人路径，按 README 完成测试后再提交。若尚无首次提交，误暂存的文件可单独用 git rm --cached -- 文件路径 取消跟踪，该命令保留工作区文件。
4. 在 GitHub 手动创建空仓库，不预建 README、许可证或 .gitignore。将下面的 OWNER 和 REPO 换成实际名称。不要把令牌写入 URL。遇到远程已有提交时先核对历史，不强制推送。

~~~bash
git commit -m "建立 Physics Companion 协作基线"
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
git switch -c dev
git push -u origin dev
~~~

5. 确认 GitHub 文件列表，邀请协作者。另一位开发者克隆仓库，在 dev 上创建自己的 feature 分支。合并流程见 README。

## 模块接口与评审

- A 主改 tutor.js、Prompts.jsx 和 backend/app.py。B 主改 Library.jsx、Reader.jsx、documents.js 和 search.js。
- 共享契约包括文档 id、course、chapter、pages，页面下标从 0 开始，用户可见页码从 1 开始。修改字段、URL 查询参数或资料缓存格式之前先约定兼容方案。
- 修改 App.jsx、Context.jsx、style.css 或 test.mjs 前在 Issue 标明负责的区块。尽量分开提交接口、界面和依赖变动。以后若冲突频繁，再按模块拆出状态管理、样式与测试。
- 发现密钥进入提交或远程时先撤销并轮换，核查调用记录，再协同处理历史。仅修改 .gitignore 无法撤回泄露内容。
