import { useEffect } from 'react'
import { useImage, useSettings } from '../data/hooks'
import { overlayAlpha, THEMES, themeVars } from '../lib/themes'

/** Applies the theme to <html> and paints the optional photo behind everything. */
export const ThemeLayer = () => {
  const { theme, accent, photoId } = useSettings()
  const photo = useImage(photoId)
  useEffect(() => {
    const root = document.documentElement
    for (const [k, v] of Object.entries(themeVars(theme, accent))) root.style.setProperty(k, v)
    root.style.colorScheme = THEMES[theme].dark ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMES[theme].bg)
  }, [theme, accent])
  if (!photo) return null
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      <img src={photo} alt="" className="size-full object-cover" />
      <div className="absolute inset-0 bg-bg" style={{ opacity: overlayAlpha(THEMES[theme]) }} />
    </div>
  )
}
