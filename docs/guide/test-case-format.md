# Markdown 用例格式

## 目录与编号

测试阶段 `stage` 取自 `docs/cases/` 后的第一级目录，直接写入路径即可。

| 阶段 | 用例路径 |
| --- | --- |
| 需求验收 | `jira/<Jira编号>/CASE-0001.md` |
| 稳定回归 | `regression/<业务功能>/<子功能>/CASE-0001.md` |

需求目录直接放用例。回归目录用小写英文、数字和连字符，侧栏名称由 `docs/cases/regression/_sidebar.json` 映射。

```sh
pnpm cases:new jira/JJSTD-12345 "修改待办标题"
pnpm cases:new regression/tasks/edit "修改待办标题"
pnpm cases:check
```

每个需求或子功能从 CASE-0001 起独立编号，新增时取当前目录最大编号加一，至少四位。文件名和一级标题编号须一致。全局唯一标识 `caseKey` 为相对 `docs/cases/` 去掉扩展名的路径。移动用例时同步更新报告、自动化脚本和来源引用。多人并行新增时，在合并前核对同目录的编号。

## 回归用例示例

```markdown
---
category: tasks
tags: [TodoMVC, 编辑]
createdAt: '2026-12-21'
jiraId: JJSTD-12345
sources: [jira/JJSTD-12345/CASE-0001]
summary: 保存新标题后，原待办显示修改后的内容。
---

# CASE-0017 修改待办标题

- 适用环境：development
- 前置条件：使用独立浏览器会话打开 TodoMVC，列表为空。
- 测试数据：写邮件、发送周报。
- 操作步骤：
  1. 新增「写邮件」，双击标题，改为「发送周报」并按 Enter。
- 预期结果：
  1. 列表仅显示「发送周报」。

## 待确认事项

- 无
```

- `category` 是业务分类，`tags` 为标签列表。`createdAt` 使用创建日期，历史日期未知时可省略。`summary` 简述可核对的行为。
- 需求用例从目录名取得 Jira 编号。回归用例可填写 `jiraId`，有真实链接时可附 `jiraUrl`。`sources` 记录关联的需求用例完整路径，保留双方各自的执行记录。
- 有 PRD 时注明标题和章节。缺少确认的业务规则、账号或测试数据写入待确认事项，影响执行时标记 BLOCKED。

## 执行环境

两个阶段共用[站点和环境配置](site-config.md)。新用例按 `--env`、`NODE_ENV`、`development` 的顺序确定适用环境。每条用例使用独立会话，避免读写已有待办。报告与附件沿用 `docs/cases/` 下的相对父目录，报告二级标题以短编号开头。
