// Know the tool (proof of concept): what the app and its separate window (know-the-tool.html) share — the window's
// address and the two messages it may send. Ids only, no text of the window, so the app's own script stays as it was.
import { settingsIndex, type SettingsEntry } from './adminOverview.ts'
import { pages, type Page } from './pages/registry.ts'

// The separate window (know-the-tool.html): the app opens it with the pages and settings the viewer may open in its
// address — ids only, never a token or a name — and the window asks the app to go to one with a message.
export const knowWindowName = 'demand-planning-know-the-tool'
export const knowWindowFile = 'know-the-tool.html'
export const knowWindowFeatures = 'popup,width=480,height=720'
export const settingKey = (entry: Pick<SettingsEntry, 'tab' | 'section'>) => entry.section ? `${entry.tab}.${entry.section}` : entry.tab
export function knowWindowSearch(pageIds: Page[], settingKeys: string[]): string {
  const params = new URLSearchParams({ pages: pageIds.join(','), settings: settingKeys.join(',') })
  return `?${params.toString()}`
}
// What the window may list, read from its address: unknown ids are dropped. null when it was not opened by the app.
export function readKnowWindowSearch(search: string): { pages: Set<Page>; settings: Set<string> } | null {
  const params = new URLSearchParams(search)
  if (!params.has('pages')) return null
  const known = new Set(pages.map((page) => page.id)), keys = new Set(settingsIndex.map(settingKey))
  return {
    pages: new Set((params.get('pages') ?? '').split(',').filter((id): id is Page => known.has(id as Page))),
    settings: new Set((params.get('settings') ?? '').split(',').filter((key) => keys.has(key))),
  }
}
export type KnowMessage = { type: 'know-the-tool:open-page'; page: Page } | { type: 'know-the-tool:open-setting'; key: string }
// The app accepts only these two messages, a known page id or a known setting (its own checks decide whether the
// viewer may open it); anything else is ignored.
export function readKnowMessage(data: unknown): { page: Page } | { setting: SettingsEntry } | null {
  if (!data || typeof data !== 'object') return null
  const message = data as Record<string, unknown>
  if (message.type === 'know-the-tool:open-page' && typeof message.page === 'string') { const page = pages.find((entry) => entry.id === message.page); return page && !page.hidden ? { page: page.id } : null }
  if (message.type === 'know-the-tool:open-setting' && typeof message.key === 'string') { const setting = settingsIndex.find((entry) => settingKey(entry) === message.key); return setting ? { setting } : null }
  return null
}
