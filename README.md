# CaseRelay

**用 Git 管理测试用例，用浏览器执行验收与回归，用静态站点发布证据。**

CaseRelay 是一个基于 TypeScript 的端到端测试模板。团队可以在同一个仓库中评审 Markdown 用例、维护 Playwright 脚本，并通过 `caseKey` 从执行报告追溯到原始用例。仓库内置 TodoMVC 示例，文档站基于 VitePress 和 Vue 3 构建，部署时无需后端服务。

[开发](#开发) · [脚本](#脚本) · [部署](#部署) · [MIT License](LICENSE)

## 特性

- **Markdown 用例与报告** — [用例](docs/guide/test-case-format.md)和[报告](docs/guide/report-format.md)使用 YAML Frontmatter 定义结构化字段，VitePress 原生渲染正文。
- **路径即标识** — 用例相对路径去掉 `.md` 即为 `caseKey`，例如 `regression/tasks/workflow/CASE-0028`。短编号只需在同一目录内唯一。
- **按阶段组织** — `jira/<Jira ID>/` 存放需求验收用例，`regression/<功能>/<子功能>/` 存放稳定回归用例。两个阶段共享标签、分类、归档和搜索。
- **批量验收** — Agent 通过 Ego Lite 执行 Markdown 用例，支持按阶段、标签、分类或多个编号筛选，自动分批、记录进度、断点续跑并生成汇总。
- **自动化回归** — Playwright 运行独立维护的 TypeScript 测试脚本，与验收流程共用站点和环境配置，支持按阶段执行。
- **证据归档** — VitePress 在构建时生成用例与报告索引。验收报告可关联截图和 Midscene 步骤回放，自动化报告可链接到 Playwright HTML 详情。

## 开发

### 本地启动

使用 Node.js **≥ 22.12.0** 和 pnpm **9.15.9**，版本约束见 [package.json](package.json)。

```sh
pnpm install
pnpm docs:dev
```

按终端输出的地址访问文档站。仅开发文档和主题时，无需安装测试浏览器。

### 代码结构

```text
.agents/skills/       # PRD 转用例、浏览器验收
.vitepress/           # 站点配置、数据加载与 Vue 主题
config/env/           # 被测站点环境与文档站部署配置
docs/
├── cases/            # Jira 需求验收与稳定回归用例
├── guide/            # 编写规范与执行指南
├── reports/          # Markdown 报告、截图与批次汇总
└── public/           # Midscene 和 Playwright 等静态资源
scripts/              # 校验、批次管理与报告导出
tests/
├── unit/             # 项目自身的配置与用例管理测试
└── e2e/              # 被测站点的 Playwright 测试脚本
```

### 配置测试目标

[config/env/](config/env/) 使用 `config` 包合并公共配置和环境配置。站点名 `site` 和文档站配置 `docs` 集中在 [default.json](config/env/default.json)。

| 环境 | 配置文件 | Playwright 命令 |
| --- | --- | --- |
| 开发（默认） | [development.json](config/env/development.json) | `pnpm test:e2e:dev` |
| 测试 | [ft.json](config/env/ft.json) | `pnpm test:e2e:ft` |
| 预发布 | [pre.json](config/env/pre.json) | `pnpm test:e2e:pre` |
| 正式 | [production.json](config/env/production.json) | `pnpm test:e2e:prod` |

接入测试环境时，在 `ft.json` 填写 `baseURL`，运行 `pnpm test:e2e:ft` 时会自动校验并打印站点、环境和入口地址。模板的四个环境均指向同一个 TodoMVC 示例站点，默认使用 development。详见[环境配置](docs/guide/site-config.md)。

切换到自己的应用时，还需同步调整 [Markdown 用例](docs/cases/) 和 [Playwright 脚本](tests/e2e/) 中的业务步骤、定位器与断言。

### 运行测试

**Playwright 回归**。首次执行前安装 Chromium。默认运行两个阶段的脚本，在下一轮开始前导出本轮报告，避免临时结果被覆盖。

```sh
pnpm exec playwright install chromium
pnpm test:e2e
pnpm reports:playwright
```

测试命令用 `minimist` 解析 `--env`，通过 `execa` 向子进程传入 `NODE_ENV`。未传参时沿用终端的 `NODE_ENV`，未设置时由 `config` 默认加载 `development.json`。新增环境只需添加 `config/env/<环境名>.json`，例如 `pnpm test:e2e --env qa-blue` 会加载 `qa-blue.json`。可用 `pnpm test:e2e --env pre` 选择预发布环境，用 `TEST_STAGE` 将 Playwright 执行范围限定为 `jira` 或 `regression`。例如在 PowerShell 中仅执行稳定回归。

```powershell
$env:TEST_STAGE = 'regression'
pnpm test:e2e
pnpm reports:playwright
Remove-Item Env:TEST_STAGE
```

**Agent 验收**。在仓库中运行以下命令可预览匹配的用例与批次。实际验收需要支持 Skill 的 Agent 通过 `ego-browser` 连接 Ego Lite，在对话中输入 `$run-case CASE-0028` 即可执行示例。详见 [Skill 使用说明](docs/guide/skills.md)。

```sh
pnpm cases:run plan --stage regression
```

## 脚本

| 命令 | 用途 |
| --- | --- |
| `pnpm cases:new regression/tasks/edit "修改待办标题"` | 在指定目录分配编号并创建 Markdown 用例 |
| `pnpm cases:check` | 校验用例目录、编号和 Frontmatter |
| `pnpm cases:run <子命令>` | 预览计划、创建批次、登记结果或恢复进度 |
| `pnpm test:unit` | 递归运行 `tests/unit/` 下所有 `*.test.ts` 单元测试 |
| `pnpm test:e2e` | 运行 Playwright 端到端测试 |
| `pnpm reports:midscene <报告.md 或 evidence.json>` | 将步骤记录和截图导出为 HTML 回放 |
| `pnpm reports:playwright` | 将最近一次 Playwright 结果归档到文档站 |
| `pnpm reports:clean [--env ft \| --all] [--dry-run]` | 按环境清理超限报告和关联附件，支持只预览 |
| `pnpm docs:dev [--env ft]` | 启动 VitePress 开发服务器 |
| `pnpm docs:typecheck` | 使用 vue-tsc 检查类型 |
| `pnpm docs:build [--env ft]` | 校验用例、清理当前环境的超限报告并构建静态站点 |
| `pnpm docs:build:dev`、`:ft`、`:pre`、`:prod` | 分别按开发、测试、预发布和正式环境构建文档站 |
| `pnpm docs:preview [--env ft]` | 使用与构建相同的环境预览静态产物 |
| `pnpm lint` | 运行 ESLint，警告也会导致检查失败 |
| `pnpm format` | 自动修复 ESLint 可处理的排版问题 |

## 报告归档

用例由各环境共享。验收工具和 Playwright 按实际执行环境归档报告，文档站只发布选定环境的报告、搜索结果和附件。切换环境后需要重新构建，预览时选择相同环境。

| 内容 | 保存位置 |
| --- | --- |
| 单条用例与截图 | `docs/reports/env/<环境>/<阶段>/...` |
| 批量汇总 | `docs/reports/env/<环境>/batches/` |
| Playwright HTML | `docs/public/playwright-reports/<环境>/<运行编号>/` |
| Midscene 回放 | `docs/public/midscene-reports/<环境>/<标识>.html` |

例如用 `pnpm test:e2e:ft` 执行后，先用 `pnpm reports:playwright` 导出，再用 `pnpm docs:build:ft` 和 `pnpm docs:preview --env ft` 查看。Midscene 可直接读取验收报告的 `steps` 和 `environment`，也支持已有证据 JSON。

### 报告清理

在 [default.json](config/env/default.json) 中设置 `reports.maxReports`，值为正整数。清理时按环境和完整 `caseKey` 分组，按执行时间从新到旧保留最近 N 份报告，不设保留天数。

| 环境 | 每条用例保留份数 |
| --- | ---: |
| development | 5 |
| ft、pre、production | 10 |

```sh
pnpm reports:clean --env ft --dry-run
pnpm reports:clean --env ft
pnpm reports:clean --all --dry-run
pnpm reports:clean --all
```

**本地执行 `docs:build` 及其环境快捷命令会在构建前直接删除工作区中超出数量限制的报告和关联附件。** 建议先用相同环境的 `--dry-run` 查看清单。未指定环境时沿用 `NODE_ENV`，默认 `development`。`docs:dev` 和 `docs:preview` 不清理文件。

已完成批次中的超限明细会在汇总中标为「已清理」，全部明细清理完后移除汇总。未完成的批次、格式异常的记录和仍被其他文档直接引用的报告受保护，实际份数可能超过上限。清理会检查报告对应的截图目录、Midscene 回放和 Playwright 运行目录。仍被引用的共享附件会保留。删除文件不会缩减 Git 历史。

[Clean test reports](.github/workflows/clean-reports.yml) 每周一北京时间 03:00 在 `main` 清理所有已配置环境。在 Actions 手动运行时默认只预览，取消勾选 `dry_run` 才执行删除。有文件删除时，工作流将变更提交到 `main` 并调用 Pages 工作流发布该提交。仓库需允许 Actions 写入 `main`，分支保护规则仍然生效。

## 部署

### GitHub Pages

在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。推送到 `main` 后，[docs.yml](.github/workflows/docs.yml) 自动发布。也可在 **Actions → Deploy test documentation → Run workflow** 手动触发。

```text
push main / workflow_dispatch
  └─ build    pnpm install --frozen-lockfile → lint → docs:typecheck → docs:build:dev
     └─ deploy    .vitepress/dist/ → GitHub Pages
```

工作流执行 `pnpm docs:build:dev`，只发布 `development` 环境的报告。构建时通过 `NODE_CONFIG` 将 `docs.base` 设为 Pages 的实际部署路径，`docs.editPattern` 指向当前仓库的 `main` 分支。本地开发仍使用根路径 `/`。

工作流只构建并发布仓库中的内容，不执行浏览器测试。需要发布新报告时，先在本地导出，检查截图和附件中的敏感信息，再将报告与资源一并提交。

### 自托管

在对应环境的 JSON 文件中设置 `docs`，保留被测站点的 `baseURL`。例如部署到子路径时可使用以下配置。

```json
{
  "docs": {
    "base": "/case-relay/",
    "editPattern": "https://github.com/owner/repo/edit/main/docs/:path"
  }
}
```

将 `owner/repo` 和 `main` 换成实际仓库和分支，保留 `:path` 占位符。将 `editPattern` 设为 `""` 可关闭编辑链接。

```sh
pnpm lint
pnpm docs:typecheck
pnpm docs:build:prod
pnpm docs:preview --env production
```

预览通过后，将 `.vitepress/dist/` 中的文件发布到静态服务器上与 `base` 对应的目录。
