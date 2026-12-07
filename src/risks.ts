import { mergeKeyed, type Merge } from './gitSaveQueue.ts'
import { secretIn } from './myStoryTemplates.ts'

// RSK-01…RSK-11 Project risks: every person records the risks they see in the projects they work on — a title, a
// paragraph and the Features it applies to — in one shared file of the Git data repository (risks/risks.json), with
// the recorder's display name. Everything here is pure: the file's types, its strict read, the merge of two saves, the
// limits, the rights, the suggested titles, when the monthly question is asked, and the risks of a PI for the meeting.
// The file never holds an e-mail address, an identity id, a PAT or a token: display names only (RSK-05).
export const risksFile = 'risks/risks.json'
export const risksKind = 'project-risks'
export const maxRisks = 1000
export const maxRisksBytes = 900_000
export const maxRiskTitle = 120
export const maxRiskDescription = 2000
export const maxRiskFeatures = 20
export const maxRiskFeatureTitle = 300
export const maxRiskName = 256
export const maxRiskSuggestions = 50

export interface RiskFeature { id: number; title: string }
export interface Risk {
  id: string; title: string; description: string; features: RiskFeature[]; by: string; at: string; status: 'open' | 'closed'
  changedAt?: string; changedBy?: string; closedAt?: string; closedBy?: string
}
export interface RemovedRisk { id: string; removedAt: string; removedBy: string }
export type RiskEntry = Risk | RemovedRisk
export interface RisksFile { schema: 1; kind: typeof risksKind; risks: RiskEntry[] }
export const emptyRisks = (): RisksFile => ({ schema: 1, kind: risksKind, risks: [] })
export const isRemoved = (entry: RiskEntry): entry is RemovedRisk => 'removedAt' in entry
// The risks that are not removed (open and closed), in the file's order.
export const liveRisks = (file: RisksFile): Risk[] => file.risks.filter((entry): entry is Risk => !isRemoved(entry))

const idPattern = /^r-[a-z0-9]{12}$/
const timePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
const emailPattern = /[^\s@]+@[^\s@]+\.[^\s@]+/
const full = `The risks file is full (${maxRisks.toLocaleString('en-US')} risks or ${maxRisksBytes.toLocaleString('en-US')} bytes): remove risks that are no longer needed, then save again.`
const bytesOf = (text: string) => new TextEncoder().encode(text).length
const isTime = (value: unknown): value is string => typeof value === 'string' && timePattern.test(value) && !Number.isNaN(Date.parse(value))
// A display name: 1 to 256 characters and never an e-mail address (RSK-05, RSK-07).
export const isRiskName = (value: unknown): value is string => typeof value === 'string' && value.trim() === value && value.length >= 1 && value.length <= maxRiskName && !emailPattern.test(value)
// The time of a save, UTC to the second.
export const riskStamp = (date: Date = new Date()) => `${date.toISOString().slice(0, 19)}Z`

// "r-" and 12 random lower-case letters and digits.
export function newRiskId(random: (count: number) => ArrayLike<number> = (count) => crypto.getRandomValues(new Uint8Array(count))): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = 'r-'
  // Values of 252 and more are drawn again, so every character is as likely as another.
  while (id.length < 14) for (const value of Array.from(random(16))) if (value < 252 && id.length < 14) id += letters[value % 36]
  return id
}

const onlyKeys = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every((key) => keys.includes(key))
function entryProblem(value: unknown): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'an entry is not a risk'
  const entry = value as Record<string, unknown>
  if (typeof entry.id !== 'string' || !idPattern.test(entry.id)) return 'a risk has no usable id'
  if ('removedAt' in entry || 'removedBy' in entry) return onlyKeys(entry, ['id', 'removedAt', 'removedBy']) && isTime(entry.removedAt) && isRiskName(entry.removedBy) ? '' : `the removed risk ${entry.id} is not usable`
  const where = `risk ${entry.id}`
  if (!onlyKeys(entry, ['id', 'title', 'description', 'features', 'by', 'at', 'status', 'changedAt', 'changedBy', 'closedAt', 'closedBy'])) return `${where} holds a field the file does not have`
  if (typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > maxRiskTitle) return `${where} needs a title of 1 to ${maxRiskTitle} characters`
  if (emailPattern.test(entry.title) || (typeof entry.description === 'string' && emailPattern.test(entry.description))) return `${where} holds an e-mail address`
  if (typeof entry.description !== 'string' || entry.description.length > maxRiskDescription) return `${where} has a description of more than ${maxRiskDescription.toLocaleString('en-US')} characters`
  if (!Array.isArray(entry.features) || entry.features.length > maxRiskFeatures) return `${where} names more than ${maxRiskFeatures} Features`
  const seen = new Set<number>()
  for (const item of entry.features as unknown[]) {
    const feature = item as Record<string, unknown> | null
    if (!feature || typeof feature !== 'object' || Array.isArray(feature) || !onlyKeys(feature, ['id', 'title']) || typeof feature.id !== 'number' || !Number.isSafeInteger(feature.id) || feature.id < 1 || seen.has(feature.id)
      || typeof feature.title !== 'string' || feature.title.length > maxRiskFeatureTitle) return `${where} names a Feature that is not usable`
    seen.add(feature.id)
  }
  if (!isRiskName(entry.by) || !isTime(entry.at)) return `${where} does not say who recorded it and when`
  if (entry.status !== 'open' && entry.status !== 'closed') return `${where} is neither open nor closed`
  if ((entry.changedAt === undefined) !== (entry.changedBy === undefined) || (entry.changedAt !== undefined && (!isTime(entry.changedAt) || !isRiskName(entry.changedBy)))) return `${where} does not say who changed it and when`
  const closed = entry.status === 'closed'
  if (closed ? !isTime(entry.closedAt) || !isRiskName(entry.closedBy) : entry.closedAt !== undefined || entry.closedBy !== undefined) return `${where} does not say who closed it and when`
  return ''
}
const ordered = (entry: RiskEntry): RiskEntry => isRemoved(entry) ? { id: entry.id, removedAt: entry.removedAt, removedBy: entry.removedBy } : {
  id: entry.id, title: entry.title, description: entry.description, features: entry.features.map((feature) => ({ id: feature.id, title: feature.title })), by: entry.by, at: entry.at, status: entry.status,
  ...(entry.changedAt ? { changedAt: entry.changedAt, changedBy: entry.changedBy } : {}), ...(entry.status === 'closed' ? { closedAt: entry.closedAt, closedBy: entry.closedBy } : {}),
}
const timeOf = (entry: RiskEntry) => isRemoved(entry) ? entry.removedAt : entry.at

// RSK-05: the file read strictly. A missing or empty file is an empty list; anything else that is not the file — not
// JSON, another schema or kind, too many entries, too large, an entry that breaks a rule, an id twice — throws an Error
// saying why, and the caller uses nothing of it and saves nothing over it.
export function parseRisks(text: string | null | undefined): RisksFile {
  if (text == null || !text.trim()) return emptyRisks()
  if (bytesOf(text) > maxRisksBytes) throw new Error(`it is larger than ${maxRisksBytes.toLocaleString('en-US')} bytes`)
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('it is not JSON') }
  const file = value as Record<string, unknown> | null
  if (!file || typeof file !== 'object' || Array.isArray(file)) throw new Error('it is not a risks file')
  if (file.schema !== 1) throw new Error('it has another schema (this app reads schema 1)')
  if (file.kind !== risksKind) throw new Error(`it is not of the kind "${risksKind}"`)
  if (!onlyKeys(file, ['schema', 'kind', 'risks']) || !Array.isArray(file.risks)) throw new Error('it has no list of risks')
  if (file.risks.length > maxRisks) throw new Error(`it holds more than ${maxRisks.toLocaleString('en-US')} entries`)
  const ids = new Set<string>()
  for (const entry of file.risks as unknown[]) {
    const problem = entryProblem(entry)
    if (problem) throw new Error(problem)
    const id = (entry as RiskEntry).id
    if (ids.has(id)) throw new Error(`the id ${id} is there twice`)
    ids.add(id)
  }
  return { schema: 1, kind: risksKind, risks: (file.risks as RiskEntry[]).map(ordered) }
}
// The file's text: the entries by their time, then id (so two computers write the same text for the same risks).
// Refused (an Error with the reason) when it is not a usable file or passes a limit of RSK-05.
export function serializeRisks(file: RisksFile): string {
  if (file.risks.length > maxRisks) throw new Error(full)
  const risks = file.risks.map(ordered).sort((a, b) => timeOf(a).localeCompare(timeOf(b)) || a.id.localeCompare(b.id))
  const text = `${JSON.stringify({ schema: 1, kind: risksKind, risks }, null, 1)}\n`
  if (bytesOf(text) > maxRisksBytes) throw new Error(full)
  parseRisks(text)
  return text
}

// RSK-06 (GIT-17): two saves meanwhile, merged by the risks' id — a risk only one side added or changed is kept, where
// both changed the same risk the later save wins, and a removal always wins (RSK-09: a save made meanwhile cannot bring
// a removed risk back). Never a save over a file that cannot be used, and never one that passes the limits: both throw,
// so nothing is written.
export const mergeRisksText: Merge = (baseText, mineText, theirsText, mineLater) => {
  let theirs: RisksFile
  try { theirs = parseRisks(theirsText) } catch (failure) { throw new Error(`Not saved: the risks file in Git storage cannot be used (${failure instanceof Error ? failure.message : String(failure)}). Nothing was saved over it.`) }
  const mine = parseRisks(mineText)
  let base: RisksFile | null = null
  try { base = baseText ? parseRisks(baseText) : null } catch { base = null }
  const byId = (file: RisksFile | null) => file ? Object.fromEntries(file.risks.map((entry) => [entry.id, entry])) : null
  const mineById = byId(mine)!, theirsById = byId(theirs)!
  const merged = mergeKeyed<RiskEntry>(byId(base), mineById, theirsById, mineLater)
  for (const id of Object.keys(merged)) {
    const gone = [theirsById[id], mineById[id]].find((entry) => entry && isRemoved(entry))
    if (gone) merged[id] = gone
  }
  return serializeRisks({ schema: 1, kind: risksKind, risks: Object.values(merged) })
}

// ---- recording and changing (RSK-02, RSK-06, RSK-09) ----
export interface RiskDraft { title: string; description: string; features: RiskFeature[] }
export const emptyDraft = (): RiskDraft => ({ title: '', description: '', features: [] })
export const draftHasText = (draft: RiskDraft) => Boolean(draft.title.trim() || draft.description.trim() || draft.features.length)
// RSK-02: why the drafts cannot be saved yet, as the visible text next to Save to Git ('' = they can).
export function draftsProblem(drafts: readonly RiskDraft[]): string {
  const name = (index: number) => drafts.length > 1 ? `Risk ${index + 1}` : 'The risk'
  for (const [index, draft] of drafts.entries()) {
    if (!draft.title.trim()) return `${name(index)} has no title.`
    if (draft.title.trim().length > maxRiskTitle) return `${name(index)}: the title may be up to ${maxRiskTitle} characters (it has ${draft.title.trim().length}).`
    if (draft.description.trim().length > maxRiskDescription) return `${name(index)}: the description may be up to ${maxRiskDescription.toLocaleString('en-US')} characters (it has ${draft.description.trim().length.toLocaleString('en-US')}).`
    if (draft.features.length > maxRiskFeatures) return `${name(index)}: at most ${maxRiskFeatures} Features can be chosen.`
  }
  return ''
}
// A draft as it is stored: trimmed, the Features by ID once, each with a title of at most 300 characters. Refused with
// the reason when a limit is passed or a text looks like a secret (STT-06) — the text itself is never in the message.
function cleanDraft(draft: RiskDraft, label: string): RiskDraft {
  const title = draft.title.replace(/\s+/g, ' ').trim(), description = draft.description.trim()
  const problem = draftsProblem([{ ...draft, title, description }])
  if (problem) throw new Error(`Not saved: ${problem.replace(/^The risk/, label)}`)
  // RSK-05: no e-mail address in the file — also not typed into the text (the text itself is never in the message).
  if (emailPattern.test(title) || emailPattern.test(description)) throw new Error(`Not saved: ${label} holds an e-mail address. Name people by their name only.`)
  const found = secretIn([title, description, ...draft.features.map((feature) => feature.title)].join('\n'))
  if (found) throw new Error(`Not saved: ${label} holds what looks like ${found}. Never put a PAT or a token in a risk.`)
  const features = [...new Map(draft.features.map((feature) => [feature.id, { id: feature.id, title: feature.title.replace(/\s+/g, ' ').trim().slice(0, maxRiskFeatureTitle) }])).values()].sort((a, b) => a.id - b.id)
  if (features.some((feature) => !Number.isSafeInteger(feature.id) || feature.id < 1)) throw new Error(`Not saved: ${label} names a Feature without a usable ID.`)
  return { title, description, features }
}
const nameOf = (name: string) => { const clean = name.replace(/\s+/g, ' ').trim(); if (!isRiskName(clean)) throw new Error('Not saved: your name is not known yet, and a risk is always stored with who recorded it.'); return clean }
const checked = (file: RisksFile): RisksFile => { serializeRisks(file); return file }
const withRisk = (file: RisksFile, id: string, change: (risk: Risk) => RiskEntry): RisksFile => {
  const found = file.risks.find((entry) => entry.id === id)
  if (!found || isRemoved(found)) throw new Error('Not saved: this risk is no longer in the list (someone removed it).')
  return checked({ ...file, risks: file.risks.map((entry) => entry === found ? change(found) : entry) })
}
// RSK-06: the file with the drafts added as open risks of `by`. ids: the new ids (tests); else random.
export function addRisks(file: RisksFile, drafts: readonly RiskDraft[], by: string, at: string, ids: string[] = []): RisksFile {
  const who = nameOf(by)
  if (!drafts.length) throw new Error('Not saved: there is no risk to save.')
  if (file.risks.length + drafts.length > maxRisks) throw new Error(full)
  const taken = new Set(file.risks.map((entry) => entry.id))
  const added = drafts.map((draft, index): Risk => {
    let id = ids[index] ?? newRiskId()
    while (taken.has(id)) id = newRiskId()
    taken.add(id)
    return { id, ...cleanDraft(draft, drafts.length > 1 ? `Risk ${index + 1}` : 'The risk'), by: who, at, status: 'open' }
  })
  return checked({ ...file, risks: [...file.risks, ...added] })
}
export const changeRisk = (file: RisksFile, id: string, draft: RiskDraft, by: string, at: string) => withRisk(file, id, (risk) => ({ ...risk, ...cleanDraft(draft, 'The risk'), changedAt: at, changedBy: nameOf(by) }))
export const closeRisk = (file: RisksFile, id: string, by: string, at: string) => withRisk(file, id, (risk) => ({ ...risk, status: 'closed', closedAt: at, closedBy: nameOf(by) }))
export const reopenRisk = (file: RisksFile, id: string, by: string, at: string) => withRisk(file, id, (risk) => ({ id: risk.id, title: risk.title, description: risk.description, features: risk.features, by: risk.by, at: risk.at, status: 'open', changedAt: at, changedBy: nameOf(by) }))
// RSK-09: a removed risk keeps only its id, when and by whom.
export const removeRisk = (file: RisksFile, id: string, by: string, at: string) => withRisk(file, id, (risk) => ({ id: risk.id, removedAt: at, removedBy: nameOf(by) }))
// RSK-06: the commit message of a save.
export type RiskSave = 'recorded' | 'changed' | 'closed' | 'reopened' | 'removed'
export const riskCommitMessage = (kind: RiskSave, count: number, name: string) => `Risks: ${count} ${kind} by ${name.replace(/[[\]<>]/g, ' ').replace(/\s+/g, ' ').trim()}`

// ---- rights (RSK-09) ----
const person = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase()
export const recordedBy = (risk: Pick<Risk, 'by'>, name: string) => Boolean(person(name)) && person(risk.by) === person(name)
// The recorder (their display name, letter case and outer spaces ignored): Change, Close / Reopen and Remove on their
// own; the holders of PI Review Meeting: conduct: Close / Reopen and Remove on every risk, never Change.
export function riskRights(risk: Pick<Risk, 'by'>, viewer: { name: string; conduct: boolean }) {
  const own = recordedBy(risk, viewer.name)
  return { change: own, close: own || viewer.conduct, remove: own || viewer.conduct }
}

// ---- the list everyone sees (RSK-08) ----
// Every risk that is not removed: open first, newest first.
export const listedRisks = (file: RisksFile): Risk[] => liveRisks(file).sort((a, b) => Number(a.status === 'closed') - Number(b.status === 'closed') || b.at.localeCompare(a.at) || a.id.localeCompare(b.id))
export const openRiskCount = (file: RisksFile) => liveRisks(file).filter((risk) => risk.status === 'open').length
export const featureTitles = (risk: Pick<Risk, 'features'>) => [...risk.features].sort((a, b) => a.id - b.id).map((feature) => feature.title || `#${feature.id}`).join(', ')

// ---- suggested titles (RSK-03) ----
// Titles that differ only in letter case, spaces or a final full stop, colon, semicolon or exclamation mark are one
// (the rule of PIR-199, themeKey of the PI Review Meeting).
export const riskTitleKey = (title: string) => title.replace(/\s+/g, ' ').trim().replace(/[.;:!]+$/, '').trim().toLowerCase()
export interface RiskSuggestion { title: string; count: number }
// The titles of the risks that are not removed (open and closed): one per key, in the spelling recorded first, with how
// many risks use it; most used first, then by title (letter case ignored); 50 at most.
export function titleSuggestions(file: RisksFile, limit = maxRiskSuggestions): RiskSuggestion[] {
  const byKey = new Map<string, RiskSuggestion>()
  for (const risk of liveRisks(file).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const key = riskTitleKey(risk.title)
    if (!key) continue
    const found = byKey.get(key)
    if (found) found.count += 1; else byKey.set(key, { title: risk.title.replace(/\s+/g, ' ').trim(), count: 1 })
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count || a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.title.localeCompare(b.title)).slice(0, limit)
}
export const suggestionHint = (count: number) => `${count} ${count === 1 ? 'risk' : 'risks'}`

// ---- the Features a risk can name (RSK-04) ----
export interface FeatureItem { id: number; title: string; workItemType: string; state: string; assignedTo?: string; assignedToEmail?: string }
// The Features (not Removed) of the loaded data, once per ID: those assigned to the person first, then the others, by ID.
export function featureChoices(items: readonly FeatureItem[], me: { email?: string; name?: string }): RiskFeature[] {
  const email = (me.email ?? '').trim().toLowerCase(), name = person(me.name ?? '')
  const mine = (item: FeatureItem) => Boolean((email && (item.assignedToEmail ?? '').trim().toLowerCase() === email) || (name && person(item.assignedTo ?? '') === name))
  const features = [...new Map(items.filter((item) => item.workItemType === 'Feature' && item.state !== 'Removed' && Number.isSafeInteger(item.id) && item.id > 0).map((item) => [item.id, item])).values()]
  return features.sort((a, b) => Number(mine(b)) - Number(mine(a)) || a.id - b.id).map((item) => ({ id: item.id, title: item.title.replace(/\s+/g, ' ').trim().slice(0, maxRiskFeatureTitle) }))
}
export const featureLabel = (feature: RiskFeature) => `#${feature.id} ${feature.title}`.trim()

// ---- when a risk cannot be saved (RSK-07) ----
export interface RiskEnv { viewingAs: boolean; isSample: boolean; connected: boolean; readOnly: boolean; loaded: boolean; fileError: string; name: string }
// Why Save to Git (and Change, Close, Reopen, Remove) is disabled, as visible text ('' = a risk can be saved).
export function riskBlocked(env: RiskEnv): string {
  if (env.viewingAs) return 'Viewing as someone else: read only — no risk is recorded or changed. Exit View as to record your own.'
  if (env.isSample) return 'Synthetic sample data is loaded: risks are not saved to Git.'
  if (!env.connected) return 'Connect Git storage (My settings → Servers and PATs) to record risks: they are kept in Git storage for everyone.'
  if (env.readOnly) return 'View only: your Git token can read but not save, so risks cannot be recorded with it.'
  if (env.fileError) return `The risks file in Git storage cannot be used (${env.fileError}): nothing is saved over it. Ask a Tool Owner to repair ${risksFile}.`
  if (!env.loaded) return 'Reading the risks from Git storage…'
  if (!isRiskName(env.name.replace(/\s+/g, ' ').trim())) return 'Your name is not known yet: set your work email (My settings) and fetch the Time Writing data, so the app knows the name Azure DevOps has for you. A risk is always stored with who recorded it, and an e-mail address is never used in its place.'
  return ''
}
// RSK-08: why the list cannot be shown ('' = it can).
export function risksListNote(env: Pick<RiskEnv, 'isSample' | 'connected' | 'loaded' | 'fileError'>): string {
  if (env.isSample) return 'Synthetic sample data is loaded: the risks in Git storage are not read.'
  if (!env.connected) return 'The risks are kept in Git storage, which is not connected (My settings → Servers and PATs).'
  if (env.fileError) return `The risks file in Git storage cannot be used (${env.fileError}).`
  return env.loaded ? '' : 'Reading the risks from Git storage…'
}

// ---- the monthly question (RSK-10, RSK-11) ----
export const riskAskedKey = 'demand-planning-risk-asked-v1'
export const maxRiskAskedPeople = 20
// The calendar month of the computer's own date ("2026-12") and its name ("December 2026").
export const riskMonth = (date: Date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
export const riskMonthName = (month: string) => { const [year, number] = month.split('-').map(Number); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][number - 1] ?? ''} ${year}`.trim() }
const askedEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const askedMonth = /^\d{4}-(?:0[1-9]|1[0-2])$/
const ownerOf = (email: string) => email.trim().toLowerCase()
export interface RiskAsked { schema: 1; people: Record<string, string> }
// The marks of this browser, read strictly: anything unreadable counts as not answered.
export function parseRiskAsked(raw: string | null | undefined): RiskAsked {
  const empty: RiskAsked = { schema: 1, people: {} }
  if (!raw || raw.length > 10000) return empty
  let value: unknown
  try { value = JSON.parse(raw) } catch { return empty }
  const file = value as { schema?: unknown; people?: unknown } | null
  if (!file || typeof file !== 'object' || file.schema !== 1 || !file.people || typeof file.people !== 'object' || Array.isArray(file.people)) return empty
  const people: Record<string, string> = {}
  for (const [email, month] of Object.entries(file.people as Record<string, unknown>)) {
    const key = ownerOf(email)
    if (!askedEmail.test(key) || key.length > 254 || typeof month !== 'string' || !askedMonth.test(month)) continue
    people[key] = month
  }
  return { schema: 1, people: Object.fromEntries(Object.entries(people).slice(-maxRiskAskedPeople)) }
}
export const answeredMonth = (asked: RiskAsked, email: string) => asked.people[ownerOf(email)] ?? ''
// The marks with the person's month answered — theirs last, the oldest of more than 20 people dropped.
export function withAnswered(asked: RiskAsked, email: string, month: string): RiskAsked {
  const key = ownerOf(email)
  if (!askedEmail.test(key) || !askedMonth.test(month)) return asked
  const others = Object.entries(asked.people).filter(([person]) => person !== key)
  return { schema: 1, people: Object.fromEntries([...others, [key, month]].slice(-maxRiskAskedPeople)) }
}
// RSK-10: whether the question is asked now — only when a risk could be saved (RSK-07), the person is known by their
// work e-mail, the month is not answered, it was not asked in this page load, and nothing it waits for is open.
export function riskQuestionDue(input: { blocked: string; email: string; month: string; answered: string; askedThisLoad: boolean; waiting: boolean }): boolean {
  return !input.blocked && askedEmail.test(ownerOf(input.email)) && askedMonth.test(input.month) && input.answered !== input.month && !input.askedThisLoad && !input.waiting
}

// ---- the Risks slide of the PI Review Meeting (PIR-204) ----
export interface MeetingRisk { id: string; title: string; description: string; features: RiskFeature[]; by: string; at: string }
// The open risks that name at least one of these Features or no Feature — closed and removed risks, and risks that name
// only other Features, are left out — by the recorder's name, then the time recorded (oldest first), then the id.
export function risksForMeeting(file: RisksFile, featureIds: readonly number[]): MeetingRisk[] {
  const ids = new Set(featureIds)
  return liveRisks(file).filter((risk) => risk.status === 'open' && (!risk.features.length || risk.features.some((feature) => ids.has(feature.id))))
    .sort((a, b) => person(a.by).localeCompare(person(b.by)) || a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
    .map((risk) => ({ id: risk.id, title: risk.title, description: risk.description, features: [...risk.features].sort((a, b) => a.id - b.id).map((feature) => ({ ...feature })), by: risk.by, at: risk.at }))
}
