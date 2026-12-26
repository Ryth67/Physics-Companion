# 数据模型与兼容性

v0.11.0 在消息 learning 上增加可选字符串 reviewOf，指向发起复习时的误区消息。备份 schema 仍为 1。按时间处理有作答原文支持的记录和个人标注，去重消息 ID。错误重置通过序列，正确记录需有明确表现、不同训练和不同问题。复习队列、框选坐标与识别草稿均不单独持久化。

选段分析的 sources 包含从 1 起的页码 page、从 0 起的 UTF-16 偏移 offset、逐字 text、role 与 origin。steps 中 source 从 1 起，0 表示无匹配引文。旧请求可继续使用 before、after。校对确认后更新文档版本。

v0.10.0 沿用校对版本及备份结构。选段相邻片段带原文偏移和 near 标识。分析结果仅在当前应用内存缓存 16 份，键包含文档版本、选区、邻文、模型与误区。不会写成讲义证据。视觉文本确认后沿用 corrections 记录，原 PDF 不变。

实验定位通过 URL 参数 experiment=spring、slits、residue 或 functions。未知值回到首项，切换支持浏览器历史。实验不保存到学习资料库。应用新增本机外观键 pc-appearance，取值 light 或 dark，缺省沿用浅色。未持久化模型选项或授权，无需迁移。

## 官网独立数据

site 仅使用本地偏好键 `pc-site-lang` 与 `pc-site-theme`。发布状态由 [release.json](../site/src/content/release.json) 维护，未发布时两个下载地址均为空。实验在页面内计算，不写入学习记录，也不参与应用备份。原有应用数据模型和版本号不变。

浏览器存储按 origin 隔离。file、localhost、127.0.0.1 或不同端口可能看到不同库，跨环境使用应用 ZIP 迁移。

## 候选版授权与示例

localStorage 新增 pc-welcome-v1、pc-external-v1-tutor、pc-external-v1-classify。后两者分别保存选择对应的服务目标摘要，缺失或不匹配时禁止发送，不包含密钥。三项不进入学习 ZIP。schema 保持 1。自制示例沿用 sample 标识并声明 spring-demo-v2 修订，原示例历史按版本校验，个人文档和校对记录不重写。

## 学习记录

可选 pc-reading 只保存最近一处 attachment、revision、从零开始的 page 和 fraction，不保存选中文字。随 schema 1 ZIP 导出，合并优先保留当前书签。删除对应资料时清理。跨版本失效的书签在读取时忽略。历史中的显式提问仍会保存问题、位置与相关片段。

消息 learning 可含 courseChapter、chapter、topic、scope 和 pageKey。scope 用讲义 ID、版本、页、章节、片段偏移和选区范围区分练习，脱离讲义时可按课程、章节和目标归组。pageKey 仅用于同页复习线索。旧记录按 session 隔离。study 表示普通讲义问答。无记录默认为未接触，问答后正在学习。带作答证据的误区或个人标注触发需要巩固。忽略空白和部分标点后相同的误区可视作重复。有效作答包含能力描述且无误区时为初步掌握。最近一次错误后至少两个训练会话、不同题目均有正向证据时为较稳定。所有状态由记录计算，不记录精确分数。

pc-conversations 中消息新增可选 learning，随原有 ZIP 备份。旧消息无需迁移。session 取首轮消息 ID，goal、course、domain、mode 表示目标与课程背景，action、at、remaining、done 表示动作、记录时间、剩余题量及是否结束。question 为待答题，asked 为本轮作答对应的问题，实际作答沿用消息 q。focus 可带一条复习线索。evidence 为用户输入摘录，skill、gap、next 为定性表现、待巩固内容和建议，edited 表示用户已修改标注。手动标注可没有模型证据。无百分制分数或实际用时推断。

删除对话会一起删除对应学习记录。确认清除学习记录只删除消息的 learning 字段，原对话仍可用作近期上下文。已有备份不会同步改写。未修改 IndexedDB、OCR 校对或个人推导结构。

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

粘贴资料复用 Markdown File，sourceType 为 Pasted Text，sourceNote 只记录自述，documentTitle 与 name 可改。保留原有分类、主键、版本与 ZIP schema 1。段落采用一基定位，片段记录段内偏移。hit 是可选的检索片段 ID，步骤焦点只在当前会话内存中使用。OCR 页可附 ocrAttempts（尺寸、文本、可选置信度、异常或错误），ocrIssues 和 ocrConfidence，人工修改另写 corrections。旧字段缺失时不补造记录。旧 pc-auto-classification 保留但不再作为授权依据。

## v0.9.3 工作区

消息可选 location 保存文档 ID、版本、页索引、固定页、选区偏移长度和命中片段 ID。stepLocation 用 recordId、path、index 指向原专题。运行中焦点仍在内存，发送成功后才附上定位。引用可带 anchor 字符串；匹配位置由片段偏移和引文在片段内的偏移合成。原有 IndexedDB 主键与 ZIP schema 1 不变，旧会话按已有引用回退。
