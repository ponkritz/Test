import { useEffect, useMemo, useRef, useState } from 'react'
import { exportStamp } from '../printExport'
import { collectPage, findPublishParts, outsideTabs, type CollectedPart, type PublishParts } from '../publishCollect'
import { cutReportPage, mergeParts, readPageFilters, hasPeople, minPeople, rememberPeopleChoices, rememberedPeopleChoices, reportCounts, reportTargetId, type CollectedPage, type PageFilter, type PeopleChoices } from '../publishReport'
import { runPublish } from '../publishRun'
import { chooseTarget, currentTarget, targetKind } from '../publishTarget'
import { publishFileName } from '../standaloneHtml'
import { Modal, Notice, WriteBlocked } from './ui'

// PUB-01, PUB-02, PUB-12…PUB-14 Publish interactive HTML… of a report page: a ghost button in the page actions (Page draws
// it first), disabled with the reason when the person may not publish the page (UI-STANDARDS §6: a disabled button says
// why). It reads what the page shows (src/publishCollect.ts) when it is pressed and opens the pop-up (UI-STANDARDS §4):
// what the file contains, the filters, what is left out, People's figures where the page has them (PUB-08), the file
// it overwrites, and Cancel / Publish now. Published now only (PUB-13), as a Background job (UI-STANDARDS §8).

export interface PublishPage { key: string; name: string; group: string; month?: string; publishedBy: string; reason: string; sample: boolean }
export function PublishPageButton({ page }: { page: PublishPage }) {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState<{ collected: CollectedPage; filters: PageFilter[]; parts: PublishParts | null } | null>(null)
  const start = () => {
    const root = button.current?.closest('section.content') ?? null
    let filters: PageFilter[] = []
    try { filters = readPageFilters(JSON.parse(root?.getAttribute('data-publish-filters') ?? '[]')) } catch { filters = [] }
    // PUB-16: a page with tabs published together: its own tiles here, the tabs read by the pop-up.
    const parts = findPublishParts(root)
    setOpen({ collected: collectPage(root, parts ? outsideTabs : undefined), filters, parts })
  }
  return <>
    <button ref={button} type="button" className="ghost publish-page-button" disabled={Boolean(page.reason)} title={page.reason || 'Publish what this page shows as one offline interactive HTML file'} onClick={start}>Publish interactive HTML…</button>
    <WriteBlocked reason={page.reason} />
    {open && <PublishReportDialog page={page} own={open.collected} parts={open.parts} filters={open.filters} onClose={() => setOpen(null)} />}
  </>
}

function PublishReportDialog({ page, own, parts, filters: pageFilters, onClose }: { page: PublishPage; own: CollectedPage; parts: PublishParts | null; filters: PageFilter[]; onClose: () => void }) {
  // PUB-16: every tab read once when the pop-up opens; all ticked (the product owner's choice, UI-STANDARDS §12 exception).
  const [read, setRead] = useState<CollectedPart[] | null>(parts ? null : [])
  const [ticked, setTicked] = useState<string[]>(() => parts?.parts.map((part) => part.key) ?? [])
  useEffect(() => { if (!parts) return; let live = true; void parts.collect(parts.parts.map((part) => part.key)).then((found) => { if (live) setRead(found) }, () => { if (live) setRead([]) }); return () => { live = false } }, [parts])
  const chosen = useMemo(() => (read ?? []).filter((part) => ticked.includes(part.key)), [read, ticked])
  const collected = useMemo(() => parts ? mergeParts(own, chosen) : own, [parts, own, chosen])
  const filters = useMemo(() => parts ? [...pageFilters, { label: 'Tabs', values: chosen.map((part) => part.label) }].filter((filter) => filter.values.length) : pageFilters, [parts, pageFilters, chosen])
  const id = reportTargetId(page.key)
  const how = targetKind()
  const [target, setTarget] = useState<string | null | undefined>(undefined)
  const [again, setAgain] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const people = hasPeople(collected)
  const [choice, setChoice] = useState<PeopleChoices>(() => rememberedPeopleChoices(page.key))
  const choose = (change: Partial<PeopleChoices>) => setChoice((current) => ({ ...current, ...change }))
  useEffect(() => { let live = true; void currentTarget(id).then((value) => { if (live) setTarget(value) }, () => { if (live) setTarget(null) }); return () => { live = false } }, [id])
  const prepare = (now: Date) => cutReportPage(collected, { name: page.name, group: page.group, month: page.month, filters, publishedBy: page.publishedBy, now, at: exportStamp(now), choices: choice })
  const [opened] = useState(() => new Date())
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worked out again only when the choices or the tabs change
  const preview = useMemo(() => prepare(opened), [opened, choice.names, choice.hideSmall, collected, filters])
  const { tables, rows, tiles } = reportCounts(preview)
  // PUB-17: the pop-up keeps to the essentials (product owner, 5 Dec 2026); the file's header keeps the full notes.
  const shownFilters = preview.meta.cut.filter((entry) => !entry.startsWith('Tabs: '))
  const leftOut = ['charts', ...collected.tables.map((table) => table.name).filter((name) => !preview.page?.tables.some((entry) => entry.name === name))]
  // PUB-14: nothing to publish, or the synthetic sample.
  const problem = parts && read === null ? 'Reading the tabs…' : parts && !ticked.length ? `Tick at least one tab of ${page.name} to publish.` : page.sample ? `Sample data is shown: load your Azure DevOps data to publish ${page.name}.` : !collected.tiles.length && !collected.tables.length ? `Nothing to publish on ${page.name}: it shows no table or tile.` : ''
  const publish = async () => {
    setBusy(true); setError('')
    try {
      if (how !== 'download' && (!target || again)) { const chosen = await chooseTarget(id, page.name); if (!chosen) { setBusy(false); return } setTarget(chosen) }
      if (people) rememberPeopleChoices(page.key, choice)
      runPublish({ pageId: id, name: page.name, prepare, interactive: true })
      onClose()
    } catch (failure) { setError(`The file could not be chosen: ${failure instanceof Error ? failure.message : String(failure)}`); setBusy(false) }
  }
  return <Modal eyebrow={`PUBLISH · ${page.name.toUpperCase()}`} title="Publish interactive HTML" onClose={() => { if (!busy) onClose() }}>
    <form className="pgb-form publish-form" noValidate onSubmit={(event) => { event.preventDefault(); void publish() }}>
      {parts && <fieldset className="publish-schedule publish-tabs"><legend>Tabs</legend>
        <div className="publish-modes">{parts.parts.map((part) => <label key={part.key} className="check"><input type="checkbox" checked={ticked.includes(part.key)} disabled={read === null} onChange={(event) => setTicked((current) => event.target.checked ? parts.parts.map((entry) => entry.key).filter((key) => key === part.key || current.includes(key)) : current.filter((key) => key !== part.key))} />{part.label}</label>)}</div>
      </fieldset>}
      {problem === 'Reading the tabs…' ? <p className="muted" role="status">{problem}</p> : problem ? <Notice tone="error">{problem}</Notice>
        : <Notice tone="warning" className="publish-warning"><strong>{tables} table{tables === 1 ? '' : 's'} ({rows} row{rows === 1 ? '' : 's'}) and {tiles} tile{tiles === 1 ? '' : 's'}.</strong> Anyone who receives the file can read them.</Notice>}
      {!problem && shownFilters.length > 0 && <small className="muted">Filters: {shownFilters.join(' · ')}</small>}
      {!problem && <small className="muted">Not in the file: {leftOut.join(', ')}.</small>}
      {!problem && people && <fieldset className="publish-schedule publish-hours publish-people"><legend>People’s figures</legend>
        <div className="publish-modes">
          <label className="check"><input type="radio" name="publish-people" checked={!choice.names} onChange={() => choose({ names: false })} />Totals only</label>
          <label className="check"><input type="radio" name="publish-people" checked={choice.names} onChange={() => choose({ names: true })} />By team member, with names</label>
        </div>
        {choice.names && <Notice tone="warning" className="publish-names-warning"><strong>Each team member’s figures, with names, will be in the file.</strong></Notice>}
        <label className="check"><input type="checkbox" checked={choice.hideSmall && !choice.names} disabled={choice.names} onChange={(event) => choose({ hideSmall: event.target.checked })} />Hide figures from fewer than {minPeople} people</label>
      </fieldset>}
      <div className="publish-target">
        <strong>File</strong>
        {how === 'download' ? <p>Downloads <code>{publishFileName(page.name)}</code>.</p>
          : target === undefined ? <p className="muted" role="status">Looking for the file…</p>
          : target && !again ? <p><code>{target}</code>{' '}<button type="button" className="text-button" onClick={() => setAgain(true)}>Choose another file…</button></p>
          : <p><code>{publishFileName(page.name)}</code> — chosen on Publish now.</p>}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="modal-actions"><button type="button" className="ghost" disabled={busy} onClick={onClose}>Cancel</button><button className="primary" disabled={busy || Boolean(problem)} title={problem || undefined}>{busy ? 'Publishing…' : 'Publish now'}</button></div>
    </form>
  </Modal>
}
