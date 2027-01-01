import { useEffect, useRef, useState, type ClipboardEvent } from 'react'
import { runInBackground } from '../backgroundJobs'
import { utcToday } from '../businessTime'
import { formatDate, monthName } from '../format'
import { preparePicture } from '../guidePicture'
import { labelForView, streamNamedBy } from '../streams'
import { useWriteBlock } from '../useCan'
import { useNow } from '../useNow'
import type { WindchillWorkspace } from '../useWindchill'
import { emptyGuide, isLastDay, looksOld, maxCell, maxFilters, maxSteps, maxStepText, newestDocument, parseReminder, pictureName, picturesOf, remindsFor, serializeReminder, uploadState, type ExportGuide, type GuideFilter, type GuideStep, type ReminderFile, type UploadState } from '../windchillReminder'
import type { WindchillView } from '../windchillViews'
import { DataTable, type DataColumn } from './DataTable'
import { MultiSelect } from './MultiSelect'
import { GuidePicture, setReminder, useReminder, WindchillGuideDialog, type GuideGit } from './WindchillGuide'
import { FileButton, Modal, Notice, Pill, RequiredLegend, RequiredMark, TablePanel, WriteBlocked, type Tone } from './ui'

// CON-272…CON-277: Admin → Streams → Windchill exports — per export whether this month's file is here, the reminder and
// the guide (filters, steps, pictures), saved to Git for everyone.
const eyebrow = 'SETTINGS · WINDCHILL EXPORTS'
const stateLabel: Record<UploadState, string> = { uploaded: 'Uploaded', due: 'Not uploaded', late: 'Overdue', off: 'No reminder' }
const stateTone: Record<UploadState, Tone> = { uploaded: 'open', due: 'info', late: 'warning', off: 'neutral' }
interface Row { view: WindchillView; name: string; guide: ExportGuide; on: boolean; uploaded: string; newest: string; old: boolean; state: UploadState }
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function WindchillReminderPanel({ windchill, git, people }: { windchill: WindchillWorkspace; git: GuideGit; people: string[] }) {
  const setup = useReminder(git), today = utcToday(useNow(60000)), right = useWriteBlock().why('windchill.import')
  const blocked = right || (!git.connected ? 'Connect Git storage first.' : git.isSample ? 'Synthetic sample data is loaded: nothing is saved to Git.' : git.readOnly ? 'Your Git storage token can only read: ask for one that can write.' : !setup ? 'Reading the setup from Git…' : setup.error)
  const [editing, setEditing] = useState(''), [viewing, setViewing] = useState(''), [timing, setTiming] = useState(false)
  const file = setup?.file
  const rows: Row[] = windchill.views.filter((view) => view.exportFile && view.showInMenu).map((view) => {
    const source = windchill.sources.find((entry) => entry.viewId === view.id), guide = file?.exports[view.id] ?? emptyGuide(), on = remindsFor(guide, Boolean(streamNamedBy([view.name], 'windchill')))
    const newest = source ? newestDocument(source.rows, source.columns.length ? source.columns : view.columns, today) : ''
    return { view, name: labelForView(view.name, 'windchill'), guide, on, uploaded: source?.fetchedAt.slice(0, 10) ?? '', newest, old: looksOld(newest, today), state: uploadState(on, source?.fetchedAt, today, file?.lastDay ?? 7) }
  })
  const columns: DataColumn<Row>[] = [
    { id: 'name', label: 'Export', value: (row) => row.name },
    { id: 'state', label: monthName(today.slice(0, 7)), value: (row) => stateLabel[row.state], render: (row) => <Pill tone={stateTone[row.state]}>{stateLabel[row.state]}</Pill> },
    { id: 'uploaded', label: 'Last upload', value: (row) => row.uploaded, render: (row) => row.uploaded ? formatDate(row.uploaded) : '—' },
    { id: 'newest', label: 'Newest document', value: (row) => row.newest, render: (row) => row.newest ? <>{formatDate(row.newest)}{row.old && <small className="muted"> before last month: check the file</small>}</> : '—' },
    { id: 'remind', label: 'Reminder', value: (row) => row.on ? 'On' : 'Off' },
    { id: 'guide', label: 'Guide', value: (row) => [plural(row.guide.filters.length, 'filter'), plural(row.guide.steps.length, 'step'), plural(row.guide.steps.filter((step) => step.picture).length, 'picture')].join(' · ') },
    { id: 'actions', label: 'Actions', sortable: false, export: false, render: (row) => <div className="button-row nowrap"><button type="button" className="ghost" aria-label={`Edit the guide of ${row.name}`} disabled={Boolean(blocked)} title={blocked || undefined} onClick={() => setEditing(row.view.id)}>Edit guide…</button><button type="button" className="ghost" aria-label={`Show the guide of ${row.name}`} onClick={() => setViewing(row.view.id)}>Show</button></div> },
  ]
  // The pictures are saved first, then the file that names them; a picture nothing names any more is removed last.
  function save(change: (held: ReminderFile) => ReminderFile, what: string, added: Uint8Array[] = []): Promise<string> {
    const held = file!
    return new Promise((resolve) => {
      const started = runInBackground('windchill-reminder', 'Windchill exports: reminder and guide', async (progress) => {
        try {
          const store = await git.windchillGuide()
          for (const [index, bytes] of added.entries()) { progress(`Saving picture ${index + 1} of ${added.length}…`); await store.savePicture(bytes) }
          progress('Saving to Git…')
          const result = await store.save(serializeReminder(change(held)), what), saved = parseReminder(result.text), used = picturesOf(saved)
          setReminder(git.accessScope, saved)
          resolve('')
          const left: string[] = []
          for (const name of picturesOf(held)) if (!used.has(name)) await store.removePicture(name).catch(() => { left.push(name) })
          return { text: `Saved to Git: ${what}.${left.length ? ` ${plural(left.length, 'old picture')} could not be removed from Git.` : ''}` }
        } catch (failure) { const text = `Not saved: ${failure instanceof Error ? failure.message : String(failure)}`; resolve(text); return { text, failed: true } }
      })
      if (!started) resolve('Another save is running. Try again in a moment.')
    })
  }
  const edited = rows.find((row) => row.view.id === editing), shown = rows.find((row) => row.view.id === viewing)
  const who = !file?.people.length ? 'everyone who may import Windchill exports' : file.people.join(', ')
  return <TablePanel className="admin-section windchill-reminder" eyebrow="STREAMS" title="Windchill exports" count={plural(rows.length, 'export')} detail={`Reminds ${who} from day 1, until the file is uploaded. Due by day ${file?.lastDay ?? 7} of the month.`} action={<button type="button" className="ghost" disabled={Boolean(blocked)} title={blocked || undefined} onClick={() => setTiming(true)}>Edit reminder…</button>} info={<ul><li>Each month the app checks whether a new file was uploaded for each export with a reminder.</li><li>Until then a pop-up at the start and a notice on every page remind the people below. After the last day the notice says overdue.</li><li>The pictures are saved in the Git data repository: everyone who can read it can see them.</li></ul>}>
    <WriteBlocked reason={blocked} />
    <DataTable id="admin:windchill-exports" columns={columns} rows={rows} rowKey={(row) => row.view.id} exportName="Windchill exports" empty="No Windchill export is imported yet. Use Import Windchill export in the menu." />
    {timing && file && <TimingDialog file={file} people={people} onClose={() => setTiming(false)} onSave={(lastDay, chosen) => save((held) => ({ ...held, lastDay, people: chosen }), 'the reminder')} />}
    {edited && <GuideEditor row={edited} git={git} onClose={() => setEditing('')} onSave={(guide, added) => save((held) => ({ ...held, exports: { ...held.exports, [edited.view.id]: guide } }), `the guide of ${edited.name}`, added)} />}
    {shown && <WindchillGuideDialog view={shown.view} guide={shown.guide} windchill={windchill} git={git} onClose={() => setViewing('')} />}
  </TablePanel>
}

function TimingDialog({ file, people, onSave, onClose }: { file: ReminderFile; people: string[]; onSave: (lastDay: number, people: string[]) => Promise<string>; onClose: () => void }) {
  const [day, setDay] = useState(String(file.lastDay)), [chosen, setChosen] = useState(file.people)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const valid = isLastDay(Number(day)), names = [...new Set([...people, ...file.people])].filter((name) => !name.includes('@')).sort((a, b) => a.localeCompare(b))
  return <Modal eyebrow={eyebrow} title="Edit the reminder" onClose={() => { if (!busy) onClose() }}>
    <RequiredLegend />
    <label><span className="field-label">Last day of the month to upload<RequiredMark /></span><input type="number" required min={1} max={28} step={1} value={day} onChange={(event) => setDay(event.target.value)} /><small className="muted">1 to 28. After this day the reminder says overdue.</small></label>
    <MultiSelect label="People to remind" people options={names.map((name) => [name, name])} value={chosen} onChange={setChosen} emptyLabel="Everyone who may import" search />
    <p className="muted">A person is reminded only with the right Import Windchill exports.</p>
    {error && <Notice tone="error">{error}</Notice>}
    <div className="modal-actions"><WriteBlocked reason={valid ? '' : 'Enter a whole number from 1 to 28.'} /><button type="button" className="ghost" disabled={busy} onClick={onClose}>Cancel</button><button type="button" className="primary" disabled={!valid || busy} onClick={() => { setBusy(true); void onSave(Number(day), chosen).then((failure) => { setBusy(false); if (failure) setError(failure); else onClose() }) }}>{busy ? 'Saving…' : 'Save'}</button></div>
  </Modal>
}

type DraftStep = GuideStep & { key: number; added?: { bytes: Uint8Array; url: string } }
function GuideEditor({ row, git, onSave, onClose }: { row: Row; git: GuideGit; onSave: (guide: ExportGuide, added: Uint8Array[]) => Promise<string>; onClose: () => void }) {
  const next = useRef(row.guide.steps.length)
  const [remind, setRemind] = useState(row.on), [filters, setFilters] = useState<GuideFilter[]>(row.guide.filters)
  const [steps, setSteps] = useState<DraftStep[]>(() => row.guide.steps.map((step, key) => ({ ...step, key })))
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [dirty, setDirty] = useState(false)
  const urls = useRef<string[]>([])
  useEffect(() => { const made = urls.current; return () => { for (const url of made) URL.revokeObjectURL(url) } }, [])
  const touch = () => { setDirty(true); setError('') }
  const setStep = (key: number, change: Partial<DraftStep>) => { touch(); setSteps((held) => held.map((step) => step.key === key ? { ...step, ...change } : step)) }
  const setFilter = (index: number, change: Partial<GuideFilter>) => { touch(); setFilters((held) => held.map((entry, at) => at === index ? { ...entry, ...change } : entry)) }
  const move = (index: number, by: number) => { touch(); setSteps((held) => { const out = [...held]; [out[index], out[index + by]] = [out[index + by], out[index]]; return out }) }
  async function addPicture(key: number, file: Blob | null | undefined) {
    if (!file) return
    try { const bytes = await preparePicture(file), url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })); urls.current.push(url); setStep(key, { picture: undefined, added: { bytes, url } }) } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)) }
  }
  const paste = (key: number) => (event: ClipboardEvent) => { const file = [...event.clipboardData.files].find((entry) => entry.type.startsWith('image/')); if (file) { event.preventDefault(); void addPicture(key, file) } }
  async function save() {
    setBusy(true); setError('')
    const added = steps.flatMap((step) => step.added ? [step.added.bytes] : []), names = await Promise.all(steps.map(async (step) => step.added ? await pictureName(step.added.bytes) : step.picture))
    const failure = await onSave({ remind, filters, steps: steps.map((step, index) => ({ text: step.text, ...(names[index] ? { picture: names[index] } : {}) })) }, added)
    setBusy(false)
    if (failure) setError(failure); else onClose()
  }
  return <Modal wide eyebrow={eyebrow} title={`Edit the guide of ${row.name}`} dirty={dirty} onClose={() => { if (!busy) onClose() }}>
    <label className="check"><input type="checkbox" checked={remind} onChange={(event) => { touch(); setRemind(event.target.checked) }} /> Remind each month until the file is uploaded</label>
    <h3>Filters in Windchill</h3>
    {filters.map((entry, index) => <div key={index} className="guide-filter">{(['field', 'condition', 'value'] as const).map((part) => <input key={part} maxLength={maxCell} aria-label={`Filter ${index + 1}: ${part}`} placeholder={part === 'field' ? 'Field, e.g. State' : part === 'condition' ? 'Condition, e.g. is' : 'Value, e.g. Released'} value={entry[part]} onChange={(event) => setFilter(index, { [part]: event.target.value })} />)}<button type="button" className="text-button" aria-label={`Remove filter ${index + 1}`} onClick={() => { touch(); setFilters((held) => held.filter((_, at) => at !== index)) }}>✕</button></div>)}
    <div className="button-row"><button type="button" className="ghost" disabled={filters.length >= maxFilters} onClick={() => { touch(); setFilters((held) => [...held, { field: '', condition: '', value: '' }]) }}>＋ Add filter</button></div>
    <h3>Steps</h3>
    <ol className="guide-steps">{steps.map((step, index) => <li key={step.key} onPaste={paste(step.key)}>
      <label>Step {index + 1}<textarea rows={2} maxLength={maxStepText} value={step.text} onChange={(event) => setStep(step.key, { text: event.target.value })} /></label>
      {step.added ? <img className="guide-picture" src={step.added.url} alt={`Step ${index + 1}`} /> : step.picture ? <GuidePicture name={step.picture} alt={`Step ${index + 1}`} git={git} /> : null}
      <div className="button-row"><FileButton label={step.added || step.picture ? 'Change picture…' : '＋ Add picture…'} name={`Picture of step ${index + 1}`} inputLabel={`Picture file of step ${index + 1}`} accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" onFile={(file) => void addPicture(step.key, file)} />
        {(step.added || step.picture) && <button type="button" className="ghost" aria-label={`Remove the picture of step ${index + 1}`} onClick={() => setStep(step.key, { picture: undefined, added: undefined })}>Remove picture</button>}
        <button type="button" className="ghost" disabled={index === 0} aria-label={`Move step ${index + 1} up`} onClick={() => move(index, -1)}>Up</button><button type="button" className="ghost" disabled={index === steps.length - 1} aria-label={`Move step ${index + 1} down`} onClick={() => move(index, 1)}>Down</button>
        <button type="button" className="ghost" aria-label={`Remove step ${index + 1}`} onClick={() => { touch(); setSteps((held) => held.filter((entry) => entry.key !== step.key)) }}>Remove step</button></div>
    </li>)}</ol>
    <div className="button-row"><button type="button" className="ghost" disabled={steps.length >= maxSteps} onClick={() => { touch(); next.current += 1; setSteps([...steps, { key: next.current, text: '' }]) }}>＋ Add step</button></div>
    <p className="muted">Add a picture from this computer, or click in a step and paste a screenshot (Ctrl+V). Pictures are saved in the Git data repository for everyone who can read it; a removed picture stays in its history.</p>
    {error && <Notice tone="error">{error}</Notice>}
    <div className="modal-actions"><button type="button" className="ghost" disabled={busy} onClick={onClose}>Cancel</button><button type="button" className="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save to Git'}</button></div>
  </Modal>
}
