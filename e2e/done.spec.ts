import { expect, test } from '@playwright/test'
import { onboard } from './helpers'

test('the whole promise: paste, see it in three places, tick once, wake up tomorrow', async ({ page }) => {
  await onboard(page, '2026-12-26T09:00:00') // a Saturday
  const list = page.getByRole('region', { name: 'Today’s tasks' })
  const line = page.getByRole('region', { name: 'The day' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(list.getByRole('listitem').nth(0)).toContainText('10am – 12pm')
  await expect(list.getByRole('listitem').nth(1)).toContainText('Anytime')
  await list.getByRole('checkbox', { name: 'Football done' }).click()
  await expect(line.getByRole('checkbox', { name: 'Football done' })).toBeChecked()
  await page.getByRole('link', { name: 'Calendar' }).click()
  await expect(page.locator('[data-date="2026-12-26"]').getByRole('checkbox', { name: 'Football done' })).toBeChecked()
  await page.clock.setFixedTime(new Date('2026-12-27T09:00:00'))
  await page.reload()
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText('rest day')
  await expect(list).not.toContainText('Clean room')
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByLabel('Your age')).toHaveValue('17')
  await expect(page.getByRole('heading', { name: 'Sync between devices' })).toHaveCount(0) // no keys, no sync card
})
