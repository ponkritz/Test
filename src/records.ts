import { mergeKeyed, type Merge } from './gitSaveQueue.ts'
import { secretIn } from './myStoryTemplates.ts'

// RSK-05…RSK-09, IMP-02…IMP-05, AII-02…AII-06 Shared records: what every person records for everyone — project risks,
// scopes for improvement, AI initiatives — is one mechanism with a descriptor per kind (RecordSpec): one file of the Git
// data repository per kind, its strict read, the merge of two saves by id (a removal always wins), the limits, the
// rights, the suggested titles (and tools) and why nothing can be saved. Everything here is pure, and loaded on demand
// (NFR-08). A file never holds an e-mail address, an identity id, a PAT or a token: display names only.
export const maxRecords = 1000
export const maxRecordsBytes = 900_000
export const maxRecordTitle = 120
export const maxRecordDescription = 2000
export const maxRecordFeatures = 20
export const maxRecordFeatureTitle = 300
export const maxRecordName = 256
export const maxRecordSuggestions = 50
// AII-03, AII-02: the tool of an AI initiative (a name) and its benefit (one line).
export const maxRecordTool = 80
export const maxRecordBenefit = 200

// One kind of record. key: the kind as useGitStorage knows it (its fixed path and merge). The words build every text:
// one / many ("risk" / "risks"), a ("a risk"), One / Many ("Risk" as the name of a block, "Risks" as the commit's and
// the pop-up's area), short (the hint of a suggestion: "3 risks"), field (the title's label), record (the pop-up's
// title) and button (the name of the button that opens it).
export interface RecordSpec {
  key: 'risks' | 'improvements' | 'initiatives'
  file: string; kind: string; list: string; prefix: string
  one: string; many: string; a: string; One: string; Many: string; short: readonly [string, string]; field: string; record: string; button: string
  // Absent: open / closed, with Close and Reopen. Else the statuses as [value, label] — a new record starts at the
  // first, the last is the one that ends it — changed with Change… only (AII-02, AII-06).
  statuses?: readonly (readonly [string, string])[]
  // AII-03: the kind has a Tool (required) and a Benefit (optional); the tools offered before any is recorded.
  starters?: readonly string[]
  // PIR-204: the open records are a slide of the PI Review Meeting (risks only).
  meeting?: boolean
  // A Feature title that holds an e-mail address is refused, at the save and at the read. Not for risks/risks.json:
  // its read is released as it is (RSK-05), so this version must not refuse a file a released version wrote.
  featureMail?: boolean
}

export interface RecordFeature { id: number; title: string }
export interface RecordItem {
  id: string; title: string; description: string; features: RecordFeature[]; by: string; at: string; status: string
  tool?: string; benefit?: string; changedAt?: string; changedBy?: string; closedAt?: string; closedBy?: string
}
export interface RemovedRecord { id: string; removedAt: string; removedBy: string }
export interface RecordDraft { title: string; description: string; features: RecordFeature[]; tool?: string; status?: string; benefit?: string }
export type RecordSave = 'recorded' | 'changed' | 'closed' | 'reopened' | 'removed'
export interface RecordSuggestion { title: string; count: number }
// REC-07: the optional fields of a kind's form and how each is set up — shown and optional (as released), shown and
// required, or hidden. The title (and an AI initiative's Tool and Status) is not set up: it is always shown.
export type RecordField = 'description' | 'features' | 'benefit'
export type FieldMode = 'optional' | 'required' | 'hidden'
export type RecordFields = Partial<Record<RecordField, FieldMode>>
export const modeOf = (fields: RecordFields | undefined, field: RecordField): FieldMode => fields?.[field] ?? 'optional'
export interface RecordEnv { viewingAs: boolean; isSample: boolean; connected: boolean; readOnly: boolean; loaded: boolean; fileError: string; name: string }

const timePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
const emailPattern = /[^\s@]+@[^\s@]+\.[^\s@]+/
const bytesOf = (text: string) => new TextEncoder().encode(text).length
const isTime = (value: unknown): value is string => typeof value === 'string' && timePattern.test(value) && !Number.isNaN(Date.parse(value))
const onlyKeys = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every((key) => keys.includes(key))
const line = (text: string | undefined) => (text ?? '').replace(/\s+/g, ' ').trim()
const person = (name: string) => line(name).toLowerCase()
const thousands = (value: number) => value.toLocaleString('en-US')
// A display name: 1 to 256 characters and never an e-mail address.
export const isRecordName = (value: unknown): value is string => typeof value === 'string' && value.trim() === value && value.length >= 1 && value.length <= maxRecordName && !emailPattern.test(value)
// The time of a save, UTC to the second.
// The text of a save that failed, starting with "Not saved" (the Record pop-up and the kind's page).
export const recordReason = (failure: unknown) => { const text = failure instanceof Error ? failure.message : String(failure); return /^Not saved/.test(text) ? text : `Not saved: ${text}` }
export const recordStamp = (date: Date = new Date()) => `${date.toISOString().slice(0, 19)}Z`
export const isRemovedRecord = (entry: object): entry is RemovedRecord => 'removedAt' in entry
// The prefix, "-" and 12 random lower-case letters and digits.
export function newRecordId(prefix: string, random: (count: number) => ArrayLike<number> = (count) => crypto.getRandomValues(new Uint8Array(count))): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789', length = prefix.length + 13
  let id = `${prefix}-`
  // Values of 252 and more are drawn again, so every character is as likely as another.
  while (id.length < length) for (const value of Array.from(random(16))) if (value < 252 && id.length < length) id += letters[value % 36]
  return id
}
export const recordedBy = (entry: { by: string }, name: string) => Boolean(person(name)) && person(entry.by) === person(name)
export const featureTitles = (entry: { features: RecordFeature[] }) => [...entry.features].sort((a, b) => a.id - b.id).map((feature) => feature.title || `#${feature.id}`).join(', ')
// Texts that differ only in letter case, spaces or a final full stop, colon, semicolon or exclamation mark are one
// (the rule of PIR-199, themeKey of the PI Review Meeting).
export const recordTitleKey = (title: string) => line(title).replace(/[.;:!]+$/, '').trim().toLowerCase()
// One suggestion per key, in the spelling recorded first, with how many records use it; most used first, then by text
// (letter case ignored).
function folded(entries: readonly RecordItem[], text: (entry: RecordItem) => string | undefined): RecordSuggestion[] {
  const byKey = new Map<string, RecordSuggestion>()
  for (const entry of [...entries].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const value = line(text(entry)), key = recordTitleKey(value)
    if (!key) continue
    const found = byKey.get(key)
    if (found) found.count += 1; else byKey.set(key, { title: value, count: 1 })
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count || a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.title.localeCompare(b.title))
}

// ---- the Features a record can name (RSK-04) ----
export interface FeatureItem { id: number; title: string; workItemType: string; state: string; assignedTo?: string; assignedToEmail?: string }
// The Features (not Removed) of the loaded data, once per ID: those assigned to the person first, then the others, by ID.
export function featureChoices(items: readonly FeatureItem[], me: { email?: string; name?: string }): RecordFeature[] {
  const email = (me.email ?? '').trim().toLowerCase(), name = person(me.name ?? '')
  const mine = (item: FeatureItem) => Boolean((email && (item.assignedToEmail ?? '').trim().toLowerCase() === email) || (name && person(item.assignedTo ?? '') === name))
  const features = [...new Map(items.filter((item) => item.workItemType === 'Feature' && item.state !== 'Removed' && Number.isSafeInteger(item.id) && item.id > 0).map((item) => [item.id, item])).values()]
  return features.sort((a, b) => Number(mine(b)) - Number(mine(a)) || a.id - b.id).map((item) => ({ id: item.id, title: line(item.title).slice(0, maxRecordFeatureTitle) }))
}
export const featureLabel = (feature: RecordFeature) => `#${feature.id} ${feature.title}`.trim()

// Everything of one kind: E is its record, F its file ({ schema: 1, kind, [spec.list]: (E | RemovedRecord)[] }).
function build<E extends RecordItem, F extends object>(spec: RecordSpec) {
  type Entry = E | RemovedRecord
  const { one, many, a, statuses } = spec
  const A = `${a[0].toUpperCase()}${a.slice(1)}`, aFile = `${a.split(' ')[0]} ${many} file`
  const withTool = Boolean(spec.starters)
  const first = statuses?.[0][0] ?? 'open', ended = statuses?.at(-1)?.[0] ?? 'closed'
  const idPattern = new RegExp(`^${spec.prefix}-[a-z0-9]{12}$`)
  const keys = ['id', 'title', 'description', 'features', ...(withTool ? ['tool', 'benefit'] : []), 'by', 'at', 'status', 'changedAt', 'changedBy', ...(statuses ? [] : ['closedAt', 'closedBy'])]
  const full = `The ${many} file is full (${thousands(maxRecords)} ${many} or ${thousands(maxRecordsBytes)} bytes): remove ${many} that are no longer needed, then save again.`
  const entriesOf = (file: F) => (file as Record<string, unknown>)[spec.list] as Entry[]
  const fileOf = (entries: Entry[]) => ({ schema: 1, kind: spec.kind, [spec.list]: entries }) as unknown as F
  const empty = (): F => fileOf([])
  // The records that are not removed, in the file's order.
  const live = (file: F): E[] => entriesOf(file).filter((entry): entry is E => !isRemovedRecord(entry))
  const newId = (random?: (count: number) => ArrayLike<number>) => newRecordId(spec.prefix, random)

  function entryProblem(value: unknown): string {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return `an entry is not ${a}`
    const entry = value as Record<string, unknown>
    if (typeof entry.id !== 'string' || !idPattern.test(entry.id)) return `${a} has no usable id`
    if ('removedAt' in entry || 'removedBy' in entry) return onlyKeys(entry, ['id', 'removedAt', 'removedBy']) && isTime(entry.removedAt) && isRecordName(entry.removedBy) ? '' : `the removed ${one} ${entry.id} is not usable`
    const where = `${one} ${entry.id}`
    if (!onlyKeys(entry, keys)) return `${where} holds a field the file does not have`
    if (typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > maxRecordTitle) return `${where} needs a title of 1 to ${maxRecordTitle} characters`
    if ([entry.title, entry.description, entry.tool, entry.benefit].some((text) => typeof text === 'string' && emailPattern.test(text))) return `${where} holds an e-mail address`
    if (typeof entry.description !== 'string' || entry.description.length > maxRecordDescription) return `${where} has a description of more than ${thousands(maxRecordDescription)} characters`
    if (!Array.isArray(entry.features) || entry.features.length > maxRecordFeatures) return `${where} names more than ${maxRecordFeatures} Features`
    const seen = new Set<number>()
    for (const item of entry.features as unknown[]) {
      const feature = item as Record<string, unknown> | null
      if (!feature || typeof feature !== 'object' || Array.isArray(feature) || !onlyKeys(feature, ['id', 'title']) || typeof feature.id !== 'number' || !Number.isSafeInteger(feature.id) || feature.id < 1 || seen.has(feature.id)
        || typeof feature.title !== 'string' || feature.title.length > maxRecordFeatureTitle) return `${where} names a Feature that is not usable`
      if (spec.featureMail && emailPattern.test(feature.title)) return `${where} holds an e-mail address`
      seen.add(feature.id)
    }
    if (withTool && (typeof entry.tool !== 'string' || !entry.tool.trim() || entry.tool.length > maxRecordTool)) return `${where} needs a tool of 1 to ${maxRecordTool} characters`
    if (withTool && (typeof entry.benefit !== 'string' || entry.benefit.length > maxRecordBenefit)) return `${where} has a benefit of more than ${maxRecordBenefit} characters`
    if (!isRecordName(entry.by) || !isTime(entry.at)) return `${where} does not say who recorded it and when`
    if (statuses ? !statuses.some(([status]) => status === entry.status) : entry.status !== 'open' && entry.status !== 'closed') return statuses ? `${where} has a status that is not ${statuses.map(([status]) => `"${status}"`).join(', ')}` : `${where} is neither open nor closed`
    if ((entry.changedAt === undefined) !== (entry.changedBy === undefined) || (entry.changedAt !== undefined && (!isTime(entry.changedAt) || !isRecordName(entry.changedBy)))) return `${where} does not say who changed it and when`
    if (statuses) return ''
    const closed = entry.status === 'closed'
    if (closed ? !isTime(entry.closedAt) || !isRecordName(entry.closedBy) : entry.closedAt !== undefined || entry.closedBy !== undefined) return `${where} does not say who closed it and when`
    return ''
  }
  // An entry with its fields in the file's order.
  const ordered = (entry: Entry): Entry => isRemovedRecord(entry) ? { id: entry.id, removedAt: entry.removedAt, removedBy: entry.removedBy } : {
    id: entry.id, title: entry.title, description: entry.description, features: entry.features.map((feature) => ({ id: feature.id, title: feature.title })),
    ...(withTool ? { tool: entry.tool, status: entry.status, benefit: entry.benefit } : {}), by: entry.by, at: entry.at, ...(withTool ? {} : { status: entry.status }),
    ...(entry.changedAt ? { changedAt: entry.changedAt, changedBy: entry.changedBy } : {}), ...(!statuses && entry.status === 'closed' ? { closedAt: entry.closedAt, closedBy: entry.closedBy } : {}),
  } as E
  const timeOf = (entry: Entry) => isRemovedRecord(entry) ? entry.removedAt : entry.at

  // The file read strictly. A missing or empty file is an empty list; anything else that is not the file — not JSON,
  // another schema or kind, too many entries, too large, an entry that breaks a rule, an id twice — throws an Error
  // saying why, and the caller uses nothing of it and saves nothing over it.
  function parse(text: string | null | undefined): F {
    if (text == null || !text.trim()) return empty()
    if (bytesOf(text) > maxRecordsBytes) throw new Error(`it is larger than ${thousands(maxRecordsBytes)} bytes`)
    let value: unknown
    try { value = JSON.parse(text) } catch { throw new Error('it is not JSON') }
    const file = value as Record<string, unknown> | null
    if (!file || typeof file !== 'object' || Array.isArray(file)) throw new Error(`it is not ${aFile}`)
    if (file.schema !== 1) throw new Error('it has another schema (this app reads schema 1)')
    if (file.kind !== spec.kind) throw new Error(`it is not of the kind "${spec.kind}"`)
    const list = file[spec.list]
    if (!onlyKeys(file, ['schema', 'kind', spec.list]) || !Array.isArray(list)) throw new Error(`it has no list of ${many}`)
    if (list.length > maxRecords) throw new Error(`it holds more than ${thousands(maxRecords)} entries`)
    const ids = new Set<string>()
    for (const entry of list as unknown[]) {
      const problem = entryProblem(entry)
      if (problem) throw new Error(problem)
      const id = (entry as Entry).id
      if (ids.has(id)) throw new Error(`the id ${id} is there twice`)
      ids.add(id)
    }
    return fileOf((list as Entry[]).map(ordered))
  }
  // The file's text: the entries by their time, then id (so two computers write the same text for the same records).
  // Refused (an Error with the reason) when it is not a usable file or passes a limit.
  function serialize(file: F): string {
    if (entriesOf(file).length > maxRecords) throw new Error(full)
    const entries = entriesOf(file).map(ordered).sort((x, y) => timeOf(x).localeCompare(timeOf(y)) || x.id.localeCompare(y.id))
    const text = `${JSON.stringify(fileOf(entries), null, 1)}\n`
    if (bytesOf(text) > maxRecordsBytes) throw new Error(full)
    parse(text)
    return text
  }
  // GIT-17: two saves meanwhile, merged by the records' id — a record only one side added or changed is kept, where
  // both changed the same one the later save wins, and a removal always wins (a save made meanwhile cannot bring a
  // removed record back). Never a save over a file that cannot be used, and never one that passes the limits: both
  // throw, so nothing is written.
  const mergeText: Merge = (baseText, mineText, theirsText, mineLater) => {
    let theirs: F
    try { theirs = parse(theirsText) } catch (failure) { throw new Error(`Not saved: the ${many} file in Git storage cannot be used (${failure instanceof Error ? failure.message : String(failure)}). Nothing was saved over it.`) }
    const mine = parse(mineText)
    let base: F | null = null
    try { base = baseText ? parse(baseText) : null } catch { base = null }
    const byId = (file: F | null) => file ? Object.fromEntries(entriesOf(file).map((entry) => [entry.id, entry])) : null
    const mineById = byId(mine)!, theirsById = byId(theirs)!
    const merged = mergeKeyed<Entry>(byId(base), mineById, theirsById, mineLater)
    for (const id of Object.keys(merged)) {
      const gone = [theirsById[id], mineById[id]].find((entry) => entry && isRemovedRecord(entry))
      if (gone) merged[id] = gone
    }
    return serialize(fileOf(Object.values(merged)))
  }

  // ---- recording and changing ----
  const emptyDraft = (): RecordDraft => ({ title: '', description: '', features: [], ...(withTool ? { tool: '', status: first, benefit: '' } : {}) })
  // Whether a block holds something the person typed or chose (the status is not text: it has a start value).
  const draftHasText = (draft: RecordDraft) => Boolean(draft.title.trim() || draft.description.trim() || draft.features.length || (draft.tool ?? '').trim() || (draft.benefit ?? '').trim())
  // REC-07: the setup's required fields count for a save only (never for the read).
  function problemOf(drafts: readonly RecordDraft[], name: (index: number) => string, fields?: RecordFields): string {
    for (const [index, draft] of drafts.entries()) {
      const title = draft.title.trim().length, description = draft.description.trim().length, tool = (draft.tool ?? '').trim().length, benefit = (draft.benefit ?? '').trim().length
      if (!title) return `${name(index)} has no title.`
      if (title > maxRecordTitle) return `${name(index)}: the title may be up to ${maxRecordTitle} characters (it has ${title}).`
      if (withTool && !tool) return `${name(index)} has no tool.`
      if (withTool && tool > maxRecordTool) return `${name(index)}: the tool may be up to ${maxRecordTool} characters (it has ${tool}).`
      if (statuses && !statuses.some(([status]) => status === draft.status)) return `${name(index)} has no status.`
      if (withTool && benefit > maxRecordBenefit) return `${name(index)}: the benefit may be up to ${maxRecordBenefit} characters (it has ${benefit}).`
      if (description > maxRecordDescription) return `${name(index)}: the description may be up to ${thousands(maxRecordDescription)} characters (it has ${thousands(description)}).`
      if (draft.features.length > maxRecordFeatures) return `${name(index)}: at most ${maxRecordFeatures} Features can be chosen.`
      if (withTool && modeOf(fields, 'benefit') === 'required' && !benefit) return `${name(index)} has no benefit.`
      if (modeOf(fields, 'description') === 'required' && !description) return `${name(index)} has no description.`
      if (modeOf(fields, 'features') === 'required' && !draft.features.length) return `${name(index)} has no Features.`
    }
    return ''
  }
  const blockName = (count: number, index: number) => count > 1 ? `${spec.One} ${index + 1}` : `The ${one}`
  // Why the drafts cannot be saved yet, as the visible text next to Save to Git ('' = they can).
  const draftsProblem = (drafts: readonly RecordDraft[], fields?: RecordFields) => problemOf(drafts, (index) => blockName(drafts.length, index), fields)
  // REC-07: a required Features field while no Features are loaded — nothing could be chosen ('' = not the case).
  const featuresMissing = (fields: RecordFields | undefined, choices: number) => modeOf(fields, 'features') === 'required' && !choices ? `No Features are loaded: Features are required for ${many}.` : ''
  // REC-07: a hidden field — a new record stores it empty ("", []) so the file keeps its format; a change keeps the value
  // the record already has (kept). The draft is otherwise as typed.
  const withHidden = (draft: RecordDraft, fields: RecordFields | undefined, kept?: RecordItem): RecordDraft => ({
    ...draft,
    ...(modeOf(fields, 'description') === 'hidden' ? { description: kept?.description ?? '' } : {}),
    ...(modeOf(fields, 'features') === 'hidden' ? { features: kept?.features ?? [] } : {}),
    ...(withTool && modeOf(fields, 'benefit') === 'hidden' ? { benefit: kept?.benefit ?? '' } : {}),
  })
  // The fields of the setup a save checks: a hidden one is never required.
  const savedFields = (fields: RecordFields | undefined): RecordFields | undefined => fields && Object.fromEntries(Object.entries(fields).filter(([, mode]) => mode === 'required')) as RecordFields
  // A draft as it is stored: trimmed, the Features by ID once, each with a title of at most 300 characters. Refused with
  // the reason when a limit is passed, a text holds an e-mail address or looks like a secret (STT-06) — in the title,
  // the description, the tool, the benefit and the Features' titles; the text itself is never in the message.
  function cleanDraft(draft: RecordDraft, label: string, fields?: RecordFields): RecordDraft {
    const clean: RecordDraft = { title: line(draft.title), description: draft.description.trim(), features: draft.features, ...(withTool ? { tool: line(draft.tool), status: draft.status ?? first, benefit: line(draft.benefit) } : {}) }
    const problem = problemOf([clean], () => label, savedFields(fields))
    if (problem) throw new Error(`Not saved: ${problem}`)
    const texts = [clean.title, clean.description, clean.tool ?? '', clean.benefit ?? '']
    if (texts.some((text) => emailPattern.test(text))) throw new Error(`Not saved: ${label} holds an e-mail address. Name people by their name only.`)
    if (spec.featureMail && draft.features.some((feature) => emailPattern.test(feature.title))) throw new Error(`Not saved: ${label} names a Feature whose title holds an e-mail address. Leave that Feature out.`)
    const found = secretIn([...texts, ...draft.features.map((feature) => feature.title)].join('\n'))
    if (found) throw new Error(`Not saved: ${label} holds what looks like ${found}. Never put a PAT or a token in ${a}.`)
    const features = [...new Map(draft.features.map((feature) => [feature.id, { id: feature.id, title: line(feature.title).slice(0, maxRecordFeatureTitle) }])).values()].sort((x, y) => x.id - y.id)
    if (features.some((feature) => !Number.isSafeInteger(feature.id) || feature.id < 1)) throw new Error(`Not saved: ${label} names a Feature without a usable ID.`)
    return { ...clean, features }
  }
  const nameOf = (name: string) => { const clean = line(name); if (!isRecordName(clean)) throw new Error(`Not saved: your name is not known yet, and ${a} is always stored with who recorded it.`); return clean }
  const checked = (file: F): F => { serialize(file); return file }
  const withEntry = (file: F, id: string, change: (entry: E) => Entry): F => {
    const found = entriesOf(file).find((entry) => entry.id === id)
    if (!found || isRemovedRecord(found)) throw new Error(`Not saved: this ${one} is no longer in the list (someone removed it).`)
    return checked({ ...file, [spec.list]: entriesOf(file).map((entry) => entry === found ? change(found) : entry) })
  }
  // The file with the drafts added as records of `by`, each at the first status. ids: the new ids (tests); else random.
  // fields (REC-07): the setup of the kind — a required field must be filled, a hidden one is stored empty.
  function add(file: F, drafts: readonly RecordDraft[], by: string, at: string, ids: string[] = [], fields?: RecordFields): F {
    const who = nameOf(by)
    if (!drafts.length) throw new Error(`Not saved: there is no ${one} to save.`)
    if (entriesOf(file).length + drafts.length > maxRecords) throw new Error(full)
    const taken = new Set(entriesOf(file).map((entry) => entry.id))
    const added = drafts.map((draft, index) => {
      let id = ids[index] ?? newId()
      while (taken.has(id)) id = newId()
      taken.add(id)
      return { id, status: first, ...cleanDraft(withHidden(draft, fields), blockName(drafts.length, index), fields), by: who, at } as E
    })
    return checked({ ...file, [spec.list]: [...entriesOf(file), ...added] })
  }
  // REC-02: a change by anyone keeps who recorded it (by, at) and stores who changed it and when.
  const change = (file: F, id: string, draft: RecordDraft, by: string, at: string, fields?: RecordFields) => withEntry(file, id, (entry) => ({ ...entry, ...cleanDraft(withHidden({ status: entry.status, ...draft }, fields, entry), `The ${one}`, fields), changedAt: at, changedBy: nameOf(by) }))
  const close = (file: F, id: string, by: string, at: string) => withEntry(file, id, (entry) => ({ ...entry, status: 'closed', closedAt: at, closedBy: nameOf(by) }))
  const reopen = (file: F, id: string, by: string, at: string) => withEntry(file, id, (entry) => ({ id: entry.id, title: entry.title, description: entry.description, features: entry.features, by: entry.by, at: entry.at, status: 'open', changedAt: at, changedBy: nameOf(by) }) as E)
  // A removed record keeps only its id, when and by whom.
  const remove = (file: F, id: string, by: string, at: string) => withEntry(file, id, (entry) => ({ id: entry.id, removedAt: at, removedBy: nameOf(by) }))
  // The commit message of a save; the name without [ ] < >, so it cannot pose as the "[by …]" suffix of a save.
  const commitMessage = (kind: RecordSave, count: number, name: string) => `${spec.Many}: ${count} ${kind} by ${name.replace(/[[\]<>]/g, ' ').replace(/\s+/g, ' ').trim()}`

  // ---- rights (REC-02, REC-05) ----
  // The recorder (their display name, letter case and outer spaces ignored) and the holders of the kind's manage
  // permission (risks.manage, improvements.manage, initiatives.manage): Change, Close / Reopen and Remove on every one —
  // the recorder on their own, a holder on everyone's. PI Review Meeting: conduct gives nothing here any more. A kind
  // with statuses of its own has no Close / Reopen.
  function rights(entry: { by: string }, viewer: { name: string; manage: boolean }) {
    const may = recordedBy(entry, viewer.name) || viewer.manage
    return { change: may, close: !statuses && may, remove: may }
  }

  // ---- the list everyone sees ----
  const isEnded = (entry: { status: string }) => entry.status === ended
  // Every record that is not removed: those not closed (not Stopped) first, newest first.
  const listed = (file: F): E[] => live(file).sort((x, y) => Number(isEnded(x)) - Number(isEnded(y)) || y.at.localeCompare(x.at) || x.id.localeCompare(y.id))
  const openCount = (file: F) => live(file).filter((entry) => !isEnded(entry)).length
  // REC-01, REC-03: the count of the page's panel — {all} counts every record that is not removed, wherever it is shown.
  const countText = (shown: number, file: F) => `${shown} of ${live(file).length} ${many} · ${openCount(file)} ${statuses ? `not ${(statuses.at(-1)?.[1] ?? '').toLowerCase()}` : 'open'}`
  const statusLabel = (status: string) => statuses?.find(([value]) => value === status)?.[1] ?? (status === 'closed' ? 'Closed' : 'Open')

  // ---- suggestions (RSK-03, AII-03) ----
  // The titles of the records that are not removed: 50 at most.
  const titleSuggestions = (file: F, limit = maxRecordSuggestions): RecordSuggestion[] => folded(live(file), (entry) => entry.title).slice(0, limit)
  // AII-03: the tools recorded, then the starters no record uses yet (count 0), 50 at most. null: the file was not read.
  function toolSuggestions(file: F | null, limit = maxRecordSuggestions): RecordSuggestion[] {
    const recorded = file ? folded(live(file), (entry) => entry.tool) : []
    const used = new Set(recorded.map((entry) => recordTitleKey(entry.title)))
    return [...recorded, ...(spec.starters ?? []).filter((tool) => !used.has(recordTitleKey(tool))).map((title) => ({ title, count: 0 }))].slice(0, limit)
  }
  const suggestionHint = (count: number) => `${count} ${spec.short[count === 1 ? 0 : 1]}`

  // ---- when nothing can be saved (RSK-07) ----
  // Why Save to Git (and Change, Close, Reopen, Remove) is disabled, as visible text ('' = a record can be saved).
  function blocked(env: RecordEnv): string {
    if (env.viewingAs) return `Viewing as someone else: read only — no ${one} is recorded or changed. Exit View as to record your own.`
    if (env.isSample) return `Synthetic sample data is loaded: ${many} are not saved to Git.`
    if (!env.connected) return `Connect Git storage (My settings → Servers and PATs) to record ${many}: they are kept in Git storage for everyone.`
    if (env.readOnly) return `View only: your Git token can read but not save, so ${many} cannot be recorded with it.`
    if (env.fileError) return `The ${many} file in Git storage cannot be used (${env.fileError}): nothing is saved over it. Ask a Tool Owner to repair ${spec.file}.`
    if (!env.loaded) return `Reading the ${many} from Git storage…`
    if (!isRecordName(line(env.name))) return `Your name is not known yet: set your work email (My settings) and fetch the Time Writing data, so the app knows the name Azure DevOps has for you. ${A} is always stored with who recorded it, and an e-mail address is never used in its place.`
    return ''
  }
  // Why the list cannot be shown ('' = it can).
  function listNote(env: Pick<RecordEnv, 'isSample' | 'connected' | 'loaded' | 'fileError'>): string {
    if (env.isSample) return `Synthetic sample data is loaded: the ${many} in Git storage are not read.`
    if (!env.connected) return `The ${many} are kept in Git storage, which is not connected (My settings → Servers and PATs).`
    if (env.fileError) return `The ${many} file in Git storage cannot be used (${env.fileError}).`
    return env.loaded ? '' : `Reading the ${many} from Git storage…`
  }
  return { spec, withTool, empty, live, newId, parse, serialize, mergeText, emptyDraft, draftHasText, draftsProblem, featuresMissing, withHidden, countText, add, change, close, reopen, remove, commitMessage, rights, isEnded, listed, openCount, statusLabel, titleSuggestions, toolSuggestions, suggestionHint, blocked, listNote }
}
// A kind with its own types erased: what the shared hook and pop-up work with, whatever the kind.
export type AnyRecords = ReturnType<typeof build<RecordItem, object>>
export function defineRecords<E extends RecordItem, F extends object>(spec: RecordSpec) {
  const kind = build<E, F>(spec)
  return { ...kind, any: kind as unknown as AnyRecords }
}
