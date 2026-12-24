# 什么是 CaseRelay？

CaseRelay 是一个面向 Web 应用的**端到端测试模板**。它把 Markdown 用例、浏览器测试脚本和执行报告放在同一个 Git 仓库里，让团队能从一条需求查到验收结果，也能在后续版本中反复验证同一条业务规则。

想先跑一次测试？从[快速上手](quick-start.md)开始，或直接浏览[示例用例](../cases/index.md)。

## 使用场景

### 需求验收

假设你正在验收 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 的一项新需求。用户双击待办标题后可以编辑，按 Enter 保存，按 Escape 取消。除了检查标题有没有变化，还要确认编辑操作不会新增待办，也不会改变完成状态。

测试人员可以用 [编写用例 Skill](../skills/write.md) 根据 Jira 需求和 PRD 生成 Markdown 用例，审核预期结果后，让 AI Agent 通过 Ego Lite 操作浏览器，逐步核对页面并保留证据。

提测时，测试人员在本地对 FT 环境验收。上线前，在 PRE 环境复用同一组用例，核对发布候选版本的关键路径。两轮报告分别归档。

在演示需求 `JJSTD-12345` 中，[保存修改](../cases/jira/JJSTD-12345/CASE-0001.md)和[取消编辑](../cases/jira/JJSTD-12345/CASE-0002.md)各有一条用例。如果只有取消编辑失败，修复后就可以单独复测这一条。

### 稳定回归

下个版本调整了待办列表的交互，按 Escape 还能保留原标题吗？

对于这类需要反复验证的行为，开发人员编写并维护 Playwright 脚本。运行 `pnpm test:regression` 即可执行稳定回归并自动导出报告，日常执行无需调用 AI 模型。团队可先在 FT 演练回归、报告导出和文档构建，再由 CI 在正式环境执行每日回归。

打开[按 Escape 取消编辑](../cases/regression/tasks/edit/CASE-0018.md)，可以在「关联用例」中找到最初的验收标准，在「关联测试报告」中查看这条回归用例的历次结果。

## 用例管理

每条用例都是一份 [Markdown 文件](test-case-format.md)。测试人员用自然语言描述操作步骤和预期结果，团队可以通过 Git 评审变更、查阅历史版本。

需求验收用例按 Jira 编号组织，稳定回归用例按业务功能组织。两个阶段共用[标签](../tags/index.md)、[分类](../categories/index.md)和[归档](../archive/index.md)。在[全部用例](../cases/index.md)中，还可以按 PC 或 MB 筛选适用平台。

## 报告追溯

CaseRelay 用完整的用例路径（`caseKey`）关联执行记录。即使两个需求下都有 `CASE-0001`，也能分别查看各自的测试结果。

- **查看验收进度**。单条验收直接查看用例报告。多条验收可从[批次汇总](../reports/batches/index.md)找到失败或阻塞的用例，打开明细核对预期结果、实际表现和截图。
- **定位回归失败**。从[稳定回归报告](../reports/regression/index.md)进入对应的 Playwright 测试，查看失败的断言和执行步骤。

你现在看到的文档站由 VitePress 生成，可部署到 GitHub Pages 或团队内部的静态服务器。每个站点只展示[当前环境](site-config.md)的报告。
