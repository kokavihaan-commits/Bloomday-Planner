import { expect, test, type Page } from '@playwright/test'
import { onboard } from './helpers'

const open = (page: Page) => page.getByRole('link', { name: 'Calendar' }).filter({ visible: true }).click()
const column = (page: Page, date: string) => page.locator(`[data-date="${date}"]`)

test('schedule blocks repeat across the week, and ticking there reaches Home', async ({ page }) => {
  await onboard(page)
  await open(page)
  // Pasted on Tuesday, so Monday is already the past and stays empty.
  await expect(page.locator('[data-entry="School"]')).toHaveCount(4)
  await expect(column(page, '2026-12-26').locator('[data-entry="Football"]')).toBeVisible()
  await column(page, '2026-12-22').getByRole('checkbox', { name: 'Homework done' }).click()
  await page.getByRole('link', { name: 'Home' }).filter({ visible: true }).click()
  await expect(page.getByRole('region', { name: 'Today’s tasks' }).getByRole('checkbox', { name: 'Homework done' })).toBeChecked()
  await expect(page.getByRole('region', { name: 'The day' }).getByRole('checkbox', { name: 'Homework done' })).toBeChecked()
})

test('create by dragging, then move and resize an event', async ({ page }) => {
  await onboard(page)
  await open(page)
  const col = column(page, '2026-12-24')
  const drag = async (x0: number, y0: number, x1: number, y1: number) => {
    await page.mouse.move(x0, y0)
    await page.mouse.down()
    await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 3 })
    await page.mouse.move(x1, y1, { steps: 4 })
    await page.mouse.up()
  }
  const y = async (hour: number) => (await col.boundingBox())!.y + hour * 52
  const box = (await col.boundingBox())!
  const x = box.x + box.width - 5
  await drag(x, await y(14.75) + 2, x, await y(15.75))
  await expect(page.getByLabel('Starts')).toHaveValue('14:45')
  await expect(page.getByLabel('Ends')).toHaveValue('15:45')
  await page.getByLabel('Name', { exact: true }).fill('Market')
  await page.getByRole('button', { name: 'Add event' }).click()
  const ev = page.locator('[data-entry="Market"]')
  const b = (await ev.boundingBox())!
  await drag(b.x + 60, b.y + 25, b.x + 60 + box.width, b.y + 25 - 52 * 3)
  await expect(column(page, '2026-12-25').locator('[data-entry="Market"]')).toContainText('11:45am – 12:45pm')
  const c = (await ev.boundingBox())!
  await drag(c.x + 20, c.y + c.height - 3, c.x + 20, c.y + c.height - 3 + 52)
  await expect(ev).toContainText('11:45am – 1:45pm')
  await page.reload()
  await expect(ev).toContainText('11:45am – 1:45pm')
})

test('moving a schedule block asks which days', async ({ page }) => {
  await onboard(page)
  await open(page)
  const wed = column(page, '2026-12-23').locator('[data-entry="Homework"]')
  await wed.scrollIntoViewIfNeeded()
  const b = (await wed.boundingBox())!
  await page.mouse.move(b.x + 50, b.y + 30)
  await page.mouse.down()
  await page.mouse.move(b.x + 50, b.y + 30 + 52, { steps: 5 })
  await page.mouse.up()
  await page.getByRole('button', { name: 'Every Wednesday' }).click()
  await expect(wed).toContainText('5pm – 6pm')
  await expect(column(page, '2026-12-24').locator('[data-entry="Homework"]')).toContainText('4pm – 5pm')
  await page.getByRole('button', { name: 'Later' }).click()
  await expect(column(page, '2026-12-30').locator('[data-entry="Homework"]')).toContainText('5pm – 6pm')
  await page.getByRole('button', { name: 'Earlier' }).click()
  await page.getByRole('button', { name: 'Earlier' }).click()
  await expect(page.locator('[data-entry="Homework"]')).toHaveCount(0)
})

test('repeating events: change one, delete the rest', async ({ page }) => {
  await onboard(page)
  await open(page)
  await page.getByRole('button', { name: 'Event', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill('Walk')
  await page.getByRole('combobox', { name: 'Repeats' }).selectOption('Every day')
  await page.getByRole('button', { name: 'Add event' }).click()
  const walks = page.locator('[data-entry="Walk"]')
  await expect(walks).toHaveCount(6)
  await column(page, '2026-12-24').getByRole('button', { name: /^Walk/ }).press('Enter')
  await page.getByLabel('Name', { exact: true }).fill('Long walk')
  await page.getByRole('button', { name: 'Save event' }).click()
  await page.getByRole('button', { name: 'Just 24 Dec' }).click()
  await expect(walks).toHaveCount(5)
  await column(page, '2026-12-25').getByRole('button', { name: /^Walk/ }).press('Enter')
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Every one' }).click()
  await expect(walks).toHaveCount(0)
  await expect(page.locator('[data-entry="Long walk"]')).toHaveCount(1)
})

test('plan mode places things in free gaps and counts the hours', async ({ page }) => {
  await onboard(page)
  await open(page)
  await page.getByRole('button', { name: 'Plan', exact: true }).click()
  const tray = page.getByRole('complementary', { name: 'Unscheduled' })
  for (const t of ['Paint', 'Guitar']) {
    await tray.getByLabel('Something to make time for').fill(t)
    await page.keyboard.press('Enter')
  }
  await tray.getByRole('button', { name: 'Longer: Paint' }).click()
  await expect(tray).toContainText('45m')
  await tray.getByRole('button', { name: 'Place Paint' }).click()
  await page.getByLabel('From').fill('16:15')
  await page.getByRole('button', { name: 'Place in the day' }).click()
  await expect(column(page, '2026-12-22').locator('[data-entry="Paint"]')).toContainText('5pm – 5:45pm')
  const grip = (await tray.getByRole('button', { name: /Drag Guitar/ }).boundingBox())!
  const target = (await column(page, '2026-12-24').boundingBox())!
  await page.mouse.move(grip.x + 10, grip.y + 10)
  await page.mouse.down()
  await page.mouse.move(target.x + 40, target.y + 52 * 12, { steps: 8 })
  await page.mouse.up()
  await expect(column(page, '2026-12-24').getByRole('button', { name: /^Guitar.*2:30pm – 3pm/ })).toBeVisible()
  await expect(tray).toContainText('1h 15m')
})

test('quick capture files each part, and destinations can change', async ({ page }) => {
  await onboard(page)
  await page.keyboard.press('Control+k')
  await page.getByRole('textbox', { name: 'What’s on your mind?' }).fill('dentist friday 3pm, groceries $42, renew passport, drank 2 glasses of water, poem idea')
  const parts = page.getByRole('list', { name: 'Where each part will go' }).locator('> li')
  await expect(parts).toHaveCount(5)
  await expect(parts.nth(0).getByLabel('Day')).toHaveValue('2026-12-25')
  await expect(parts.nth(1).getByLabel('Category')).toHaveValue('Groceries')
  await parts.nth(4).getByLabel('Goes to').selectOption('Notes')
  await page.getByRole('button', { name: 'Save 5 things' }).click()
  await expect(page.getByRole('region', { name: 'Drink water' })).toContainText('2 of 8')
  await expect(page.getByRole('region', { name: 'Today’s tasks' })).toContainText('renew passport')
  await open(page)
  await expect(column(page, '2026-12-25').locator('[data-entry="dentist"]')).toContainText('3pm – 4pm')
})
