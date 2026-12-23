# CaseRelay

基于 TypeScript、Playwright 和 VitePress 的端到端测试模板。用 Markdown 管理用例，用 Playwright 执行稳定回归，在静态文档站查看执行结果、断言和截图。内置 TodoMVC 示例。

[在线示例](https://yisibell.github.io/case-relay/) · [用例格式](docs/guide/test-case-format.md) · [报告格式](docs/guide/report-format.md) · [Skill 使用](docs/guide/skills.md) · [MIT](LICENSE)

## 快速开始

需要 Node.js ≥ 22.12.0 和 pnpm 9.15.9。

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
- **AI 验收**通过 [Skill](.agents/skills/) 将 PRD 转为用例，或通过 Ego Lite 批量执行 Markdown 用例，支持断点续跑和批次汇总。
- **文档站**的配置和 Vue 组件位于 [.vitepress/](.vitepress/)。导入路径中 `@/` 指向 `.vitepress/`，`@@/` 指向仓库根目录。

### 切换环境

在 [config/env/default.json](config/env/default.json) 设置站点名 `site`，在 [config/env/](config/env/) 下对应的环境文件中设置 `baseURL`。内置环境为 `development`（默认）、`ft`、`pre` 和 `production`，初始均指向 TodoMVC。接入自己的应用时，同步调整用例、定位器和断言。

```bash
pnpm test:regression --env ft
pnpm docs:dev --env ft
```

文档站只展示当前环境的报告。测试和查看报告时使用相同的 `--env`。详见[环境配置](docs/guide/site-config.md)。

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
| `pnpm lint && pnpm docs:typecheck` | 检查代码规范和 TypeScript 类型 |

## 构建与部署

**构建前会清理工作区中超出保留上限的报告和关联附件。** `reports.maxReports` 按环境和 `caseKey` 生效，开发环境保留最近 5 份，其他环境默认 10 份。可先用 `--dry-run` 检查清单。

```bash
pnpm install --frozen-lockfile
pnpm reports:clean --env production --dry-run
pnpm docs:build:prod
pnpm docs:preview --env production
```

- **自托管**时，将 `.vitepress/dist/` 发布到静态服务器。部署到子路径时，在对应环境文件中设置 `docs.base`，例如 `/case-relay/`。
- **GitHub Pages** 在仓库 Settings → Pages 中选择 GitHub Actions。推送到 `main` 或手动触发[部署工作流](.github/workflows/docs.yml)后，CI 执行 `pnpm docs:build:dev`，仅发布开发环境报告。CI 不运行浏览器测试，发布前请检查并提交报告和附件。
- **定期清理**由[清理工作流](.github/workflows/clean-reports.yml)每周执行，覆盖所有环境。清理产生的变更会提交到 `main` 并重新部署。
