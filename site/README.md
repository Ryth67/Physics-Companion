# Physics Companion 官网 0.1.0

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
- 增加实验时在 physics.ts 维护纯数学函数，在 plots.ts 绘制，使用 useScene 管理动画生命周期。测试完毕再向 Lab.tsx 增加入口。Tutor 只展示预写内容。

## 静态托管

vite.config.js 使用相对资源路径。运行构建后，只取 dist **内部**内容作为网站根目录。支持根路径及 /Physics-Companion/ 项目子路径，无需 SPA 重写。GitHub Pages 可在取得仓库维护者确认后使用单独 Pages 发布任务，以 site 为工作目录执行 npm ci 和 npm run build，上传 site/dist。请勿部署仓库根目录、应用 release、个人环境文件、qa 或开发日志。

分享图预设目标为 https://ryth67.github.io/Physics-Companion/share.png。自定义域名或项目改名需先更新五个 HTML 文件中的 og:image，并在实际部署后核验公开链接和社交平台抓取。当前没有发布工作流，未配置自动推送或部署。
