import test from 'node:test'
import assert from 'node:assert/strict'
import { hoursDataset, hoursLines } from '../src/dashboardHours.ts'
import { blockData, hoursSource, kpiValue, narrowRows, pageDataset } from '../src/dashboardPages.ts'
import { periodMonths } from '../src/dashboard.ts'
import { capacityContext } from '../src/capacity.ts'
import { sampleDataset, sampleProfiles } from '../src/sampleData.ts'
import { buildStandaloneHtml } from '../src/standaloneHtml.ts'
import { cutDashboard, cutLine, hoursTotalsNote, sourcePage, withheldTitle } from '../src/publishData.ts'

// OND-143 (product owner, 3 Dec 2026: option 2) The Time Writing hours in a published On-Demand Dashboard: only as
// totals by stream, Feature and month, without names — on the synthetic sample (six synthetic people).
const settings = capacityContext({ resourceProfiles: sampleProfiles })
const { items } = sampleDataset({ organization: 'Org', project: 'Quality', team: 'T' }, '2026-10')
const now = new Date('2026-10-20T10:00:00Z')
const period = { years: [2026], quarters: [], months: [] }
const months = periodMonths(period, 2026)
const lines = hoursLines(items, months, '2026-10-20', settings)
const people = Object.keys(sampleProfiles)
const block = (id, type, extra = {}) => ({ id, title: id, type, source: hoursSource, category: '', second: '', measure: 'sum', value: 'tw-booked', filters: [], sort: type === 'line' ? 'label' : 'value', period: 'tw-month', tab: '', ...extra })
const board = {
  schema: 1, kind: 'dashboard', id: 'hours-board', tabs: [],
  filters: [{ id: 'f1', source: hoursSource, column: 'tw-stream' }, { id: 'f2', source: hoursSource, column: 'tw-person' }],
  blocks: [
    block('Booked by stream and month', 'line', { category: 'tw-month', second: 'tw-stream' }),
    block('Planned hours', 'kpi', { value: 'tw-planned' }),
    block('Booked by team member', 'table', { category: 'tw-person' }),
    block('Booked by region', 'pie', { category: 'tw-region' }),
    block('India booked by stream', 'bar', { category: 'tw-stream', filters: [{ column: 'tw-role', values: ['QE'] }] }),
    block('Average booked', 'kpi', { measure: 'average' }),
  ],
}
const cut = (dashboard, choices = {}, data = lines) => cutDashboard({ name: 'Hours', description: '', dashboard, pageOf: () => null, period, choices, publishedBy: 'Publisher', now, at: 'now', hours: () => hoursDataset(data) })
const published = (file) => pageDataset(sourcePage(file.sources[0]))
const rounded = (data) => ({ categories: data.categories.map((entry) => entry.label), series: data.series.map((entry) => entry.label), values: data.values.map((row) => row.map((value) => value == null ? null : Math.round(value * 100) / 100)) })

test('OND-143: a Stream × Month block over the Time Writing hours is published as totals equal to the app’s; no team member’s name is anywhere in the file (TC-OND-144)', async () => {
  assert.ok(lines.length > 40 && new Set(lines.map((line) => line.person)).size >= 3, 'the sample has hours of several synthetic people (Leads and Managers are not counted, CAP-50)')
  const file = cut(board, { f1: ['DP', 'CP'] })
  // Only the blocks that cannot show one person's hours, over a source of totals (no per-person row).
  assert.deepEqual(file.dashboard.blocks.map((entry) => entry.id), ['Booked by stream and month', 'Planned hours'])
  assert.deepEqual(file.dashboard.blocks.map((entry) => entry.source), ['page:time-writing-hours', 'page:time-writing-hours'])
  const [source] = file.sources
  assert.deepEqual(source.columns.map((column) => column.name), ['Stream', 'Month', 'Planned hours', 'Booked hours'], 'only the fields the blocks and the filter row use — never Team member, Region or Role')
  assert.deepEqual(file.dashboard.filters.map((filter) => [filter.id, filter.source, filter.column]), [['f1', 'page:time-writing-hours', 'tw-stream']], 'the Team member filter is not published')
  // One row per stream and month: the totals the blocks show.
  const keys = source.rows.map((row) => `${row.cells['tw-stream']}|${row.cells['tw-month']}`)
  assert.equal(new Set(keys).size, keys.length)
  assert.ok(source.rows.every((row) => ['DP', 'CP'].includes(row.cells['tw-stream'])), 'cut with the publisher’s Stream filter')
  assert.ok(source.rows.every((row) => Object.keys(row).join(',') === 'id,cells'), 'no who-added, no key')
  // The figures equal the app's: the block as the dashboard draws it with the same period and filter.
  const dataset = hoursDataset(lines)
  for (const original of board.blocks.slice(0, 2)) {
    const shown = file.dashboard.blocks.find((entry) => entry.id === original.id)
    const app = narrowRows(dataset, original, months, board.filters, { f1: ['DP', 'CP'] }).page
    const viewer = narrowRows(published(file), shown, null, file.dashboard.filters, {}).page
    if (original.type === 'kpi') assert.equal(Math.round(kpiValue(viewer, shown).value * 100) / 100, Math.round(kpiValue(app, original).value * 100) / 100, original.id)
    else assert.deepEqual(rounded(blockData(viewer, shown)), rounded(blockData(app, original)), original.id)
  }
  assert.ok(kpiValue(published(file).page, file.dashboard.blocks[1]).value > 0)
  // The header and the pop-up say what was left out and why, and that the hours are totals without names.
  assert.deepEqual(file.meta.notes, ['4 blocks over the Time Writing hours per team member are not published: they show, filter or average hours by team member, region or role.', hoursTotalsNote])
  assert.equal(cutLine(file), `Data published: Period: 2026 (whole year) · Stream: DP, CP · ${source.rows.length} of ${source.all} rows`)
  // No synthetic person's name anywhere in the file (its data and the whole HTML).
  const html = await buildStandaloneHtml(file, { js: 'void 0', css: 'body{}' })
  for (const name of people) assert.ok(!html.includes(name) && !JSON.stringify(file).includes(name), name)
  for (const region of ['India', 'Netherlands', 'US']) assert.ok(!source.rows.some((row) => Object.values(row.cells).includes(region)), region)
})

test('OND-143: a Team member, Region or Role ticked by the publisher in the filter row leaves every block over the hours out (TC-OND-144)', () => {
  for (const [column, value] of [['tw-person', 'Chen Wei'], ['tw-region', 'India'], ['tw-role', 'QE']]) {
    const file = cut({ ...board, filters: [{ id: 'f9', source: hoursSource, column }] }, { f9: [value] })
    assert.deepEqual(file.dashboard.blocks, [], column)
    assert.deepEqual(file.sources, [])
    assert.deepEqual(file.dashboard.filters, [])
    assert.deepEqual(file.meta.notes, ['6 blocks over the Time Writing hours per team member are not published: the filter row narrows them to a team member, region or role.'], column)
    assert.ok(!JSON.stringify(file).includes(value), `${value} is not in the file`)
  }
  // Not ticked: the filter is simply not offered in the file; the hours of everyone are published as totals.
  const open = cut(board)
  assert.deepEqual(open.dashboard.filters.map((filter) => filter.column), ['tw-stream'])
  assert.equal(open.dashboard.blocks.length, 2)
})

test('OND-143: a title or colour pin that names a team member is not published — the block left out, a Stream or Feature withheld; without the right nothing is published (TC-OND-144)', () => {
  const synthetic = [
    { person: 'Zoe Lind', region: 'US', role: 'QE', stream: 'DP', feature: 'DP | Help Zoe Lind | v1', month: '2026-09', planned: 10, booked: 8 },
    { person: 'zoe.lind@example.com', region: 'US', role: 'QE', stream: 'DP', feature: 'DP | Release | v2', month: '2026-09', planned: 5, booked: 5.5 },
    { person: 'Max Berg', region: 'India', role: 'QMS', stream: 'DP', feature: 'DP | Release | v2', month: '2026-09', planned: 20, booked: 19.25 },
  ]
  const dashboard = { schema: 1, kind: 'dashboard', id: 'hours-board', tabs: [], filters: [], colors: { 'Max Berg': 1, DP: 2 },
    blocks: [block('By Feature', 'table', { category: 'tw-feature' }), block('Max Berg booked', 'kpi')] }
  // A table page with the id the hours source would take: the hours take the next free one.
  const page = { schema: 1, kind: 'on-demand-page', id: 'time-writing-hours', name: 'Notes', description: '', keyPrefix: 'N', insights: [], columns: [{ id: 'n1', name: 'Topic', type: 'dropdown', options: ['A'], required: false }], rows: [{ id: 'r1', cells: { n1: 'A' } }] }
  const file = cutDashboard({ name: 'Hours', description: '', dashboard: { ...dashboard, blocks: [...dashboard.blocks, { ...block('Topics', 'kpi'), source: 'page:time-writing-hours', measure: 'count', value: '', period: '' }] }, pageOf: (id) => id === page.id ? page : null, period, choices: {}, publishedBy: 'Publisher', now, at: 'now', hours: () => hoursDataset(synthetic) })
  assert.deepEqual(file.dashboard.blocks.map((entry) => [entry.id, entry.source]), [['By Feature', 'page:time-writing-hours-2'], ['Topics', 'page:time-writing-hours']])
  const hours = file.sources.find((entry) => entry.id === 'time-writing-hours-2')
  assert.deepEqual(hours.rows.map((row) => [row.cells['tw-feature'], row.cells['tw-booked']]), [[withheldTitle, '8'], ['DP | Release | v2', '24.75']])
  assert.deepEqual(file.dashboard.colors, { DP: 2 }, 'the pin named after a team member is dropped')
  for (const name of ['Zoe Lind', 'zoe.lind@example.com', 'Max Berg']) assert.ok(!JSON.stringify(file).includes(name), name)
  assert.deepEqual(file.meta.notes, ['1 block over the Time Writing hours per team member is not published: it shows, filters or averages hours by team member, region or role.', hoursTotalsNote])
  // A publisher who may not see Team overview publishes no hours (DSH-16), and says why.
  const denied = cutDashboard({ name: 'Hours', description: '', dashboard, pageOf: () => null, period, choices: {}, publishedBy: 'Publisher', now, at: 'now', hours: () => ({ ...hoursDataset([]), problem: 'Not available for your role.' }) })
  assert.deepEqual([denied.dashboard.blocks, denied.sources], [[], []])
  assert.deepEqual(denied.meta.notes, ['2 blocks over the Time Writing hours are not published: Not available for your role.'])
})
