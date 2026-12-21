# 站点和环境

打开仓库根目录的 `config/env/test-sites.json`。两个测试阶段共用这份配置。接入自己的站点时，修改站点名、默认环境和地址即可。

```json
{
  "site": "商城",
  "defaultEnv": "test",
  "environments": {
    "test": "https://test.example.com/",
    "pre": "https://pre.example.com/"
  }
}
```

| 字段 | 用法 |
| --- | --- |
| `site` | 报告中显示的站点名称，例如 `商城` 或 `todomvc` |
| `defaultEnv` | 平时使用的环境名，须与下方的键完全一致 |
| `environments` | 每个环境一行，值是完整的 HTTP(S) 入口地址，可含子路径和哈希路由 |

只有一个环境时，保留一行地址即可。示例域名请换成实际地址。站点和环境名称支持中英文、数字、空格、点、短横线和下划线，以字母或数字开头。请勿将密码、令牌或敏感参数写入地址。HTTP Basic 认证可使用 `PLAYWRIGHT_HTTP_USERNAME` 和 `PLAYWRIGHT_HTTP_PASSWORD` 环境变量。

## 确认当前目标

```sh
pnpm site:check
```

命令会校验配置并打印当前站点、环境和入口，不访问网络。若环境名拼写错误，会列出可选值。正常运行 `pnpm test:e2e` 会使用相同目标。

## 临时切换环境

以下命令沿用上面的商城示例。PowerShell 中设置的变量会一直保留到删除变量或关闭当前终端。

```powershell
$env:TEST_ENV = 'pre'
pnpm site:check
pnpm test:e2e
Remove-Item Env:TEST_ENV
```

macOS 和 Linux 可只为一条命令指定环境。

```sh
TEST_ENV=pre pnpm test:e2e
```

`TEST_ENV` 选择环境，`TEST_STAGE` 选择测试阶段。两者可以组合使用，例如 `TEST_ENV=pre TEST_STAGE=regression pnpm test:e2e`。省略测试阶段时执行两个阶段。

## 用例和报告

- `pnpm cases:new` 将当前环境填到新用例的「适用环境」。已有 Markdown 保留原先的适用范围，迁移时按业务规则更新。
- 使用验收 Skill 时可以显式指定环境，例如 `run-case jira/JJSTD-12345/CASE-0001 pre`。执行前核对用例适用范围。
- Playwright 从配置获取入口。切换站点后，需要将 `tests/e2e/todomvc/` 下的示例脚本和对应 Markdown 替换为目标站点的操作、定位器和断言。Playwright 按测试阶段和脚本筛选，执行时不会读取 Markdown 中的环境限制。
- `pnpm reports:playwright` 从运行结果中获取当时的站点和环境。切换环境前后都可导出，下一次运行会覆盖临时结果，建议每轮结束后立即导出。
