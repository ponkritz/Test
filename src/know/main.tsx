import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../App.css'
import '../fresh.css'
import './know.css'
import { readKnowWindowSearch } from '../knowWindow'
import { applyTheme, parseThemePreference, readThemePreference, themeStorageKey } from '../theme'
import { KnowTheToolWindow } from './KnowTheToolWindow'

// Know the tool (proof of concept): the separate window's own script (know-the-tool.html), built apart from the app
// (vite.config.ts), so nothing of it is in the app's script. The app's theme (light / dark) is followed, also when it
// is changed in the app while this window is open.
applyTheme(readThemePreference())
window.addEventListener('storage', (event) => { if (event.key === themeStorageKey) applyTheme(parseThemePreference(event.newValue)) })
const allowed = readKnowWindowSearch(window.location.search)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <KnowTheToolWindow allowedPages={allowed?.pages ?? null} allowedSettings={allowed?.settings ?? new Set()} />
  </StrictMode>,
)
