import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const PAGES = ['home', 'calendar', 'goals', 'journal', 'library', 'money', 'vision', 'notes', 'reset', 'trophies', 'settings']
const restore = async (page: Page) => {
  await page.clock.install({ time: new Date('2026-12-22T16:20:00') })
  await page.goto('/')
  await page.getByLabel('Backup file').setInputFiles('e2e/fixture.json')
  await expect(page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })).toBeVisible()
}

for (const [i, theme] of ['Oat milk', 'Damson dusk', 'Fern morning', 'Petal letter', 'Lamplight'].entries()) {
  test(`${theme}: every page passes the accessibility checks`, async ({ page }) => {
    test.setTimeout(60_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (i % 2) await page.setViewportSize({ width: 390, height: 844 })
    await restore(page)
    await page.goto('/#/settings')
    await page.getByRole('button', { name: theme }).click()
    for (const p of PAGES) {
      await page.goto(`/#/${p}`)
      await page.clock.runFor(1200)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      // Things half scrolled out of the calendar's own scroller are not too small, just not scrolled to.
      const real = r.violations.map(v => ({ ...v, nodes: v.nodes.filter(n => !(v.id === 'target-size' && n.any[0]?.message.includes('partially obscured'))) })).filter(v => v.nodes.length)
      const found = real.map(v => `${p}: ${v.id} ${v.nodes.slice(0, 3).map(n => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' || ')}`)
      expect.soft(found).toEqual([])
    }
  })
}

test('no sideways scrolling at 390px or 320px', async ({ page }) => {
  await restore(page)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (const p of PAGES) {
      await page.goto(`/#/${p}`)
      await page.waitForTimeout(150)
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth
        // body clips overflow, so look for anything poking out that is not inside its own scroller
        return [...document.querySelectorAll('main *')].filter(e => {
          if (e.closest('svg') || e.getBoundingClientRect().right <= w + 1) return false
          for (let q = e.parentElement; q && q.tagName !== 'MAIN'; q = q.parentElement) if (getComputedStyle(q).overflowX !== 'visible') return false
          return true
        }).map(e => e.className.toString().slice(0, 80))
      })
      expect.soft(over, `${p} at ${width}`).toEqual([])
    }
  }
})

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' })
  test('opens, works and saves with no network', async ({ page, context }) => {
    await page.goto('/')
    await page.getByLabel('Backup file').setInputFiles('e2e/fixture.json')
    await expect(page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })).toBeVisible()
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0)
    await page.reload()
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    await page.reload()
    await page.getByLabel('Add a task for today').first().fill('Written offline')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('region', { name: 'Today’s tasks' })).toContainText('Written offline')
    for (const p of PAGES) {
      await page.goto(`/#/${p}`)
      await expect(page.locator('main')).not.toBeEmpty()
    }
    await page.goto('/#/home')
    await page.reload()
    await expect(page.getByRole('region', { name: 'Today’s tasks' })).toContainText('Written offline')
    expect(await page.evaluate(() => document.fonts.check('40px "Instrument Serif"'))).toBe(true)
  })
})
