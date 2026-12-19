# Physics Companion 品牌规范

[浅色背景标志](../site/public/mark.svg) · [深色背景标志](../site/public/mark-dark.svg) · [自适应 favicon](../site/public/favicon.svg)

五条错位波形使用 48 × 48 视框和圆头描边。等比缩放，保留周围留白。标志与产品名并排时用空替代文本，单独作为链接时提供清晰的可访问名称。官网按站点明暗切换静态 SVG，README 按系统偏好切换。应用外观偏好由用户设置，按浏览器来源保留，和官网独立。应用 App.jsx 的 WaveMark 采用同一路径，以 currentColor 跟随主题。frontend/index.html 内联自适应 SVG，离线打开不请求网络。

| 用途 | 浅色 | 深色应用 |
| --- | --- | --- |
| 主背景 | #FAFAF8 | #15211F |
| 正文 | #192523 | #E9F3F0 |
| 品牌与交互 | #167D73 | #65D6C5 |
| 次级背景 | #F0F4F3 | #101917 |

强调色 #259D90 用于波形与图形细节。正文和链接确保足够对比度。图标使用 Lucide 线性风格，数学沿用本地 KaTeX。保留工作台系统字形与布局，网页标题使用 Source Serif 4。按钮颜色过渡为 140 ms，跟随减少动态效果偏好。

换标时同步 SVG、README、WaveMark、标签图标和分享图。重新运行前端测试与双构建，打包后在 site 下运行 node scripts/capture.mjs，检查仅含原创讲义与离线对话。网站构建后运行 node scripts/share.mjs 并重新构建。
