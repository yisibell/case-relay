import { expect, test } from '@playwright/test'

test(
  '[CASE-0001] 从首页进入婚纱列表并打开商品详情',
  {
    annotation: {
      type: '验收用例',
      description: 'docs/cases/product/listing/CASE-0001.md',
    },
  },
  async ({ page, baseURL }) => {
    const origin = new URL('/', baseURL).origin

    await test.step('从首页打开婚纱列表', async () => {
      const response = await page.goto('/', { waitUntil: 'domcontentloaded' })
      if (response?.status() === 401) {
        throw new Error(
          '首页返回 HTTP 401，请检查目标环境的 PLAYWRIGHT_HTTP_USERNAME 和 PLAYWRIGHT_HTTP_PASSWORD。',
        )
      }
      expect(response?.ok(), `首页 HTTP 状态码 ${response?.status()}`).toBe(
        true,
      )
      await expect(page).toHaveURL((url) => url.origin === origin)
      await expect(page).toHaveTitle(/JJ[’']s House/i)

      const bridalLink = page
        .getByRole('link', { name: /^(?:brides|wedding dresses)$/i })
        .first()
      await expect(bridalLink).toBeVisible()
      await bridalLink.click()
      await expect(page).toHaveURL(
        (url) =>
          url.origin === origin &&
          /\/all\/wedding-dresses\/?$/.test(url.pathname),
      )
      await expect(
        page.getByRole('heading', { level: 1, name: /wedding dresses/i }),
      ).toBeVisible()
    })

    await test.step('打开同一环境的商品详情', async () => {
      const product = page
        .getByRole('link')
        .and(page.locator('a[href*="/product/"]:visible'))
        .first()
      await expect(product).toBeVisible()

      const opensNewTab = (await product.getAttribute('target')) === '_blank'
      const [popup] = await Promise.all([
        opensNewTab ? page.waitForEvent('popup') : null,
        product.click(),
      ])
      const details = popup ?? page
      await expect(details).toHaveURL(
        (url) => url.origin === origin && /\/product\/[^/]+/.test(url.pathname),
      )
      await expect(
        details.getByRole('heading', { level: 1 }).first(),
      ).toBeVisible()
    })
  },
)
