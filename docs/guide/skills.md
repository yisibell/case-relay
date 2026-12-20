# Skill 使用说明

## 生成或补全用例

`prd-to-test-cases` 根据 Jira 和 PRD 生成或补全 Markdown 验收用例，整理前置条件、测试数据、操作步骤、预期结果和待确认事项。

**怎么用**  
向 AI Agent 指定 Skill 名称，提供项目、Jira 编号和可读的 PRD 链接或节选。更新已有用例时附上用例编号。拿到草稿后，由测试人员核对步骤、断言和环境数据，再更新审核状态。 [Markdown 验收用例格式](test-case-format.md)

**使用示例**

> 使用 `prd-to-test-cases`，根据我提供的 Jira 需求和 PRD，为 `jjshouse` 补全 Ft 和 Pre 的婚纱加购用例。保留现有用例 `CASE-0027` 的编号，并列出待确认的规则和数据。

## 运行验收用例

`run-acceptance-cases` 通过 Ego Lite 在指定环境执行 Markdown 用例，生成包含逐条结果和关键证据的验收报告。

**怎么用**  
提供已审核的用例编号和一个目标环境。AI Agent 使用指定的测试专用浏览器配置，在 Ego Lite 中新建独立的验收空间，保留用户已有的标签页和登录状态。每轮保存各自的报告。 [Ego Lite 验收报告](../reports/index.md)

**使用示例**

以下以 `CASE-0027` 已完成审核为前提。

1. 在 Ft 执行。

   > 使用 `run-acceptance-cases`，在 Ft 执行已审核的 `CASE-0027`，保存验收报告和关键断言证据。

2. 确认本轮 Ft 验收通过后，再发起 Pre。

   > 本轮 Ft 验收已通过。使用 `run-acceptance-cases`，在 Pre 执行 `CASE-0027`，保存验收报告和关键断言证据。
