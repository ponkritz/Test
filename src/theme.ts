// Theme preference: 'system' follows prefers-color-scheme; 'light' / 'dark' pin it. Stored per browser only.
export type ThemePreference = 'system' | 'light' | 'dark'
export const themeStorageKey = 'demand-planning-theme'
const preferences: ThemePreference[] = ['system', 'light', 'dark']

export function parseThemePreference(value: unknown): ThemePreference {
  return typeof value === 'string' && preferences.includes(value as ThemePreference) ? (value as ThemePreference) : 'system'
}

export function nextThemePreference(current: ThemePreference): ThemePreference {
  return preferences[(preferences.indexOf(current) + 1) % preferences.length]
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): 'light' | 'dark' {
  return preference === 'system' ? (systemDark ? 'dark' : 'light') : preference
}

export function readThemePreference(search = window.location.search, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): ThemePreference {
  // ?theme=dark|light|system applies once and is remembered, so a link can open the app in a given theme.
  const fromUrl = new URLSearchParams(search).get('theme')
  if (fromUrl) { const parsed = parseThemePreference(fromUrl); try { storage.setItem(themeStorageKey, parsed) } catch { /* theme is a convenience; storage may be unavailable */ } return parsed }
  try { return parseThemePreference(storage.getItem(themeStorageKey)) } catch { return 'system' }
}

export function applyTheme(preference: ThemePreference, root: HTMLElement = document.documentElement) {
  if (preference === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', preference)
}

export function storeThemePreference(preference: ThemePreference, storage: Pick<Storage, 'setItem'> = localStorage) {
  try { storage.setItem(themeStorageKey, preference) } catch { /* theme is a convenience; storage may be unavailable */ }
}

// NAV-50 / SET-18: the theme can be chosen in the top bar and on My settings → Look & feel; a change in one place is
// announced so the other follows.
export const themeEvent = 'demand-planning-theme'
export function chooseTheme(preference: ThemePreference) {
  storeThemePreference(preference); applyTheme(preference)
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(themeEvent, { detail: preference }))
}

// ACT-33: the theme in effect now — the pinned one, else the system's — and a subscription to its changes (the
// top-bar choice, the system setting, and anything that sets data-theme directly, such as printing). Used by the parts
// that show the opposite theme (the class `theme-light` / `theme-dark`, src/index.css).
export function resolvedTheme(root: HTMLElement = document.documentElement): 'light' | 'dark' {
  const pinned = root.getAttribute('data-theme')
  if (pinned === 'light' || pinned === 'dark') return pinned
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
export function subscribeResolvedTheme(callback: () => void, root: HTMLElement = document.documentElement) {
  const media = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-color-scheme: dark)') : undefined
  media?.addEventListener('change', callback)
  const observer = typeof MutationObserver !== 'undefined' ? new MutationObserver(callback) : undefined
  observer?.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  return () => { media?.removeEventListener('change', callback); observer?.disconnect() }
}
// The class that gives an element the opposite of the theme in effect.
export const oppositeThemeClass = (theme: 'light' | 'dark') => theme === 'light' ? 'theme-dark' : 'theme-light'
