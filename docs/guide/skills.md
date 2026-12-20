# Skill 使用说明

## 生成或补全用例

`prd-to-test-cases` 根据 Jira 和 PRD 生成或补全 Markdown 验收用例，整理前置条件、测试数据、操作步骤、预期结果和待确认事项。

**怎么用**  
输入 Skill 名和 Jira 编号或用例编号。也可以附上 PRD 后只输入 Skill 名。Agent 会从需求和已有用例读取项目、环境等信息，并记录待确认事项。 [Markdown 验收用例格式](test-case-format.md)

**使用示例**

> `prd-to-test-cases CASE-0027` — 补全现有用例。
>
> `prd-to-test-cases JJSTD-12345` — 根据可读取的 Jira 需求生成用例。

## 运行验收用例

`run-acceptance-cases` 通过 Ego Lite 在指定环境执行 Markdown 用例。每轮保存验收报告和关键证据，并从当次截图生成 Midscene 回放。

**怎么用**  
输入 Skill 名、用例编号和环境。用例只有一个适用的非生产环境时，可以省略环境。Skill 在新建的任务空间里执行，保留用户现有页面和数据。 [Ego Lite 验收报告](../reports/index.md)

**使用示例**

> `run-acceptance-cases CASE-0027 Ft`

确认本轮 Ft 验收通过后，另发一条 `run-acceptance-cases CASE-0027 Pre`。

执行 TodoMVC 的 `run-acceptance-cases CASE-0028` 会自动选用 `demo` 环境。 [TodoMVC 回放示例](../reports/todomvc/tasks/create/CASE-0014_2026-12-20_171130.md)
