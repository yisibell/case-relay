---
name: run-case
description: 使用 Ego Lite 按测试阶段、标签、分类、多个用例编号或路径验收。支持自动分批、进度查询和断点续跑。单条只生成明细，多条额外生成批次汇总。
---

# 运行验收用例

## 选择与启动

接受 `run-case CASE-0014`、`run-case CASE-0014 CASE-0015`、`run-case JJSTD-12345`、`run-case regression/tasks/edit`、`run-case jira`、`run-case regression`、`run-case all`。支持 `--stage jira|regression`、`--platform pc|mb`、`--tag 编辑`、`--category tasks`、`--env ft` 和 `--batch-size 5`，也可用自然语言指定。完整路径可写为 `jira/JJSTD-12345/CASE-0001`。同类标签或分类可重复，取并集；不同条件取交集。多个目标按完整路径去重。短编号匹配多条时展示候选并确认，不猜测，不扩大执行范围。

在仓库根目录调用 `pnpm cases:run` 进度工具。将末尾单独给出的环境（例如 ft）转换为 `--env ft`，参数有空格时加引号。每轮只使用一个环境。以下为 Agent 内部操作，用户只需发起一次任务。

- 新任务先运行 `pnpm cases:run plan <选择参数>`，核对目标、用例和数量。`environments` 可选，省略或留空适用于所有环境。只有 run-case 按该字段筛选，Playwright E2E 独立执行。计划在分批前跳过不适用的用例，向用户说明 `skipped` 中的完整路径，不为跳过项生成报告。全部不适用时提示原因并停止。仅预览时到此结束。筛选为空、歧义、环境错误时说明原因，不创建运行。范围和目标明确后，用相同参数执行 `pnpm cases:run start <选择参数>`，向用户报告运行编号 id、环境、总数和批数。
- 以 `start` 返回的 `total` 为准。单条任务的 `summary` 为 null，只写明细。多条任务即使只分一批也由工具生成汇总。续跑时沿用原任务总数，不能按剩余条数判断。
- `run-case --status [运行编号]` 调用 `pnpm cases:run status [运行编号]`，只查询进度。省略编号列出本机任务。
- `run-case --resume <运行编号>` 调用 `pnpm cases:run resume <运行编号>`。未指定编号时查询 status，仅在唯一未完成任务时直接恢复。复用原站点、环境、分批与用例清单，不重新 start，不重新筛选。目标配置改变时停止并说明。已完成的任务直接交付已有报告。
- 进度位于 `.case-runs/<运行编号>.json`，每次只允许一个执行者处理同一运行。每批默认 5 条，逐条串行。工具管理清单与进度，浏览器操作由你通过 Ego Lite 完成，不能将生成计划视为测试通过。

## 执行平台

- `plan` 和 `start` 使用相同的 `--platform`。一次指定一个平台，筛选包含该端的 `platforms`，未标注的用例不匹配。不指定时每条执行一次，双端优先 PC，未标注沿用当前浏览器。用户要求双端分别验证时，按 pc 和 mb 分别建立任务。续跑沿用原计划。
- 每条以 `pending[0].platform` 为准。核对最新用例仍适用。PC 使用桌面浏览器。MB 使用符合要求的移动设备或在本轮独立标签页中启用移动模拟，操作前核对移动视口、用户代理、触摸能力及页面布局，在证据中注明真机或模拟条件。切换平台时使用独立页面，避免模拟设置串用。无法满足设备条件、要求真机但只有模拟器或用例已不适用时记录 `BLOCKED`，不得用桌面结果代替。

## 指定账号

用户可在同一条消息中指定 Profile 和独立 Space，例如：

```text
$run-case jira/JJSTD-12345/CASE-0001 --env ft --platform pc
请用 $ego-browser 在 qa@example.com 这个 Profile 下新建独立 Space 执行。
```

仅将用例选择条件和运行参数传给 `pnpm cases:run`。Profile 和 Space 由 `ego-browser` 处理。按用户提供的名称或邮箱匹配 Profile，找不到或匹配多个时请用户确认，不要自动切换到默认 Profile。恢复任务时沿用已确认的 Profile；无法确定时先询问。站点需要登录时，核实实际登录账号符合用例要求后再操作。参见[单条复测和整单验收示例](../../../docs/skills/run.md#指定账号)。

## 逐条执行

1. 读取 [用例格式](../../../docs/guide/test-case-format.md) 和 [站点配置](../../../config/env/default.json)。首级目录 jira 和 regression 分别表示需求验收和稳定回归。两阶段共用 config/env/。优先使用 --env，其次使用 NODE_ENV，均未设置时 config 默认使用 development。测试环境为 ft，预发布环境为 pre。从 pnpm cases:run plan 输出的 target 核对站点、环境和入口，plan 和 start 使用同一 --env。resume 和 record 自动沿用原任务环境。未知环境或地址为空时不得回退。生产环境须由用户明确指定并授权。用所选环境的 URL 解析相对路径。环境或 URL 不明确时先确认。从用例 Frontmatter 读取 `title`、`environments` 和关联信息，按完整路径定位用例。`relatedCases` 仅供查阅，不自动执行关联用例，也不改变执行顺序。通读 Markdown 正文，包括表格、提示块及图片，按业务含义识别步骤与断言。若计划生成后环境范围收窄导致当前环境不再适用，或入口与目标环境冲突时，记录 `BLOCKED`。
2. 按 `ego-browser` 的运行指南，用 `createTaskSpace(name)` 为本轮新建独立任务空间。用户明确指定 profile 时，再按指南传入 `profileId`。所有操作仅限本轮创建的页面，保留用户现有标签页、任务空间、登录态和浏览器数据。独立任务空间可能共享站点状态。写入前核对初始状态，操作范围限定在专用测试数据。若用例有清空要求而页面已有数据，或执行会修改用户已有数据，将用例记为 `BLOCKED` 并说明原因。
3. 在验收空间内确认实际地址属于目标环境，逐条核对用例前置条件，按用例准备独立的测试数据和测试账号。必要数据缺失时将该用例记为 `BLOCKED`，并继续当前环境中独立且可执行的用例。按 Ego 指南在本轮验收空间处理可恢复的错误或交接人工登录。逐条验证断言，在关键状态变化后、离开页面前按[报告格式的取证要求](references/report-format.md#取证要求)保存证据。操作返回含糊时，先检查业务状态再决定是否重试。按用例执行授权范围内的必要写入，遇到超出授权的操作或目标站点切换时，停止该步骤并说明阻塞。
4. 每次处理输出中 `pending[0]` 指定的完整 key。按[报告格式](references/report-format.md)为该用例单独写入工具返回的 report 路径，在 YAML Frontmatter 填写 `title`、`caseKey`、`batchId`、`site`、`environment`、`executedAt`、`tool`、`status`、`actualResult`、`evidence` 和非空 `steps`。若待执行项含 `platform`，报告必须原样填写该字段，即使阻塞也保留目标平台。逐步记录操作、预期、真实观察、状态及可用的截图路径。正文仅补充复现、快照摘录或恢复条件。PASS 表示所有断言均已验证，FAIL 表示前置条件满足且有明确不符，BLOCKED 表示条件不足。用例缺失或环境不适用时记录 BLOCKED。对失败和阻塞说明步骤、预期、实际、证据和复现或恢复条件。
5. 报告和附件必须位于本轮环境目录。有截图时按 [Midscene 回放](references/report-format.md#midscene-回放) 调用 `pnpm reports:midscene <报告.md>`，把输出的 `replayUrl` 写回 Frontmatter。无截图或导出失败时记录原因，不改变实际结论。保存后立即调用 `pnpm cases:run record <运行编号> <完整key>`，由工具核验报告、更新进度并返回剩余任务。多条任务同时更新汇总。未登记成功时核对原因，不能跳过或捏造结果。
6. 每次使用最新返回值继续处理 pending[0]。batch 变化时简报完成数和异常，再自动继续下一批，不要求用户逐批确认。失败或阻塞后继续可独立执行的场景。batch 为 null 时结束，核对总数、PASS、FAIL、BLOCKED 和待执行数，单条任务交付 `report` 链接，多条任务交付 `summary` 链接。说明异常用例和后续建议。只关闭本轮新建的任务空间。

## 中断和恢复

用户要求暂停、浏览器断开或系统性阻塞时，停止新的浏览器操作。汇报运行编号、当前用例、已保存证据、进度及续跑指令，未执行项保留待执行。恢复时重建独立任务空间并核对前置状态。reportExists 为 true 时先检查已有报告与本轮证据，完整则直接 record；不完整时从已确认的观察继续。若可能已写入但未登记，先核对页面状态，禁止盲目重复提交或清空已有数据。无法判断时说明阻塞。已记录的 PASS、FAIL、BLOCKED 全部跳过；需要复测时对指定用例新建运行。
