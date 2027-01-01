// CON-108, CON-277: a newer file replaces the results of a Windchill export for everyone (Git). The question names both
// files, the columns that go, and says when the new file looks like an old one. True when it was replaced.
import { askConfirm } from './confirm'
import { utcToday } from './businessTime'
import { formatDate } from './format'
import { labelForView } from './streams'
import type { WindchillWorkspace } from './useWindchill'
import { parseWindchillExport } from './windchillExport'
import { looksOld, newestDocument } from './windchillReminder'
import { exportNameNote } from './windchillReleases'
import type { WindchillView } from './windchillViews'

export async function replaceExport(windchill: WindchillWorkspace, view: WindchillView, file: { text: string; name: string }, inGit: boolean, now = new Date()): Promise<boolean> {
  const source = windchill.sources.find((entry) => entry.viewId === view.id), columns = source?.columns.length ? source.columns : view.columns
  const next = parseWindchillExport(file.text), gone = columns.filter((column) => !next.columns.includes(column)), today = utcToday(now)
  const newest = newestDocument(next.rows, next.columns, today), old = looksOld(newest, today)
  const count = (value: number) => `${value} row${value === 1 ? '' : 's'}`
  if (source?.rows.length || old) {
    const body = [source?.rows.length ? `${count(source.rows.length)}${view.exportFile ? ` from ${view.exportFile}` : ''} are replaced with ${count(next.rows.length)} from ${file.name}${inGit ? ', here and in Git for everyone' : ''}.` : '', gone.length ? `Columns that are not in the new file: ${gone.join(', ')}.` : '', old ? `Check the file: its newest document is dated ${formatDate(newest)}, before last month.` : ''].filter(Boolean).join(' ')
    if (!(await askConfirm({ eyebrow: 'WINDCHILL · EXPORTS', title: `Replace the results of “${labelForView(view.name, 'windchill')}”?`, body, action: 'Replace results', danger: true }))) return false
  }
  windchill.importExport(file.text, file.name, exportNameNote, '', view.id)
  return true
}
