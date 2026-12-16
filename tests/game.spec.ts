import { test, expect } from '@playwright/test'

test('establish and extend a settlement using the offline production build', async ({
  page,
  context,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  context.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4174/')) errors.push(r.url())
  })
  const btn = (name: string) =>
    page.getByRole('button', { name: new RegExp('^' + name + '( |$)') })
  const click = (name: string) => btn(name).click({ timeout: 4000 })
  const x = (a: number) => 640 + (a - 32) * 48,
    y = (b: number) => 400 + (b - 32) * 48
  const at = (a: number, b: number) => page.mouse.click(x(a), y(b))
  const build = async (name: string, a: number, b: number) => {
    await click(name)
    await at(a, b)
  }
  const mark = async (
    name: string,
    a: number,
    b: number,
    c: number,
    d: number,
  ) => {
    await click(name)
    await page.mouse.move(x(a), y(b))
    await page.mouse.down()
    await page.mouse.move(x(c), y(d), { steps: 5 })
    await page.mouse.up()
  }
  const capture = async (name: string) => {
    await page.mouse.move(50, 40)
    await page.waitForTimeout(150)
    await page.screenshot({ path: 'screenshots/' + name + '.png' })
  }
  await page.goto('/')
  await capture('title')
  await context.setOffline(true)
  await click('New game')
  await capture('opening')
  await page.keyboard.press('Space')
  await expect(btn('Pause')).toHaveAttribute('aria-pressed', 'true')
  await at(31, 32)
  await expect(page.locator('.ff-inspect')).toContainText('Ada')
  await build('Stockpile', 32, 33)
  await build('Warehouse', 32, 30)
  await click('Cancel construction')
  await build('Cabin', 30, 31)
  await build('Cabin', 32, 30)
  await build('Sawmill', 34, 31)
  await mark('Harvest', 24, 28, 27, 30)
  await mark('Harvest', 31, 26, 35, 27)
  await mark('Mine', 37, 30, 38, 31)
  await click('Inspect')
  await at(34, 31)
  await click('Double speed')
  await expect(page.locator('.ff-settlers')).toContainText('Building')
  await capture('construction')
  await click('Save')
  await expect(page.locator('.ff-hints')).toContainText('saved')
  await context.setOffline(false)
  await page.reload()
  await click('Continue')
  await context.setOffline(true)
  await click('Double speed')
  await at(34, 31)
  await expect(btn('Queue 20')).toBeVisible()
  await click('Queue 20')
  await expect(page.getByText(/Storage full/)).toBeVisible()
  await build('Stockpile', 30, 33)
  await expect(page.getByText('Settlement established')).toBeVisible()
  await capture('settlement')
  await build('Warehouse', 35, 33)
  await expect(page.locator('.ff-inspect')).toContainText(
    'Expanded resource storage',
  )
  await expect(page.locator('.ff-hints')).toContainText('/320')
  await click('Inspect')
  await page.mouse.move(640, 400)
  await page.mouse.wheel(0, -120)
  await page.waitForTimeout(200)
  await page.mouse.click(640 + 3 * 56, 400 + 56)
  await expect(page.locator('.ff-inspect')).toContainText('Warehouse')
  await click('Inspect')
  await page.mouse.move(640 + 3 * 56, 400 + 56)
  await page.mouse.down({ button: 'middle' })
  await page.mouse.move(640, 400, { steps: 6 })
  await page.mouse.up({ button: 'middle' })
  await at(32, 32)
  await expect(page.locator('.ff-inspect')).toContainText('Warehouse')
  expect(errors).toEqual([])
})
