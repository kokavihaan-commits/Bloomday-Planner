import { describe, expect, it } from 'vitest'
import { THEME_LIST, contrast, mix, overlayAlpha, themeVars } from '../../src/lib/themes'

describe('themes meet WCAG AA', () => {
  for (const t of THEME_LIST) {
    it(t.name, () => {
      for (const custom of [null, '#ffff00', '#000000', '#ffffff', '#7a7aff']) {
        const v = themeVars(t.id, custom)
        for (const bg of ['--bg', '--card', '--inset']) {
          for (const fg of ['--text', '--muted', '--accent-ink']) {
            expect(contrast(v[fg]!, v[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
          }
        }
        expect(contrast(v['--on-accent']!, v['--accent']!)).toBeGreaterThanOrEqual(4.5)
        for (const k of Object.keys(t.tints)) {
          expect(contrast(v['--text']!, v[`--t-${k}`]!), k).toBeGreaterThanOrEqual(4.5)
          expect(contrast(v['--text']!, v[`--t-${k}-deep`]!), `${k} deep`).toBeGreaterThanOrEqual(4.5)
        }
      }
      const worst = mix(t.dark ? '#ffffff' : '#000000', t.bg, overlayAlpha(t))
      expect(contrast(t.muted, worst)).toBeGreaterThanOrEqual(4.5)
    })
  }
})
