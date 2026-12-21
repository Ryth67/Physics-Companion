# Playground 开发指南

实验室免费开放，网页本地计算。每一项从一个具体困惑出发，先让读者改变参数并观察，再把直觉和公式对上。保留推导前提、可核对的理解检查和进一步问题。任何实验都无需学习应用或模型密钥。

## 新增实验

1. 以 [spring.tsx](src/playground/spring.tsx) 为例，在 src/playground 新建模块，默认导出满足 [Experiment](src/playground/catalog.ts) 的对象。为 id 选择唯一、稳定的小写英文短名。View 使用独立 React 组件，包含参数、单位、图形与键盘操作。lesson(t) 返回双语名称、学科、学习疑惑、直觉、模型、适用条件、推导步骤、检查题、答案和延伸问题。model 直接传入 KaTeX 源码。
2. 在 catalog.ts 导入并追加到 catalog。Lab.tsx 负责生成目录、独立链接、浏览器前进后退与统一学习区域。现有地址为 playground.html?experiment=spring、?experiment=slits、?experiment=residue 和 ?experiment=functions。旧版 #tutor 保持可用。
3. 在实验自己的纯函数中计算物理量。已有振动、双缝与围道共用 Instruments.tsx，新增主题可直接提供新 View。Canvas 使用 ui.tsx 的 useScene 与 useMotion，控制像素比、离屏暂停及减少动态效果。参数应标出单位和适用范围。
4. 在 scripts/check.mjs 加入解析解、边界和不变量测试。在 scripts/browser.mjs 增加独立地址、参数、重置和双语布局断言。运行 npm run build、npm test、npm run test:browser。新资源需逐项审核后更新发布清单和 dist 白名单。
5. 网站与实验版本随 site/package.json 独立更新。只有学习应用发布状态改变时才调整 src/content/release.json。

## 从向量到函数空间

[进入五章教程](https://ryth67.github.io/Physics-Companion/playground.html?experiment=functions)。当实验的 lesson 返回 standalone 为 true 时，Lab 保留公共实验切换入口，正文由 View 独立组织，不附加通用的推导与自测区。五章按阅读顺序展开，不保存进度，不需要按下一步。各章有自己的局部状态，拖动滑块只更新所在章。

1. 在 [0,1] 对平方函数等距采样，两端都取。用 2、3、5、10、20 个分量观察曲线，数值最多显示三位小数。样本不唯一确定一般连续函数。
2. 保留正弦和余弦的原图，两个系数只改变和曲线。图例通过线型和颜色区分。
3. 在 [0,2π] 上用未归一化积分作内积。两条波范数均为 √π，内积是 π cos φ。相位差限制在 0 到 180 度，因此几何夹角与相位差相等。
4. 用 sin(kx) 探测 sin x + 0.5 sin(3x)。用积化和差得到原函数，按两条波的所有零点分段计算正负面积。信号等于 sin x 乘以严格为正的 2.5 − 2 sin² x，因此内部零点只有 π。整数频率 1 和 3 的积分分别是 π 和 π/2。非整数频率不保证正交，投影系数需要除以实际范数平方。采用负指数核，正弦积分对应虚部的相反数。
5. 加入第三次正弦和第五次余弦谐波，阴影是原曲线与重构曲线间的差。三项全部加入后可重新开始。结尾区分周期函数的离散级数和实线上信号的连续变换。

复用 Graph.tsx 时传入坐标范围、刻度、图像名称和高度。子节点得到坐标映射、path 与 between 两条曲线之间的闭合路径。Trace 绘制曲线，SignedArea 按零轴对乘积分色。解析量由 fourier.ts 计算，绘图分辨率不影响结果。scripts/check.mjs 以独立中点积分核对面积、范数、投影和重构误差。

## 待研究的问题

以下是选题储备，均未上线。

| 学科 | 主题 |
| --- | --- |
| 数学物理方法 | 大圆弧、小圆弧与积分主值 · 波动方程与热传导方程 |
| 光学 | 迈克耳孙干涉与条纹定域 · 偏振态与四分之一波片 · 布拉格衍射与倒易空间 |
| 原子物理 | 卢瑟福散射与最近接距离 · 黑体辐射与量子假说 |
| 中子星物理 | EOS 与质量—半径关系 |
