# 物理专业能力评测

在仓库根目录执行 `python -m backend.evaluate_physics`，离线列出 30 道自制题及评分要点。数理方法、光学、原子物理各 10 题。题库在 backend/evaluate_physics.py，未使用私人讲义。

## 评测真实 Tutor

仅在同意模型费用后执行。确认 .env 中的模型和地址，运行 `python -m backend.evaluate_physics --live api.deepseek.com --limit 1`。若使用自定义服务，请换成配置的主机名和端口。程序检查目标后在进程内调用 /api/tutor，无需启动网页。只发送题目与教学要求，不发送评分依据或本地学习数据。每科先跑一题，去掉 --limit 后每科 10 题。校验失败可能触发额外请求。

逐题人工评分。0 分表示结论错误或无有效回答，1 分表示结论正确但缺乏必要条件或推理，2 分表示结论和依据均准确。每科满分 20。记录模型、版本、有效回答数和分数。比较不同版本时使用同一模型和题目，优先检查从 2 分降到 0 分的样例。三科分数只代表这套短题的表现。

## 独立检查

- 在 frontend 执行 `npm test`。test-focus.mjs 覆盖九类具体推荐、前后文、引文定位、过期版本与字符边界。
- 在根目录执行 `python -m unittest backend.test_app backend.test_providers backend.test_verification backend.test_construction backend.test_physics`。
- 在 frontend 执行 `npm run offline` 后执行 `node test-browser-context.mjs`。默认使用 Windows Edge，可通过 PC_BROWSER 指定兼容浏览器。模拟接口检查选区、分析复用、复核和阅读恢复。
- 用有权处理的公式图片人工对照上下标、分母、积分限、负号和阅读顺序。拒绝发送时应保留原文。自动测试使用模拟模型，不能说明真实识别率或推理正确率。
