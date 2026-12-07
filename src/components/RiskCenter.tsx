import { useEffect, useMemo, useState } from 'react'
import { runInBackground } from '../backgroundJobs'
import type { AzureWorkItem } from '../domain'
import { formatDate, formatShortDate } from '../format'
import { addRisks, answeredMonth, changeRisk, closeRisk, draftHasText, draftsProblem, emptyDraft, featureChoices, featureLabel, featureTitles, listedRisks, maxRiskDescription, maxRiskFeatures, maxRiskTitle, openRiskCount, parseRiskAsked, removeRisk, reopenRisk, riskAskedKey, riskMonth, riskMonthName, riskQuestionDue, riskRights, riskStamp, suggestionHint, titleSuggestions, withAnswered, type Risk, type RiskDraft, type RiskFeature, type RiskSuggestion } from '../risks'
import type { GitStorage } from '../useGitStorage'
import { useRisks, type RisksStore } from '../useRisks'
import { DataTable, type DataColumn } from './DataTable'
import { MultiSelect } from './MultiSelect'
import { SearchSelect } from './SearchSelect'
import { SectionTabs } from './SectionTabs'
import { Modal, Notice, TablePanel, WriteBlocked } from './ui'

// RSK-01…RSK-11 Project risks in the app: the monthly question, the Record risk pop-up (Record | All risks) and the
// saves. One component, loaded on demand (NFR-08) and kept mounted by the app, which only says when the pop-up is open
// and what the question waits for.
export interface RiskCenterProps {
  git: GitStorage
  open: boolean; onOpen: () => void; onClose: () => void
  // The person: the display name Azure DevOps has for their work e-mail ('' = not known) and that e-mail — the e-mail
  // only keys the monthly mark in this browser; it is never saved with a risk.
  name: string; email: string
  viewingAs: boolean; isSample: boolean
  // PI Review Meeting: conduct — Close / Reopen and Remove on every risk (RSK-09).
  conduct: boolean
  items: readonly AzureWorkItem[]
  // RSK-10: the guided tour, Get started or the Streams update prompt is open (or about to open): the question waits.
  waiting: boolean
}

// RSK-11: the answered month per person, in this browser's local storage only; a mark that cannot be written is kept
// for the page load.
const answeredHere = new Map<string, string>()
// RSK-10: asked once per page load.
let askedThisLoad = false
function answeredOf(email: string): string {
  const here = answeredHere.get(email)
  if (here) return here
  try { return answeredMonth(parseRiskAsked(localStorage.getItem(riskAskedKey)), email) } catch { return '' }
}
function markAnswered(email: string, month: string) {
  if (!email) return
  answeredHere.set(email, month)
  try { localStorage.setItem(riskAskedKey, JSON.stringify(withAnswered(parseRiskAsked(localStorage.getItem(riskAskedKey)), email, month))) } catch { /* kept for this page load */ }
}
const reasonOf = (failure: unknown) => { const text = failure instanceof Error ? failure.message : String(failure); return /^Not saved/.test(text) ? text : `Not saved: ${text}` }

export function RiskCenter({ git, open, onOpen, onClose, name, email, viewingAs, isSample, conduct, items, waiting }: RiskCenterProps) {
  const store = useRisks(git, { name, viewingAs, isSample })
  const [month] = useState(() => riskMonth())
  const person = email.trim().toLowerCase()
  const [asked, setAsked] = useState(askedThisLoad)
  const [question, setQuestion] = useState(false)
  // Read again when it changes: an answer given in this page load.
  const [, setAnswers] = useState(0)
  const answered = answeredOf(person)
  const due = riskQuestionDue({ blocked: store.blocked, email: person, month, answered, askedThisLoad: asked, waiting: waiting || open })
  useEffect(() => { if (due) { askedThisLoad = true; setAsked(true); setQuestion(true) } }, [due])
  const answer = () => { markAnswered(person, month); setAnswers((count) => count + 1) }
  return <>
    {question && !open && <Modal eyebrow={`RISKS · ${riskMonthName(month).toUpperCase()}`} title="Do you see any risks in the projects you work on?" form={false} onClose={() => setQuestion(false)}>
      <p>The risks you record are saved to Git storage, and everyone who uses the app sees them with your name.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" onClick={() => setQuestion(false)}>Not now</button>
        <button type="button" className="ghost" onClick={() => { answer(); setQuestion(false) }}>No risks this month</button>
        <button type="button" className="primary" autoFocus onClick={() => { setQuestion(false); onOpen() }}>Record a risk</button>
      </div>
    </Modal>}
    {open && <RiskDialog store={store} name={name} email={person} conduct={conduct} items={items} onClose={onClose} onRecorded={answer} />}
  </>
}

// One risk's fields (RSK-02…RSK-04): Risk (a line that suggests the titles recorded before), Description, Features.
function RiskFields({ draft, onChange, suggestions, choices, label }: { draft: RiskDraft; onChange: (next: RiskDraft) => void; suggestions: RiskSuggestion[]; choices: RiskFeature[]; label: string }) {
  const options = useMemo(() => choices.map((feature): [string, string] => [String(feature.id), featureLabel(feature)]), [choices])
  const chosen = draft.features.map((feature) => String(feature.id))
  const setFeatures = (keys: string[]) => onChange({ ...draft, features: keys.flatMap((key) => choices.find((feature) => String(feature.id) === key) ?? []) })
  return <>
    <label>Risk
      {suggestions.length
        ? <SearchSelect own="Other — type your own" label={`${label}: title`} listLabel="Recorded risk titles" placeholder="Choose a recorded title or type your own" maxLength={maxRiskTitle} required value={draft.title} onChange={(title) => onChange({ ...draft, title })}
          options={suggestions.map((entry) => ({ value: entry.title, label: entry.title, hint: suggestionHint(entry.count) }))} />
        : <input type="text" aria-label={`${label}: title`} required maxLength={maxRiskTitle} value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} />}
    </label>
    <small>One line, up to {maxRiskTitle} characters.{suggestions.length ? ' The list holds the titles recorded before; what you type is the title.' : ''}</small>
    <label>Description (optional)
      <textarea aria-label={`${label}: description`} rows={4} maxLength={maxRiskDescription} value={draft.description} onChange={(event) => onChange({ ...draft, description: event.target.value })} />
    </label>
    <small>A paragraph, up to {maxRiskDescription.toLocaleString('en-US')} characters. Never a PAT or a token.</small>
    {options.length
      ? <><MultiSelect label={`${label}: Features (optional)`} search selectAll={false} emptyLabel="None" options={options} value={chosen} onChange={setFeatures}
        disabledReason={(key) => chosen.length >= maxRiskFeatures && !chosen.includes(key) ? `At most ${maxRiskFeatures} Features per risk.` : ''} />
      <small>The Features the risk applies to, up to {maxRiskFeatures}; yours come first. A risk without a Feature applies to every PI.</small></>
      : <p className="muted">No Features are loaded: the risk is saved without Features.</p>}
  </>
}

function RiskDialog({ store, name, email, conduct, items, onClose, onRecorded }: { store: RisksStore; name: string; email: string; conduct: boolean; items: readonly AzureWorkItem[]; onClose: () => void; onRecorded: () => void }) {
  const { reload } = store
  // RSK-03: the file is read when the pop-up opens.
  useEffect(() => { void reload() }, [reload])
  // RSK-01: while a risk cannot be saved the pop-up shows the list (still being read: Record).
  // The person's own choice of tab wins; until then the tab follows whether a risk can be saved.
  const [chosenTab, setTab] = useState('')
  const tab = chosenTab || (store.blocked && !store.reading ? 'all' : 'record')
  const [drafts, setDrafts] = useState<RiskDraft[]>(() => [emptyDraft()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const suggestions = useMemo(() => store.ready ? titleSuggestions(store.file) : [], [store.ready, store.file])
  const choices = useMemo(() => featureChoices(items, { email, name }), [items, email, name])
  const problem = draftsProblem(drafts)
  const why = store.blocked || (saving ? 'Saving to Git — see Background jobs.' : problem)
  const typed = drafts.filter(draftHasText)
  const close = () => { if (typed.length && !saving) setAsking(true); else onClose() }
  const setDraft = (index: number, next: RiskDraft) => setDrafts((list) => list.map((draft, at) => at === index ? next : draft))
  function save() {
    if (why) return
    const list = drafts, count = list.length
    setSaving(true); setError('')
    const started = runInBackground('risks:record', count === 1 ? `Record risk · ${list[0].title.trim().slice(0, 60)}` : `Record ${count} risks`, async (progress) => {
      progress('Saving to Git…')
      try {
        await store.save('recorded', count, (file) => addRisks(file, list, name, riskStamp()))
        onRecorded(); onClose()
        return { text: `${count} ${count === 1 ? 'risk' : 'risks'} saved to Git storage. Everyone sees ${count === 1 ? 'it' : 'them'} in Record Risk → All risks.` }
      } catch (failure) { setSaving(false); setError(reasonOf(failure)); return { text: reasonOf(failure), failed: true } }
    })
    if (!started) setSaving(false)
  }
  const openCount = openRiskCount(store.file)
  // RSK-07: a reason that does not pass by itself (the file is not just being read).
  const unusable = Boolean(store.blocked) && !store.reading
  const record = <form className="risk-form" onSubmit={(event) => { event.preventDefault(); save() }}>
    {unusable && <Notice tone="warning">{store.blocked}</Notice>}
    <div className="risk-blocks modal-scroll">
      {drafts.map((draft, index) => <fieldset key={index} className="risk-block" disabled={saving || unusable}>
        <legend>Risk {index + 1}</legend>
        <RiskFields draft={draft} onChange={(next) => setDraft(index, next)} suggestions={suggestions} choices={choices} label={`Risk ${index + 1}`} />
        {drafts.length > 1 && <div className="button-row"><button type="button" className="text-button danger-text" aria-label={`Remove risk ${index + 1}`} onClick={() => setDrafts((list) => list.filter((_, at) => at !== index))}>Remove</button></div>}
      </fieldset>)}
      <div className="button-row"><button type="button" className="ghost" disabled={saving || unusable} onClick={() => setDrafts((list) => [...list, emptyDraft()])}>＋ Add another risk</button></div>
    </div>
    {error && <Notice tone="error">{error} Correct it and save again.</Notice>}
    <div className="modal-actions risk-actions">
      <WriteBlocked reason={why} />
      <button type="button" className="ghost" onClick={close}>Cancel</button>
      <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
    </div>
  </form>
  return <>
    <Modal eyebrow="RISKS · RECORD" title="Record risk" full onClose={close}>
      <div className="risk-popup"><SectionTabs page="my" remember={false} label="Risks" chosen={tab} onChoose={setTab} sections={[
        { key: 'record', label: 'Record', node: record },
        { key: 'all', label: store.listNote ? 'All risks' : `All risks (${openCount})`, node: <AllRisks store={store} name={name} conduct={conduct} choices={choices} suggestions={suggestions} /> },
      ]} /></div>
    </Modal>
    {asking && <Modal eyebrow="RISKS · RECORD" title={typed.length === 1 ? 'Discard the risk you typed?' : `Discard the ${typed.length} risks you typed?`} form={false} onClose={() => setAsking(false)}>
      <p>{typed.length === 1 ? 'This risk is' : 'These risks are'} not saved yet and would be lost: {typed.map((draft) => `“${draft.title.trim().slice(0, 60) || 'a risk without a title'}”`).join(', ')}.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" autoFocus onClick={() => setAsking(false)}>Keep editing</button>
        <button type="button" className="danger-button" onClick={onClose}>Discard changes</button>
      </div>
    </Modal>}
  </>
}

// RSK-08, RSK-09: every risk that is not removed, with who recorded it; Change…, Close / Reopen and Remove… by the rights.
function AllRisks({ store, name, conduct, choices, suggestions }: { store: RisksStore; name: string; conduct: boolean; choices: RiskFeature[]; suggestions: RiskSuggestion[] }) {
  const [search, setSearch] = useState('')
  const [changing, setChanging] = useState<Risk | null>(null)
  const [removing, setRemoving] = useState<Risk | null>(null)
  const all = useMemo(() => listedRisks(store.file), [store.file])
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const rows = words.length ? all.filter((risk) => { const text = `${risk.title} ${risk.description} ${featureTitles(risk)} ${risk.by}`.toLowerCase(); return words.every((word) => text.includes(word)) }) : all
  const blocked = store.blocked
  const short = (risk: Risk) => risk.title.slice(0, 60)
  const act = (risk: Risk, kind: 'closed' | 'reopened' | 'removed', label: string, done: string) => runInBackground(`risks:${risk.id}`, `${label} · ${short(risk)}`, async (progress) => {
    progress('Saving to Git…')
    try {
      const at = riskStamp()
      await store.save(kind, 1, (file) => kind === 'closed' ? closeRisk(file, risk.id, name, at) : kind === 'reopened' ? reopenRisk(file, risk.id, name, at) : removeRisk(file, risk.id, name, at))
      return { text: done }
    } catch (failure) { return { text: reasonOf(failure), failed: true } }
  })
  const columns: DataColumn<Risk>[] = [
    { id: 'title', label: 'Risk', value: (risk) => risk.title, render: (risk) => <span className="risk-cell">{risk.title}</span> },
    { id: 'description', label: 'Description', value: (risk) => risk.description, render: (risk) => risk.description ? <span className="risk-description">{risk.description}</span> : '—' },
    { id: 'features', label: 'Features', value: (risk) => featureTitles(risk), render: (risk) => featureTitles(risk) ? <span className="risk-cell">{featureTitles(risk)}</span> : '—' },
    { id: 'by', label: 'Recorded by', value: (risk) => risk.by },
    { id: 'at', label: 'Recorded', value: (risk) => risk.at, render: (risk) => formatShortDate(risk.at), firstSortDesc: true },
    { id: 'status', label: 'Status', value: (risk) => risk.status === 'closed' ? `Closed ${formatShortDate(risk.closedAt)} by ${risk.closedBy ?? ''}` : 'Open' },
    { id: 'actions', label: 'Actions', sortable: false, export: false, render: (risk) => {
      const rights = riskRights(risk, { name, conduct })
      if (!rights.change && !rights.close && !rights.remove) return null
      return <div className="button-row">
        {rights.change && <button type="button" className="ghost" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Change ${risk.title}…`} onClick={() => setChanging(risk)}>Change…</button>}
        {rights.close && (risk.status === 'open'
          ? <button type="button" className="text-button" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Close ${risk.title}`} onClick={() => act(risk, 'closed', 'Close risk', 'Closed and saved to Git storage. It stays in the list and leaves the Risks slide.')}>Close</button>
          : <button type="button" className="text-button" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Reopen ${risk.title}`} onClick={() => act(risk, 'reopened', 'Reopen risk', 'Reopened and saved to Git storage.')}>Reopen</button>)}
        {rights.remove && <button type="button" className="text-button danger-text" disabled={Boolean(blocked)} title={blocked || undefined} aria-label={`Remove ${risk.title}…`} onClick={() => setRemoving(risk)}>Remove…</button>}
      </div>
    } },
  ]
  if (store.listNote) return store.reading ? <p className="muted" role="status">{store.listNote}</p> : <Notice tone="warning">{store.listNote}</Notice>
  return <div className="risk-list modal-scroll">
    <TablePanel title="All risks" info="Every risk recorded by anyone, with who recorded it. Closed risks stay in the list; removed ones leave it." count={`${rows.length} of ${all.length} risks · ${all.filter((risk) => risk.status === 'open').length} open`}>
      <WriteBlocked reason={all.length ? blocked : ''} />
      <DataTable id="risks-all" columns={columns} rows={rows} rowKey={(risk) => risk.id} exportName="Risks" empty={all.length ? 'No risk matches the search.' : 'No risks are recorded yet.'}
        toolbar={<div className="button-row" role="group" aria-label="Risk filters">
          <input type="search" placeholder="Search…" aria-label="Search risks" value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="ghost" onClick={() => setSearch('')}>Reset filters</button>
        </div>} />
    </TablePanel>
    {changing && <ChangeRisk risk={changing} store={store} name={name} choices={choices} suggestions={suggestions} onClose={() => setChanging(null)} />}
    {removing && <Modal eyebrow="RISKS · REMOVE" title={`Remove “${short(removing)}”?`} form={false} onClose={() => setRemoving(null)}>
      <p>This removes the risk “{removing.title}”, recorded by {removing.by} on {formatDate(removing.at)}, for everyone: it leaves the list, the suggested titles and the Risks slide of the PI Review Meeting. It cannot be brought back.</p>
      <div className="modal-actions">
        <button type="button" className="ghost" onClick={() => setRemoving(null)}>Cancel</button>
        <button type="button" className="danger-button" onClick={() => { act(removing, 'removed', 'Remove risk', 'Removed for everyone and saved to Git storage.'); setRemoving(null) }}>Remove risk</button>
      </div>
    </Modal>}
  </div>
}

// RSK-09: Change… — the recorder's own risk: title, description and Features, with the limits of RSK-02.
function ChangeRisk({ risk, store, name, choices, suggestions, onClose }: { risk: Risk; store: RisksStore; name: string; choices: RiskFeature[]; suggestions: RiskSuggestion[]; onClose: () => void }) {
  const [draft, setDraft] = useState<RiskDraft>({ title: risk.title, description: risk.description, features: risk.features })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // The risk's own Features stay choosable when they are not in the loaded data (with the title stored at the save).
  const all = useMemo(() => [...choices, ...risk.features.filter((feature) => !choices.some((choice) => choice.id === feature.id))], [choices, risk.features])
  const why = store.blocked || (saving ? 'Saving to Git — see Background jobs.' : draftsProblem([draft]))
  function save() {
    if (why) return
    setSaving(true); setError('')
    const started = runInBackground(`risks:${risk.id}`, `Change risk · ${draft.title.trim().slice(0, 60)}`, async (progress) => {
      progress('Saving to Git…')
      try { await store.save('changed', 1, (file) => changeRisk(file, risk.id, draft, name, riskStamp())); onClose(); return { text: 'Changed and saved to Git storage.' } }
      catch (failure) { setSaving(false); setError(reasonOf(failure)); return { text: reasonOf(failure), failed: true } }
    })
    if (!started) setSaving(false)
  }
  return <Modal eyebrow="RISKS · CHANGE" title="Change risk" onClose={onClose}>
    <form className="risk-form" onSubmit={(event) => { event.preventDefault(); save() }}>
      <fieldset className="risk-block plain-fieldset" disabled={saving}><RiskFields draft={draft} onChange={setDraft} suggestions={suggestions} choices={all} label="Risk" /></fieldset>
      {error && <Notice tone="error">{error} Correct it and save again.</Notice>}
      <div className="modal-actions risk-actions">
        <WriteBlocked reason={why} />
        <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
      </div>
    </form>
  </Modal>
}
