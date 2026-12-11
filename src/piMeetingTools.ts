// PIR-227, PIR-228 The Tools slide of the PI Review Meeting (product owner, 11 Dec 2026: "Add 1 slide for Tools, its
// status and a small list of what is expiring. If there is more, simply list a set based on overdue, larger to
// smaller."). The status of the Tool Validations master list (tool-validations.json, TVL-02) as its Expiry list counts it
// with the TEAM default window (TVL-08, TVL-09: never a viewer's own window) — Overdue, Due in the next N days, No due
// date, Total tools — and at most `maxToolRows` tools that are expiring: the overdue ones first, most days overdue first,
// then those due soon, soonest first; the rest named as "+ n more". The tools without a due date are only counted.
// The master list is read when the meeting is built (read only, nothing written) into the meeting's snapshot (PIR-42);
// not read (sample data, no Git storage, a failed read, a file that cannot be used) says so on the slide.
// The slide maker is pure (no DOM, Git or network); the reader loads the master list's own rules on demand.
import { text, plural } from './piMeetingText.ts'
import { formatShortDate } from './format.ts'
import { cellOf, flowSlides, paragraph, table, tiles, type Cell } from './piMeetingLayout.ts'
import type { Meeting, Slide } from './piMeeting.ts'

// PIR-227: one expiring tool as the slide shows it — days: days left on the build day (negative: overdue).
export interface MeetingTool { name: string; version: string; due: string; days: number }
// PIR-228: the master list as read when the meeting was built: today — the UTC day the counts are for; days — the team
// default window (defaultDays); the counts of the Expiry list; expiring — every overdue or due-soon tool (the slide
// shows at most maxToolRows of them).
export interface MeetingTools { today: string; days: number; total: number; overdue: number; due: number; none: number; expiring: MeetingTool[] }
export const maxToolRows = 8
export const toolsNotRead = {
  sample: 'The Tool Validations master list is not read with sample data.',
  noGit: 'The Tool Validations master list is read from Git storage, which is not connected.',
  failed: (reason: string) => `The Tool Validations master list could not be read from Git storage (${reason}).`,
  // A meeting built without the read (by a caller that passes no reader, or before this version).
  missing: 'The Tool Validations master list was not read for this meeting.',
} as const
export const noToolsText = 'No tools are on the Tool Validations master list.'
export const nothingExpiringText = (days: number) => `Nothing is overdue or due in the next ${plural(days, 'day')} — every tool with a due date is valid beyond that.`
export const moreToolsText = (count: number) => `+ ${count.toLocaleString('en')} more — see Tool Validations → Expiry list.`

// PIR-227: overdue first, the most days overdue first (larger to smaller), then due soon, the soonest first — one rule:
// days left ascending; then the name and the version.
export const byExpiry = (a: MeetingTool, b: MeetingTool) => a.days - b.days || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.version.localeCompare(b.version)
const daysText = (days: number) => days < 0 ? `${plural(-days, 'day')} overdue` : days === 0 ? 'Due today' : `${plural(days, 'day')} left`
const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
const statusCell = (days: number): Cell => days < 0 ? { html: '<span class="pill overdue">Overdue</span>', plain: 'Overdue' } : { html: '<span class="pill due">Due soon</span>', plain: 'Due soon' }

// PIR-227: the Tools slide — one slide: the four tiles, then the expiring tools (at most maxToolRows, one line each) and
// "+ n more"; one muted sentence when the list was not read or holds no tool; a short positive sentence when nothing
// is expiring.
export function toolSlides(meeting: Pick<Meeting, 'tools' | 'toolsNote'>): Slide[] {
  const eyebrow = 'TOOL VALIDATIONS', title = 'Tools'
  const one = (sentence: string): Slide[] => [{ kind: 'tools', eyebrow, title, body: `<p class="muted">${text(sentence)}</p>` }]
  const tools = meeting.tools
  if (!tools) return one(toolsNotRead.missing)
  if (tools === 'not-read') return one(meeting.toolsNote?.trim() || toolsNotRead.noGit)
  if (!tools.total) return one(noToolsText)
  const head = tiles([
    { label: 'Overdue', value: tools.overdue.toLocaleString('en'), detail: 'Due date passed' },
    { label: `Due in the next ${plural(tools.days, 'day')}`, value: tools.due.toLocaleString('en'), detail: `Due by ${formatShortDate(addDays(tools.today, tools.days))} (team default window)` },
    { label: 'No due date', value: tools.none.toLocaleString('en'), detail: 'Counted, not listed' },
    { label: 'Total tools', value: tools.total.toLocaleString('en'), detail: 'On the master list' },
  ])
  const expiring = [...tools.expiring].sort(byExpiry), shown = expiring.slice(0, maxToolRows), more = expiring.length - shown.length
  if (!shown.length) return flowSlides('tools', eyebrow, title, [head, paragraph('big', nothingExpiringText(tools.days), { font: 20, lineHeight: 28, max: 2 })])
  return flowSlides('tools', eyebrow, title, [head,
    table({ label: 'Expiring tools', className: 'tools', columns: [
      { label: 'Tool', width: 38, lines: 1 }, { label: 'Version', width: 14, lines: 1 }, { label: 'Due date', width: 14, lines: 1 },
      { label: 'Days left', width: 18, lines: 1, num: true }, { label: 'Status', width: 16, lines: 1 },
    ], rows: shown.map((tool) => [cellOf(tool.name), cellOf(tool.version || '—'), cellOf(formatShortDate(tool.due), tool.due), cellOf(daysText(tool.days), tool.days), statusCell(tool.days)]) }),
    ...(more > 0 ? [paragraph('muted', moreToolsText(more), { font: 14, lineHeight: 20, max: 1 })] : [])])
}

// ---- PIR-228: the read when the meeting is built ----
// The rows of the Expiry list (expiryRows of toolValidations.ts) as the snapshot keeps them: names, versions, due dates
// and days only — no notes, sources or people.
export interface ExpiryLike { entry: { name: string; version: string }; due?: string; days?: number; status: 'overdue' | 'due' | 'none' | 'later' }
export function toolsSnapshot(rows: readonly ExpiryLike[], total: number, days: number, today: string): MeetingTools {
  const count = (status: ExpiryLike['status']) => rows.filter((row) => row.status === status).length
  return {
    today, days, total, overdue: count('overdue'), due: count('due'), none: count('none'),
    expiring: rows.filter((row) => (row.status === 'overdue' || row.status === 'due') && row.due && row.days != null)
      .map((row) => ({ name: row.entry.name, version: row.entry.version, due: row.due!, days: row.days! })).sort(byExpiry),
  }
}
// What the read needs of the page's Git storage (useGitStorage's readToolValidations).
export interface ToolsGit { connected: boolean; isSample?: boolean; readToolValidations?: () => Promise<{ text: string | null }> }
export type ToolsRead = (today: string) => Promise<{ tools: MeetingTools | 'not-read'; note?: string }>
// PIR-228: the master list read at the click — not with sample data or without Git storage; a failed read or a file the
// master list's own parser refuses is named on the slide with a fixed text (a Git error can name the repository, which
// the deck never holds, PIR-43). A missing file is an empty master list (as the Tool Validations page reads it).
export function toolsReader(git: ToolsGit | undefined, isSample: boolean): ToolsRead {
  return async (today) => {
    if (isSample || git?.isSample) return { tools: 'not-read', note: toolsNotRead.sample }
    if (!git?.readToolValidations || !git.connected) return { tools: 'not-read', note: toolsNotRead.noGit }
    let read: string | null
    try { read = (await git.readToolValidations()).text } catch { return { tools: 'not-read', note: toolsNotRead.failed('the read failed') } }
    try {
      const { parseToolValidations, expiryRows } = await import('./toolValidations.ts')
      const { file } = parseToolValidations(read)
      return { tools: toolsSnapshot(expiryRows(file.tools, today, file.defaultDays), file.tools.length, file.defaultDays, today) }
    } catch { return { tools: 'not-read', note: toolsNotRead.failed('the file cannot be used') } }
  }
}
