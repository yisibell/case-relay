# 快速上手

CaseRelay 内置了 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 示例。你可以先浏览一条[验收用例](../cases/jira/JJSTD-12345/CASE-0002.md)，看看按 Escape 取消编辑时应该发生什么，再打开对应的[回归用例](../cases/regression/tasks/edit/CASE-0018.md)，查看历次执行结果。

准备好动手了？完成本地安装后，任选一种方式开始。

- [需求验收](#需求验收) — 在本地用 AI Agent 完成 FT 提测验收和 PRE 上线前验收。
- [稳定回归](#稳定回归) — 在 FT 演练 Playwright 回归、报告导出和文档构建，了解正式环境的 CI 用法。

## 本地安装

### 环境要求

- [Node.js](https://nodejs.org/) 22.12.0 或更高版本
- [pnpm](https://pnpm.io/zh/installation) 9 或更高版本
- 能访问 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 演示站点的网络环境

在项目根目录打开终端，安装依赖。

```bash
pnpm install
```

### 启动站点

```bash
pnpm docs:dev:ft
```

打开终端输出的本地地址，从「用例 → 全部用例」查看示例。保持服务运行，后续命令在项目根目录另开一个终端执行。

::: tip 为什么指定 ft？
本地终端可以访问不同的被测环境。文档站每次只展示一个环境的报告。`pnpm docs:dev:ft` 固定选择 FT。直接运行 `pnpm docs:dev` 时沿用 `NODE_ENV`，未设置时使用 `development`。示例站点地址见[环境配置](site-config.md)。
:::

## 需求验收

选用支持 Skill 和本地命令的 AI Agent，例如 Codex、WorkBuddy 或 Cursor。项目内置的 `run-case` 负责安排用例和记录结果，`ego-browser` Skill 负责指导 Agent 操作 Ego Lite 浏览器。只跑 Playwright 的读者可直接跳到[稳定回归](#稳定回归)。

### 安装工具

1. 打开 [Ego Lite 官网](https://lite.ego.app/)，下载适用于 Windows 或 macOS 的安装包。安装后启动浏览器，完成首次设置。
2. 重新打开终端，运行以下命令。看到浏览器操作指南，说明当前终端已能调用 Ego Lite。

   ```bash
   ego-browser skill
   ```

3. 在 Agent 中打开 CaseRelay 项目根目录，检查是否已有 `ego-browser` Skill。Ego Lite 通常会自动安装它，已有时可直接跳到[验证连接](#验证连接)。

::: tip 使用 Codex？
安装 Ego Lite 后，也可以在 Codex 的「插件市场」搜索 `ego`，选择由 **citrolabs** 发布的插件，点击「安装」。插件已包含 `ego-browser` Skill，无需再运行下方的手动安装命令。
:::

::: details 找不到命令或 Skill 怎么办？
如果终端提示找不到 `ego-browser` 命令，先确认已完成 Ego Lite 的首次设置，再重开终端。macOS 用户还可检查 `~/.local/bin` 是否在 `PATH` 中。

如果命令可用，但 Agent 找不到 `ego-browser` Skill，在终端运行以下命令，按提示选择使用的 Agent。安装后重新打开 Agent，再新建对话。详见 [Ego Lite 官方安装说明](https://github.com/citrolabs/ego-lite#quick-start)。

```bash
npx skills add citrolabs/ego-lite --skill ego-browser
```

如果缺少 `run-case`，确认打开的是项目根目录，并让 Agent 读取 `.agents/skills/run-case/SKILL.md`。
:::

### 验证连接

在项目中新建对话，确认 Agent 能找到 `ego-browser` 和项目内置的 `run-case`，然后在 **AI Agent 对话框**中发送以下指令。

```text
使用 ego-browser Skill 在 Ego Lite 的新任务空间打开 https://demo.playwright.dev/todomvc/#/
读取并返回新增待办输入框的占位文字，不要修改页面数据。
```

如果 Agent 返回 `What needs to be done?`，说明它已能操作浏览器并读取页面，可以开始验收。

### 提测验收

在「用例 → 需求验收」中搜索 `JJSTD-12345`。这个演示需求已有两条 PC 用例，分别验证[按 Enter 保存](../cases/jira/JJSTD-12345/CASE-0001.md)和[按 Escape 取消](../cases/jira/JJSTD-12345/CASE-0002.md)。核对预期结果后，在 **AI Agent 对话框**中输入以下指令。

```text
run-case JJSTD-12345 --env ft --platform pc
```

Agent 会依次执行两条用例并保存证据。在本地文档站打开「报告 → 批次汇总」查看本轮结果，点击单条报告对照预期与实际表现。

### 缺陷复测

如果取消编辑后仍保存了新标题，测试人员在 Google 表格登记缺陷。开发人员修复并重新部署后，在 Agent 中输入完整用例路径，单独复测这一条。

```text
run-case jira/JJSTD-12345/CASE-0002 --env ft --platform pc
```

单独复测一条用例时，直接打开 Agent 返回的报告链接，无需查找批次汇总。

复测通过后关闭缺陷，未通过则补充证据并交回开发人员。汇总本轮结果和剩余风险。

::: details 任务中断了怎么办？
在 Agent 中输入 `run-case --status` 查询运行编号，再用 `run-case --resume <运行编号>` 继续未完成的用例。已登记的失败用例会跳过，复测时请像上面那样单独发起新任务。
:::

### 发布验收

发布候选版本部署到 PRE 后，在本地 Agent 中复用同一组需求用例，发起新一轮验收。

```text
run-case JJSTD-12345 --env pre --platform pc
```

只验证关键路径时，可将需求编号换成完整用例路径。停止 FT 文档服务后运行 `pnpm docs:dev:pre` 查看 PRE 报告。将两轮结论、剩余风险和团队可访问的报告链接回填 Jira。

## 稳定回归

开发人员在 `tests/e2e/` 下维护 Playwright 脚本。运行已有脚本无需 AI Agent 或 Ego Lite。首次运行前，在**终端**安装 Chromium。

```bash
pnpm exec playwright install chromium
```

### 本地调试

运行 `pnpm test:regression:dev` 调试脚本并导出报告。提交前运行 `pnpm check`，一次完成代码规范、类型、用例和单元测试检查。

在 FT 只需回归并导出报告时，运行 `pnpm test:regression:ft`。如需同时构建并预览文档站，改用以下命令。

```bash
pnpm ci:regression:ft
pnpm docs:preview:ft
```

打开预览地址，在「报告 → 稳定回归」找到 `CASE-0018` 的最新报告，点击 Playwright 链接查看取消编辑后的断言。构建前会按[保留配置](site-config.md)清理当前环境的超限报告和附件。

### 每日回归

正式环境的每日回归由团队 CI 调度。配置好正式站点、专用账号和隔离数据后，CI 运行 `pnpm ci:regression:prod`，再由部署步骤发布 `.vitepress/dist/`。仓库自带的 GitHub Pages 工作流只发布开发环境文档。详见[每日回归](test-plan.md#每日回归)。

## 后续阅读

- [配置自己的站点](./site-config.md) — 修改站点名和各环境的入口地址，并按实际业务调整示例用例与脚本。
- [生成需求用例](../skills/write.md) — 向 Agent 提供可访问的 Jira 需求或 PRD，通过 `prd-to-test-cases` 生成用例并审核。
- [关联回归用例](./test-case-format.md) — 用 `relatedCases` 关联原验收用例，在 Playwright 注解中填写回归用例的 `caseKey`。
