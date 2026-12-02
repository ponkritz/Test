import { useMemo, useState } from 'react'
import { DataTable, type DataColumn } from './DataTable'
import { MultiSelect } from './MultiSelect'
import { TablePanel } from './ui'
import { versionHistory, type VersionChange } from '../versionHistory'

// DOC-15: the Version history on the Documentation page — one row per change of a version (Date, Version, Kind,
// Change, PR), newest first, read from the release notes of this build. Kind filter and search narrow it.
const columns: DataColumn<VersionChange>[] = [
  { id: 'date', label: 'Date', value: (row) => row.date, firstSortDesc: true },
  // Sorted by the order of the release notes (newest first), not as text: 15.5.0 is newer than 9.0.0.
  { id: 'version', label: 'Version', value: (row) => 100000 - row.order, render: (row) => row.version.startsWith('before') ? row.version : `v${row.version}`, exportValue: (row) => row.version, shown: (row) => row.version, firstSortDesc: true, groupable: true },
  { id: 'kind', label: 'Kind', value: (row) => row.kind },
  { id: 'change', label: 'Change', value: (row) => `${row.title}${row.title && row.text ? ' — ' : ''}${row.text}`, render: (row) => <span>{row.title && <strong>{row.title}</strong>}{row.title && row.text ? ' — ' : ''}{row.text}</span>, groupable: false },
  { id: 'pr', label: 'PR', value: (row) => row.pr ?? null, render: (row) => row.pr ? `#${row.pr}` : '', align: 'right', groupable: false },
]

export function VersionHistory({ source }: { source: string }) {
  const rows = useMemo(() => versionHistory(source), [source])
  const kinds = useMemo(() => [...new Set(rows.map((row) => row.kind).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [rows])
  const [chosen, setChosen] = useState<string[]>([])
  const [text, setText] = useState('')
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = rows.filter((row) => (!chosen.length || chosen.includes(row.kind)) && words.every((word) => `v${row.version} ${row.date} ${row.kind} ${row.title} ${row.text} ${row.pr ? `#${row.pr}` : ''}`.toLowerCase().includes(word)))
  const versions = new Set(rows.map((row) => row.version)).size
  return <TablePanel title="Version history" info="Every version of this build's app, newest first: its date, and one row per change with its kind and pull request. Read from docs/RELEASE-NOTES.md (Release notes), written by CI for each merged change." count={`${shown.length} of ${rows.length} changes · ${versions} versions`}>
    <div className="button-row" role="group" aria-label="Version history filters">
      <MultiSelect label="Kind" options={kinds.map((kind) => [kind, kind])} value={chosen} onChange={setChosen} />
      <input type="search" placeholder="Search…" aria-label="Search the version history" value={text} onChange={(event) => setText(event.target.value)} />
      <button type="button" className="ghost" onClick={() => { setChosen([]); setText('') }}>Reset filters</button>
    </div>
    <DataTable id="version-history" columns={columns} rows={shown} rowKey={(row) => `${row.version}:${row.order}`} exportName="Version history" defaultSort={{ id: 'version', desc: true }} limit={300} empty={rows.length ? 'No change matches the filters.' : 'No release notes in this build.'} />
  </TablePanel>
}
