## 2026-12-21 · 交互探索版

## 2026-12-21 · Atomic Lab 散射与能谱推导

atomic-lab/src/stops.ts 与 main.ts 将 18 段拆为实验目的、起式、推导依据和结果，保留原有计时和参数。更新 Atomic-Lab.html。物理测试、模拟播放、类型检查与构建通过。尚未实测窄屏，下一步核对长标题和公式换行。
更新 main.ts、scene.ts、style.css，新增 depth.ts。同一深度模型驱动图形和测量，实验优先，旧时间轴可选。改进按钮对比度、图标与窄屏换行。22 组测试、构建、离线校验通过。Edge 启动失败，未做目视验收。
# 开发日志
## 2026-12-21 · 十分钟课堂版
调整 src/guide.ts、main.ts、scene.ts、style.css，按观察和推导时长重排教学。复用实验模型。更新 README、讲稿、功能与架构说明、待办。tests/physics.ts 20 组通过，类型检查、Vite、单文件构建和 tests/offline.mjs 文本与公式核对通过。tests/course.mjs 增加模式和时间跳转检查，Edge 启动退出，未完成浏览器验收。下一步见 TODO。
## 先前修订
以 894e 的 0.2.0 为基础重写 32 幕，原 19 组检查通过。

