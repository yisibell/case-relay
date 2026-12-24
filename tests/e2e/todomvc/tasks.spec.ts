import { expect, test, type Page } from '@playwright/test'

const input = (page: Page) => page.getByPlaceholder('What needs to be done?')
const items = (page: Page) => page.getByTestId('todo-item')
const titles = (page: Page) => page.getByTestId('todo-title')
const checkbox = (page: Page, title: string) =>
  items(page).filter({ hasText: title }).getByRole('checkbox')

async function add(page: Page, ...tasks: string[]) {
  for (const task of tasks) {
    await input(page).fill(task)
    await input(page).press('Enter')
  }
}

function scenario(
  path: string,
  title: string,
  jira: string | undefined,
  run: (page: Page) => Promise<void>,
) {
  for (const key of [
    'regression/tasks/' + path,
    ...(jira ? ['jira/' + jira] : []),
  ]) {
    test(
      '[' + key + '] ' + title,
      { annotation: { type: 'caseKey', description: key } },
      async ({ page }) => run(page),
    )
  }
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.goto(baseURL ?? '', { waitUntil: 'domcontentloaded' })
  await expect(input(page)).toBeVisible()
})

scenario('create/CASE-0014', '添加一条待办', undefined, async (page) => {
  await add(page, '阅读文档')
  await expect(titles(page)).toHaveText(['阅读文档'])
  await expect(input(page)).toHaveValue('')
  await expect(page.getByText('1 item left')).toBeVisible()
})

scenario('create/CASE-0015', '连续添加多条待办', undefined, async (page) => {
  await add(page, '收集资料', '撰写草稿')
  await expect(titles(page)).toHaveText(['收集资料', '撰写草稿'])
  await expect(page.getByText('2 items left')).toBeVisible()
})

scenario('create/CASE-0016', '忽略纯空白待办', undefined, async (page) => {
  await add(page, '   ')
  await expect(items(page)).toHaveCount(0)
})

scenario(
  'edit/CASE-0017',
  '修改待办标题',
  'JJSTD-12345/CASE-0001',
  async (page) => {
    await add(page, '写邮件')
    await titles(page).dblclick()
    const edit = items(page).getByRole('textbox')
    await edit.fill('发送周报')
    await edit.press('Enter')
    await expect(titles(page)).toHaveText(['发送周报'])
  },
)

scenario(
  'edit/CASE-0018',
  '按 Escape 取消编辑',
  'JJSTD-12345/CASE-0002',
  async (page) => {
    await add(page, '整理笔记')
    await titles(page).dblclick()
    const edit = items(page).getByRole('textbox')
    await edit.fill('未保存标题')
    await edit.press('Escape')
    await expect(edit).not.toBeVisible()
    await expect(titles(page)).toHaveText(['整理笔记'])
  },
)

scenario('status/CASE-0019', '完成一条待办', undefined, async (page) => {
  await add(page, '检查清单')
  const item = checkbox(page, '检查清单')
  await item.check()
  await expect(item).toBeChecked()
  await expect(page.getByText('0 items left')).toBeVisible()
})

scenario(
  'status/CASE-0020',
  '将完成的待办恢复为未完成',
  undefined,
  async (page) => {
    await add(page, '复核结果')
    const item = checkbox(page, '复核结果')
    await item.check()
    await item.uncheck()
    await expect(item).not.toBeChecked()
    await expect(page.getByText('1 item left')).toBeVisible()
  },
)

scenario(
  'status/CASE-0021',
  '一次标记所有待办为完成',
  undefined,
  async (page) => {
    await add(page, '检查标题', '检查链接')
    await page.getByText('Mark all as complete', { exact: true }).click()
    await expect(checkbox(page, '检查标题')).toBeChecked()
    await expect(checkbox(page, '检查链接')).toBeChecked()
    await expect(page.getByText('0 items left')).toBeVisible()
  },
)

scenario('remove/CASE-0022', '删除指定待办', undefined, async (page) => {
  await add(page, '保留这一条', '删除这一条')
  const item = items(page).filter({ hasText: '删除这一条' })
  await item.hover()
  await item.getByRole('button').click()
  await expect(titles(page)).toHaveText(['保留这一条'])
  await expect(page.getByText('1 item left')).toBeVisible()
})

scenario('remove/CASE-0023', '清除已完成待办', undefined, async (page) => {
  await add(page, '保留未完成', '清除已完成')
  await checkbox(page, '清除已完成').check()
  await page.getByRole('button', { name: 'Clear completed' }).click()
  await expect(titles(page)).toHaveText(['保留未完成'])
})

scenario(
  'filter/CASE-0024',
  '筛选未完成待办',
  'JJSTD-12346/CASE-0001',
  async (page) => {
    await add(page, '未完成项', '已完成项')
    await checkbox(page, '已完成项').check()
    await page.getByRole('link', { name: 'Active' }).click()
    await expect(titles(page)).toHaveText(['未完成项'])
  },
)

scenario(
  'filter/CASE-0025',
  '筛选已完成待办并返回全部',
  'JJSTD-12346/CASE-0002',
  async (page) => {
    await add(page, '待处理', '已处理')
    await checkbox(page, '已处理').check()
    await page.getByRole('link', { name: 'Completed' }).click()
    await expect(titles(page)).toHaveText(['已处理'])
    await page.getByRole('link', { name: 'All' }).click()
    await expect(titles(page)).toHaveText(['待处理', '已处理'])
  },
)

scenario(
  'persistence/CASE-0026',
  '刷新后保留待办及完成状态',
  undefined,
  async (page) => {
    await add(page, '待跟进', '已归档')
    await checkbox(page, '已归档').check()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(titles(page)).toHaveText(['待跟进', '已归档'])
    await expect(checkbox(page, '待跟进')).not.toBeChecked()
    await expect(checkbox(page, '已归档')).toBeChecked()
  },
)

scenario(
  'workflow/CASE-0028',
  '待办从新增到清空的完整流程',
  undefined,
  async (page) => {
    await expect(items(page)).toHaveCount(0)
    await add(page, '整理会议纪要', '准备发布清单')
    await expect(titles(page)).toHaveText(['整理会议纪要', '准备发布清单'])
    await expect(input(page)).toHaveValue('')
    await expect(page.getByText('2 items left')).toBeVisible()
    await titles(page).first().dblclick()
    const edit = items(page).first().getByRole('textbox')
    await edit.fill('发送会议纪要')
    await edit.press('Enter')
    await expect(titles(page)).toHaveText(['发送会议纪要', '准备发布清单'])
    await checkbox(page, '发送会议纪要').check()
    await expect(page.getByText('1 item left')).toBeVisible()
    await page.getByRole('link', { name: 'Active' }).click()
    await expect(titles(page)).toHaveText(['准备发布清单'])
    await page.getByRole('link', { name: 'Completed' }).click()
    await expect(titles(page)).toHaveText(['发送会议纪要'])
    await page.getByRole('link', { name: 'All' }).click()
    await page.reload()
    await expect(titles(page)).toHaveText(['发送会议纪要', '准备发布清单'])
    await expect(checkbox(page, '发送会议纪要')).toBeChecked()
    await expect(checkbox(page, '准备发布清单')).not.toBeChecked()
    await expect(page.getByText('1 item left')).toBeVisible()
    const clear = page.getByRole('button', { name: 'Clear completed' })
    await clear.click()
    await expect(clear).toBeHidden()
    await expect(titles(page)).toHaveText(['准备发布清单'])
    await items(page).hover()
    await items(page).getByRole('button').click()
    await expect(items(page)).toHaveCount(0)
    await expect(input(page)).toBeVisible()
  },
)

scenario('create/CASE-0029', '去除标题首尾空格', undefined, async (page) => {
  await add(page, '  提交计划  ')
  await expect(titles(page)).toHaveJSProperty('textContent', '提交计划')
})
scenario(
  'remove/CASE-0030',
  '删除最后一条待办后继续添加',
  undefined,
  async (page) => {
    await add(page, '旧任务')
    await items(page).hover()
    await items(page).getByRole('button').click()
    await expect(items(page)).toHaveCount(0)
    await add(page, '新任务')
    await expect(titles(page)).toHaveText(['新任务'])
    await expect(page.getByText('1 item left')).toBeVisible()
  },
)

scenario(
  'remove/CASE-0031',
  '在已完成视图清除待办后刷新并返回全部',
  undefined,
  async (page) => {
    const clear = page.getByRole('button', { name: 'Clear completed' })
    const remaining = page.getByText('1 item left')

    await test.step('新增两条待办并完成第一条', async () => {
      await expect(items(page)).toHaveCount(0)
      await add(page, '整理记录', '发送报告')
      await checkbox(page, '整理记录').check()
      await expect(titles(page)).toHaveText(['整理记录', '发送报告'])
      await expect(checkbox(page, '整理记录')).toBeChecked()
      await expect(checkbox(page, '发送报告')).not.toBeChecked()
      await expect(remaining).toBeVisible()
    })

    await test.step('筛选已完成待办', async (step) => {
      await page.getByRole('link', { name: 'Completed' }).click()
      await expect(titles(page)).toHaveText(['整理记录'])
      await expect(clear).toBeVisible()
      await step.attach('清除前的已完成列表', {
        body: await page.screenshot(),
        contentType: 'image/png',
      })
    })

    await test.step('清除已完成项并刷新页面', async () => {
      await clear.click()
      await expect(items(page)).toHaveCount(0)
      await page.reload()
      await expect(page).toHaveURL(/#\/completed$/)
      await expect(remaining).toBeVisible()
      await expect(items(page)).toHaveCount(0)
      await expect(clear).toBeHidden()
    })

    await test.step('返回全部列表核对保留项', async (step) => {
      await page.getByRole('link', { name: 'All' }).click()
      await expect(titles(page)).toHaveText(['发送报告'])
      await expect(checkbox(page, '发送报告')).not.toBeChecked()
      await expect(remaining).toBeVisible()
      await step.attach('刷新后的全部列表', {
        body: await page.screenshot(),
        contentType: 'image/png',
      })
    })
  },
)
