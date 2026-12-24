# 执行用例

用 `run-case` 在指定环境执行 Markdown 用例。它负责筛选用例、安排批次和记录结果，`ego-browser` 负责在 Ego Lite 中操作页面。可以复测一条用例，也可以用 Jira 编号验收整张工单。需要复用登录状态时，见[指定账号](#指定账号)。

## 使用方法

首次使用请先[安装 Ego Lite 并验证连接](../guide/quick-start.md#安装工具)。在 Agent 中打开项目根目录，以 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 的 `JJSTD-12345` 为例，按以下步骤操作。

1. **核对范围**。在「用例 → 需求验收」中搜索 `JJSTD-12345`，确认要验证[保存标题](../cases/jira/JJSTD-12345/CASE-0001.md)和[取消编辑](../cases/jira/JJSTD-12345/CASE-0002.md)。不确定会执行哪些用例时，先让 Agent 预览计划。
2. **发起验收**。在对话中输入 `$run-case JJSTD-12345 --env ft --platform pc`。Agent 返回运行编号、环境、用例数和批数，随后创建独立 Space，逐条操作并保存证据。
3. **核对结果**。打开 Agent 返回的报告，核对预期、实际表现和截图。缺陷修复后，用完整路径单独复测。发布前将 `ft` 换成 `pre`，重新发起整单验收。

## 使用示例

以下指令发给 Agent。示例用 `$` 调用 Skill，也可在 Agent 的 Skill 菜单中选择 `run-case`，再用自然语言说明执行范围。各组条件可以组合。

### 执行范围

| 使用场景 | 对话指令 |
| --- | --- |
| 单条编号 | `$run-case CASE-0014` |
| 多条编号 | `$run-case CASE-0014 CASE-0015 CASE-0016` |
| 完整路径 | `$run-case jira/JJSTD-12345/CASE-0001` |
| 文件路径 | `$run-case docs/cases/regression/tasks/create/CASE-0014.md` |
| 同号用例 | `$run-case jira/JJSTD-12345/CASE-0001 jira/JJSTD-12346/CASE-0001` |
| 整张工单 | `$run-case JJSTD-12345` |
| 多张工单 | `$run-case JJSTD-12345 JJSTD-12346` |
| 业务目录 | `$run-case regression/tasks` |
| 子功能目录 | `$run-case regression/tasks/edit` |
| 跨阶段选取 | `$run-case jira/JJSTD-12345/CASE-0001 regression/tasks/edit/CASE-0017` |
| 需求验收 | `$run-case jira` |
| 稳定回归 | `$run-case regression` |
| 全部用例 | `$run-case all` |

从用例页面点击编号即可复制完整路径。短编号匹配多条时，Agent 会列出候选路径请你确认。多个目标按完整路径去重，`relatedCases` 中的关联用例不会自动加入。这里的稳定回归由 Agent 操作浏览器，定时运行 Playwright 脚本见[每日回归](../guide/quick-start.md#每日回归)。

### 筛选用例

| 使用场景 | 对话指令 |
| --- | --- |
| 指定阶段 | `$run-case --stage jira` |
| 单个标签 | `$run-case --tag 编辑` |
| 任一标签 | `$run-case --tag 编辑 --tag 删除` |
| 指定分类 | `$run-case --category tasks` |
| 任一分类 | `$run-case --category tasks --category unclassified` |
| 目录内筛选 | `$run-case regression/tasks --tag 新增` |
| 组合筛选 | `$run-case --stage regression --category tasks --tag 编辑 --tag 删除 --platform pc` |
| 自然语言 | `$run-case 在 FT 执行稳定回归中带有编辑或删除标签的 PC 用例，每批 2 条。` |

标签和分类按完整名称匹配，可替换成[标签页](../tags/index.md)和[分类页](../categories/index.md)中的实际值。重复的同类条件满足任意一项即可，不同条件要同时满足。例如上面的组合筛选只运行稳定回归中分类为 `tasks`、平台包含 PC、带有「编辑」或「删除」标签的用例。

### 平台环境

内置的 TodoMVC 用例均标记为 PC。只使用这些示例时，下面的 MB 指令会提示「没有匹配的用例」。添加[适用于 MB 的用例](../guide/test-case-format.md#适用平台)后即可验证移动端。

| 使用场景 | 对话指令 |
| --- | --- |
| 本地演练 | `$run-case CASE-0014 --env development` |
| 提测验收 | `$run-case JJSTD-12345 --env ft` |
| 环境简写 | `$run-case JJSTD-12345 ft` |
| 发布验收 | `$run-case JJSTD-12345 --env pre` |
| 仅 PC 端 | `$run-case regression --platform pc --env ft` |
| 仅 MB 端 | `$run-case --platform mb --env ft` |
| 双端验证 | `$run-case 在 FT 分别建立 PC 和 MB 两轮任务，执行各自适用的需求验收用例。` |

- **环境**。每轮使用一个环境。省略 `--env` 时沿用 `NODE_ENV`，未设置时使用 `development`。只有明确指定并授权后才能在生产环境执行。详见[环境配置](../guide/site-config.md)。
- **适用范围**。用例未填 `environments` 或留空时适用于所有环境。分批前会跳过不适用的用例并列出路径，全部不适用时停止。此限制只对 `run-case` 生效。
- **平台**。每轮最多指定一个平台。指定后，未标注平台的用例不参与。省略时每条只执行一次，双端优先 PC，未标注时沿用当前浏览器。移动端执行需注明真机或模拟条件。没有匹配的 MB 用例时不会创建任务，设备条件不满足时记为 `BLOCKED`。

### 分批续跑

| 使用场景 | 对话指令 |
| --- | --- |
| 仅看计划 | `$run-case 只预览 FT 环境中 JJSTD-12345 的 PC 用例和分批计划，不执行。` |
| 调整批量 | `$run-case regression --env ft --batch-size 3` |
| 单条分批 | `$run-case JJSTD-12345 --env ft --batch-size 1` |
| 查询任务 | `$run-case --status` |
| 查看进度 | `$run-case --status 2026-12-21_100000_ab12cd34` |
| 指定续跑 | `$run-case --resume 2026-12-21_100000_ab12cd34` |
| 省略编号 | `$run-case --resume` |

默认每批 5 条，`--batch-size` 可设为任意正整数。Agent 逐条执行并登记结果，每批结束时简报进度，自动继续下一批。个别用例失败或阻塞时，其他独立用例仍会继续执行。

进度保存在本机工作区的 `.case-runs/`，不会随 Git 同步。将示例编号替换为实际运行编号。仅有一个未完成任务时可省略续跑编号。续跑沿用原站点、环境、平台和用例清单，先核对已有证据，补登记已写完的报告。已登记的 `PASS`、`FAIL` 和 `BLOCKED` 都会跳过。**复测失败用例时，用完整路径新建任务。**

::: details 如何在终端预览计划？
在项目根目录执行以下命令，只查看目标环境、匹配用例和批次。预览不会创建任务或启动浏览器。

```bash
pnpm cases:run plan --stage jira --tag 编辑 --env ft
```
:::

## 指定账号

在 Ego Lite 中有多个 Profile 时，可以在同一条对话消息里指定用例和浏览器。将 `qa@example.com` 替换为测试专用的 Profile 名称或邮箱。第一行指定执行范围，第二行告诉 `ego-browser` 使用哪个 Profile 和 Space，无需提前打开页面。

**单条复测**。在 FT 验证按 Enter 保存待办标题。

```text
$run-case jira/JJSTD-12345/CASE-0001 --env ft --platform pc
请用 $ego-browser 在 qa@example.com 这个 Profile 下新建独立 Space 执行。
如果待办列表已有数据，请保留原数据并报告阻塞。完成后返回单条报告链接。
```

下图模拟了[修改待办标题](../cases/jira/JJSTD-12345/CASE-0001.md)通过时的回复。实际复测时，打开 Agent 返回的单条报告，对照编辑前后的截图，确认只有标题发生变化。

![单条复测示例：在指定 Profile 的独立 Space 中执行 CASE-0001，将「写邮件」改为「发送周报」，待办数量和完成状态保持不变](./images/run-case.png)

**整单验收**。在 PRE 验证同一需求下的全部 PC 用例。

```text
$run-case JJSTD-12345 --env pre --platform pc
请用 $ego-browser 在 qa@example.com 这个 Profile 下为本轮新建独立 Space。
逐条核对前置条件，执行结束后只关闭本轮新建的 Space，并返回批次汇总链接。
```

下图模拟了两条用例都通过时的回复。实际验收时，可从[批次汇总](../reports/batches/index.md)打开每条用例的报告，核对执行步骤和截图。

![整单验收示例：JJSTD-12345 在 PRE 环境执行两条 PC 用例，按 Enter 保存和按 Escape 取消均通过](./images/run-jira.png)

::: tip 独立 Space 也可能共享登录状态
Profile 决定使用哪份浏览器数据。独立 Space 将测试页面与已有标签页分开，但同一 Profile 下的站点可能共享登录状态和本地数据。若被测站点需要登录，先确认当前登录的是目标测试账号。断点续跑时，在 `$run-case --resume <运行编号>` 后另起一行写明原 Profile。
:::

## 查看报告

文档站只展示当前环境的报告。例如在 FT 验收后，运行 `pnpm docs:dev:ft` 查看本地结果。

- **单条任务**。从 Agent 返回的链接或用例详情页打开明细，按[报告格式](../guide/report-format.md)核对每步操作、预期结果、实际观察和证据。有可用截图时，可放大查看或通过导出的 Midscene 回放复核。
- **多条任务**。从[批次汇总](../reports/batches/index.md)按运行编号查看通过、失败、阻塞和待执行数量，再打开单条报告定位问题。是否生成汇总取决于筛选后纳入本轮的用例总数，即使全部用例只分一批，或续跑时只剩最后一条，仍会保留汇总。

文档站重新构建并发布后，团队即可查阅对应环境的报告。
