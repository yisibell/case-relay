# CaseRelay

CaseRelay 是通用的用例与回归测试项目。使用 Ego Lite 执行 Markdown 验收用例，用 Playwright 运行自动化回归，并通过 VitePress 发布用例、报告和测试流程。

- [站点和环境配置](docs/guide/site-config.md)
- [项目介绍](docs/guide/project-overview.md)
- [技术实施方案](docs/guide/test-plan.md)
- [Skill 使用说明](docs/guide/skills.md)
- [用例目录](docs/cases/index.md)
- [标签](docs/tags/index.md) · [分类](docs/categories/index.md) · [归档](docs/archive/index.md)
- [报告目录](docs/reports/index.md)
- [Markdown 用例格式](docs/guide/test-case-format.md)

[需求验收](docs/cases/jira/index.md) 按 Jira 编号组织，[稳定回归](docs/cases/regression/index.md) 按业务功能和子功能组织。测试阶段由目录 `jira` 或 `regression` 确定。报告保存在 `docs/reports/` 下的同名相对目录。用能访问仓库的 AI Agent 加载 `prd-to-test-cases` 生成或补全用例，加载 `run-case` 按用例路径执行。执行验收时，Agent 还需要能通过 `ego-browser` 连接 Ego Lite。

Playwright 回归使用 `pnpm test:e2e`，两个测试阶段共用 [config/env/test-sites.json](config/env/test-sites.json)，默认指向 TodoMVC demo。修改站点、默认环境和地址后，用 `pnpm site:check` 核对目标。可用 `TEST_ENV` 临时切换环境。通过 `TEST_STAGE=jira` 或 `TEST_STAGE=regression` 可单独运行一个阶段。安装浏览器与运行命令见 [Playwright 每日回归](docs/guide/test-plan.md#playwright-每日回归)。

测试结束后可运行 `pnpm reports:playwright`，将完整报告导出到文档站的 [Playwright 回归报告](docs/reports/playwright/index.md)。

## 文档站预览与部署

```sh
pnpm install
pnpm docs:dev
pnpm docs:typecheck
pnpm docs:build
pnpm docs:preview
```

VitePress 直接使用这里的 Markdown。新增用例或报告后，下一次构建会自动更新目录、侧栏和搜索索引。静态产物位于 `.vitepress/dist/`，可部署到团队的静态站点托管。部署在域名子路径时，构建前设置 `DOCS_BASE=/子路径/`。 [VitePress 部署指南](https://vitepress.dev/guide/deploy)

使用 GitHub Pages 时，在仓库的 **Settings → Pages** 将发布源选为 **GitHub Actions**。每次推送到 `main` 分支都会自动触发部署，也可以在 **Actions** 页面手动运行 **Deploy test documentation**。工作流会读取 Pages 的子路径配置并发布构建产物。选择与用例和报告的团队可见范围相符的托管位置。

GitHub Pages 构建会根据部署仓库和分支生成「编辑此页」链接。本地或其他部署环境可通过 `DOCS_EDIT_PATTERN` 指定编辑地址模板，例如 `https://github.com/组织/仓库/edit/main/docs/:path`。VitePress 会把 `:path` 替换成页面对应的 Markdown 路径。

## 代码检查与格式化

- `pnpm lint` 检查 TypeScript、Vue、SCSS 和项目配置文件的代码与格式。
- `pnpm format` 用 `eslint-plugin-format` 修复格式。

主题组件使用 `<style scoped lang="scss">` 编写局部样式。`.vitepress/theme/components/` 下的组件可直接在 Vue 模板和 Markdown 页面里使用。使用 `ElSelect` 等 Element Plus 组件时会按需导入对应的 Sass 样式。常用 Vue API（`ref`、`computed`、`onMounted`、`onUnmounted`）和 VitePress 的 `useData`、`withBase` 也支持自动导入。类型声明由插件生成在 `.vitepress/types/`。

文档站发布工作流会在构建前运行 `pnpm lint` 和类型检查。
