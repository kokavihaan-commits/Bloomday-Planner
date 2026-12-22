import { expect, test } from '@playwright/test'
import { onboard } from './helpers'

const ALL = ['Drink water', 'Read', 'Meditate', 'Sleep on time', 'No-spend day']

test('mood and sleep are saved, and every widget has a keyboard route', async ({ page }) => {
  await onboard(page, '2026-12-22T09:00:00', ALL)
  await page.getByRole('button', { name: 'Good', exact: true }).click()
  const sleep = page.getByRole('region', { name: 'Sleep' })
  await sleep.getByRole('slider').press('ArrowLeft')
  await expect(sleep).toContainText('7h 45m')
  await sleep.getByRole('button', { name: '15 minutes less' }).click()
  await expect(sleep.getByRole('slider')).toHaveAttribute('aria-valuetext', '7h 30m')
  await page.reload()
  await expect(sleep).toContainText('7h 30m')
  await expect(page.getByRole('button', { name: 'Good', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('the moon can be dragged in 15-minute steps', async ({ page }) => {
  await onboard(page, '2026-12-22T09:00:00', ALL)
  const moon = page.getByRole('slider', { name: 'Hours slept' })
  await moon.scrollIntoViewIfNeeded()
  const b = (await moon.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x - 60, b.y - 20, { steps: 6 })
  await page.mouse.up()
  await expect(moon).toHaveAttribute('aria-valuetext', /^[56]h( (15|30|45)m)?$/)
})

test('breathing minutes count toward meditation', async ({ page }) => {
  await onboard(page, '2026-12-22T09:00:00', ALL)
  const card = page.getByRole('region', { name: 'Breathe' })
  await card.getByRole('button', { name: '3 min' }).click()
  await card.getByRole('button', { name: 'Begin' }).click()
  await expect(card).toContainText('Breathe in')
  await page.clock.fastForward(125_000)
  await card.getByRole('button', { name: 'Finish early' }).click()
  await expect(page.getByRole('region', { name: 'Habits' })).toContainText('2 / 10 min')
})

test('trophies unlock and locked ones show progress', async ({ page }) => {
  await onboard(page, '2026-12-22T09:00:00', ALL)
  await page.getByRole('button', { name: /Mark done: Sleep on time/ }).click()
  await page.getByRole('link', { name: 'Trophies' }).click()
  await page.clock.runFor(1000)
  await expect(page.getByRole('listitem').filter({ hasText: 'First bloom' })).toContainText('22 Dec 2026')
  await expect(page.getByRole('listitem').filter({ hasText: 'Flower bed' })).toContainText('1 / 50')
})

test('only the chosen habits bring their widgets', async ({ page }) => {
  await onboard(page, '2026-12-22T09:00:00', ['Read'])
  await expect(page.getByRole('region', { name: 'Library' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Drink water' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Sleep' })).toHaveCount(0)
})
