import { useEffect, useMemo, useState } from 'react'
import { runInBackground } from '../backgroundJobs'
import type { AzureWorkItem } from '../domain'
import { formatDate, formatShortDate } from '../format'
import { featureChoices, featureLabel, featureTitles, maxRecordBenefit, maxRecordDescription, maxRecordFeatures, maxRecordTitle, maxRecordTool, recordStamp, type AnyRecords, type RecordDraft, type RecordFeature, type RecordItem, type RecordSuggestion } from '../records'
import type { RecordsStore } from '../useRecords'
import { DataTable, type DataColumn } from './DataTable'
import { MultiSelect } from './MultiSelect'
import { SearchSelect } from './SearchSelect'
import { SectionTabs } from './SectionTabs'
import { Modal, Notice, TablePanel, WriteBlocked } from './ui'

// RSK-02…RSK-09, IMP-02…IMP-05, AII-02…AII-06: the Record pop-up of the shared records — Record | All — for one kind
// (risks, scopes for improvement, AI initiatives): one form, one pop-up and one save for every kind; the kind
// (src/records.ts) gives the words, the fields and the rules. The pop-up is for one kind and has no control that
// changes it. Loaded on demand (NFR-08).
const reasonOf = (failure: unknown) => { const text = failure instanceof Error ? failure.message : String(failure); return /^Not saved/.test(text) ? text : `Not saved: ${text}` }
const own = 'Other — type your own'
interface Lists { titles: RecordSuggestion[]; tools: RecordSuggestion[]; choices: RecordFeature[] }

// One record's fields: the title (a line that suggests the titles recorded before), for a kind with a tool the Tool,
// the Status and the Benefit (AII-02), then Description and Features (RSK-02…RSK-04).
function RecordFields({ kind, draft, onChange, lists, label }: { kind: AnyRecords; draft: RecordDraft; onChange: (next: RecordDraft) => void; lists: Lists; label: string }) {
  const { spec } = kind
  const options = useMemo(() => lists.choices.map((feature): [string, string] => [String(feature.id), featureLabel(feature)]), [lists.choices])
  const chosen = draft.features.map((feature) => String(feature.id))
  const setFeatures = (keys: string[]) => onChange({ ...draft, features: keys.flatMap((key) => lists.choices.find((feature) => String(feature.id) === key) ?? []) })
  return <>
    <label>{spec.field}
      {lists.titles.length
        ? <SearchSelect own={own} label={`${label}: title`} listLabel={`Recorded ${spec.one} titles`} placeholder="Choose a recorded title or type your own" maxLength={maxRecordTitle} required value={draft.title} onChange={(title) => onChange({ ...draft, title })}
          options={lists.titles.map((entry) => ({ value: entry.title, label: entry.title, hint: kind.suggestionHint(entry.count) }))} />
        : <input type="text" aria-label={`${label}: title`} required maxLength={maxRecordTitle} value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} />}
    </label>
    <small>One line, up to {maxRecordTitle} characters.{lists.titles.length ? ' The list holds the titles recorded before; what you type is the title.' : ''}</small>
    {kind.withTool && <>
      <label>Tool
        <SearchSelect own={own} label={`${label}: tool`} listLabel="AI tools" placeholder="Choose a tool or type your own" maxLength={maxRecordTool} required value={draft.tool ?? ''} onChange={(tool) => onChange({ ...draft, tool })}
          options={lists.tools.map((entry) => ({ value: entry.title, label: entry.title, hint: entry.count ? kind.suggestionHint(entry.count) : undefined }))} />
      </label>
      <small>The AI tool used, up to {maxRecordTool} characters — for an in-house built tool its own name. What you type is the tool; only its name is stored, and nothing is sent to it.</small>
      <label>Status
        <select aria-label={`${label}: status`} required value={draft.status} onChange={(event) => onChange({ ...draft, status: event.target.value })}>
          {spec.statuses?.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      <small>How far it is. A new {spec.one} starts at {spec.statuses?.[0][1]}.</small>
      <label>Benefit (optional)
        <input type="text" aria-label={`${label}: benefit`} maxLength={maxRecordBenefit} value={draft.benefit ?? ''} onChange={(event) => onChange({ ...draft, benefit: event.target.value })} />
      </label>
      <small>What it brings, in one line, up to {maxRecordBenefit} characters.</small>
    </>}
    <label>Description (optional)
      <textarea aria-label={`${label}: description`} rows={4} maxLength={maxRecordDescription} value={draft.description} onChange={(event) => onChange({ ...draft, description: event.target.value })} />
    </label>
    <small>A paragraph, up to {maxRecordDescription.toLocaleString('en-US')} characters. Never a PAT or a token.</small>
    {options.length
      ? <><MultiSelect label={`${label}: Features (optional)`} search selectAll={false} emptyLabel="None" options={options} value={chosen} onChange={setFeatures}
        disabledReason={(key) => chosen.length >= maxRecordFeatures && !chosen.includes(key) ? `At most ${maxRecordFeatures} Features per ${spec.one}.` : ''} />
      <small>The Features the {spec.one} applies to, up to {maxRecordFeatures}; yours come first.{spec.meeting ? ` A ${spec.one} without a Feature applies to every PI.` : ''}</small></>
      : <p className="muted">No Features are loaded: the {spec.one} is saved without Features.</p>}
  </>
}

// onRecorded: after a save of new records (the risks: the month is answered, RSK-11).
export function RecordDialog({ kind, store, name, email, conduct, items, onClose, onRecorded }: { kind: AnyRecords; store: RecordsStore; name: string; email: string; conduct: boolean; items: readonly AzureWorkItem[]; onClose: () => void; onRecorded?: () => void }) {
  const { spec } = kind, { one, many } = spec
  const area = spec.Many.toUpperCase()
  const { reload } = store
  // RSK-03: the file is read when the pop-up opens.
  useEffect(() => { void reload() }, [reload])
  // RSK-01: while nothing can be saved the pop-up shows the list (still being read: Record).
  // The person's own choice of tab wins; until then the tab follows whether a record can be saved.
  const [chosenTab, setTab] = useState('')
  const tab = chosenTab || (store.blocked && !store.reading ? 'all' : 'record')
  const [drafts, setDrafts] = useState<RecordDraft[]>(() => [kind.emptyDraft()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const titles = useMemo(() => store.ready ? kind.titleSuggestions(store.file) : [], [kind, store.ready, store.file])
  // AII-03: while the file could not be read the list holds the starters.
  const tools = useMemo(() => kind.withTool ? kind.toolSuggestions(store.ready ? store.file : null) : [], [kind, store.ready, store.file])
  const choices = useMemo(() => featureChoices(items, { email, name }), [items, email, name])
  const lists = useMemo(() => ({ titles, tools, choices }), [titles, tools, choices])
  const problem = kind.draftsProblem(drafts)
  const why = store.blocked || (saving ? 'Saving to Git — see Background jobs.' : problem)
  const typed = drafts.filter(kind.draftHasText)
  const close = () => { if (typed.length && !saving) setAsking(true); else onClose() }
  const setDraft = (index: number, next: RecordDraft) => setDrafts((list) => list.map((draft, at) => at === index ? next : draft))
  function save() {
    if (why) return
    const list = drafts, count = list.length
    setSaving(true); setError('')
    const started = runInBackground(`${spec.key}:record`, count === 1 ? `Record ${one} · ${list[0].title.trim().slice(0, 60)}` : `Record ${count} ${many}`, async (progress) => {
      progress('Saving to Git…')
      try {
        await store.save('recorded', count, (file) => kind.add(file, list, name, recordStamp()))
        onRecorded?.(); onClose()
        return { text: `${count} ${count === 1 ? one : many} saved to Git storage. Everyone sees ${count === 1 ? 'it' : 'them'} in ${spec.button} → All ${many}.` }
      } catch (failure) { setSaving(false); setError(reasonOf(failure)); return { text: reasonOf(failure), failed: true } }
    })
    if (!started) setSaving(false)
  }
  const openCount = kind.openCount(store.file)
  // RSK-07: a reason that does not pass by itself (the file is not just being read).
  const unusable = Boolean(store.blocked) && !store.reading
  const record = <form className="risk-form" onSubmit={(event) => { event.preventDefault(); save() }}>
    {unusable && <Notice tone="warning">{store.blocked}</Notice>}
    <div className="risk-blocks modal-scroll">
      {drafts.map((draft, index) => <fieldset key={index} className="risk-block" disabled={saving || unusable}>
        <legend>{spec.One} {index + 1}</legend>
        <RecordFields kind={kind} draft={draft} onChange={(next) => setDraft(index, next)} lists={lists} label={`${spec.One} ${index + 1}`} />
        {drafts.length > 1 && <div className="button-row"><button type="button" className="text-button danger-text" aria-label={`Remove ${one} ${index + 1}`} onClick={() => setDrafts((list) => list.filter((_, at) => at !== index))}>Remove</button></div>}
      </fieldset>)}
      <div className="button-row"><button type="button" className="ghost" disabled={saving || unusable} onClick={() => setDrafts((list) => [...list, kind.emptyDraft()])}>＋ Add another {one}</button></div>
    </div>
    {error && <Notice tone="error">{error} Correct it and save again.</Notice>}
    <div className="modal-actions risk-actions">
      <WriteBlocked reason={why} />
      <button type="button" className="ghost" onClick={close}>Cancel</button>
      <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
    </div>
  </form>
  return <>
    <Modal eyebrow={`${area} · RECORD`} title={spec.record} full onClose={close}>
      <div className="risk-popup"><SectionTabs page="my" remember={false} label={spec.Many} chosen={tab} onChoose={setTab} sections={[
        { key: 'record', label: 'Record', node: record },
        { key: 'all', label: store.listNote ? `All ${many}` : `All ${many} (${openCount})`, node: <AllRecords kind={kind} store={store} name={name} conduct={conduct} lists={lists} /> },
      ]} /></div>
    </Modal>
    {asking && <Modal eyebrow={`${area} · RECORD`} title={typed.length === 1 ? `Discard the ${one} you typed?` : `Discard the ${typed.length} ${many} you typed?`} form={false} onClose={() => setAsking(false)}>
      <p>{typed.length === 1 ? `This ${one} is` : `These ${many} are`} not saved yet and would be lost: {typed.map((draft) => `“${draft.title.trim().slice(0, 60) || `${spec.a} without a title`}”`).join(', ')}.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" autoFocus onClick={() => setAsking(false)}>Keep editing</button>
        <button type="button" className="danger-button" onClick={onClose}>Discard changes</button>
      </div>
    </Modal>}
  </>
}

// RSK-08, RSK-09, IMP-05, AII-06: every record that is not removed, with who recorded it; Change…, Close / Reopen and
// Remove… by the rights (a kind with statuses of its own has no Close / Reopen: Change… sets the status).
function AllRecords({ kind, store, name, conduct, lists }: { kind: AnyRecords; store: RecordsStore; name: string; conduct: boolean; lists: Lists }) {
  const { spec } = kind, { one, many } = spec
  const area = spec.Many.toUpperCase()
  const [search, setSearch] = useState('')
  const [changing, setChanging] = useState<RecordItem | null>(null)
  const [removing, setRemoving] = useState<RecordItem | null>(null)
  const all = useMemo(() => kind.listed(store.file), [kind, store.file])
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const rows = words.length ? all.filter((entry) => { const text = `${entry.title} ${entry.tool ?? ''} ${entry.benefit ?? ''} ${entry.description} ${featureTitles(entry)} ${entry.by}`.toLowerCase(); return words.every((word) => text.includes(word)) }) : all
  const blocked = store.blocked
  const short = (entry: RecordItem) => entry.title.slice(0, 60)
  const act = (entry: RecordItem, what: 'closed' | 'reopened' | 'removed', label: string, done: string) => runInBackground(`${spec.key}:${entry.id}`, `${label} · ${short(entry)}`, async (progress) => {
    progress('Saving to Git…')
    try {
      const at = recordStamp()
      await store.save(what, 1, (file) => what === 'closed' ? kind.close(file, entry.id, name, at) : what === 'reopened' ? kind.reopen(file, entry.id, name, at) : kind.remove(file, entry.id, name, at))
      return { text: done }
    } catch (failure) { return { text: reasonOf(failure), failed: true } }
  })
  const columns: DataColumn<RecordItem>[] = [
    { id: 'title', label: spec.field, value: (entry) => entry.title, render: (entry) => <span className="risk-cell">{entry.title}</span> },
    ...(kind.withTool ? [
      { id: 'tool', label: 'Tool', value: (entry) => entry.tool ?? '', render: (entry) => <span className="risk-cell risk-cell-short">{entry.tool}</span> },
      { id: 'status', label: 'Status', value: (entry) => kind.statusLabel(entry.status) },
      { id: 'benefit', label: 'Benefit', value: (entry) => entry.benefit ?? '', render: (entry) => entry.benefit ? <span className="risk-cell">{entry.benefit}</span> : '—' },
    ] satisfies DataColumn<RecordItem>[] : []),
    { id: 'description', label: 'Description', value: (entry) => entry.description, render: (entry) => entry.description ? <span className="risk-description">{entry.description}</span> : '—' },
    { id: 'features', label: 'Features', value: (entry) => featureTitles(entry), render: (entry) => featureTitles(entry) ? <span className="risk-cell">{featureTitles(entry)}</span> : '—' },
    { id: 'by', label: 'Recorded by', value: (entry) => entry.by },
    { id: 'at', label: 'Recorded', value: (entry) => entry.at, render: (entry) => formatShortDate(entry.at), firstSortDesc: true },
    ...(kind.withTool ? [] : [{ id: 'status', label: 'Status', value: (entry) => entry.status === 'closed' ? `Closed ${formatShortDate(entry.closedAt)} by ${entry.closedBy ?? ''}` : 'Open' }] satisfies DataColumn<RecordItem>[]),
    { id: 'actions', label: 'Actions', sortable: false, export: false, render: (entry) => {
      const rights = kind.rights(entry, { name, conduct })
      if (!rights.change && !rights.close && !rights.remove) return null
      return <div className="button-row">
        {rights.change && <button type="button" className="ghost" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Change ${entry.title}…`} onClick={() => setChanging(entry)}>Change…</button>}
        {rights.close && (entry.status === 'open'
          ? <button type="button" className="text-button" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Close ${entry.title}`} onClick={() => act(entry, 'closed', `Close ${one}`, `Closed and saved to Git storage. It stays in the list${spec.meeting ? ' and leaves the Risks slide' : ''}.`)}>Close</button>
          : <button type="button" className="text-button" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Reopen ${entry.title}`} onClick={() => act(entry, 'reopened', `Reopen ${one}`, 'Reopened and saved to Git storage.')}>Reopen</button>)}
        {rights.remove && <button type="button" className="text-button danger-text" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Remove ${entry.title}…`} onClick={() => setRemoving(entry)}>Remove…</button>}
      </div>
    } },
  ]
  if (store.listNote) return store.reading ? <p className="muted" role="status">{store.listNote}</p> : <Notice tone="warning">{store.listNote}</Notice>
  const counted = all.filter((entry) => !kind.isEnded(entry)).length
  return <div className={`risk-list modal-scroll${kind.withTool ? ' risk-list-wide' : ''}`}>
    <TablePanel title={`All ${many}`} info={`Every ${one} recorded by anyone, with who recorded it. ${spec.statuses ? 'Change… sets how far it is; removed' : `Closed ${many} stay in the list; removed`} ones leave it.`} count={`${rows.length} of ${all.length} ${many} · ${counted} ${spec.statuses ? `not ${kind.statusLabel(spec.statuses.at(-1)?.[0] ?? '').toLowerCase()}` : 'open'}`}>
      <WriteBlocked reason={all.length ? blocked : ''} />
      <DataTable id={`${spec.key}-all`} columns={columns} rows={rows} rowKey={(entry) => entry.id} exportName={spec.Many} empty={all.length ? `No ${one} matches the search.` : `No ${many} are recorded yet.`}
        toolbar={<div className="button-row" role="group" aria-label={`${spec.One} filters`}>
          <input type="search" placeholder="Search…" aria-label={`Search ${many}`} value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="ghost" onClick={() => setSearch('')}>Reset filters</button>
        </div>} />
    </TablePanel>
    {changing && <ChangeRecord kind={kind} entry={changing} store={store} name={name} lists={lists} onClose={() => setChanging(null)} />}
    {removing && <Modal eyebrow={`${area} · REMOVE`} title={`Remove “${short(removing)}”?`} form={false} onClose={() => setRemoving(null)}>
      <p>This removes the {one} “{removing.title}”, recorded by {removing.by} on {formatDate(removing.at)}, for everyone: it leaves the list{kind.withTool ? ' and the suggested titles and tools' : spec.meeting ? ', the suggested titles and the Risks slide of the PI Review Meeting' : ' and the suggested titles'}. It cannot be brought back.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" onClick={() => setRemoving(null)}>Cancel</button>
        <button type="button" className="danger-button" onClick={() => { act(removing, 'removed', `Remove ${one}`, 'Removed for everyone and saved to Git storage.'); setRemoving(null) }}>Remove {one}</button>
      </div>
    </Modal>}
  </div>
}

// RSK-09, IMP-05, AII-06: Change… — the recorder's own record: every field of the form, with its limits.
function ChangeRecord({ kind, entry, store, name, lists, onClose }: { kind: AnyRecords; entry: RecordItem; store: RecordsStore; name: string; lists: Lists; onClose: () => void }) {
  const { spec } = kind
  const [draft, setDraft] = useState<RecordDraft>(() => ({ title: entry.title, description: entry.description, features: entry.features, ...(kind.withTool ? { tool: entry.tool, status: entry.status, benefit: entry.benefit } : {}) }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // The record's own Features stay choosable when they are not in the loaded data (with the title stored at the save).
  const all = useMemo(() => ({ ...lists, choices: [...lists.choices, ...entry.features.filter((feature) => !lists.choices.some((choice) => choice.id === feature.id))] }), [lists, entry.features])
  const why = store.blocked || (saving ? 'Saving to Git — see Background jobs.' : kind.draftsProblem([draft]))
  function save() {
    if (why) return
    setSaving(true); setError('')
    const started = runInBackground(`${spec.key}:${entry.id}`, `Change ${spec.one} · ${draft.title.trim().slice(0, 60)}`, async (progress) => {
      progress('Saving to Git…')
      try { await store.save('changed', 1, (file) => kind.change(file, entry.id, draft, name, recordStamp())); onClose(); return { text: 'Changed and saved to Git storage.' } }
      catch (failure) { setSaving(false); setError(reasonOf(failure)); return { text: reasonOf(failure), failed: true } }
    })
    if (!started) setSaving(false)
  }
  return <Modal eyebrow={`${spec.Many.toUpperCase()} · CHANGE`} title={`Change ${spec.one}`} onClose={onClose}>
    <form className="risk-form" onSubmit={(event) => { event.preventDefault(); save() }}>
      <fieldset className="risk-block plain-fieldset" disabled={saving}><RecordFields kind={kind} draft={draft} onChange={setDraft} lists={all} label={spec.One} /></fieldset>
      {error && <Notice tone="error">{error} Correct it and save again.</Notice>}
      <div className="modal-actions risk-actions">
        <WriteBlocked reason={why} />
        <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
      </div>
    </form>
  </Modal>
}
