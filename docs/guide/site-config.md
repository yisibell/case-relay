# 站点和环境

两个测试阶段共用 `config/env/`。项目通过 `config` 包加载公共配置，再合并选定环境的同名 JSON 文件。每次只选择一个环境，未指定时由 `config` 默认加载 `development.json`。

## 配置文件

| 文件 | 用途 |
| --- | --- |
| `default.json` | 公共站点名 `site`、文档站 `docs` |
| `development.json` | 开发环境 |
| `ft.json` | 测试环境 |
| `pre.json` | 预发布环境 |
| `production.json` | 正式环境 |

新增环境时，在 `config/env/` 中创建同名 JSON 文件并填写 `baseURL`。例如创建 `qa-blue.json` 后运行 `pnpm test:e2e --env qa-blue --list`。`default.json`、`local.json`、`local-*.json` 和 `custom-environment-variables.json` 是保留配置，不能用作环境名。

### 站点接入

例如要接入商城测试环境，先填写 `config/env/ft.json`。将示例地址替换为真实入口。

```json
{
  "baseURL": "https://test.example.com/"
}
```

再修改 `config/env/default.json`。保留已有的文档站设置。

```json
{
  "site": "商城",
  "docs": {
    "base": "/",
    "editPattern": ""
  }
}
```

`baseURL` 需要完整的 HTTP(S) 地址，可带子路径和哈希路由。未使用的环境可留空，选中空地址或不存在的环境时会停止执行。正式环境须确认目标和操作授权后再执行。

### 加载顺序

- 测试命令通过 `minimist` 解析 `--env`，再用 `execa` 为子进程设置 `NODE_ENV`。`config` 从 `config/env/` 加载对应配置。未传参时沿用终端的 `NODE_ENV`，未设置时使用 `development`。四个环境的 `baseURL` 均预设为 [TodoMVC](https://demo.playwright.dev/todomvc/#/)，环境名称不同，实际访问的是同一个站点。文档构建独立运行，不启动测试。
- 配置从低到高依次为 `default.json`、环境文件、`local.json`、`local-<环境名>.json`。本地配置已加入 Git 忽略列表。只想覆盖个人开发地址时，将 `baseURL` 写入 `local-development.json`，避免覆盖其他环境。
- 文档站配置集中在 `docs` 字段下，独立于测试入口 `baseURL`。构建文档不会执行测试。
- 请勿将密码、令牌或敏感参数写入地址。HTTP Basic 认证使用 `PLAYWRIGHT_HTTP_USERNAME` 和 `PLAYWRIGHT_HTTP_PASSWORD` 环境变量。

## 文档配置

在 `config/env/default.json` 的 `docs` 中设置公共标题、描述、部署路径和编辑链接。环境文件只需覆盖有差异的字段。`docs.base` 为部署路径，`docs.editPattern` 为编辑地址模板，保留 `:path` 占位符，留空可隐藏「编辑此页」。

```sh
pnpm docs:dev --env ft
pnpm docs:build:dev
pnpm docs:build:ft
pnpm docs:build:pre
pnpm docs:build:prod
pnpm docs:preview --env production
```

`docs:dev`、`docs:build` 和 `docs:preview` 均优先使用 `--env`，其次读取 `NODE_ENV`，两者均未设置时使用 `development`。脚本通过 `NODE_CONFIG_ENV` 选择配置，保留 VitePress 自身的运行模式。预览只提供已构建的文件，请传入与构建时相同的环境。

GitHub Pages 执行 `pnpm docs:build:dev`，加载 `development.json`，只发布开发环境的报告。工作流在构建步骤通过 `NODE_CONFIG` 覆盖 `docs.base` 和 `docs.editPattern`。部署路径由 Pages 提供，编辑链接指向当前仓库的 `main` 分支。本地运行 `pnpm docs:dev` 仍使用根路径 `/`。

## 报告保留

在 `config/env/default.json` 中设置 `reports.maxReports`，值为正整数。`ft`、`pre` 和 `production` 继承默认值 10，`development.json` 单独设为 5。

```json
{
  "reports": {
    "maxReports": 10
  }
}
```

每个环境按完整用例路径独立统计。FT 中同一条用例一天执行 12 次，清理后保留最新 10 份。只有 3 份时，无论多久都保留。已完成批次按明细清理，汇总保留原始统计，移除的链接标为「已清理」。未完成批次、格式异常的记录和其他文档直接引用的报告受保护，实际份数可能超过上限。

先运行 `pnpm reports:clean --env ft --dry-run` 查看清单，确认后去掉 `--dry-run` 执行。将 `--env ft` 换成 `--all` 可处理全部环境。工作流每周一北京时间 03:00 执行全环境清理。

::: warning 构建会清理工作区
`pnpm docs:build:ft` 在校验用例后、生成静态站点前，会直接删除 FT 环境中超出数量限制的报告和不再引用的关联附件。其他构建命令只清理各自的目标环境。开发服务与静态预览不执行清理。
:::

## 核对目标

`pnpm test:e2e` 启动时自动校验并打印站点、环境和入口地址。只想确认目标时，追加 `--list` 即可列出测试，无需启动浏览器。`pnpm cases:run plan` 在 JSON 输出的 `target` 中提供相同信息。`pnpm cases:new` 也会在创建用例前校验环境。

## 切换环境

先填写目标环境的 `baseURL`。以下示例适用于 PowerShell、macOS 和 Linux。`--env ft` 和 `--env=ft` 等效，参数仅对本次命令生效。

```sh
pnpm cases:new regression/tasks/edit "修改待办标题" --env ft
pnpm cases:run plan --stage regression --env ft
pnpm test:e2e:pre
```

Playwright 快捷命令 `pnpm test:e2e:pre` 等同于 `pnpm test:e2e --env pre`。后缀 `dev`、`ft`、`pre`、`prod` 分别对应开发、测试、预发布和正式环境。可追加 Playwright 参数，例如 `pnpm test:e2e:ft --list` 只列出测试。

`pnpm test:regression --env ft` 只运行测试环境的稳定回归，并自动导出本轮报告。使用 `pnpm test:e2e` 时，`TEST_STAGE` 单独控制 Playwright 测试阶段，可选 `jira` 或 `regression`，省略时执行两个阶段。批次创建后，`resume` 和 `record` 自动使用原任务环境，不允许改用其他环境。

## 目录结构

各环境共用 `docs/cases/`。执行时自动创建 `docs/reports/env/<环境>/`，按 `jira/`、`regression/` 和 `batches/` 保存用例报告和批量汇总。Playwright 与 Midscene 的原始附件分别存放在 `docs/public/playwright-reports/<环境>/` 和 `docs/public/midscene-reports/<环境>/`。

例如，执行 FT 回归后，使用 `pnpm docs:dev --env ft` 查看报告。构建时只发布所选环境的报告和附件。预览读取最近一次构建产物，切换环境时先执行对应构建命令，例如 `pnpm docs:build:pre` 后再运行 `pnpm docs:preview --env pre`。

- `pnpm cases:new` 默认创建适用于所有环境的用例。显式传入 `--env ft` 才会写入 `environments: [ft]`，仅限制 `run-case`，不影响 Playwright。
- 使用验收 Skill 时可以显式指定环境，例如 `run-case jira/JJSTD-12345/CASE-0001 pre`。执行前核对用例适用范围。
- Playwright 从配置获取入口。切换站点后，需要将 `tests/e2e/todomvc/` 下的示例脚本和对应 Markdown 替换为目标站点的操作、定位器和断言。Playwright 按测试阶段和脚本筛选，执行时不会读取 Markdown 中的环境限制。
- `pnpm reports:playwright` 从运行结果中获取当时的站点和环境。切换环境前后都可导出，下一次运行会覆盖临时结果，建议每轮结束后立即导出。
