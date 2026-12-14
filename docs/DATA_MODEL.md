# 数据模型与兼容性

浏览器存储按 origin 隔离。file、localhost、127.0.0.1 或不同端口可能看到不同库，跨环境使用应用 ZIP 迁移。

| IndexedDB 数据库 / 对象存储 | 内容 |
|---|---|
| physics-companion / documents | ID → 原始 File、名称、课程/章/类型、revision、pages，新增资料可附 createdAt |
| physics-ocr / tasks | 文档版本、schema 1、令牌、任务状态、待处理页、已完成结果及失败信息 |
| pc-local-protection / snapshots | ZIP Blob、最近备份列表、计划配置和可选授权目录 |

文档 ID 由分类和文件 SHA-256 字节组成。重新分析、校对和 OCR 提交更新 revision。原页记录包含 raw、text、pageNumber、status、quality、chars 和可选标题、公式等字段。校对保留 originalRaw 和 corrections。内置示例从随包资源读取。非 PDF 资料按段落索引。

片段由 [chunks.js](../frontend/src/chunks.js) 按版本和页内容惰性生成，通常最多 550 字符；不另存独立向量库。引用持有 docId、revision、fragmentId、page、offset、excerpt 及核对后的 quote。协议 PDF 页号从 1 起，内部页数组从 0 起。过期引用的历史文本可以保留，跳转以当前原件和版本核验结果为准。

| localStorage 键 | 内容 |
|---|---|
| pc-conversations | ID → draft、messages 等。消息可有引用、诊断、数学校验和专题结构 |
| pc-past | 旧对话列表兼容 |
| pc-questions | 近期问题及来源定位 |
| pc-derivation-notes | JSON 字符串封装个人推导记录，脱离会话独立保存 |
| pc-global、pc-courseN | 长期提示词 |
| pc-usage | v0.8.2 新增 version 1。documents 与 conversations 的 added、recent、events、可选排序偏好 |
| pc-docs | 跨标签页刷新文档的通知 |

专题结构包含 paths、steps、relations、cross_relations、insights；步骤字段为阶段、节点类型、目标、公式、解释、依据、条件及引文序号。跨路径端点用路径号和步骤号定位，模型 ID 来自共享注册表。个人步骤、关系和灵感单独记录。

ZIP schema 1 包含 manifest.json、manifest.sha256、learning.json、docs/N/{original,document.json,index.json}。单包 256 MiB，SHA-256 校验完整性。默认合并保留既有同 ID 数据，完整恢复前建立保护副本。派生索引在使用时重建。密钥、目录授权、未提交 OCR 任务不进入 ZIP。任何主键、版本、ZIP 结构变更需记录迁移行为并测试旧备份。参考 [归档](../frontend/src/archive.js) 与 [恢复](../frontend/src/backup.js)。

## v0.8.3 讲义自动分类

现有讲义对象可附带可选的 documentTitle、outline、classification 和 classificationUpdated。classification.schema 为 1，数据含 primary、fields、headings（1 起始页码与标题）、chapter（可选人工章节）、terms、confidence、status、method 和 ocrRemaining。classificationUpdated 是分类并发检查标记。分类修改保留既有 course/chapter/type 路由字段、原文件、revision 及片段 ID。ZIP 兼容无分类字段的旧数据。

## v0.9.2 工作区

粘贴资料复用 Markdown File，sourceType 为 Pasted Text，sourceNote 只记录自述，documentTitle 与 name 可改。保留原有分类、主键、版本与 ZIP schema 1。段落采用一基定位，片段记录段内偏移。hit 是可选的检索片段 ID，步骤焦点只在当前会话内存中使用。OCR 页可附 ocrAttempts（尺寸、文本、可选置信度、异常或错误），ocrIssues 和 ocrConfidence，人工修改另写 corrections。旧字段缺失时不补造记录。pc-auto-classification 是独立的本地开关，off 表示关闭。
