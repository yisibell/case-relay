# CaseRelay

基于 TypeScript、Playwright 和 VitePress 的 Web 端到端测试模板，内置 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 示例。

## 特性

- **用例管理**　用 Markdown 编写用例，按阶段、平台、分类和标签筛选。
- **AI 验收**　从 Jira 或 PRD 生成用例，支持批量执行和断点续跑。
- **自动回归**　一条命令运行 Playwright 回归测试并导出报告。
- **报告追溯**　按环境归档报告，从用例查看历次执行结果、断言和截图。

## 快速开始

需要 Node.js ≥ 22.12.0 和 pnpm ≥ 9。

```bash
pnpm install
pnpm exec playwright install chromium  # 首次运行浏览器测试时安装
pnpm test:regression                   # 执行稳定回归并自动导出报告
pnpm docs:dev                          # 启动本地文档站
```

打开终端输出的地址，进入「报告 → 稳定回归」查看结果。仅开发文档站时，安装依赖后直接运行 `pnpm docs:dev`。

## 开发指南

- **用例**存放在 [docs/cases/](docs/cases/)。`jira/` 按需求编号组织，`regression/` 按业务功能组织。两个阶段共用 PC / MB 平台筛选、分类、标签和归档。
- **回归脚本**由开发人员在 [tests/e2e/](tests/e2e/) 中独立维护。在 Playwright 测试注解中填写 `caseKey`，例如 `regression/tasks/workflow/CASE-0028`，即可将报告关联到对应的 Markdown 用例。
- **AI 验收**通过 [Skill](.agents/skills/) 将 PRD 转为用例，或通过 Ego Lite 批量执行 Markdown 用例，支持断点续跑。每条用例生成独立报告，多条用例额外生成批次汇总。
- **文档站**的配置和 Vue 组件位于 [.vitepress/](.vitepress/)。
- **路径别名**统一在 [package.json](package.json) 的 `imports` 中配置。`#@/` 指向 `.vitepress/`，`#@@/` 指向仓库根目录。导入时写完整扩展名，例如 `#@/theme/data/cases.data.ts`。

### 切换环境

在 [config/env/default.json](config/env/default.json) 设置站点名 `site`，在 [config/env/](config/env/) 下对应的环境文件中设置 `baseURL`。四套配置初始均指向 [TodoMVC](https://demo.playwright.dev/todomvc/#/)。接入自己的应用时，同步调整用例、定位器和断言。

| 环境 | 团队用法 | 示例 |
| --- | --- | --- |
| `development` | 本地开发、脚本调试与流程演练 | `pnpm test:regression:dev` |
| `ft` | 本地 AI 需求验收 | `run-case JJSTD-12345 --env ft` |
| `pre` | 上线前复用需求用例验收候选版本 | `run-case JJSTD-12345 --env pre` |
| `production` | CI 每日稳定回归 | `pnpm ci:regression:prod` |

`run-case` 在 AI Agent 对话中输入，`pnpm` 命令在终端执行。文档站只展示所选环境的报告。开发环境直接运行 `pnpm docs:dev`，其他环境使用 `pnpm docs:dev:ft`、`pnpm docs:dev:pre` 或 `pnpm docs:dev:prod`。详见[环境配置](docs/guide/site-config.md)。

### 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm test:regression` | 仅运行稳定回归。用例失败时仍导出本轮报告并返回非零退出码 |
| `pnpm test:e2e` | 默认执行两个阶段的 Playwright 脚本，追加 `--list` 可预览范围 |
| `pnpm reports:playwright` | 手动归档最近一次 `test:e2e` 的结果，在下一轮执行前运行 |
| `pnpm cases:new regression/tasks/edit "修改待办标题"` | 自动分配编号并创建用例，默认 PC，追加 `--platform mb` 指定移动端 |
| `pnpm cases:run plan --stage regression --platform pc` | 预览 Agent 验收计划和分批结果 |
| `pnpm cases:check` | 校验用例路径、编号和 Frontmatter |
| `pnpm test:unit` | 执行 [tests/unit/](tests/unit/) 下的项目单测 |
| `pnpm check` | 依次执行 ESLint、类型检查、用例校验和单元测试 |
| `pnpm reports:clean:all --dry-run` | 预览所有环境的超限报告和附件清理清单 |

`test:regression` 和 `reports:clean` 均支持 `:dev`、`:ft`、`:pre`、`:prod` 后缀。清理命令去掉 `--dry-run` 后会删除清单中的文件。

## 构建与部署

使用 `pnpm ci:regression:ft` 在测试环境演练回归、报告导出和文档构建。正式环境的每日回归需在团队 CI 中配置定时任务，使用专用账号和隔离数据。直接运行 `pnpm ci:regression` 时沿用 `NODE_ENV`，默认 `development`。

回归失败但报告导出成功时仍会构建，命令保留失败退出码。若本轮报告不完整或导出失败，跳过构建。部署时只使用本轮成功构建的产物。

**构建前会清理工作区中超出保留上限的报告和关联附件。** `reports.maxReports` 按环境和 `caseKey` 生效，开发环境保留最近 5 份，其他环境默认 10 份。可先用 `--dry-run` 检查清单。

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm reports:clean:prod --dry-run
pnpm ci:regression:prod
```

仅构建已有报告时使用 `pnpm docs:build:prod`，完成后运行 `pnpm docs:preview:prod` 预览。预览命令支持 `:dev`、`:ft`、`:pre`、`:prod`，切换环境时请先构建对应环境的文档站。

- **自托管**时，将 `.vitepress/dist/` 发布到静态服务器。部署到子路径时，在对应环境文件中设置 `docs.base`，例如 `/case-relay/`。
- **GitHub Pages** 在仓库 Settings → Pages 中选择 GitHub Actions。推送到 `main` 或手动触发[部署工作流](.github/workflows/docs.yml)后，CI 执行 `pnpm docs:build:dev`，仅发布开发环境报告。该工作流不运行浏览器测试，发布前请检查并提交报告和附件。
- **定期清理**由[清理工作流](.github/workflows/clean-reports.yml)每周执行，覆盖所有环境。清理产生的变更会提交到 `main` 并重新部署。
