import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/inter/index.css'
import './index.css'
import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startLiveData } from './data/hooks'
import { ensureBasics } from './data/repo'
import { startSync } from './data/sync'
import { startClock } from './state/clock'

const root = createRoot(document.getElementById('root')!)
startClock()
ensureBasics()
  .then(() => { void startSync().catch(console.error) })
  .then(startLiveData)
  .then(() => root.render(<StrictMode><MotionConfig reducedMotion="user"><App /></MotionConfig></StrictMode>))
  .catch((e: unknown) => {
    console.error(e)
    root.render(
      <p style={{ maxWidth: 420, margin: '20vh auto', padding: 20 }}>
        The planner could not open its storage on this device. Private windows and very full disks can cause this. Close other tabs of the planner and reload.
      </p>,
    )
  })
