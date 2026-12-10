import { useContext, useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import { EmptyState, Modal, Notice, Page, Panel, WriteBlocked } from '../components/ui'
import { PersonPicker } from '../components/PersonPicker'
import { useRecordFeatures, type RecordsAzure } from '../components/RecordFeatures'
import { listJobs, runInBackground, subscribeJobs } from '../backgroundJobs'
import { projectApiBase } from '../azureClient'
import { capacityContext } from '../capacity'
import { formatDate } from '../format'
import { GitConflictError, loadGitToken, readTextFile, siblingConfig, writeTextFile } from '../gitStorage'
import { discussionsVersion, epicOf, piFeatures, piLabel, samePi, subscribeDiscussions } from '../piReview'
import { discussionReadBlock } from '../piReviewPost'
import { meetingDateOf } from '../piReviewReminder'
import { reviewStartOf } from '../piReviewStart'
import { formSetupOf, useReviewViewer } from '../piReviewWriter'
import { prepareMeeting, type MeetingContext, type MeetingRow } from '../piMeetingPrepare'
import type { Meeting } from '../piMeeting'
import { actionKeys, deckTitle, emptyNotes, itemLink, learningThemes, maxActionText, maxFocus, maxFocusText, maxItemText, maxItems, newItemId, notAvailable, notesPath, notesProblem, notesSaveBlock, objectiveFigures, parseNotes, sameNotes, saveNotes, serviceFigures, slideKeys, slideTitles, type ActionItem, type ActionKey, type Figure, type PiNotes, type SlideKey, type Theme } from '../piReviewTesting'
import { recordStamp, recordReason, type AnyRecords, type RecordItem, type RecordFields } from '../records'
import { riskRecords } from '../risks'
import { improvementRecords } from '../improvements'
import { initiativeRecords } from '../aiInitiatives'
import { entryValue, valueText } from '../recordFields'
import { useRecords } from '../useRecords'
import { useEpicSetupFile } from '../useEpicSetup'
import { OwnerPeopleContext } from '../usePageNames'
import { useWriteBlock } from '../useCan'
import { usePiChoice } from './usePiChoice'
import type { AzureWorkspace } from '../useAzureWorkspace'
import type { GitStorage } from '../useGitStorage'
import type { HistoryFile } from '../history'
import type { WindchillInput } from '../cumulativeReleases'
import type { PageProps } from './types'
import '../piReviewTesting.css'

// PRT-01…PRT-14 PI Review Testing (preview): a trial beside the PI Review Meeting — nine slides for a chosen PI, one
// question each, at most three figures, each ending in an Action box. The figures come from the PI Review Meeting's own
// build (prepareMeeting, read only: built here without any read, or with the Discussions read by "Read the
// Discussions" — GETs only); nothing of PI Review, the PI Review Meeting, the PI review store or the records is changed.
// What the team types (the Actions, up to three focus areas, the action list) is saved to its own file per PI in Git
// (pi-review-testing/PI-<pi>.json, PRT-10…PRT-12). Record risk / Record improvement open the app's existing pop-ups;
// Create Feature… is the Improvements page's own (RFE-01…RFE-08). Loaded on demand (its own chunk).
const piKey = 'demand-planning-pi-review-testing-pi-v1'
type Kinds = 'risks' | 'improvements' | 'initiatives'
export interface PiReviewTestingProps {
  azure: AzureWorkspace; store: PageProps['store']; git: GitStorage; history?: HistoryFile | null; windchill?: WindchillInput
  name: string; viewingAs: boolean; isSample: boolean; people: string[]; version: number
  records: Record<Kinds, { on: boolean; fields: RecordFields }>; manage: Record<Kinds, boolean>
  onRecordRisk: () => void; onRecordImprovement: () => void
}
const sources: Record<SlideKey, string> = {
  title: 'Source: PI Review form setup (meeting date)',
  service: 'Source: PI Review Meeting figures',
  objectives: 'Source: the Features’ PI reviews',
  quality: 'Source: not in the tool yet',
  learnings: 'Source: the PI reviews',
  risks: 'Source: Risks (Git)',
  improvements: 'Source: Improvements and AI Initiatives (Git)',
  focus: 'Source: this page (Git)',
  actions: 'Source: this page (Git)',
}
interface FileState { key: string; loaded: boolean; base: PiNotes; error: string }

export function PiReviewTestingPage(props: PiReviewTestingProps) {
  const { azure, store, git, history, windchill, name, viewingAs, isSample } = props
  const { config, pat, items } = azure
  const poster = useReviewViewer()
  const setup = formSetupOf(poster.env)
  const start = reviewStartOf(setup)
  const discussions = useSyncExternalStore(subscribeDiscussions, discussionsVersion)
  const jobs = useSyncExternalStore(subscribeJobs, listJobs)
  const { iterations, options, current, pi, choose } = usePiChoice(azure, piKey, start)
  const capacity = capacityContext(store.state)
  const absenceEpicId = capacity.absenceEpicId
  const epicFile = useEpicSetupFile()
  const people = useContext(OwnerPeopleContext)
  const readBlocked = discussionReadBlock({ isSample: azure.isSample, config, pat })
  const block = useWriteBlock()

  // PRT-04…PRT-07: the PI Review Meeting's build of the PI (all its Features), without any read — the Discussions read in
  // this page load (here, on PI Review or My PI Review) are used as they are.
  const rows: MeetingRow[] = useMemo(() => { const byId = new Map(items.map((item) => [item.id, item])); return pi ? piFeatures(items, pi, { absenceEpicId, withStories: false }).map((item) => ({ item, epic: epicOf(items, item, byId) })) : [] }, [items, pi, absenceEpicId])
  const context: MeetingContext = { items, iterations: iterations.list, capacity, absenceEpicId, withStories: false, history: history ?? null, releaseState: store.state, profiles: azure.connectionProfiles, epicFile, team: config?.project ?? '', people, ...(windchill ? { windchill } : {}) }
  const input = (withReads: boolean) => ({ pi, rows, setup, start, config: withReads ? config : null, pat: withReads ? pat : '', readBlocked: withReads ? readBlocked : (readBlocked || 'Read the Discussions on this page first'), viewer: poster, context, scope: { full: true } as const })
  const buildKey = `${pi}#${items.length}#${discussions}#${iterations.done}#${rows.length}`
  const [built, setBuilt] = useState<{ key: string; meeting: Meeting | null; error: string } | null>(null)
  const build = useEffectEvent((key: string, active: () => boolean) => {
    if (!pi) return
    void prepareMeeting(input(false), false).prepare(() => {})
      .then(({ meeting }) => { if (active()) setBuilt({ key, meeting, error: '' }) })
      .catch((failure: unknown) => { if (active()) setBuilt({ key, meeting: null, error: failure instanceof Error ? failure.message : String(failure) }) })
  })
  useEffect(() => { let on = true; build(buildKey, () => on); return () => { on = false } }, [buildKey])
  const meeting = built?.key === buildKey ? built.meeting : null
  const building = Boolean(pi) && built?.key !== buildKey
  const readJob = `pitesting:read:${pi}`
  const reading = jobs.some((job) => job.key === readJob && job.state === 'running')
  // PRT-13: Read the Discussions — the PI Review Meeting's own reads (GETs only: the Discussions not read yet, the
  // histories of moved Features); nothing is written, the PI review store is not used.
  const readAll = () => runInBackground(readJob, `PI Review Testing · read the Discussions · ${piLabel(pi)}`, async (progress) => {
    try {
      const { readNote } = await prepareMeeting(input(true), false).prepare(progress)
      return { text: `Discussions of ${piLabel(pi)} read.${readNote}` }
    } catch (failure) { return { text: `Not read: ${failure instanceof Error ? failure.message : String(failure)}`, failed: true } }
  })

  // PRT-10…PRT-12: the notes of the PI — read from its own file in Git, held as a draft until Save to Git.
  const token = git.connected ? loadGitToken() : ''
  const target = git.config && !isSample && !git.isSample && pi ? siblingConfig(git.config, notesPath(piLabel(pi))) : null
  const fileKey = target && token ? `${target.owner}/${target.repo}@${target.branch}:${target.path}` : ''
  const [file, setFile] = useState<FileState | null>(null)
  const [draft, setDraft] = useState<PiNotes | null>(null)
  const readFile = useEffectEvent((key: string, active: () => boolean) => {
    if (!target || !token) return
    void readTextFile(target, token).then((read) => {
      if (!active()) return
      try { setFile({ key, loaded: true, base: read.text ? parseNotes(read.text, piLabel(pi)) : emptyNotes(piLabel(pi)), error: '' }) }
      catch (failure) { setFile({ key, loaded: true, base: emptyNotes(piLabel(pi)), error: failure instanceof Error ? failure.message : String(failure) }) }
    }).catch((failure: unknown) => { if (active()) setFile({ key, loaded: true, base: emptyNotes(piLabel(pi)), error: `it could not be read: ${failure instanceof Error ? failure.message : String(failure)}` }) })
  })
  useEffect(() => { let on = true; if (fileKey) readFile(fileKey, () => on); return () => { on = false } }, [fileKey])
  const current_ = file?.key === fileKey && fileKey ? file : null
  const base = current_?.base ?? emptyNotes(piLabel(pi))
  const notes = draft && draft.pi === piLabel(pi) ? draft : base
  const dirty = Boolean(draft && draft.pi === piLabel(pi) && !sameNotes(draft, base))
  const change = (next: (value: PiNotes) => PiNotes) => setDraft(next(notes))
  const rightWhy = block.noteFor('on this page', 'pireview.conduct')
  const saveBlock = notesSaveBlock({ isSample: isSample || git.isSample, viewingAs, connected: git.connected && Boolean(token), readOnly: git.readOnly, rightWhy, fileError: current_?.error ?? '', loaded: Boolean(current_?.loaded) })
  const problem = dirty ? notesProblem(notes) : ''
  const saveJob = `pitesting:save:${pi}`
  const saving = jobs.some((job) => job.key === saveJob && job.state === 'running')
  const save = () => {
    if (!target || saveBlock || problem || !dirty) return
    const sent = notes, from = base, at = recordStamp(), key = fileKey, where = target
    runInBackground(saveJob, `PI Review Testing · save · ${piLabel(pi)}`, async (progress) => {
      progress('Saving to Git…')
      try {
        // PRT-12: the right is checked again before the write.
        if (saveBlock) throw new Error(saveBlock)
        const saved = await saveNotes({ read: () => readTextFile(where, loadGitToken()), write: (text, sha, message) => writeTextFile(where, loadGitToken(), text, sha, message), isConflict: (failure) => failure instanceof GitConflictError }, from, sent, name, at)
        setFile((value) => value && value.key === key ? { ...value, base: saved, error: '' } : value)
        setDraft((value) => value && sameNotes(value, sent) ? null : value)
        return { text: `Saved to Git (${notesPath(sent.pi)}): the Actions, focus areas and action list of ${sent.pi}, for everyone.` }
      } catch (failure) { return { text: recordReason(failure), failed: true } }
    })
  }

  // PRT-09: a change of PI with unsaved changes asks first.
  const [askPi, setAskPi] = useState('')
  const pick = (value: string) => { if (dirty) setAskPi(value); else choose(value) }
  const [at, setAt] = useState(0)
  const slide = slideKeys[at]
  const go = (to: number) => setAt(Math.max(0, Math.min(slideKeys.length - 1, to)))
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tag = (event.target as HTMLElement).tagName
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || (event.target as HTMLElement).isContentEditable) return
    const to = event.key === 'ArrowRight' || event.key === 'PageDown' ? at + 1 : event.key === 'ArrowLeft' || event.key === 'PageUp' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? slideKeys.length - 1 : null
    if (to === null) return
    event.preventDefault(); go(to)
  }

  const title = deckTitle(piLabel(pi))
  const meetingDate = pi ? meetingDateOf(setup, pi) : undefined
  const unreadWhy = readBlocked || 'use Read the Discussions (above) to read them.'
  const actionBox = (key: ActionKey) => <label className="prt-action"><span>Action</span>
    <textarea aria-label={`Action of ${slideTitles[key].eyebrow.toLowerCase()}`} maxLength={maxActionText} value={notes.actions[key] ?? ''} placeholder="What do we do about it — who, by when?" onChange={(event) => change((value) => ({ ...value, actions: { ...value.actions, [key]: event.target.value } }))} />
  </label>
  const body: Record<SlideKey, ReactNode> = {
    title: null,
    service: <Tiles figures={serviceFigures(meeting)} />,
    objectives: <Tiles figures={objectiveFigures(meeting, unreadWhy)} />,
    quality: <Notice tone="info"><strong>Not in the tool yet.</strong> The quality health figures (for example deviations, CAPAs or audit findings over time) are not read by this tool, so no figures are shown here. Talk it through and write the Action below.</Notice>,
    learnings: <Learnings meeting={meeting} unreadWhy={unreadWhy} />,
    risks: <RisksSlide {...props} />,
    improvements: <ImprovementsSlide {...props} />,
    focus: <FocusSlide notes={notes} change={change} />,
    actions: <ActionsSlide notes={notes} change={change} people={props.people} name={name} items={items} base={config ? projectApiBase(config) : ''} />,
  }
  const blockedNote = dirty && (saveBlock || problem)
  return <Page className="prt-page" intro={<><strong>Preview.</strong> A trial PI Review presentation beside the existing PI Review Meeting (which stays as it is): one question per slide, the figures the meeting already works out, and the team’s Actions, focus areas and action list saved to Git in a file of their own.</>}
    bar={<label className="inline-select">PI<select aria-label="PI" value={pi} onChange={(event) => pick(event.target.value)}>
      {!options.length && <option value="">No PI</option>}
      {options.map((entry) => <option key={entry} value={entry}>{piLabel(entry)}{samePi(entry, current) ? ' (current)' : ''}</option>)}
    </select></label>}
    actions={<>
      <button type="button" className="ghost" disabled={Boolean(readBlocked) || reading || !pi} title={readBlocked || undefined} onClick={readAll}>↻ Read the Discussions</button>
      {dirty && <small className="muted" role="status">Changes not saved yet</small>}
      {blockedNote && <WriteBlocked reason={saveBlock || problem} />}
      <button type="button" className="primary" disabled={!dirty || Boolean(saveBlock) || Boolean(problem) || saving} title={!dirty ? 'Nothing changed yet' : saveBlock || problem || undefined} onClick={save}>{saving ? 'Saving…' : 'Save to Git'}</button>
    </>}>
    {!pi ? <EmptyState title="No PI to show" detail={iterations.done ? 'Load the Time Writing data (or the synthetic sample) to list the PIs.' : 'Reading the PIs…'} />
      : <Panel title={`Slide ${at + 1} of ${slideKeys.length}`} titleHidden>
        <div className="prt-deck">
          {(building || reading) && <p className="muted" role="status">{reading ? 'Reading the Discussions…' : 'Working out the figures…'}</p>}
          {built?.error && built.key === buildKey && <Notice tone="warning">The figures could not be worked out: {built.error}</Notice>}
          {current_?.error && <Notice tone="warning">The file of this PI ({notesPath(piLabel(pi))}) cannot be used, so nothing is saved over it: {current_.error}</Notice>}
          <div className="prt-stage" tabIndex={0} role="group" aria-roledescription="slides" aria-label={`${title} — use the arrow keys to move between slides`} onKeyDown={keyDown}>
            <section className="prt-slide" aria-label={`Slide ${at + 1} of ${slideKeys.length}: ${slide === 'title' ? title : slideTitles[slide].question}`}>
              {slide === 'title' ? <div className="prt-cover">
                <p className="prt-eyebrow">{slideTitles.title.eyebrow}</p>
                <h2 className="prt-title">{title}</h2>
                <p>Meeting date: {meetingDate ? formatDate(meetingDate) : 'not set (Admin → PI Review setup → Meeting dates)'}</p>
                <p>Team: {meeting?.team || config?.project || notAvailable}</p>
              </div> : <>
                <p className="prt-eyebrow">{slideTitles[slide].eyebrow}</p>
                <h2 className="prt-title">{slideTitles[slide].question}</h2>
                <div className="prt-body">{body[slide]}</div>
                {(actionKeys as readonly string[]).includes(slide) && actionBox(slide as ActionKey)}
              </>}
              <footer className="prt-footer"><span>{at + 1}</span><span>{title}</span><span>{sources[slide]}</span></footer>
            </section>
          </div>
          <div className="button-row prt-nav" role="group" aria-label="Slides">
            <button type="button" className="ghost" disabled={at === 0} onClick={() => go(at - 1)}>Previous</button>
            <span className="prt-counter" aria-live="polite">{at + 1} / {slideKeys.length}</span>
            <button type="button" className="ghost" disabled={at === slideKeys.length - 1} onClick={() => go(at + 1)}>Next →</button>
          </div>
        </div>
      </Panel>}
    {askPi && <Modal eyebrow="PI REVIEW TESTING" title="Discard the changes not saved?" form={false} onClose={() => setAskPi('')}>
      <p>The Actions, focus areas or action list of {piLabel(pi)} have changes not saved to Git yet.</p>
      <div className="modal-actions"><button type="button" className="ghost" onClick={() => setAskPi('')}>Keep editing</button><button type="button" className="danger" onClick={() => { const next = askPi; setAskPi(''); setDraft(null); choose(next) }}>Discard changes</button></div>
    </Modal>}
  </Page>
}

// PRT-04, PRT-05: at most three figures, each with its value or "Not available" and why.
function Tiles({ figures }: { figures: Figure[] }) {
  return <div className="prt-tiles">{figures.slice(0, 3).map((figure) => <div key={figure.label} className="prt-tile">
    <span className="prt-tile-label">{figure.label}</span>
    <strong className={`prt-tile-value${figure.value == null ? ' missing' : ''}`}>{figure.value ?? notAvailable}</strong>
    <small>{figure.detail}</small>
  </div>)}</div>
}

// PRT-07: the top themes of Learnings (keep) and Struggles (change), simply listed.
function Learnings({ meeting, unreadWhy }: { meeting: Meeting | null; unreadWhy: string }) {
  const themes = learningThemes(meeting)
  const list = (entries: Theme[]) => entries.length ? <ol className="prt-list">{entries.map((theme) => <li key={theme.text}>{theme.text} <small>({theme.features.length === 1 ? '1 Feature' : `${theme.features.length} Features`})</small></li>)}</ol> : <p className="muted">None written.</p>
  return <>
    {!themes.reviewed && <Notice tone="info">{!themes.total ? 'No Features in this PI.' : themes.unread === themes.total ? `None of the Discussions is read: ${unreadWhy}` : 'No Feature has a review for this PI yet.'}</Notice>}
    <div className="prt-columns">
      <div><h3>Keep (Learnings)</h3>{list(themes.keep)}</div>
      <div><h3>Change (Struggles)</h3>{list(themes.change)}</div>
    </div>
    <p className="muted">From {themes.reviewed} reviewed of {themes.total} Features{themes.unread ? ` (${themes.unread} not read)` : ''}; the same point in several reviews is counted once per Feature.</p>
  </>
}

// PRT-08: the open risks with their decision fields (the shown fields of risks after the title), in the managers' order;
// Record risk opens the app's own pop-up.
const maxRisks = 5, maxRiskFields = 3
function RisksSlide({ git, name, viewingAs, isSample, records, version, onRecordRisk }: PiReviewTestingProps) {
  const kind = riskRecords.any
  const store = useRecords(git, { name, viewingAs, isSample }, kind)
  const { reload } = store
  useEffect(() => { if (version) void reload() }, [version, reload])
  const setup = useMemo(() => kind.setupOf(store.ready ? store.file : null, records.risks.fields), [kind, store.ready, store.file, records.risks.fields])
  const open = kind.inOrder(store.file).filter((entry) => !kind.isEnded(entry))
  const fields = setup.fields.filter((field) => field.mode !== 'hidden' && !['title', 'description', 'features', 'status'].includes(field.key)).slice(0, maxRiskFields)
  return <>
    {store.listNote ? <Notice tone="info">{store.listNote}</Notice> : store.reading ? <p className="muted" role="status">Reading the risks…</p>
      : !open.length ? <p className="muted">No open risks.</p>
      : <div className="prt-table-wrap"><table className="prt-table">
        <thead><tr><th scope="col">Risk</th>{fields.map((field) => <th key={field.key} scope="col">{field.label}</th>)}<th scope="col">Recorded by</th></tr></thead>
        <tbody>{open.slice(0, maxRisks).map((entry) => <tr key={entry.id}><td>{entry.title}</td>{fields.map((field) => <td key={field.key}>{valueText(field, entryValue(entry, field.key)) || '—'}</td>)}<td>{entry.by}</td></tr>)}</tbody>
      </table></div>}
    {open.length > maxRisks && <p className="muted">The first {maxRisks} of {open.length} open risks, in the order on the Risks page.</p>}
    {records.risks.on && <div className="button-row"><button type="button" className="ghost" onClick={onRecordRisk}>Record risk…</button></div>}
  </>
}

// PRT-08: the open improvements and AI initiatives, with the Improvements page's own Create Feature… and its column
// Feature (ID, State, User Stories progress); Record improvement opens the app's own pop-up.
function ImprovementsSlide(props: PiReviewTestingProps) {
  return <>
    <KindTable {...props} kindKey="improvements" kind={improvementRecords.any} />
    <KindTable {...props} kindKey="initiatives" kind={initiativeRecords.any} />
    {props.records.improvements.on && <div className="button-row"><button type="button" className="ghost" onClick={props.onRecordImprovement}>Record improvement…</button></div>}
  </>
}
const maxEntries = 6
function KindTable({ git, name, viewingAs, isSample, records, manage, version, azure, kindKey, kind }: PiReviewTestingProps & { kindKey: 'improvements' | 'initiatives'; kind: AnyRecords }) {
  const store = useRecords(git, { name, viewingAs, isSample }, kind)
  const { reload } = store
  useEffect(() => { if (version) void reload() }, [version, reload])
  const setup = useMemo(() => kind.setupOf(store.ready ? store.file : null, records[kindKey].fields), [kind, store.ready, store.file, records, kindKey])
  const features = useRecordFeatures({ kindKey, kind, store, name, manage: manage[kindKey], setup, azure: azure as RecordsAzure })
  const open: RecordItem[] = kind.inOrder(store.file).filter((entry) => !kind.isEnded(entry))
  const { spec } = kind
  return <div>
    <h3 className="prt-subhead">{spec.Many}</h3>
    {features?.note}
    {store.listNote ? <Notice tone="info">{store.listNote}</Notice> : store.reading ? <p className="muted" role="status">Reading the {spec.many}…</p>
      : !open.length ? <p className="muted">No open {spec.many}.</p>
      : <div className="prt-table-wrap"><table className="prt-table">
        <thead><tr><th scope="col">{spec.One}</th><th scope="col">Status</th><th scope="col">Feature</th><th scope="col">Recorded by</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{open.slice(0, maxEntries).map((entry) => <tr key={entry.id}>
          <td>{entry.title}</td><td>{kind.statusLabel(entry.status, store.file, setup)}</td>
          <td>{features?.column?.render?.(entry) ?? (entry.feature ? `#${entry.feature.id}` : '—')}</td>
          <td>{entry.by}</td>
          <td className="prt-row-actions">{features?.action(entry)}</td>
        </tr>)}</tbody>
      </table></div>}
    {open.length > maxEntries && <p className="muted">The first {maxEntries} of {open.length} open {spec.many}, in the order on the {spec.Many} page.</p>}
    {features?.dialogs}
  </div>
}

// PRT-09: up to three focus areas for the next PI.
function FocusSlide({ notes, change }: { notes: PiNotes; change: (next: (value: PiNotes) => PiNotes) => void }) {
  const set = (at: number, text: string) => change((value) => { const focus = [...value.focus]; while (focus.length <= at) focus.push(''); focus[at] = text; while (focus.length && !focus[focus.length - 1]) focus.pop(); return { ...value, focus } })
  return <div className="prt-focus">{Array.from({ length: maxFocus }, (_, at) => <label key={at}>Focus area {at + 1}{at ? ' (optional)' : ''}
    <input type="text" maxLength={maxFocusText} value={notes.focus[at] ?? ''} onChange={(event) => set(at, event.target.value)} />
  </label>)}</div>
}

// PRT-09: the action list — action, owner (a display name), due date and the QMS-0025 item (a link).
function ActionsSlide({ notes, change, people, name, items, base }: { notes: PiNotes; change: (next: (value: PiNotes) => PiNotes) => void; people: string[]; name: string; items: readonly { id: number; url?: string }[]; base: string }) {
  const [editing, setEditing] = useState<ActionItem | 'new' | null>(null)
  const [removing, setRemoving] = useState<ActionItem | null>(null)
  const full = notes.items.length >= maxItems
  return <>
    {!notes.items.length ? <p className="muted">No actions yet.</p> : <div className="prt-table-wrap"><table className="prt-table">
      <thead><tr><th scope="col">Action</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">QMS-0025 item</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{notes.items.map((item) => { const link = item.feature ? itemLink(item.feature, items, base) : ''; return <tr key={item.id}>
        <td>{item.action}</td><td>{item.owner}</td><td>{item.due ? formatDate(item.due) : '—'}</td>
        <td>{item.feature ? link ? <a href={link} target="_blank" rel="noreferrer" aria-label={`Open #${item.feature} in Azure DevOps`}>#{item.feature}</a> : `#${item.feature}` : '—'}</td>
        <td className="prt-row-actions"><div className="button-row"><button type="button" className="text-button" aria-label={`Change ${item.action}…`} onClick={() => setEditing(item)}>Change…</button><button type="button" className="text-button" aria-label={`Remove ${item.action}…`} onClick={() => setRemoving(item)}>Remove…</button></div></td>
      </tr> })}</tbody>
    </table></div>}
    <div className="button-row"><button type="button" className="ghost" disabled={full} title={full ? `At most ${maxItems} actions.` : undefined} onClick={() => setEditing('new')}>＋ Add action…</button></div>
    {editing && <ItemDialog item={editing === 'new' ? null : editing} people={people} name={name} onClose={() => setEditing(null)}
      onDone={(item) => { change((value) => ({ ...value, items: value.items.some((entry) => entry.id === item.id) ? value.items.map((entry) => entry.id === item.id ? item : entry) : [...value.items, item] })); setEditing(null) }} />}
    {removing && <Modal eyebrow="PI REVIEW TESTING · ACTION LIST" title="Remove this action?" form={false} onClose={() => setRemoving(null)}>
      <p>“{removing.action}” is taken out of the action list when you save to Git.</p>
      <div className="modal-actions"><button type="button" className="ghost" onClick={() => setRemoving(null)}>Cancel</button><button type="button" className="danger" onClick={() => { const id = removing.id; change((value) => ({ ...value, items: value.items.filter((entry) => entry.id !== id) })); setRemoving(null) }}>Remove</button></div>
    </Modal>}
  </>
}

function ItemDialog({ item, people, name, onClose, onDone }: { item: ActionItem | null; people: string[]; name: string; onClose: () => void; onDone: (item: ActionItem) => void }) {
  const [action, setAction] = useState(item?.action ?? '')
  const [owner, setOwner] = useState(item?.owner ?? '')
  const [due, setDue] = useState(item?.due ?? '')
  const [feature, setFeature] = useState(item?.feature ? String(item.feature) : '')
  const who = owner || name
  const next: ActionItem = { id: item?.id ?? '', action: action.trim(), owner: who.trim(), ...(due ? { due } : {}), ...(feature.trim() ? { feature: Number(feature.trim()) } : {}) }
  const why = !action.trim() ? 'Write the action.' : !who.trim() ? 'Choose the owner.' : feature.trim() && !/^\d{1,9}$/.test(feature.trim()) ? 'The QMS-0025 item is its ID (a number).' : notesProblem({ ...emptyNotes('PI'), items: [{ ...next, id: 't-000000000000' }] }).replace(/^Action 1:? ?/, '')
  return <Modal eyebrow="PI REVIEW TESTING · ACTION LIST" title={item ? 'Change action' : 'Add action'} onClose={onClose}>
    <label>Action<textarea maxLength={maxItemText} value={action} onChange={(event) => setAction(event.target.value)} /></label>
    <label>Owner<PersonPicker label="Owner" value={owner} people={people} onChange={setOwner} meLabel={name || 'Choose a person…'} /></label>
    <label>Due date (optional)<input type="date" value={due} onChange={(event) => setDue(event.target.value)} /></label>
    <label>QMS-0025 item ID (optional)<input type="text" inputMode="numeric" value={feature} placeholder="e.g. a Feature created with Create Feature…" onChange={(event) => setFeature(event.target.value)} /></label>
    <div className="modal-actions">
      {why && <WriteBlocked reason={why} />}
      <button type="button" className="ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="primary" disabled={Boolean(why)} onClick={() => onDone({ ...next, id: item?.id ?? newItemId() })}>{item ? 'Change' : 'Add'}</button>
    </div>
  </Modal>
}
