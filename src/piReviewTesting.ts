// PRT-01…PRT-14 PI Review Testing (preview): a short PI Review presentation beside the PI Review Meeting — one question
// per slide, at most three figures each, every figure taken from what the PI Review Meeting already works out
// (prepareMeeting / meetingExec, read only: nothing of the meeting is changed) or "Not available" with the reason, never
// invented. What the team types in the meeting — the Action of each slide, up to three focus areas for the next PI and
// the action list — is kept in a file of its own per PI in the Git data repository:
// pi-review-testing/PI-<pi>.json (PRT-10). Pure: no React, no DOM, no Git, no network (the page passes the reads and
// writes in), so the rules are unit-tested (tests/pi-review-testing.test.mjs).
import { piSlug } from './piMeetingFile.ts'
import { repeatRows } from './piMeetingData.ts'
import { lines } from './piMeetingText.ts'
import { isNoneText } from './piReview.ts'
import { isRecordName, maxRecordDescription, newRecordId } from './records.ts'
import type { Meeting, MeetingFeature } from './piMeeting.ts'

// ---- the slides ----
// PRT-02: the nine slides, in this order; the six with a question end in an Action box (actionKeys).
export const slideKeys = ['title', 'service', 'objectives', 'quality', 'learnings', 'risks', 'improvements', 'focus', 'actions'] as const
export type SlideKey = typeof slideKeys[number]
export const actionKeys = ['service', 'objectives', 'quality', 'learnings', 'risks', 'improvements'] as const
export type ActionKey = typeof actionKeys[number]
export const slideTitles: Record<SlideKey, { eyebrow: string; question: string }> = {
  title: { eyebrow: 'PI REVIEW', question: '' },
  service: { eyebrow: 'SERVICE AND CAPACITY', question: 'Did we serve the teams, within our capacity?' },
  objectives: { eyebrow: 'OUR OBJECTIVES', question: 'Did we do what we committed to?' },
  quality: { eyebrow: 'QUALITY HEALTH', question: 'Is quality getting better or worse?' },
  learnings: { eyebrow: 'LEARNINGS', question: 'What do we keep, what do we change?' },
  risks: { eyebrow: 'RISKS', question: 'Which risks need a decision?' },
  improvements: { eyebrow: 'IMPROVEMENTS AND AI INITIATIVES', question: 'Which improvements do we take on?' },
  focus: { eyebrow: 'NEXT PI', question: 'Focus areas for the next PI' },
  actions: { eyebrow: 'NEXT PI', question: 'Action list' },
}
// PRT-03: the deck's title — "PI 26.4 review — Quality".
export const deckTitle = (pi: string) => `${pi} review — Quality`

// PRT-04…PRT-06: a figure of a slide — its value as shown, or null with why it is not available.
export interface Figure { label: string; value: string | null; detail: string }
export const notAvailable = 'Not available'
const hours = (value: number) => `${Math.round(value).toLocaleString('en')} h`
const count = (value: number) => value.toLocaleString('en')
const plural = (n: number, word: string, many = `${word}s`) => `${count(n)} ${n === 1 ? word : many}`
export const noExec = 'The PI Review Meeting figures were not worked out for this PI (no Time Writing data is loaded).'

// PRT-04: Service and capacity — the releases in the PI of the streams ticked for the meeting (Releases in the PI,
// PIR-54), the team's hours used of its capacity (Utilization, PIR-55) and the stream most over plan, which the meeting
// does not work out (it has no planned hours per stream), so it is always "Not available" with that reason.
export const overPlanWhy = 'The PI Review Meeting works out actual hours per Epic and the team’s utilization; it has no planned hours per stream to compare with.'
export function serviceFigures(meeting: Pick<Meeting, 'exec'> | null): Figure[] {
  const exec = meeting?.exec
  const overPlan: Figure = { label: 'Stream most over plan', value: null, detail: overPlanWhy }
  if (!exec) return [{ label: 'Releases supported in the PI', value: null, detail: noExec }, { label: 'Hours used of capacity', value: null, detail: noExec }, overPlan]
  const known = exec.releases.filter((entry) => entry.releases != null)
  const releases: Figure = !exec.releases.length ? { label: 'Releases supported in the PI', value: null, detail: `${exec.releasesWhy || 'No release-based streams chosen'} (Admin → PI Review setup → Meeting presentation).` }
    : !known.length ? { label: 'Releases supported in the PI', value: null, detail: exec.releases[0].why || exec.spanWhy }
    : { label: 'Releases supported in the PI', value: count(known.reduce((sum, entry) => sum + (entry.releases ?? 0), 0)), detail: `${plural(known.length, 'stream')}: ${known.map((entry) => `${entry.stream} ${count(entry.releases ?? 0)}`).join(', ')}${known.length < exec.releases.length ? ` (${exec.releases.length - known.length} not read)` : ''}` }
  const use = exec.utilization
  const capacity: Figure = use.percent == null ? { label: 'Hours used of capacity', value: null, detail: use.why || exec.spanWhy || 'No available capacity for the PI’s months.' }
    : { label: 'Hours used of capacity', value: `${Math.round(use.percent)} %`, detail: `${hours(use.actual)} actual ÷ ${hours(use.capacity)} available` }
  return [releases, capacity, overPlan]
}

// PRT-05: Our objectives — of the Features of the PI (the meeting's own Features, moved ones included): achieved — the
// latest review for the PI says Move to next PI = No; to move — it says Yes; and the repeat carry-overs of the meeting's
// Repeat carry-overs slide (PIR-53, PIR-206). unreadWhy: why Discussions were not read (shown when none was).
const unread = (feature: Pick<MeetingFeature, 'status'>) => feature.status === 'unread' || feature.status === 'error'
export function objectiveFigures(meeting: Pick<Meeting, 'features' | 'exec' | 'settings'> | null, unreadWhy: string): Figure[] {
  const features = meeting?.features ?? []
  const missing = features.filter(unread).length, reviewed = features.filter((feature) => feature.status === 'reviewed')
  const none = !features.length ? 'No Features in this PI.' : missing === features.length ? `None of the ${plural(features.length, 'Discussion')} is read: ${unreadWhy}` : ''
  const of = `of ${plural(features.length, 'Feature')} · ${count(reviewed.length)} reviewed${missing ? ` · ${count(missing)} not read` : ''}`
  const byMove = (value: string) => count(reviewed.filter((feature) => feature.review?.moveValue === value).length)
  const repeat: Figure = !meeting?.exec ? { label: 'Repeat carry-overs', value: null, detail: noExec }
    : { label: 'Repeat carry-overs', value: count(repeatRows(meeting.exec, meeting.settings).length), detail: 'carried forward in several PIs in a row, or long-running (the Repeat carry-overs slide)' }
  return [
    none ? { label: 'Features achieved', value: null, detail: none } : { label: 'Features achieved', value: byMove('No'), detail: `Move to next PI = No ${of}` },
    none ? { label: 'Features to move', value: null, detail: none } : { label: 'Features to move', value: byMove('Yes'), detail: `Move to next PI = Yes ${of}` },
    repeat,
  ]
}

// PRT-07: the themes of the reviews — each line (point) of the Learnings and of the Struggles of the latest reviews for
// the PI, the same text (letter case, spaces and the full stop at the end ignored) counted once per Feature, the most
// frequent first (then as first written), at most `top` of each; "None" and the like left out. No AI, no grouping by
// meaning: simply listed.
export interface Theme { text: string; features: number[] }
const themeKey = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.;:!]+$/, '').trim()
function themesOf(features: readonly MeetingFeature[], pick: (feature: MeetingFeature) => string, top: number): Theme[] {
  const found = new Map<string, Theme>()
  for (const feature of features) for (const line of lines(pick(feature))) {
    if (isNoneText(line) || !themeKey(line)) continue
    const key = themeKey(line), theme = found.get(key) ?? { text: line.replace(/\s+/g, ' ').trim(), features: [] }
    if (!theme.features.includes(feature.id)) theme.features.push(feature.id)
    found.set(key, theme)
  }
  return [...found.values()].map((theme, at) => ({ theme, at })).sort((a, b) => b.theme.features.length - a.theme.features.length || a.at - b.at).slice(0, top).map(({ theme }) => theme)
}
export function learningThemes(meeting: Pick<Meeting, 'features'> | null, top = 5) {
  const features = meeting?.features ?? [], reviewed = features.filter((feature) => feature.status === 'reviewed')
  return { keep: themesOf(reviewed, (feature) => feature.review?.learnings ?? '', top), change: themesOf(reviewed, (feature) => feature.review?.struggles ?? '', top), reviewed: reviewed.length, total: features.length, unread: features.filter(unread).length }
}

// ---- the file of the PI: pi-review-testing/PI-<pi>.json (PRT-10) ----
// A file of its own, next to no other file: nothing of the PI Review Meeting, the PI review store or the records is
// read from it or written to it. Display names only; never an e-mail address, a PAT or a token.
export const notesFolder = 'pi-review-testing'
export const notesPath = (pi: string) => `${notesFolder}/PI-${piSlug(pi)}.json`
export const isNotesPath = (path: string) => /^pi-review-testing\/PI-[A-Za-z0-9](?:[A-Za-z0-9.-]{0,38}[A-Za-z0-9])?\.json$/.test(path) && !path.includes('..')
export const maxFocus = 3, maxFocusText = 200, maxItems = 50, maxItemText = 300, maxNotesBytes = 200_000
export const maxActionText = maxRecordDescription
export interface ActionItem { id: string; action: string; owner: string; due?: string; feature?: number }
export interface PiNotes { schema: 1; kind: 'pi-review-testing'; pi: string; actions: Partial<Record<ActionKey, string>>; focus: string[]; items: ActionItem[]; changedBy?: string; changedAt?: string }
export const emptyNotes = (pi: string): PiNotes => ({ schema: 1, kind: 'pi-review-testing', pi, actions: {}, focus: [], items: [] })

const emailPattern = /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[A-Za-z]{2,}/
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
const isStamp = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)
const isItemId = (value: unknown): value is string => typeof value === 'string' && /^t-[a-z0-9]{12}$/.test(value)
// PRT-11: what is wrong with a text ('' when nothing): too long, or holding an e-mail address.
function textProblem(value: string, max: number, what: string): string {
  if (value.length > max) return `${what} is longer than ${max.toLocaleString('en')} characters.`
  if (emailPattern.test(value)) return `${what} holds an e-mail address: write the person’s name instead.`
  return ''
}
// PRT-11: the first problem of the notes as they would be saved ('' when they can be saved) — the rules the read applies too.
export function notesProblem(notes: PiNotes): string {
  for (const key of actionKeys) { const value = notes.actions[key]; if (value != null) { const problem = textProblem(value, maxActionText, `The Action of ${slideTitles[key].eyebrow.toLowerCase().replace(/^./, (c) => c.toUpperCase())}`); if (problem) return problem } }
  if (notes.focus.length > maxFocus) return `At most ${maxFocus} focus areas.`
  for (const [at, focus] of notes.focus.entries()) { const problem = textProblem(focus, maxFocusText, `Focus area ${at + 1}`); if (problem) return problem }
  if (notes.items.length > maxItems) return `At most ${maxItems} actions in the action list.`
  for (const [at, item] of notes.items.entries()) {
    const which = `Action ${at + 1}`
    if (!item.action.trim()) return `${which} has no text.`
    const problem = textProblem(item.action, maxItemText, which)
    if (problem) return problem
    if (!isRecordName(item.owner)) return `${which}: the owner is a person’s display name (not an e-mail address), 1 to 256 characters.`
    if (item.due != null && !isDay(item.due)) return `${which}: the due date is not a date.`
    if (item.feature != null && !(Number.isInteger(item.feature) && item.feature > 0 && item.feature < 2 ** 31)) return `${which}: the QMS-0025 item is an ID (a positive whole number).`
  }
  return ''
}

// PRT-11: read strictly — JSON of this kind and schema, at most 200 KB, only the known keys, every text checked; anything
// else makes the file unusable (said on the page; nothing is saved over it). Built from the checked values only, so a key
// such as "__proto__" never reaches an object.
export function parseNotes(text: string, pi: string): PiNotes {
  if (new TextEncoder().encode(text).length > maxNotesBytes) throw new Error(`the file is larger than ${maxNotesBytes / 1000} KB.`)
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('the file is not valid JSON.') }
  const input = raw as Record<string, unknown> | null
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.schema !== 1 || input.kind !== 'pi-review-testing') throw new Error('the file is not a PI Review Testing file (schema 1).')
  const known = ['schema', 'kind', 'pi', 'actions', 'focus', 'items', 'changedBy', 'changedAt']
  const extra = Object.keys(input).find((key) => !known.includes(key))
  if (extra) throw new Error(`the file has an unknown entry “${extra.slice(0, 40)}”.`)
  if (typeof input.pi !== 'string' || input.pi !== pi) throw new Error(`the file is for ${typeof input.pi === 'string' ? input.pi.slice(0, 40) : 'another PI'}, not ${pi}.`)
  const actionsIn = input.actions ?? {}
  if (typeof actionsIn !== 'object' || Array.isArray(actionsIn) || actionsIn === null) throw new Error('the actions are not a list of texts.')
  const actions: Partial<Record<ActionKey, string>> = {}
  for (const [key, value] of Object.entries(actionsIn)) {
    if (!(actionKeys as readonly string[]).includes(key) || typeof value !== 'string') throw new Error('the actions are not a list of texts.')
    actions[key as ActionKey] = value
  }
  if (!Array.isArray(input.focus ?? []) || !((input.focus ?? []) as unknown[]).every((entry) => typeof entry === 'string')) throw new Error('the focus areas are not texts.')
  const itemsIn = input.items ?? []
  if (!Array.isArray(itemsIn)) throw new Error('the action list is not a list.')
  const items: ActionItem[] = itemsIn.map((entry: unknown) => {
    const item = entry as Record<string, unknown> | null
    if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).some((key) => !['id', 'action', 'owner', 'due', 'feature'].includes(key)) || !isItemId(item.id) || typeof item.action !== 'string' || typeof item.owner !== 'string' || (item.due != null && typeof item.due !== 'string') || (item.feature != null && typeof item.feature !== 'number')) throw new Error('an action of the action list cannot be used.')
    return { id: item.id, action: item.action, owner: item.owner, ...(item.due != null ? { due: item.due as string } : {}), ...(item.feature != null ? { feature: item.feature as number } : {}) }
  })
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new Error('an action of the action list is there twice.')
  if (input.changedBy != null && !isRecordName(input.changedBy)) throw new Error('who saved it last is not a display name.')
  if (input.changedAt != null && !isStamp(input.changedAt)) throw new Error('when it was saved last is not a time.')
  const notes: PiNotes = { ...emptyNotes(pi), actions, focus: [...(input.focus as string[] ?? [])], items, ...(input.changedBy != null ? { changedBy: input.changedBy as string } : {}), ...(input.changedAt != null ? { changedAt: input.changedAt as string } : {}) }
  const problem = notesProblem(notes)
  if (problem) throw new Error(problem.replace(/^./, (c) => c.toLowerCase()))
  return notes
}
// Stable, diff-friendly text: empty Actions and focus areas are left out, the keys in a fixed order.
export function serializeNotes(notes: PiNotes): string {
  const actions = Object.fromEntries(actionKeys.flatMap((key) => notes.actions[key]?.trim() ? [[key, notes.actions[key]!.trim()]] : []))
  const items = notes.items.map((item) => ({ id: item.id, action: item.action.trim(), owner: item.owner.trim(), ...(item.due ? { due: item.due } : {}), ...(item.feature != null ? { feature: item.feature } : {}) }))
  return `${JSON.stringify({ schema: 1, kind: 'pi-review-testing', pi: notes.pi, actions, focus: notes.focus.map((focus) => focus.trim()).filter(Boolean), items, ...(notes.changedBy ? { changedBy: notes.changedBy } : {}), ...(notes.changedAt ? { changedAt: notes.changedAt } : {}) }, null, 1)}\n`
}
export const sameNotes = (a: PiNotes, b: PiNotes) => serializeNotes({ ...a, changedBy: undefined, changedAt: undefined }) === serializeNotes({ ...b, changedBy: undefined, changedAt: undefined })
export const newItemId = (random?: (count: number) => ArrayLike<number>) => newRecordId('t', random)

// PRT-12: a save merged with what someone else saved since this page read the file (base): each Action and the focus
// areas — mine where I changed them, else theirs; the action list by action: mine added and changed, mine removed taken
// out, theirs kept otherwise (theirs first, in their order, then mine added).
export function mergeNotes(base: PiNotes, mine: PiNotes, theirs: PiNotes): PiNotes {
  const actions: Partial<Record<ActionKey, string>> = {}
  for (const key of actionKeys) { const value = (mine.actions[key] ?? '') !== (base.actions[key] ?? '') ? mine.actions[key] : theirs.actions[key]; if (value?.trim()) actions[key] = value }
  const focus = JSON.stringify(mine.focus) !== JSON.stringify(base.focus) ? mine.focus : theirs.focus
  const baseById = new Map(base.items.map((item) => [item.id, item])), mineById = new Map(mine.items.map((item) => [item.id, item]))
  const changed = (item: ActionItem) => { const before = baseById.get(item.id); return !before || JSON.stringify(before) !== JSON.stringify(item) }
  const items = theirs.items.filter((item) => !(baseById.has(item.id) && !mineById.has(item.id))).map((item) => mineById.has(item.id) && changed(mineById.get(item.id)!) ? mineById.get(item.id)! : item)
  for (const item of mine.items) if (!items.some((entry) => entry.id === item.id) && changed(item)) items.push(item)
  return { ...theirs, actions, focus, items }
}

// PRT-12: why the notes cannot be saved here ('' when they can) — the same refusals as the other shared files of PI
// Review, the right "PI Review Meeting: conduct" (rightWhy: the reason from the role rights, '' when held).
export function notesSaveBlock(input: { isSample: boolean; viewingAs: boolean; connected: boolean; readOnly: boolean; rightWhy: string; fileError: string; loaded: boolean }): string {
  if (input.viewingAs) return 'Viewing as someone else: read only — nothing is saved.'
  if (input.isSample) return 'Synthetic sample data is loaded. Saving to Git is disabled.'
  if (!input.connected) return 'Connect Git storage (My settings → Servers and PATs) to save: the Actions, focus areas and action list are shared with the team through Git.'
  if (input.readOnly) return 'View only: your Git token can read but not save.'
  if (input.rightWhy) return input.rightWhy
  if (input.fileError) return `The file of this PI cannot be used, so nothing is saved over it: ${input.fileError}`
  if (!input.loaded) return 'Reading the file of this PI from Git…'
  return ''
}

// PRT-12: one save — the file read again, merged (mergeNotes), checked and written with the version read; a change by
// someone else in between (a conflict) is read and merged once more. Returns the notes as saved.
export interface NotesIo { read: () => Promise<{ text: string | null; sha: string | null }>; write: (text: string, sha: string | null, message: string) => Promise<unknown>; isConflict: (failure: unknown) => boolean }
const cleanName = (name: string) => name.replace(/[[\]<>\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim()
export async function saveNotes(io: NotesIo, base: PiNotes, mine: PiNotes, by: string, at: string): Promise<PiNotes> {
  const name = cleanName(by)
  if (!isRecordName(name)) throw new Error('Not saved: your display name is not known (it is taken from Azure DevOps).')
  for (let attempt = 0; ; attempt += 1) {
    const latest = await io.read()
    const theirs = latest.text ? parseNotes(latest.text, mine.pi) : emptyNotes(mine.pi)
    const merged = { ...mergeNotes(base, mine, theirs), changedBy: name, changedAt: at }
    const problem = notesProblem(merged)
    if (problem) throw new Error(`Not saved: ${problem}`)
    try { await io.write(serializeNotes(merged), latest.sha, `PI Review Testing ${mine.pi}: actions saved by ${name}`); return merged }
    catch (failure) { if (attempt >= 1 || !io.isConflict(failure)) throw failure }
  }
}

// PRT-09: a QMS-0025 item of the action list — the work item's own link when it is in the loaded data, else a link built
// from the project's address (base: projectApiBase of the Time Writing connection, '' without one: no link).
export function itemLink(id: number, items: readonly { id: number; url?: string }[], base: string): string {
  const own = items.find((item) => item.id === id)?.url
  if (own && /^https?:\/\//.test(own)) return own
  return /^https?:\/\//.test(base) ? `${base.replace(/\/+$/, '')}/_workitems/edit/${id}` : ''
}
