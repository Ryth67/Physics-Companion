# Physics Companion 开发入口

开始修改前核对仓库路径、Git HEAD 和工作树。保留用户已有改动，尤其注意中断的开发与测试。按顺序阅读：

1. [项目概览](docs/PROJECT_OVERVIEW.md)
2. [架构](docs/ARCHITECTURE.md)
3. [数据模型](docs/DATA_MODEL.md)
4. [功能状态](docs/FEATURES.md)
5. [设计系统](docs/DESIGN_SYSTEM.md)
6. [开发日志](docs/DEVELOPMENT_LOG.md)
7. [待办](docs/TODO.md)

以源码和可复现的测试为准。README 负责安装入门，历版验收报告用于回溯。不要把工作树中的改动当成已发布功能。

每次完成功能、架构调整或重要修复，随同改动更新受影响的文档。接口和存储调整更新架构及数据模型，交互调整更新设计系统，功能变化更新功能状态。每轮结束在 DEVELOPMENT_LOG 顶部记录改动、文件、技术决策、验证结果、已知问题及下一步，并同步 TODO。中断时记录已执行与尚未验证的部分。

复用现有架构。删除、恢复、OCR 和联网验收使用独立浏览器来源与合成或公开资料。API Key 只由后端读取。禁止在源码、输出、日志、截图中暴露密钥，个人讲义、对话和备份留在本地。Git 提交及推送遵循用户授权。

前端在 frontend 运行 npm.cmd test 与 npm.cmd run build。离线产物使用 npm.cmd run offline。后端从根目录运行 python -m unittest backend.test_app backend.test_providers backend.test_verification backend.test_construction。页面测试依赖前端构建。详细入口见项目概览。
