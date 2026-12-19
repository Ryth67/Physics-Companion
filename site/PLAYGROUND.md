# Playground 开发指南

实验室免费开放，网页本地计算。每一项从一个具体困惑出发，先让读者改变参数并观察，再把直觉和公式对上。保留推导前提、可核对的理解检查和进一步问题。任何实验都无需学习应用或模型密钥。

## 新增实验

1. 以 [spring.tsx](src/playground/spring.tsx) 为例，在 src/playground 新建模块，默认导出满足 [Experiment](src/playground/catalog.ts) 的对象。为 id 选择唯一、稳定的小写英文短名。View 使用独立 React 组件，包含参数、单位、图形与键盘操作。lesson(t) 返回双语名称、学科、学习疑惑、直觉、模型、适用条件、推导步骤、检查题、答案和延伸问题。model 直接传入 KaTeX 源码。
2. 在 catalog.ts 导入并追加到 catalog。Lab.tsx 负责生成目录、独立链接、浏览器前进后退与统一学习区域。现有地址为 playground.html?experiment=spring、?experiment=slits 和 ?experiment=residue。旧版 #tutor 保持可用。
3. 在实验自己的纯函数中计算物理量。已有振动、双缝与围道共用 Instruments.tsx，新增主题可直接提供新 View。Canvas 使用 ui.tsx 的 useScene 与 useMotion，控制像素比、离屏暂停及减少动态效果。参数应标出单位和适用范围。
4. 在 scripts/check.mjs 加入解析解、边界和不变量测试。在 scripts/browser.mjs 增加独立地址、参数、重置和双语布局断言。运行 npm run build、npm test、npm run test:browser。新资源需逐项审核后更新发布清单和 dist 白名单。
5. 网站与实验版本随 site/package.json 独立更新。只有学习应用发布状态改变时才调整 src/content/release.json。

## 待研究的问题

以下是选题储备，均未上线。

| 学科 | 主题 |
| --- | --- |
| 数学物理方法 | 大圆弧、小圆弧与积分主值 · 傅里叶变换与频谱 · 波动方程与热传导方程 |
| 光学 | 迈克耳孙干涉与条纹定域 · 偏振态与四分之一波片 · 布拉格衍射与倒易空间 |
| 原子物理 | 卢瑟福散射与最近接距离 · 黑体辐射与量子假说 |
| 中子星物理 | EOS 与质量—半径关系 |
