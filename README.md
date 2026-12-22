# CaseRelay

**用 Git 管理测试用例，用浏览器执行验收与回归，用静态站点发布证据。**

CaseRelay 是一个基于 TypeScript 的端到端测试模板。团队可以在同一个仓库中评审 Markdown 用例、维护 Playwright 脚本，并通过 `caseKey` 从执行报告追溯到原始用例。仓库内置 TodoMVC 示例，文档站基于 VitePress 和 Vue 3 构建，部署时无需后端服务。

[开发](#开发) · [脚本](#脚本) · [部署](#部署) · [MIT License](LICENSE)

## 特性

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
pnpm site:check
pnpm docs:dev
```

按终端输出的地址访问文档站。仅开发文档和主题时，无需安装测试浏览器。

### 代码结构

```text
.agents/skills/       # PRD 转用例、浏览器验收
.vitepress/           # 站点配置、数据加载与 Vue 主题
config/env/           # 站点、默认环境与入口 URL
docs/
├── cases/            # Jira 需求验收与稳定回归用例
├── guide/            # 编写规范与执行指南
├── reports/          # Markdown 报告、截图与批次汇总
└── public/           # Midscene 和 Playwright 等静态资源
scripts/              # 校验、批次管理与报告导出
tests/e2e/            # Playwright 测试脚本
```

### 配置测试目标

编辑 [config/env/test-sites.json](config/env/test-sites.json)，用 `site` 标识被测站点，在 `environments` 中维护各环境的入口，`defaultEnv` 指向其中一个环境名。

```json
{
  "site": "todomvc",
  "defaultEnv": "demo",
  "environments": {
    "demo": "https://demo.playwright.dev/todomvc/#/"
  }
}
```

修改后运行 `pnpm site:check` 核对实际访问地址。切换到自己的应用时，还需同步调整 [Markdown 用例](docs/cases/) 和 [Playwright 脚本](tests/e2e/) 中的业务步骤、定位器与断言。

### 运行测试

**Playwright 回归**。首次执行前安装 Chromium。默认运行两个阶段的脚本，在下一轮开始前导出本轮报告，避免临时结果被覆盖。

```sh
pnpm exec playwright install chromium
pnpm test:e2e
pnpm reports:playwright
```

可用 `TEST_ENV` 临时覆盖默认环境，用 `TEST_STAGE` 将 Playwright 执行范围限定为 `jira` 或 `regression`。例如在 PowerShell 中仅执行稳定回归。

```powershell
$env:TEST_STAGE = 'regression'
pnpm test:e2e
pnpm reports:playwright
Remove-Item Env:TEST_STAGE
```

**Agent 验收**。在仓库中运行以下命令可预览匹配的用例与批次。实际验收需要支持 Skill 的 Agent 通过 `ego-browser` 连接 Ego Lite，在对话中输入 `$run-case CASE-0028` 即可执行示例。详见 [Skill 使用说明](docs/guide/skills.md)。

```sh
pnpm run-case plan --stage regression
```

## 脚本

| 命令 | 用途 |
| --- | --- |
| `pnpm site:check` | 校验站点配置，输出当前环境与入口地址 |
| `pnpm cases:new regression/tasks/edit "修改待办标题"` | 在指定目录分配编号并创建 Markdown 用例 |
| `pnpm cases:check` | 校验用例目录、文件名与编号 |
| `pnpm run-case <子命令>` | 预览计划、创建批次、登记结果或恢复进度 |
| `pnpm test:run-case` | 运行批次管理工具的单元测试 |
| `pnpm test:e2e` | 运行 Playwright 端到端测试 |
| `pnpm reports:midscene <evidence.json>` | 将步骤记录和截图导出为 HTML 回放 |
| `pnpm reports:playwright` | 将最近一次 Playwright 结果归档到文档站 |
| `pnpm docs:dev` | 启动 VitePress 开发服务器 |
| `pnpm docs:typecheck` | 使用 vue-tsc 检查类型 |
| `pnpm docs:build` | 先校验用例，再构建静态站点 |
| `pnpm docs:preview` | 本地预览最近一次构建产物 |
| `pnpm lint` | 运行 ESLint，警告也会导致检查失败 |
| `pnpm format` | 自动修复 ESLint 可处理的排版问题 |

## 部署

### GitHub Pages

在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。推送到 `main` 后，[docs.yml](.github/workflows/docs.yml) 自动发布。也可在 **Actions → Deploy test documentation → Run workflow** 手动触发。

```text
push main / workflow_dispatch
  └─ build    pnpm install --frozen-lockfile → lint → docs:typecheck → docs:build
     └─ deploy    .vitepress/dist/ → GitHub Pages
```

工作流自动设置站点路径和「编辑此页」链接。它只构建并发布仓库中的内容，不执行浏览器测试。需要发布新报告时，先在本地导出，检查截图和附件中的敏感信息，再将报告与资源一并提交。

### 自托管

```sh
pnpm lint
pnpm docs:typecheck
pnpm docs:build
pnpm docs:preview
```

预览通过后，将 `.vitepress/dist/` 中的文件发布到静态服务器。以下变量在构建时生效。

| 变量 | 用途 | 示例 |
| --- | --- | --- |
| `DOCS_BASE` | 文档站部署路径，默认 `/` | `/case-relay/` |
| `DOCS_EDIT_PATTERN` | 源文件编辑地址，保留 `:path` 占位符 | `https://github.com/owner/repo/edit/main/docs/:path` |
