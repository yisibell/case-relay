# 验收报告格式

每条用例写入当前任务 `pending[0].report` 指定的路径。`caseKey` 使用 `pending[0].key`，`batchId` 使用本轮 `id`，单条任务也要填写。单条报告核验通过后，`record` 自动写入 `singleCase: true`，无需手填。仅多条任务会自动生成汇总。站点、环境必须与运行信息一致。`executedAt` 用带时区的 ISO 8601 时间，`tool` 填实际工具，`status` 只填 PASS、FAIL 或 BLOCKED。`actualResult` 和 `evidence` 均为非空文本摘要，缺少证据时说明原因。失败或阻塞用 `failureReason` 概述原因。有可靠计时数据时可填写 `duration`（毫秒）。字符串包含冒号、井号等符号时使用 YAML 引号。

按执行顺序写入非空 `steps` 数组。逐项填写非空的 `action`、`expected`、`actual`、`status`，状态限 PASS、FAIL、BLOCKED。预期来自用例，实际结果来自本次观察。只记录实际执行或遇阻的步骤。前置条件不足时记录检查动作、预期条件、实际限制及 BLOCKED。不得推测后续结果。有 FAIL 时总结论为 FAIL，否则存在 BLOCKED 时为 BLOCKED。只有全部断言已验证且通过时才可标为 PASS。

正文可补充复现入口、快照及脱敏数据。页面从 Frontmatter 自动展示标题和关联用例。运行工具维护 `docs/reports/env/<环境>/batches/<运行编号>.md`，发布前检查内容和附件。

当 `pending[0].platform` 有值时，明细的 `platform` 必须与其一致（`pc` 或 `mb`）。移动端在证据中注明设备或模拟方式，若无法满足则写明阻塞条件。

## 取证要求

- 对每条用例记录断言、实际值和对应证据。对决定结果的关键信息，保存执行当时的截图或可定位到控件与字段的页面快照摘录。一次采集可以覆盖多条断言。新增待办时，证据应显示标题、复选框状态和剩余计数，初始为空等关键前置状态也在当时记录。
- 截图使用报告目录下的 `assets/<报告文件名去掉扩展名>/<用例编号>-<观察点>.png` 等路径，在对应步骤的 `screenshot` 写入相对路径，形式为 `./assets/<报告文件名去掉扩展名>/01.png`。仅引用真实存在的 PNG 或 JPEG，使用简单文件名。没有截图时省略该字段。快照可把相关字段或错误提示摘录到报告，保留实际文字。归档前移除凭据、会话标识和个人信息。
- 页面 URL 放在「复现入口」。截图或快照未能保存时，注明原因，保留确实看到的字段和值。无法观察关键断言时记为 `BLOCKED`。后续重跑另存报告，使用重跑时实际采集的证据。

## 报告示例

```markdown
---
title: 添加一条待办
caseKey: regression/tasks/create/CASE-0014
batchId: '2026-12-20_171130_123abcde'
site: todomvc
environment: development
platform: pc
executedAt: '2026-12-20T17:11:30+08:00'
tool: Ego Lite
status: BLOCKED
actualResult: 页面未出现新增输入框，无法验证添加操作。
evidence: 页面快照中仅有加载提示，浏览器断开后未能保存截图。
failureReason: 页面加载超时
steps:
  - action: 打开 TodoMVC 首页并等待加载
    expected: 新增输入框可见且可交互
    actual: 页面持续显示加载提示，未出现输入框
    status: BLOCKED
---

## 复现入口

打开 https://demo.playwright.dev/todomvc/#/ 后等待输入框出现。

## 恢复条件

确认页面可访问后，在独立会话中重新验证新增和剩余计数。
```

## Midscene 回放

有已脱敏的截图时，在仓库根目录运行 `pnpm reports:midscene <报告.md>`。工具按 `steps` 顺序读取截图和对应的操作、预期、实际结果及状态，无需另写证据 JSON。导出成功后，将终端输出的 `replayUrl` 写入本报告 Frontmatter，再执行 record。默认保留已有同名回放。无截图或导出失败时记录原因，不伪造路径或改变验收结论。
