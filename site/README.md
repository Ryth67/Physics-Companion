# Physics Companion 官网 0.1.3

独立的 React、TypeScript、Vite 多页面站点。仅静态展示与本地物理实验。站点使用独立 package.json、锁文件和许可证。学习应用的 Python 服务、浏览器资料库和 API 密钥均不参与运行。

## 本地预览

已有 dist 时，在 Windows 上双击 preview.cmd。这个便捷入口使用 Python 3 的标准库，仅在本机 127.0.0.1:5198 提供 dist 中的文件。终端保持打开，按 Ctrl+C 停止。已启动时直接打开 [首页](http://127.0.0.1:5198/) 或 [实验室](http://127.0.0.1:5198/playground.html)。离线环境也能访问静态内容。请使用 HTTP 地址，直接双击 dist/index.html 可能触发浏览器模块加载限制。

从源码运行时，在 site 目录使用 Node.js 与 npm。验收使用 Node 22.16.0、npm 10.9.2。无需安装学习应用。

~~~powershell
npm.cmd ci
npm.cmd run dev
~~~

本地生产构建与测试流程如下。浏览器测试需要本机 Microsoft Edge，脚本会创建隔离配置与临时回环服务。

~~~powershell
npm.cmd run build
npm.cmd test
npm.cmd run test:browser
npm.cmd run measure
npm.cmd run preview
~~~

每步检查上一条命令的退出码。最后一条使用 Vite 预览，打开终端显示的地址。源代码里的语言与主题选择保存在 pc-site-lang、pc-site-theme，不读取应用存储。官网不启用第三方分析或模型调用。阅读 [验收记录](ACCEPTANCE.md) 了解测试范围。

## 页面与内容维护

| 入口 | 主要文件 |
| --- | --- |
| 首页与 #features | src/pages/Home.tsx、src/visualizations/Wave.tsx |
| playground.html | src/playground/Lab.tsx、plots.ts、physics.ts |
| docs.html | src/pages/Guide.tsx，支持 #start、#install、#ai、#guide、#faq |
| releases.html、about.html#architecture | src/pages/Information.tsx |
| 共享导航与主题、动画调度 | src/main.tsx、src/ui.tsx、src/styles |
| 发行配置 | src/content/release.json |

中英文文案成对维护。初次访问跟随浏览器语言及系统明暗主题，用户选择优先。页面截图沿用学习应用真实中文界面。正常构建只读取本目录。

- 更新版本时同步核对项目的 CHANGELOG、docs/INSTALLATION、docs/USER_GUIDE 及实际候选包。修改 release.json 中的 version、status、published 及两个下载地址。正式发布时以 GitHub Release 实际上传成功的资源为准。未发布保留 false 和 null，不拼接猜测的下载 URL。当前浏览器验收断言是候选版状态，正式发版后应同步替换为真实下载校验。旧版变更内容需另记为历史。
- 标志为 public/mark.svg，适合独立使用。字体由本地 Fontsource 和 KaTeX 提供。scripts/licenses.mjs 从已安装的生产依赖及 font-notice.txt 汇总许可，生成 public/licenses.txt 并随构建复制。字体声明依据应用已核对的 KaTeX 字体元数据及 SIL OFL 1.1。更新字体后重新核对。
- 仅在更新产品图时运行 node scripts/capture.mjs。它通过 scripts/lecture.mjs 将 frontend/src/spring-demo.json 原文用 KaTeX 重排为官网示例 PDF，只在 qa 中的临时副本替换示例。原版来源为仓库相邻 release/Physics-Companion.html，在全新浏览器上下文中阻止 HTTP 请求并操作原创弹簧讲义。不可改为个人工作台地址。重新检查 public/product 下每张截图有无私人内容。独立源包无应用制品时直接沿用审核过的截图。
- 先构建，再执行 node scripts/share.mjs 可使用品牌标志与实际波包画布生成 1200 × 630 分享图。scripts/snap.mjs 是开发阶段的布局快速截图，正式验收使用 test:browser。截图在 qa 下，不放进官网。
- 增加实验时参照 [实验开发指南](PLAYGROUND.md) 新建模块并登记到 catalog.ts。Tutor 只展示预写内容。

## 发布与回退

v0.1.3 将 [从向量到函数空间](https://ryth67.github.io/Physics-Companion/playground.html?experiment=functions) 改为五章连续教程。[发布提交](https://github.com/Ryth67/Physics-Companion/commit/b2e823efec838822d4e5ee86853135292931df4f) · [Actions](https://github.com/Ryth67/Physics-Companion/actions/runs/50519568910)。十个更新文件通过核验，发布路径和实验地址保持不变。

v0.1.2 新增 [函数空间](https://ryth67.github.io/Physics-Companion/playground.html?experiment=functions)。[发布提交](https://github.com/Ryth67/Physics-Companion/commit/3394a33cf71e235615f45871eedde2ac8a51b675) · [Actions](https://github.com/Ryth67/Physics-Companion/actions/runs/50517194935)。本次更新覆盖九个官网文件，发布分支包含 48 项文件，仍只上传 site/dist。

[正式官网](https://ryth67.github.io/Physics-Companion/) · [官网独立分支](https://github.com/Ryth67/Physics-Companion/tree/codex/site) · [首次成功工作流](https://github.com/Ryth67/Physics-Companion/actions/runs/50355187650)

[工作流](../.github/workflows/website.yml) 只响应 codex/site 推送，构建使用 Node 22.16.0、npm ci、构建和数学及静态检查。仅将 site/dist 交给 Pages。Pages 来源设为 GitHub Actions，github-pages 环境允许 codex/site。首次部署的内容来自无父提交 80d0b700dcccd38dbcdf490c4026cc8d0942ee2f。默认分支 main 的既有历史不会因官网分支而隐藏。

1. 从 codex/site 单分支克隆到独立目录。使用已批准的 noreply 身份。不要合并应用仓库历史。在完整开发工作区生成截图和验收记录，先检查内容、来源和附件授权。使用 site/pages-files.txt 核对当前发布清单。新增模块需同时更新清单与自动测试。
2. 只同步逐项审核后的文件到独立克隆。禁止复制整个工作区或打包 .env、qa、release、个人资料、旧示例和日志。检查暂存差异并复核新增图片。独立分支仅有生产构建所需文件和检查脚本。构建前进入 site 运行 npm ci --ignore-scripts、npm run build、npm test。
3. 经授权后在克隆中正常提交并推送 codex/site，查看 Actions 的 build 和 deploy。只部署官网不更新应用版本。变更域名或子路径时检查五个 HTML 的 canonical、og:url、og:image 和浏览器测试根地址。
4. 在完整工作区的 site 运行 node scripts/browser.mjs --online，复核线上链接、实验和三种宽度。对照首页脚本文件名及分享图。部署失败时先检查环境规则，可单独重试失败任务。
5. 回退时在独立克隆中基于最新 codex/site 创建一个恢复提交。对单次更新使用 git revert <错误提交>，多次更新可用 git restore --source=<通过验收的提交> --staged --worktree -- . 恢复到已核验内容后审查并提交。仅在干净的官网专用克隆操作。正常推送触发同一工作流，再做线上验证。不要强推、重置远程或改写历史。