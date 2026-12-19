# AI 自动化测试方案

测试人员根据 Jira 需求和 PRD 编写、审核 Markdown 用例，再通过 Codex 和 Ego Lite 在 Ft 或 Pre 验收。稳定场景进入 Playwright 每日回归。AI 可以辅助起草用例、执行验收和维护脚本，Playwright 每日运行无需调用模型。

两个 Codex Skill 和 [VitePress 用例目录](../cases/index.md)、[报告目录](../reports/index.md) 已就绪。商品导航用例已用 `ego-browser` 在 Ft 试跑通过，并作为首条 Playwright 回归脚本接入。 [Ft 试跑报告](../reports/product/listing/CASE-0001_2026-12-19_135608.md)

## 测试环境

| 环境 | 用途 | 访问地址 |
| --- | --- | --- |
| Ft | 功能测试 | [ft-nuxt.jjshouse.com](https://ft-nuxt.jjshouse.com) |
| Pre | 预发布 | [p.jjshouse.com](https://p.jjshouse.com) |

发起测试时指定 Ft 或 Pre。执行时使用对应环境的网址、测试账号和测试数据，报告记录实际运行的环境。

## 从 Jira 需求到每日回归

| 阶段 | 谁负责 | 交付物 |
| --- | --- | --- |
| 定义需求 | 产品 | Jira 需求单及编号、关联 PRD、业务规则和验收标准 |
| 准备用例 | 测试人员，可由 AI 辅助 | 带 Jira 编号、PRD 引用、步骤和预期结果的 Markdown 用例 |
| 审核用例 | 测试人员，产品确认有歧义的规则 | 已确认的预期结果、测试数据和执行范围 |
| 执行验收 | 测试人员发起，Agent 使用 Ego Lite 执行 | 逐条结果、实际观察及失败或阻塞证据 |
| 纳入回归 | 测试人员或开发维护，CI 执行 | 使用相同用例编号的 Playwright 测试、CI 报告和失败诊断产物 |

## 生成与审核用例

用 Jira 编号关联需求、用例和报告。每条用例保留自己的编号，方便同一条 Jira 需求对应多条用例。用例也记录 PRD 链接和对应章节，以及前置条件、测试数据、操作步骤和可观察的预期结果。AI 结合 Jira 需求单和 PRD 补充场景时，遇到描述不一致或有歧义的规则，记录待确认项并交由产品或测试人员确认。下文使用 `JJSTD-12345` 作为编号示例。

用例按业务功能和子功能分目录，每条用例单独保存为 `docs/cases/<业务功能>/<子功能>/<用例编号>.md`。编号在项目内唯一，例如商品列表用例 [CASE-0001](../cases/product/listing/CASE-0001.md)。按 [Markdown 验收用例格式](test-case-format.md) 编写，或在 Codex 中调用 `$prd-to-test-cases` 生成待审核稿。示例指令如下。

> 使用 `$prd-to-test-cases`，根据我提供的 Jira 需求 `JJSTD-12345` 和 PRD 生成加购验收用例，在 `docs/cases/cart/add-item/` 下按用例编号保存，每条用例一个文件。

文档站首页按创建日期倒序展示用例，并支持分类、标签多选和分页。每项筛选留空时显示全部，同一项的多个选值命中任意一个即可，分类和标签同时选择时需要同时满足两项。也可以从 [标签](../tags/index.md)、[分类](../categories/index.md) 或 [归档](../archive/index.md) 浏览。列表在标签、日期和分类下方展示用例的简要描述，点击「查看用例」进入详情。

收藏用例放在 `docs/cases/wishlist/`。预期结果是同一商品出现在收藏列表中，并在刷新后仍能看到。用例所需的登录态未就绪时，记录为阻塞。

## 在 Ft 或 Pre 执行验收

在 Codex 中调用 `$run-acceptance-cases`。测试人员指定**目标环境**和**用例编号或文件路径**，就能在 Codex 发起一轮测试。示例指令如下。

> 使用 `$run-acceptance-cases`，在 Ft 执行 `CASE-0001`。我确认本次试跑该用例，请生成验收报告。

Skill 先核对用例、目标网址和前置条件，再用 Ego Lite 逐条执行。首次使用时，先从实际要使用的 Codex 会话运行一次只读冒烟测试，确认 Ego Lite 能打开所选环境并读到预期页面标题。`ego-browser skill` 能打印指南只说明命令可用，冒烟测试才能确认当前会话能连接浏览器。 [Ego Lite 与 Codex 配置指南](https://lite.ego.app/document/en/docs/codex)

## 报告与结果判定

每条报告记录 Jira 编号、用例编号、环境、预期、实际结果和证据。加购以购物车中的实际商品为准，收藏以收藏列表中的实际记录为准。失败时附上失败步骤和截图或页面状态。 [Ego Lite 页面操作与结果验证](https://lite.ego.app/document/en/docs/ego-browser)

报告按 `docs/reports/<业务功能>/<子功能>/` 保存，目录与用例对应。例如，`docs/cases/product/listing/CASE-0001.md` 的报告放在 `docs/reports/product/listing/`。Ft 或 Pre 记录在报告的「环境」字段。同一次执行涉及多个用例目录时，每个目录分别生成报告。

用例详情页根据报告章节中的用例编号自动列出关联报告，同一用例可以查看多次执行结果。新增报告后，文档站在下次构建时更新关联。

| 状态 | 判定 |
| --- | --- |
| `PASS` | 已观察到用例要求的结果 |
| `FAIL` | 前置条件已满足，实际结果与已审核的预期不符 |
| `BLOCKED` | 环境、登录态、测试数据或浏览器连接等条件阻止验证 |

## Playwright 每日回归

Playwright 测试保存在 `tests/e2e/<业务功能>/<子功能>/`。首条回归 `CASE-0001` 验证从首页进入婚纱列表并打开商品详情。测试标题使用用例编号，有实际 Jira 需求时也带上 Jira 编号，如 `[JJSTD-12345][CASE-0007] 将已选规格的婚纱加入购物车`。每条测试通过 fixture 准备所需数据，独立运行。例如，收藏测试自行准备已登录账号和收藏前状态，加购测试自行准备空购物车。

本地先安装 Chromium，通过环境变量 `PLAYWRIGHT_HTTP_USERNAME` 和 `PLAYWRIGHT_HTTP_PASSWORD` 提供目标环境的 HTTP Basic 凭据，再运行：

```sh
pnpm exec playwright install chromium
pnpm test:e2e
TEST_ENV=Pre pnpm test:e2e
pnpm exec playwright show-report
```

每轮生成本地 HTML 报告，失败时保留截图。未配置 HTTP 凭据的运行还会为失败保留 trace。使用 HTTP Basic 凭据时关闭 trace，避免将认证头写入产物。 [Playwright Trace Viewer](https://playwright.dev/docs/trace-viewer)

## 首版验收目标

1. 准备「加购」「收藏」「缺货不可加购」三个已审核的 Markdown 用例及 Ft、Pre 对应的测试数据。
2. 让一位测试人员通过统一指令驱动 Ego Lite 执行，并能根据报告复现失败。
3. 将这三个场景纳入 Playwright 回归，验证 CI 能独立运行，并能从报告追溯到原始用例。
