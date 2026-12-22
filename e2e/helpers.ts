import { expect, type Page } from '@playwright/test'

export const SAMPLE = `Mon-Fri
6:30am Wake up
8-2:30 School
4 to 5pm Homework
9:30pm Read

Saturday:
10am - 12pm Football
Clean room

Sunday: rest day`

export const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true }).click()
export const heading = (page: Page, name: string | RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

/** Goes through every onboarding step. Tuesday 22 December 2026 unless told otherwise. */
export const onboard = async (page: Page, at = '2026-12-22T09:00:00', habits = ['Drink water', 'Read', 'Go outside']) => {
  await page.clock.install({ time: new Date(at) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Begin' }).click()
  await page.getByLabel('Your name').fill('Mira')
  await page.getByLabel('Your age').fill('17')
  await next(page)
  await page.getByLabel('A goal').fill('Run a 5k')
  await next(page)
  await page.getByLabel('Something you achieved in 2026').fill('Learned to swim')
  await next(page)
  await page.getByLabel('Something to do better in 2027').fill('Sleep earlier')
  await next(page)
  await page.getByLabel('Your whole week').fill(SAMPLE)
  await next(page)
  await heading(page, 'What do you care about?')
  for (const h of habits) await page.getByRole('button', { name: h, exact: true }).click()
  await next(page)
  await heading(page, 'Pick a mood')
  await next(page)
  await page.getByRole('button', { name: 'Open my planner' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })).toBeVisible()
}
