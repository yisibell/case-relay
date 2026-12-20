# CaseRelay 项目介绍

CaseRelay 是一个面向多项目的 Web 测试协作模板。它把需求对应的用例、浏览器验收证据和自动化回归报告放在同一套文档站里。产品可以按 Jira 查看需求覆盖，测试人员可以复用用例和排查记录，研发可以按用例编号定位回归脚本。

## 它解决什么问题

| 团队遇到的问题 | CaseRelay 提供的做法 |
| --- | --- |
| PRD、测试用例和执行结果分散 | 用 Jira 编号关联需求，用同一个 `CASE-xxxx` 串起 Markdown 用例、验收报告和 Playwright 测试 |
| 需求初期改动多，用例需要频繁补充 | 测试人员可直接写用例，也可让 AI Agent 根据 Jira 和 PRD 生成或补全草稿，审核后通过 Ego Lite 执行 |
| 每日回归需要可重复执行，且成本可控 | 稳定场景写成 Playwright 脚本，脚本运行无需调用大模型或消耗模型 token |
| 团队需要自助查看测试结果 | VitePress 文档站提供用例筛选、文档搜索和两类报告入口 |

## 日常怎么用

1. **产品给出 Jira 和 PRD。** 团队以 Jira 记录需求，PRD 补充规则和验收标准。JJ’s House 的需求编号形如 `JJSTD-12345`。
2. **测试准备并审核用例。** 可手写 Markdown，也可将 `prd-to-test-cases` 交给 AI Agent，按统一格式补齐前置条件、步骤和可观察的预期结果。
3. **在指定环境验收。** 测试人员使用 `run-acceptance-cases`，提供用例编号和环境，由 AI Agent 通过 Ego Lite 执行并记录结果与证据。JJ’s House 的日常测试使用 Ft（功能测试）和 Pre（预发布）。
4. **把稳定场景纳入回归。** 测试或研发将已稳定的高价值场景写成 Playwright 脚本。完整 HTML 报告可导出并与文档站一起托管。
5. **团队按需查阅。** 首页用例列表支持搜索 Jira 编号，并按项目、分类和标签组合筛选。验收报告可从用例详情直接打开，回归报告可按运行批次查看。

## 当前可演示的内容

| 示例 | 已有内容 | 查看入口 |
| --- | --- | --- |
| TodoMVC | 默认回归示例，覆盖新增、编辑、完成、删除、筛选和刷新后保留。已归档的一次演示运行通过 13 条 | [示例用例 CASE-0014](../cases/todomvc/tasks/create/CASE-0014.md) · [Playwright 回归报告](../reports/playwright/index.md) |
| JJ’s House | 独立项目。婚纱加购示例演示如何用 Ego Lite 检查购物车中的商品、规格和数量，并附有一次经授权的线上执行记录 | [示例用例 CASE-0027](../cases/jjshouse/cart/add-item/CASE-0027.md) · [对应验收报告](../reports/jjshouse/cart/add-item/CASE-0027_2026-12-20_121756.md) |

仓库已有两项可由兼容 AI Agent 加载的 Skill、用例和报告站点，以及 Playwright 本地运行和报告导出能力。团队每日调度、告警和发布门槛属于接入工作，演示数据可用于先验证流程。

相关页面包括 [技术实施方案](test-plan.md)、[Markdown 验收用例格式](test-case-format.md)、[Skill 使用说明](skills.md)、[用例目录](../cases/index.md) 和 [Ego Lite 验收报告](../reports/index.md)。
