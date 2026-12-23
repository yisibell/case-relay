# 报告格式

CaseRelay 在执行后自动生成报告。接入新的执行工具时，按下列约定输出 YAML Frontmatter，详情页就能展示结论、执行明细和证据。Markdown 正文可选，用于补充复现条件、日志摘录或恢复建议。

## 报告生成

| 生成方式 | 数据来源 | 详情页内容 |
| --- | --- | --- |
| `run-case` | Agent 实际执行时的观察和证据 | 每步操作、预期、实际结果、状态及可用截图 |
| `pnpm reports:playwright` | Playwright JSON 结果和 HTML 产物 | 执行摘要、脚本位置和直达对应测试的链接 |
| `pnpm cases:run` | 多条用例的任务进度 | 批次进度、状态统计和用例明细链接 |

单条报告保存在 `docs/reports/env/<环境>/<caseKey>_<运行标识>.md`。验收报告使用进度工具返回的 `pending[0].report` 路径。Playwright 使用最后一次尝试的 UTC 开始时间生成文件名，精确到毫秒。

文档站只发布[当前环境](site-config.md)的报告和附件。同一用例可保留多次运行记录，保留数量由 `reports.maxReports` 控制。

## 字段说明

| 字段 | 类型 | 约定 |
| --- | --- | --- |
| `title` | 字符串 | 本次执行的用例标题 |
| `caseKey` | 字符串 | 完整用例标识，与文件路径一致。详情页据此生成测试阶段和用例链接 |
| `platform` | 字符串 | 单次执行的目标平台，`pc` 或 `mb`。验收明细须与任务中的平台一致，指定平台的批量汇总也会记录。历史报告和未指定平台时可省略 |
| `site`、`environment` | 字符串 | 实际站点和环境，环境名与报告目录一致 |
| `executedAt` | 字符串 | 带时区的 ISO 8601 时间，页面转换为北京时间 |
| `tool` | 字符串 | 实际执行工具，例如 `Ego Lite` 或 `Playwright` |
| `status` | 字符串 | 通过 `PASS`、失败 `FAIL`、受阻 `BLOCKED`。Playwright 重试后通过为 `FLAKY` |
| `duration` | 数字，选填 | 耗时，单位为毫秒。多次尝试时取最后一次 |
| `failureReason` | 字符串，选填 | 失败或受阻原因，显示在详情页顶部 |

## 验收明细

`run-case` 额外写入运行编号 `batchId`、实际结果摘要 `actualResult`、证据摘要 `evidence` 和非空数组 `steps`。以下是一个演示数据片段，展示发生偏差时如何记录已完成的步骤。

```yaml
---
title: 修改待办标题
caseKey: regression/tasks/edit/CASE-0017
batchId: '2026-12-22_064220_123abcde'
site: todomvc
environment: development
platform: pc
executedAt: '2026-12-22T06:42:20Z'
tool: Ego Lite
status: FAIL
failureReason: 保存后列表仍显示原标题。
actualResult: 编辑框已关闭，标题仍为「写邮件」。
evidence: 新增后的截图和提交后的列表快照。
steps:
  - action: 新增「写邮件」
    expected: 列表中有一条「写邮件」
    actual: 显示一条「写邮件」，未勾选
    status: PASS
    screenshot: ./assets/CASE-0017_2026-12-22_064220_123abcde/01.png
  - action: 双击「写邮件」
    expected: 编辑框内显示原标题
    actual: 编辑框内显示「写邮件」
    status: PASS
  - action: 改为「发送周报」并按 Enter
    expected: 列表中仅显示「发送周报」
    actual: 列表中仅显示「写邮件」
    status: FAIL
---
```

每一步的 `action`、`expected`、`actual` 和 `status` 必填。按实际顺序记录，只列出已执行的步骤和已确认的阻塞点。前置条件未满足时，将检查前置条件的过程记为一个 `BLOCKED` 步骤。

登记时校验明细和总状态。存在失败步骤时为 `FAIL`，其余情况下存在阻塞步骤时为 `BLOCKED`。只有所有验收条件均已核实且全部步骤通过时，才可登记 `PASS`。

### 证据回放

- `screenshot` 可选，使用相对路径 `./assets/<报告文件名去掉扩展名>/<图片名>.png`，支持 PNG 和 JPEG。先保存脱敏截图，再登记报告。详情页按步骤编号展示截图，点击可放大。
- 没有截图时，保留可核实的快照摘录或取证失败原因，省略图片路径。无法核实关键断言时记录阻塞。
- `pnpm reports:midscene <报告.md>` 按顺序读取带截图的步骤，导出静态回放。将命令输出的 `replayUrl` 写回报告后，详情页会显示回放按钮。已有的 `evidence.json` 仍可单独导入。

## 脚本报告

稳定回归使用 `pnpm test:regression` 自动导出报告。单独执行 `pnpm test:e2e:dev` 后，在下一轮覆盖测试产物前运行 `pnpm reports:playwright`。导出脚本通过测试注解中的 `caseKey` 关联用例。跳过的测试不生成单条明细。

| 字段 | 来源 |
| --- | --- |
| `testLocation` | 执行时测试文件的相对路径和注册行号 |
| `attempts` | 本次测试的尝试次数，含重试 |
| `reportUrl` | 当前环境的 HTML 报告地址，包含定位单条测试的 `testId` |

Playwright 的断言、调用记录和附件保留在原始 HTML 中。点击「查看 Playwright 报告」即可查看。导出脚本不从用例正文推测实际结果，也不重复存储步骤。

## 批量汇总

`run-case` 按筛选、去重和环境检查后的用例总数决定是否生成汇总。续跑时沿用原任务总数。

- **单条用例**只生成明细报告。`batchId` 仍记录运行编号，登记成功后工具自动写入 `singleCase: true`，清理时按单条报告计算保留数量。
- **多条用例**除明细外还会生成批次汇总，即使所有用例都在同一批执行。

多条任务的进度工具在任务启动和结果登记时维护 `docs/reports/env/<环境>/batches/<运行编号>.md`。Frontmatter 中的 `total`、`completed`、`batch` 和各状态计数用于展示进度。正文包含分批统计和每条用例的链接。因环境不适用而在计划阶段跳过的用例不计入执行总数。
