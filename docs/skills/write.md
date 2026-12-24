# 编写用例

用 `prd-to-test-cases` 把 Jira 需求或 PRD 写成 Markdown 用例，也可以让它补全已有用例。如果需求只在登录后的 Jira 页面可见，先用 `ego-browser` 在指定 Profile 的独立 Space 中读取工单，核对需求后，在同一对话里继续编写。见[读取 Jira](#读取-jira)。

## 使用方法

在 Agent 中打开项目根目录，按以下步骤操作。

1. **提供需求**。Agent 能通过编号查到工单正文时，直接给 Jira 编号即可。否则，提供可访问的链接、上传 PRD、粘贴需求正文，或先让 Agent 读取 Jira。只有编号且读不到正文时，需补充需求内容。
2. **指定范围**。说明要新增验收用例、补全已有用例，还是整理稳定回归场景。按需补充平台、环境和重点验证的业务规则。缺少 Jira 编号时，可先整理验收草稿，确认编号后再保存。
3. **审核结果**。按[用例示例](../guide/test-case-format.md#用例示例)核对每一步操作和对应的预期结果，重点检查「待确认事项」中的规则和测试数据。编写完成后，另用 [`run-case`](run.md) 发起测试。

## 使用示例

以下是发给 Agent 的对话示例。可按需组合各项要求。示例用 `$` 调用 Skill，其他 Agent 可通过自己的 Skill 菜单选择同名工具。

### 需求来源

| 使用场景 | 对话指令 |
| --- | --- |
| Jira 编号 | `$prd-to-test-cases JJSTD-12345` |
| 工单链接 | `$prd-to-test-cases 根据 https://jira.example.com/browse/JJSTD-12345 生成验收用例。` |
| 已读工单 | `$prd-to-test-cases 根据刚才用 ego-browser 读取的需求生成用例，列出待确认事项。` |
| 上传 PRD | 在对话中附上 PRD，再输入 `$prd-to-test-cases` |
| 粘贴正文 | `$prd-to-test-cases 为 JJSTD-12345 编写用例。双击待办标题后可编辑，按 Enter 保存，按 Escape 取消。两种操作都不改变待办数量和完成状态。` |
| 工单与 PRD | `$prd-to-test-cases 结合 JJSTD-12345 和附件中的 PRD 编写用例，将两者冲突的规则列为待确认事项。` |

### 用例维护

| 使用场景 | 对话指令 |
| --- | --- |
| 限定范围 | `$prd-to-test-cases 根据 JJSTD-12345 只编写取消编辑的验收用例，检查原标题和完成状态。` |
| 按编号补全 | `$prd-to-test-cases CASE-0014` |
| 按路径补全 | `$prd-to-test-cases jira/JJSTD-12345/CASE-0001` |
| 指定修改项 | `$prd-to-test-cases 为 regression/tasks/edit/CASE-0018 补充取证要点和数据清理步骤，保留已有断言。` |
| 稳定回归 | `$prd-to-test-cases 把 JJSTD-12345 中保存标题的场景整理为稳定回归用例，放在 regression/tasks/edit 下，优先复用已有用例。` |
| 关联用例 | `$prd-to-test-cases 将 jira/JJSTD-12345/CASE-0001 与 regression/tasks/edit/CASE-0017 关联。` |

用例编号在各自目录内独立分配。例如，`JJSTD-12345` 和 `JJSTD-12346` 下都有 `CASE-0001`。遇到同号用例时，写出从 `jira/` 或 `regression/` 开始的完整路径，就能指定要处理的那一条。

补全时默认保留原编号、平台和环境限制。关联用例时，只需在一方的 `relatedCases` 中填写另一方的完整路径。双方详情页都能看到关联，执行时不会自动连带运行。

### 适用范围

新建用例默认适用 PC 端和所有环境。以下示例假设 Agent 已在当前对话中读到需求。

| 使用场景 | 对话指令 |
| --- | --- |
| 仅 PC 端 | `$prd-to-test-cases 只生成 PC 端用例，覆盖键盘操作。` |
| 仅 MB 端 | `$prd-to-test-cases 只生成 MB 端用例，按 PRD 中的触屏交互编写步骤。` |
| 双端共用 | `$prd-to-test-cases 操作和预期相同的场景只写一条，同时标记 PC 和 MB。` |
| 双端分开 | `$prd-to-test-cases 如果 PC 和 MB 的操作或预期不同，分开编写并关联两条用例。` |
| 限定环境 | `$prd-to-test-cases 这组用例仅适用于 ft 和 pre，请在用例中注明。` |
| 分类标签 | `$prd-to-test-cases 将这组用例的分类设为 tasks，标签设为 TodoMVC 和编辑。` |

详见[适用平台](../guide/test-case-format.md#适用平台)和[执行环境](../guide/test-case-format.md#执行环境)。环境限制只对 `run-case` 生效，不影响 Playwright E2E。

## 读取 Jira

如果 Jira 需要登录，可以先用 `ego-browser` 读取工单，再在同一对话中用 `prd-to-test-cases` 编写用例。首次使用请先[安装 Ego Lite 并验证连接](../guide/quick-start.md#安装工具)。

以下截图以文档站的链接生成为例，邮箱、Jira 地址、工单编号和业务模块名称均已脱敏。

**第一步，读取需求。** 将示例邮箱替换为已登录 Jira 的 Ego Lite Profile 名称或邮箱，并换成实际工单链接。在 Agent 对话框中输入以下指令。

```text
$ego-browser 用 qa.team@example.com 这个 Profile 创建独立 Space，打开
https://jira.example.com/browse/JJSTD-12345
只读查看工单，列出需求编号、变更范围、验收标准和待确认事项。
如果关联的 PRD 无法读取，请说明缺少哪些信息。
```

![ego-browser 在指定 Profile 的独立 Space 中打开 Jira 工单并提取核心需求](./images/read-jira.png)

**第二步，生成用例。** 核对工单编号和需求摘要后，在同一对话中继续输入。

```text
$prd-to-test-cases 根据刚才读取的 JJSTD-12345 生成 PC 和 MB 端验收用例。
双端操作步骤或预期结果不同的场景分开编写，缺少依据的规则列为待确认事项。
运行 pnpm cases:check，列出用例编号、测试场景和校验结果。先不执行测试。
```

![prd-to-test-cases 生成 11 条 PC 和移动端用例，列出测试场景、校验结果和待确认事项](./images/generate-cases.png)

在 `docs/cases/jira/<Jira编号>/` 下审核生成的用例。`pnpm cases:check` 只校验路径、编号和 Frontmatter。确认操作步骤和预期结果符合需求后，再按[执行用例](run.md)中的说明发起验收。
