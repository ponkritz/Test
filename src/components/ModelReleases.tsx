import { useMemo, useState, type ReactNode } from 'react'
import { defaultModelFolderLevel, levelLabel, modelFolderLevels, modelFolderLimits, normalizeModelReleaseSettings, normalizeReleaseSourceSettings, withModelReleaseSettings } from '../releaseSource'
import { windchillCell } from '../windchillViews'
import { windchillDateValue, type ModelBreakdown, type ModelDocument } from '../windchillReleases'
import type { ModelFolderFilter } from '../releaseSource'
import { monthName } from '../format'
import { labelOf, modelStream, sitStream } from '../streams'
import type { PageProps } from '../pages/types'
import { DataTable, type DataColumn } from './DataTable'
import { Info, Modal, Notice, TablePanel } from './ui'

// CMR-03…CMR-06: the Windchill part of Content / Model Releases — the Tool Owner's folder filter (Admin → Streams →
// Stream mapping → "Model releases from Windchill") and the Windchill documents tab of the stream's Release page. The
// export is only read; nothing here writes to Windchill or Azure DevOps.

// CMR-03: the editor of the folder level and the group folder names — one column, Cancel then Save, read strictly
// on save as on reading from Git (the names one per line).
export function ModelReleaseSettingsDialog({ store, onClose }: { store: PageProps['store']; onClose: () => void }) {
  const saved = normalizeReleaseSourceSettings(store.state.releaseSourceSettings).modelReleases
  const [level, setLevel] = useState(saved?.level ?? defaultModelFolderLevel)
  const [names, setNames] = useState((saved?.folders ?? []).join('\n'))
  const lines = names.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const tooLong = lines.find((line) => line.length > modelFolderLimits.length)
  const error = tooLong ? `“${tooLong.slice(0, 40)}…” is longer than ${modelFolderLimits.length} characters: shorten the folder name.` : lines.length > modelFolderLimits.names ? `${lines.length} folder names: at most ${modelFolderLimits.names}. Remove ${lines.length - modelFolderLimits.names}.` : ''
  const save = () => {
    if (error) return
    const next = normalizeModelReleaseSettings({ level, folders: lines }) ?? {}
    const folders = next.folders ?? []
    store.update((state) => withModelReleaseSettings(state, { ...(level !== defaultModelFolderLevel ? { level } : {}), ...(folders.length ? { folders } : {}) }, `${labelOf(modelStream())}: model releases from Windchill — ${levelLabel(level)}, ${folders.length ? folders.join(', ') : 'no folder names (Azure DevOps only)'}`))
    onClose()
  }
  return <Modal eyebrow="STREAM MAPPING · MODEL RELEASES" title="Edit model releases from Windchill" onClose={onClose}>
    <form onSubmit={(event) => { event.preventDefault(); save() }}>
      <p className="muted">Documents of the {sitStream().name} Windchill export whose Location has one of these group folders at this level count for {labelOf(modelStream())}: each model folder inside a group folder is a release, its sub folder (e.g. “1.0”, “v2.0”) the release number. They no longer count for {sitStream().name}.</p>
      <label>Folder level<select aria-label="Folder level" value={level} onChange={(event) => setLevel(Number(event.target.value))}>
        {modelFolderLevels.map((value) => <option key={value} value={value}>{levelLabel(value)}{value === defaultModelFolderLevel ? ' (default)' : ''}</option>)}
      </select></label>
      <small>The folder of the Location path, counted from the left; a leading “/” does not count.</small>
      <label>Folder names (optional)<textarea aria-label="Folder names" rows={6} value={names} onChange={(event) => setNames(event.target.value)} placeholder={'GRP-A\nGRP-B'} /></label>
      <small>The group folders that hold the model folders, one per line (at most {modelFolderLimits.names}, each up to {modelFolderLimits.length} characters). Whole names only, letter case ignored: “Models” matches “MODELS”, not “Models 2”. Without a name the stream reads Azure DevOps only.</small>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="modal-actions">
        <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={Boolean(error)}>Save</button>
      </div>
    </form>
  </Modal>
}

// CMR-06: the counted rows of the S&S IT export with the export's columns, and where each counted: its group, model
// folder and release number, or "not a release" (a document directly in a group folder). Cells are text (escaped by
// React); the CSV export guards formulas (csvCell).
// CMR-13: which column dates the documents (the one S&S IT reads) and how many documents of a release have no readable
// date in it — with one value as written, so that the user can see why a release is in no month and name the format.
export function WindchillDocumentsTable({ documents, columns, exportName, dateColumn, undated = 0, undatedExample = '', zero }: { documents: ModelDocument[]; columns: string[]; exportName: string; dateColumn?: string; undated?: number; undatedExample?: string; zero?: ReactNode }) {
  const own: DataColumn<ModelDocument>[] = useMemo(() => [
    { id: '@group', label: 'Group', value: (document) => document.group },
    { id: '@model', label: 'Model folder', value: (document) => document.model, render: (document) => document.model || <span className="muted">—</span> },
    { id: '@release', label: 'Release', value: (document) => document.model ? document.number : 'not a release', render: (document) => document.model ? document.number || <span className="muted">—</span> : <span className="muted">not a release</span>, title: () => 'The sub folder of the model folder, without a leading v / Rel / Release; — = the model folder’s release without a number' },
    ...columns.map((column): DataColumn<ModelDocument> => ({ id: column, label: column, value: (document) => windchillDateValue(windchillCell(document.row, column)), render: (document) => windchillCell(document.row, column) })),
  ], [columns])
  const notRelease = documents.filter((document) => !document.model).length
  return <TablePanel title="Windchill documents" count={`${documents.length} document${documents.length === 1 ? '' : 's'}`} detail={`Rows of the ${sitStream().name} export${exportName && exportName !== sitStream().name ? ` “${exportName}”` : ''} counted for ${labelOf(modelStream())}${notRelease ? `; ${notRelease} directly in a group folder: not a release, not counted` : ''}.${dateColumn ? ` Dated by: ${dateColumn} — a release is in every month one of its documents’ ${dateColumn} is in (as written, UTC), as for ${sitStream().name}.` : ''}`}>
    {zero}
    {!dateColumn && documents.length > 0 && <Notice tone="warning">The export has no date column (a column named like Last Modified, Modified, Released or Date): no Windchill release is counted in any month. Export the list with its Last Modified column.</Notice>}
    {dateColumn && undated > 0 && <Notice tone="warning">{undated} document{undated === 1 ? '' : 's'} without a readable {dateColumn} date: not counted in any month{undatedExample ? <> — for example “{undatedExample}”. If this is a date, tell the app’s maintainers its format.</> : ' — the cell is empty.'}</Notice>}
    <DataTable id="releases:Content:windchill-documents" columns={own} rows={documents} rowKey={(_, index) => String(index)} exportName={`${labelOf(modelStream())} Windchill documents`} limit={1000} empty="No document of the export is in a group folder." />
  </TablePanel>
}

// CMR-14: why Content / Model Releases counts no Windchill release in the month although the S&S IT export has
// documents — how many documents are left after each step (read, with a Location, with a folder at the set level, in a
// group folder, in a model folder, with a readable date, dated in the month), the most common folder names at the set
// level, the months that do have releases and the date column, with what to check first. A warning about the data shown
// (UI-STANDARDS §8), on the page below the source bar and in the Windchill documents tab.
export interface ModelZeroInput extends ModelBreakdown { locationColumn?: string; dateColumn?: string }
const docs = (count: number) => `${count.toLocaleString('en')} document${count === 1 ? '' : 's'}`
export function ModelZeroBreakdown({ result, filter, month, exportName }: { result: ModelZeroInput; filter: ModelFolderFilter; month: string; exportName: string }) {
  const { funnel, levelFolders, releaseMonths, locationColumn, dateColumn } = result
  const level = filter.level, names = filter.folders.join(', '), inMonth = funnel.byMonth[month] ?? 0
  const allLoose = funnel.inGroup > 0 && funnel.inModel === 0
  const where = 'Admin → Streams → Stream mapping → Model releases from Windchill'
  const next = !locationColumn ? `The export has no Location column: export the list with its Location column.`
    : !funnel.withLocation ? `No document has a ${locationColumn}: export the list with its ${locationColumn} filled in.`
    : !funnel.atLevel ? `No ${locationColumn} has ${level} folders: choose a lower folder level in ${where}.`
    : !funnel.inGroup ? `No folder at level ${level} is named ${names}: compare the level and the names with the most common folders at level ${level} above, and correct them in ${where}.`
    : allLoose ? `Every listed document is directly in a group folder, so none is a release. The folder level may be one too deep: the names may be model folders — set level ${Math.max(1, level - 1)} and the folders that hold them in ${where}.`
    : !dateColumn ? 'The export has no date column (a column named like Last Modified): export the list with its Last Modified column.'
    : !funnel.dated ? `No document of a release has a readable ${dateColumn} date: the Windchill documents tab shows a value as written.`
    : releaseMonths.length ? `Choose a month with releases in the header, or Show: All months.` : ''
  const steps = [
    `${docs(funnel.documents)} read; ${funnel.withLocation.toLocaleString('en')} with a ${locationColumn || 'Location'}.`,
    `${docs(funnel.atLevel)} with a folder at level ${level}.`,
    `${docs(funnel.inGroup)} in a group folder (${names}).`,
    `${docs(funnel.inModel)} in a model folder: the documents of the releases.`,
    dateColumn ? `${docs(funnel.dated)} with a readable ${dateColumn} date.` : 'No date column: no document is dated.',
    `${docs(inMonth)} dated in ${monthName(month)}.`,
  ]
  return <Notice tone="warning" className="model-zero">
    <strong>{funnel.inGroup ? `No Windchill release in ${monthName(month)}.` : `No document of the ${exportName || sitStream().name} export has the folder ${names} at level ${level}.`}</strong>{' '}
    <Info label="What the steps count">Each step counts the documents of the {sitStream().name} export that are left: a document counts for {labelOf(modelStream())} when the folder at level {level} of its Location is one of the group folder names, its model folder is the release, and the release is in every month one of its documents is dated in. The first step that drops to 0 is where to look.</Info>
    <ol className="model-zero-steps">{steps.map((step) => <li key={step}>{step}</li>)}</ol>
    {levelFolders.length > 0 && <p>Most common folders at level {level}: {levelFolders.map((entry) => `${entry.name} (${entry.documents})`).join(', ')}.</p>}
    <p>{releaseMonths.length ? <>Months with Windchill releases: {releaseMonths.slice(0, 6).map((entry) => `${monthName(entry.month)} (${entry.releases})`).join(', ')}{releaseMonths.length > 6 ? `, and ${releaseMonths.length - 6} more` : ''}.</> : 'No month has a Windchill release.'}{dateColumn ? ` Dated by: ${dateColumn}.` : ''}</p>
    {next && <p>{next}</p>}
  </Notice>
}
