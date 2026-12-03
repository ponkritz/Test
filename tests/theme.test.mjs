import test from 'node:test'
import assert from 'node:assert/strict'
import { parseThemePreference, nextThemePreference, resolveTheme, readThemePreference, themeStorageKey } from '../src/theme.ts'
import { relativeTime } from '../src/format.ts'

const memory = () => { const store = new Map(); return { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), store } }
test('theme preference parses, cycles and resolves against the system setting', () => {
  assert.equal(parseThemePreference('dark'), 'dark'); assert.equal(parseThemePreference('purple'), 'system'); assert.equal(parseThemePreference(null), 'system')
  assert.equal(nextThemePreference('system'), 'light'); assert.equal(nextThemePreference('light'), 'dark'); assert.equal(nextThemePreference('dark'), 'system')
  assert.equal(resolveTheme('system', true), 'dark'); assert.equal(resolveTheme('system', false), 'light'); assert.equal(resolveTheme('light', true), 'light')
})
test('?theme= applies once and is remembered; otherwise the stored preference is used', () => {
  const storage = memory()
  assert.equal(readThemePreference('?theme=dark', storage), 'dark'); assert.equal(storage.store.get(themeStorageKey), 'dark')
  assert.equal(readThemePreference('', storage), 'dark')
  assert.equal(readThemePreference('?theme=nonsense', storage), 'system')
  assert.equal(readThemePreference('', { getItem: () => { throw new Error('blocked') }, setItem: () => {} }), 'system')
})
test('relative freshness labels', () => {
  const now = new Date('2026-10-16T22:00:00Z')
  assert.equal(relativeTime(undefined, now), '—'); assert.equal(relativeTime('nope', now, 'never'), 'never')
  assert.equal(relativeTime('2026-10-16T21:59:40Z', now), 'just now'); assert.equal(relativeTime('2026-10-16T21:58:50Z', now), '1 min ago')
  assert.equal(relativeTime('2026-10-16T21:35:00Z', now), '25 min ago'); assert.equal(relativeTime('2026-10-16T19:00:00Z', now), '3 h ago')
  assert.equal(relativeTime('2026-10-15T21:00:00Z', now), '1 day ago'); assert.equal(relativeTime('2026-10-13T21:00:00Z', now), '3 days ago')
  assert.equal(relativeTime('2026-09-01T21:00:00Z', now), new Date('2026-09-01T21:00:00Z').toLocaleDateString())
})

// ACT-33: the opposite theme of Time Writing's "Leave, training and holidays" section reuses the token sets — the class
// `theme-light` sits on the light blocks, `theme-dark` on the dark blocks (no copied values), and the aliases that point
// at tokens (--muted, --heading, --on-accent) are worked out again inside it.
test('TC-ACT-28: the opposite-theme classes reuse the light and dark token blocks; the theme in effect decides which (ACT-33)', async () => {
  const { readFileSync } = await import('node:fs')
  const { oppositeThemeClass, resolvedTheme } = await import('../src/theme.ts')
  assert.equal(oppositeThemeClass('light'), 'theme-dark')
  assert.equal(oppositeThemeClass('dark'), 'theme-light')
  const root = (theme) => ({ getAttribute: (name) => name === 'data-theme' ? theme : null })
  assert.equal(resolvedTheme(root('dark')), 'dark')
  assert.equal(resolvedTheme(root('light')), 'light')
  const index = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), app = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const blocks = (selector) => index.split(selector).length - 1
  assert.equal(blocks(':root, .theme-light { font-family'), 1, 'the light tokens')
  assert.equal(blocks(':root, .theme-light {\n  --hl-'), 1, 'the light highlight tokens')
  assert.equal(blocks(':root[data-theme="dark"], .theme-dark {'), 2, 'the dark tokens and the dark highlight tokens')
  assert.match(app, /:root,\.theme-light,\.theme-dark\{--navy:var\(--brand\);[^}]*--muted:var\(--text-2\)\}/)
  assert.match(app, /:root\[data-theme="dark"\],\.theme-dark\{--heading:var\(--text\);--on-accent:#06213a\}/)
  // No colour of its own: the section's rules in fresh.css use tokens only.
  const fresh = readFileSync(new URL('../src/fresh.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const section = fresh.split('\n').filter((line) => line.includes('act-absence')).join('\n')
  assert.ok(section.length > 0)
  assert.doesNotMatch(section, /#[0-9a-fA-F]{3,8}\b|rgb\(/)
})
