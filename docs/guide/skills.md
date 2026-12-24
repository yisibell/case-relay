# Skill 使用说明

## 编写用例

`prd-to-test-cases` 根据 Jira 需求和 PRD 编写 Markdown 用例，按完整示例编写测试目标、前置条件、测试数据、操作步骤、预期结果、取证要点和数据清理。操作步骤与预期结果分别编号，逐条对应。规则不明确或测试数据缺失时，Agent 会在用例末尾列出待确认事项。

**怎么用**

在 Agent 对话中输入 Skill 名和 Jira 编号。也可以附上 PRD，直接输入 Skill 名。补全已有用例时，提供用例编号或路径，Agent 会保留原编号和已声明的适用环境。可用 `relatedCases` 记录关联用例。执行 `run-case` 时，关联用例不会自动加入执行计划。字段和示例见 [Markdown 用例格式](test-case-format.md)。

**使用示例**

> `prd-to-test-cases JJSTD-12345` — 根据可读取的 Jira 需求生成验收用例。
>
> `prd-to-test-cases jira/JJSTD-12345/CASE-0001` — 补全[修改待办标题](../cases/jira/JJSTD-12345/CASE-0001.md)的操作步骤和预期结果。
>
> `prd-to-test-cases CASE-0014` — 补全已有的[添加一条待办](../cases/regression/tasks/create/CASE-0014.md)回归用例。

用例编号在各自目录内独立分配。例如，`JJSTD-12345` 和 `JJSTD-12346` 下都有 `CASE-0001`。遇到同号用例时，写出从 `jira/` 或 `regression/` 开始的完整路径，就能指定要处理的那一条。

创建时默认标记 PC 端。需求仅涉及移动端时注明 MB，双端共用时注明 PC 和 MB。详见[适用平台](test-case-format.md#适用平台)。

## 执行用例

`run-case` 通过 Ego Lite 在指定环境执行 Markdown 用例。可以只跑一条，也可以把同一需求、测试阶段或标签下的用例交给 Agent 分批执行。用例省略 `environments` 或留空时适用于所有环境。指定 `environments: [ft, pre]` 后，`run-case` 只在这两个环境中执行该用例。批量任务在分批前跳过不适用的用例，全部不适用时提示原因并停止。Playwright E2E 独立运行。

每次运行可指定一个平台，双端用例匹配任一端。省略 `--platform` 时每条用例只执行一次，双端优先 PC，未标注的用例沿用当前浏览器。验证双端需要分别启动两次任务。恢复任务沿用原计划。当前示例均为 PC 用例，筛选 MB 会提示没有匹配项。移动端执行时需核对设备或模拟条件并在报告中说明，无法满足条件时记录为 `BLOCKED`。

每条用例单独保存报告。Agent 按[报告格式](report-format.md)生成结构化的执行明细。每一步都列出操作、预期、实际结果和状态，点击截图可放大查看。筛选后只有一条用例时，Agent 直接返回明细链接。两条及以上才生成[批次汇总](../reports/batches/index.md)，续跑时沿用原任务总数。

**怎么用**

确认 Agent 能访问仓库并通过 `ego-browser` 连接 Ego Lite。在对话中输入 Skill 名和执行范围。每轮只使用一个环境。可以在末尾写 `ft`，也可以用 `--env ft` 明确指定。测试环境使用 `--env ft`，预发布环境使用 `--env pre`。省略时沿用 `NODE_ENV`，未设置时使用 `development`。以下 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 示例可直接使用默认开发环境。详见[站点配置](site-config.md)。生产环境须明确指定并授权。

测试人员在本地分别发起两轮验收。提测时输入 `run-case JJSTD-12345 --env ft`，发布前输入 `run-case JJSTD-12345 --env pre`。两轮复用同一目录的需求用例，分别筛选适用环境并保存报告。切换环境时新建任务，续跑只会恢复原环境。

**使用示例**

> `run-case CASE-0014` — 执行一条新增待办用例。
>
> `run-case CASE-0014 CASE-0015 CASE-0016` — 一次执行三条指定用例，编号之间用空格分隔。
>
> `run-case jira/JJSTD-12345/CASE-0001 jira/JJSTD-12346/CASE-0001` — 执行两个需求下短编号相同的用例。
>
> `run-case JJSTD-12346` — 执行该需求下的全部用例。
>
> `run-case regression/tasks/edit` — 执行编辑功能的全部稳定回归用例。

### 筛选用例

| 对话指令 | 执行范围 |
| --- | --- |
| `run-case jira` | 全部需求验收用例 |
| `run-case regression --platform pc` | 执行适用于 PC 端的稳定回归用例 |
| `run-case --platform mb --env ft` | 在 ft 环境执行适用于 MB 端的用例 |
| `run-case regression` | 全部稳定回归用例 |
| `run-case all` | 两个阶段的全部用例 |
| `run-case --tag 编辑` | 两个阶段中带有“编辑”标签的用例 |
| `run-case --category tasks` | 业务分类为 `tasks` 的用例 |
| `run-case --stage regression --category tasks --tag 编辑 --tag 删除` | 稳定回归中属于 `tasks` 且带有“编辑”或“删除”标签的用例 |

标签和分类按完整名称匹配。同一个条件给出多个值时，重复写 `--tag` 或 `--category`，匹配其中任意一个值即可。阶段、分类、标签和指定用例范围须同时满足。Agent 按完整路径去重，短编号仍匹配多条时会列出候选路径，确认后再执行。

### 分批续跑

> `run-case all --batch-size 5` — 每批 5 条，连续执行两个阶段的全部用例。

默认每批 5 条，`--batch-size` 可指定其他正整数。以当前 20 条演示用例为例，一次发起后，Agent 分 4 批逐条执行。每条保存报告后立即登记结果，每批结束时简报进度并继续下一批。个别用例失败或阻塞时，其他可独立执行的用例继续运行。

开始时 Agent 会返回运行编号。中断后可在同一工作区查询进度或继续执行，将下方示例中的编号换成本轮实际编号。

> `run-case --status` — 列出本地任务和运行编号。
>
> `run-case --status 2026-12-21_100000_ab12cd34` — 查看指定运行的完成数、剩余数及各状态统计。
>
> `run-case --resume 2026-12-21_100000_ab12cd34` — 沿用原来的清单、环境和批次，从第一条未登记的用例继续。

进度保存在本地 `.case-runs/`，不会随 Git 同步。续跑时 Agent 先核对当前页面和已有证据。如果报告已经写完但进度尚未登记，先核验并补登记，避免重复操作。已登记的 `PASS`、`FAIL` 和 `BLOCKED` 都会跳过。需要复测时，按用例完整路径另开一轮。

### 查看报告

文档站只展示当前环境的记录，预览时使用与执行时一致的环境。单条任务可从用例详情页查看报告。多条任务打开[批次汇总](../reports/batches/index.md)，按运行编号查看每批的通过、失败、阻塞和待执行数量。点击用例路径查看原始步骤，点击“查看报告”核对实际结果和证据。有可用截图时，Agent 还会导出本轮 Midscene 回放。文档站重新构建并发布后，团队即可查阅最新报告。

如需在终端预览选择范围，可以运行 `pnpm cases:run plan --stage jira --tag 编辑`。预览只列出匹配用例和批次，不启动浏览器，也不创建任务。实际浏览器验收仍由对话中的 `run-case` Skill 执行。
