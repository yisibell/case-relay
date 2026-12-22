# CaseRelay 项目介绍

CaseRelay 用 Markdown 管理测试用例，用 Playwright 自动执行场景，也支持由 AI Agent 通过 Ego Lite 验收。文档站将用例与执行记录按完整路径关联。

## 测试阶段

| 测试阶段 | 使用场景 | 示例 |
| --- | --- | --- |
| [需求验收](../cases/jira/index.md) | 按 Jira 编号核对本次变更，覆盖保存、取消等行为 | [修改待办标题](../cases/jira/JJSTD-12345/CASE-0001.md) |
| [稳定回归](../cases/regression/index.md) | 按业务功能维护长期重复执行的场景 | [待办完整流程](../cases/regression/tasks/workflow/CASE-0028.md) |

两个阶段共用[站点配置](site-config.md)，默认使用 `development`，在 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 执行。示例使用 JJSTD-12345 演示编辑与取消，JJSTD-12346 演示列表筛选，编号仅用于演示。

## 如何使用

1. 在首页按测试阶段、分类、标签和 Jira 编号筛选。「用例」菜单提供两个阶段的独立列表，标签、分类和归档汇总全部阶段。
2. 打开用例核对前置条件和断言，按 [测试方案](test-plan.md) 运行脚本或使用 [验收 Skill](skills.md)。
3. 从详情页查看该用例的执行历史，或从 [报告目录](../reports/index.md) 查看整批测试。用 `relatedCases` 关联同一阶段或不同阶段的用例后，可从任一方的详情页跳转到另一方。
