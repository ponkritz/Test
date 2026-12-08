import { useEffect, useMemo, useState } from 'react'
import { initiativeRecords } from '../aiInitiatives'
import { runInBackground } from '../backgroundJobs'
import { DataTable, type DataColumn } from '../components/DataTable'
import { RecordFields, type Lists } from '../components/RecordDialog'
import { Modal, Notice, Page, TablePanel, WriteBlocked } from '../components/ui'
import type { AzureWorkItem } from '../domain'
import { formatDate, formatShortDate } from '../format'
import { improvementRecords } from '../improvements'
import { featureChoices, featureTitles, modeOf, recordReason as reasonOf, recordStamp, type AnyRecords, type RecordDraft, type RecordFields as FieldsSetup, type RecordItem } from '../records'
import { riskRecords } from '../risks'
import { usePageSettingsGear } from '../usePageSettingsGear'
import type { GitStorage } from '../useGitStorage'
import { useRecords, type RecordsStore } from '../useRecords'

// REC-01, REC-02: a page of the shared records under Data Insights — Risks, Improvements, AI Initiatives: every entry of
// the kind that is not removed, with who recorded it, the search, sort and export of the former All tab (RSK-08, IMP-05,
// AII-06) less the fields set up as hidden (REC-07); the page action Record …; per row Change…, Close / Reopen (not for
// AI initiatives) and Remove… for the recorder and the holders of the kind's manage permission (REC-05). The page reads
// its file when it is opened. Loaded on demand (REC-09).
export type RecordsPageKind = 'risks' | 'improvements' | 'initiatives'
const kinds: Record<RecordsPageKind, AnyRecords> = { risks: riskRecords.any, improvements: improvementRecords.any, initiatives: initiativeRecords.any }
const intro: Record<RecordsPageKind, string> = {
  risks: 'Every risk recorded by anyone in the team, with who recorded it — open risks first, newest first.',
  improvements: 'Every scope for improvement recorded by anyone in the team, with who recorded it — open ones first, newest first.',
  initiatives: 'Every AI initiative recorded by anyone in the team — its tool, how far it is and what it brings — those not stopped first, newest first.',
}
const recordLabel: Record<RecordsPageKind, string> = { risks: 'Record risk…', improvements: 'Record improvement…', initiatives: 'Record AI initiative…' }

export interface RecordsPageProps {
  kind: RecordsPageKind
  git: GitStorage
  // The person (display name; '' = not known) and the e-mail that finds their Features first (never saved).
  name: string; email: string
  viewingAs: boolean; isSample: boolean
  // REC-05: the kind's manage permission (the viewed rights in View as).
  manage: boolean
  fields: FieldsSetup
  items: readonly AzureWorkItem[]
  // Opens the Record pop-up of the kind (by the rules of its Home button).
  onRecord: () => void
  // Bumped after a save from the Record pop-up: the page reads its file again.
  version: number
}

// Each kind is a page of its own: another kind opens afresh (its own file, search and pop-ups).
export const RecordsPage = (props: RecordsPageProps) => <KindPage key={props.kind} {...props} />
function KindPage({ kind: key, git, name, email, viewingAs, isSample, manage, fields, items, onRecord, version }: RecordsPageProps) {
  const kind = kinds[key]
  const store = useRecords(git, { name, viewingAs, isSample }, kind)
  const { reload } = store
  // REC-01: read when the page opens, and again after a save from the Record pop-up.
  useEffect(() => { if (version) void reload() }, [version, reload])
  const settingsGear = usePageSettingsGear()
  const choices = useMemo(() => featureChoices(items, { email, name }), [items, email, name])
  const lists = useMemo(() => ({ titles: store.ready ? kind.titleSuggestions(store.file) : [], tools: kind.withTool ? kind.toolSuggestions(store.ready ? store.file : null) : [], choices }), [kind, store.ready, store.file, choices])
  return <Page intro={intro[key]} actions={<><button type="button" className="ghost" onClick={onRecord}>{recordLabel[key]}</button>{settingsGear}</>}>
    <AllRecords kind={kind} store={store} name={name} manage={manage} fields={fields} lists={lists} />
  </Page>
}

// RSK-08, RSK-09, IMP-05, AII-06, REC-02: every record that is not removed, with who recorded it; Change…, Close / Reopen
// and Remove… by the rights (a kind with statuses of its own has no Close / Reopen: Change… sets the status).
function AllRecords({ kind, store, name, manage, fields, lists }: { kind: AnyRecords; store: RecordsStore; name: string; manage: boolean; fields: FieldsSetup; lists: Lists }) {
  const { spec } = kind, { one, many } = spec
  const area = spec.Many.toUpperCase()
  const [search, setSearch] = useState('')
  const [changing, setChanging] = useState<RecordItem | null>(null)
  const [removing, setRemoving] = useState<RecordItem | null>(null)
  const all = useMemo(() => kind.listed(store.file), [kind, store.file])
  const shown = (field: 'description' | 'features' | 'benefit') => modeOf(fields, field) !== 'hidden'
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const textOf = (entry: RecordItem) => [entry.title, entry.tool ?? '', shown('benefit') ? entry.benefit ?? '' : '', shown('description') ? entry.description : '', shown('features') ? featureTitles(entry) : '', entry.by].join(' ').toLowerCase()
  const rows = words.length ? all.filter((entry) => { const text = textOf(entry); return words.every((word) => text.includes(word)) }) : all
  const blocked = store.blocked
  const short = (entry: RecordItem) => entry.title.slice(0, 60)
  const act = (entry: RecordItem, what: 'closed' | 'reopened' | 'removed', label: string, done: string) => runInBackground(`${spec.key}:${entry.id}`, `${label} · ${short(entry)}`, async (progress) => {
    progress('Saving to Git…')
    try {
      // REC-05: the right is checked again before the write.
      if (!kind.rights(entry, { name, manage }).remove) throw new Error(`you may not change this ${one}.`)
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
      ...(shown('benefit') ? [{ id: 'benefit', label: 'Benefit', value: (entry) => entry.benefit ?? '', render: (entry) => entry.benefit ? <span className="risk-cell">{entry.benefit}</span> : '—' }] satisfies DataColumn<RecordItem>[] : []),
    ] satisfies DataColumn<RecordItem>[] : []),
    ...(shown('description') ? [{ id: 'description', label: 'Description', value: (entry) => entry.description, render: (entry) => entry.description ? <span className="risk-description">{entry.description}</span> : '—' }] satisfies DataColumn<RecordItem>[] : []),
    ...(shown('features') ? [{ id: 'features', label: 'Features', value: (entry) => featureTitles(entry), render: (entry) => featureTitles(entry) ? <span className="risk-cell">{featureTitles(entry)}</span> : '—' }] satisfies DataColumn<RecordItem>[] : []),
    { id: 'by', label: 'Recorded by', value: (entry) => entry.by },
    { id: 'at', label: 'Recorded', value: (entry) => entry.at, render: (entry) => formatShortDate(entry.at), firstSortDesc: true },
    ...(kind.withTool ? [] : [{ id: 'status', label: 'Status', value: (entry) => entry.status === 'closed' ? `Closed ${formatShortDate(entry.closedAt)} by ${entry.closedBy ?? ''}` : 'Open', render: (entry) => <span className="risk-cell risk-cell-short">{entry.status === 'closed' ? `Closed ${formatShortDate(entry.closedAt)} by ${entry.closedBy ?? ''}` : 'Open'}</span> }] satisfies DataColumn<RecordItem>[]),
    { id: 'actions', label: 'Actions', sortable: false, export: false, render: (entry) => {
      const rights = kind.rights(entry, { name, manage })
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
  const title = `All ${many}`
  const info = `Every ${one} recorded by anyone, with who recorded it. ${spec.statuses ? 'Change… sets how far it is; removed' : `Closed ${many} stay in the list; removed`} ones leave it. The recorder changes their own; the holders of the right in Role rights change anyone’s.`
  // RSK-08: with sample data, without Git storage or while the file cannot be used the panel says so instead of a list.
  if (store.listNote) return <TablePanel title={title} info={info}>{store.reading ? <p className="muted" role="status">{store.listNote}</p> : <Notice tone="warning">{store.listNote}</Notice>}</TablePanel>
  const anyActions = all.some((entry) => { const rights = kind.rights(entry, { name, manage }); return rights.change || rights.remove })
  return <div className={`risk-list${kind.withTool ? ' risk-list-wide' : ''}`}>
    <TablePanel title={title} info={info} count={kind.countText(rows.length, store.file)}>
      <WriteBlocked reason={anyActions ? blocked : ''} />
      <DataTable id={`${spec.key}-page`} columns={columns} rows={rows} rowKey={(entry) => entry.id} exportName={spec.Many} empty={all.length ? `No ${one} matches the search.` : `No ${many} are recorded yet.`}
        toolbar={<div className="button-row" role="group" aria-label={`${spec.One} filters`}>
          <input type="search" placeholder="Search…" aria-label={`Search ${many}`} value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="ghost" onClick={() => setSearch('')}>Reset filters</button>
        </div>} />
    </TablePanel>
    {changing && <ChangeRecord kind={kind} entry={changing} store={store} name={name} manage={manage} fields={fields} lists={lists} onClose={() => setChanging(null)} />}
    {removing && <Modal eyebrow={`${area} · REMOVE`} title={`Remove “${short(removing)}”?`} form={false} onClose={() => setRemoving(null)}>
      <p>This removes the {one} “{removing.title}”, recorded by {removing.by} on {formatDate(removing.at)}, for everyone: it leaves the list{kind.withTool ? ' and the suggested titles and tools' : spec.meeting ? ', the suggested titles and the Risks slide of the PI Review Meeting' : ' and the suggested titles'}. It cannot be brought back.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" onClick={() => setRemoving(null)}>Cancel</button>
        <button type="button" className="danger-button" onClick={() => { act(removing, 'removed', `Remove ${one}`, 'Removed for everyone and saved to Git storage.'); setRemoving(null) }}>Remove {one}</button>
      </div>
    </Modal>}
  </div>
}

// RSK-09, IMP-05, AII-06, REC-02, REC-07: Change… — the recorder's own record, or anyone's with the manage permission:
// every field of the form shown by the setup, with its limits; a hidden field keeps the value the record has, a required
// one must be filled. Recorded by stays; who changed it and when is stored.
function ChangeRecord({ kind, entry, store, name, manage, fields, lists, onClose }: { kind: AnyRecords; entry: RecordItem; store: RecordsStore; name: string; manage: boolean; fields: FieldsSetup; lists: Lists; onClose: () => void }) {
  const { spec } = kind
  const [draft, setDraft] = useState<RecordDraft>(() => ({ title: entry.title, description: entry.description, features: entry.features, ...(kind.withTool ? { tool: entry.tool, status: entry.status, benefit: entry.benefit } : {}) }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // The record's own Features stay choosable when they are not in the loaded data (with the title stored at the save).
  const all = useMemo(() => ({ ...lists, choices: [...lists.choices, ...entry.features.filter((feature) => !lists.choices.some((choice) => choice.id === feature.id))] }), [lists, entry.features])
  const why = store.blocked || (saving ? 'Saving to Git — see Background jobs.' : kind.featuresMissing(fields, all.choices.length) || kind.draftsProblem([draft], fields))
  function save() {
    if (why) return
    setSaving(true); setError('')
    const started = runInBackground(`${spec.key}:${entry.id}`, `Change ${spec.one} · ${draft.title.trim().slice(0, 60)}`, async (progress) => {
      progress('Saving to Git…')
      try {
        // REC-05: the right is checked again before the write.
        if (!kind.rights(entry, { name, manage }).change) throw new Error(`you may not change this ${spec.one}.`)
        await store.save('changed', 1, (file) => kind.change(file, entry.id, draft, name, recordStamp(), fields)); onClose(); return { text: 'Changed and saved to Git storage.' }
      } catch (failure) { setSaving(false); setError(reasonOf(failure)); return { text: reasonOf(failure), failed: true } }
    })
    if (!started) setSaving(false)
  }
  return <Modal eyebrow={`${spec.Many.toUpperCase()} · CHANGE`} title={`Change ${spec.one}`} onClose={onClose}>
    <form className="risk-form" onSubmit={(event) => { event.preventDefault(); save() }}>
      {entry.by.trim().toLowerCase() !== name.trim().toLowerCase() && <p className="muted">Recorded by {entry.by} on {formatDate(entry.at)}; it stays recorded by them, and the change is stored with your name.</p>}
      <fieldset className="risk-block plain-fieldset" disabled={saving}><RecordFields kind={kind} draft={draft} onChange={setDraft} lists={all} label={spec.One} fields={fields} /></fieldset>
      {error && <Notice tone="error">{error} Correct it and save again.</Notice>}
      <div className="modal-actions risk-actions">
        <WriteBlocked reason={why} />
        <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
      </div>
    </form>
  </Modal>
}
