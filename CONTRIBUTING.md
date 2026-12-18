# 参与开发

请先读 [架构](docs/ARCHITECTURE.md) 和 [安全说明](SECURITY.md)。限定改动范围，提交前说明影响、测试结果与未覆盖项。自有贡献按项目 MIT 许可提交。第三方资源需记录来源和分发条件。

使用 Windows x64、标准 CPython 3.14 和 Node 22.16.0 / npm 10.9.2 的独立目录。不要复制个人 .env。start.cmd 仅启动 Vite 开发环境，不代理 /api。全功能页面由 start-ai.cmd 同源提供。

~~~powershell
# PowerShell，从项目根目录执行
.\start-ai.cmd --install-only
Set-Location frontend
npm.cmd ci
node make-example.mjs
python ..\scripts\notices.py
npm.cmd test
npm.cmd run build
npm.cmd run offline
node test-browser-context.mjs
node test-release.mjs
Set-Location ..
.\.venv\Scripts\python.exe -m unittest backend.test_app backend.test_providers backend.test_verification backend.test_construction
~~~

逐步检查退出码。默认离线构建会生成根目录 Physics-Companion.html。制作候选时先创建空的 release 目录，再在根目录运行以下命令。先核对该目录没有个人文件。

~~~powershell
New-Item -ItemType Directory release
$env:PC_OFFLINE_OUTPUT = Join-Path (Get-Location) 'release\Physics-Companion.html'
Push-Location frontend
npm.cmd run offline
node test-browser-context.mjs
node test-release.mjs
Pop-Location
python scripts/package_rc.py
~~~

安装器使用 backend/windows-core.lock 和 windows-ocr.lock。更新依赖时在空虚拟环境分别按两份 requirements 安装，保存 pip 的安装报告。从每份报告的 install 条目提取名称、精确版本和 wheel SHA-256。用启动器从头安装验证锁文件。不要提交原始报告。

仅在独立浏览器配置使用自制或获授权的测试资料。Edge 脚本使用临时配置和模拟接口。真实模型测试需要额外授权。禁止把真实目录、个人邮箱、令牌、内部报告、备份、旧资料与临时 HTML 放进发行包。对密钥或隐私问题走私密渠道。变更依赖后检查第三方声明与已知安全公告。公开前再次审核历史和发布清单。
