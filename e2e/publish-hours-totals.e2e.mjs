import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadSample, menuOf, openPage, rolesFile, startApp } from './helpers.mjs'

// OND-143 (TC-OND-144): an On-Demand Dashboard over the Time Writing hours, against a mocked GitHub, a fake dev.azure.com
// (a Time Writing connection: synthetic month Tasks of this month — DP stream booked by 3 people, CP stream by 1) and
// with showSaveFilePicker replaced by a stub that keeps what is written. Its block Month × Stream and its DP planned
// tile are published as totals that match the app; CP's cell, the Total and the Planned hours tile (they include CP)
// read "fewer than 3 people" and CP's hours are nowhere in the file; the block by team member is left out, and the
// pop-up and the file's header say so; the file, opened from file:// with every request refused, draws the totals and
// holds no synthetic person's name. With the synthetic sample (SMP-01) loaded, the hours are refused.
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const people = ['Ana Costa', 'Ben Okafor', 'Chen Wei', 'Diya Sharma', 'Emil Novak', 'Fatima Zahra']
const hidden = 'fewer than 3 people'
const hours = (id, title, type, extra = {}) => ({ id, title, type, source: 'hours:time-writing', measure: 'sum', value: 'tw-booked', sort: 'value', period: 'tw-month', ...extra })
// The fake Time Writing data: month Tasks of this month under a "… - Time Writing" User Story of each Feature.
const now = new Date()
const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const raw = (id, type, title, parent, who, fields = {}) => ({ id, rev: 1, fields: { 'System.TeamProject': 'Quality', 'System.WorkItemType': type, 'System.Title': title, 'System.State': 'Active', 'System.AreaPath': 'Quality', 'System.IterationPath': 'Quality\\PI 1', ...(parent ? { 'System.Parent': parent } : {}), ...(who ? { 'System.AssignedTo': { displayName: who, uniqueName: `${who.toLowerCase().replace(/ /g, '.')}@example.com` } } : {}), ...fields } })
const task = (id, parent, who, plan, done) => raw(id, 'Task', `${month} | Work`, parent, who, { 'Microsoft.VSTS.Scheduling.OriginalEstimate': plan, 'Microsoft.VSTS.Scheduling.CompletedWork': done })
const world = [
  raw(100, 'Epic', 'DP stream'), raw(200, 'Feature', 'Rig upgrade', 100), raw(201, 'User Story', 'Rig upgrade - Time Writing', 200),
  task(301, 201, 'Ana Costa', 20, 12), task(302, 201, 'Ben Okafor', 16, 9), task(303, 201, 'Chen Wei', 8, 5),
  raw(110, 'Epic', 'CP stream'), raw(210, 'Feature', 'Gauge study', 110), raw(211, 'User Story', 'Gauge study - Time Writing', 210),
  task(311, 211, 'Diya Sharma', 13.27, 37.83),
]
function fakeAzure(route) {
  const request = route.request(), path = decodeURIComponent(new URL(request.url()).pathname)
  const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  if (path.endsWith('/_apis/work/teamsettings/teamfieldvalues')) return json({ field: { referenceName: 'System.AreaPath' }, values: [{ value: 'Quality', includeChildren: true }] })
  if (path.endsWith('/_apis/work/backlogs/Microsoft.EpicCategory/workItems')) return json({ workItems: [{ target: { id: 100 } }, { target: { id: 110 } }] })
  if (path.endsWith('/_apis/wit/workitemsbatch')) { const ids = JSON.parse(request.postData() ?? '{}').ids ?? []; return json({ value: world.filter((item) => ids.includes(item.id)) }) }
  if (path.endsWith('/_apis/wit/wiql')) {
    const query = JSON.parse(request.postData() ?? '{}').query ?? ''
    const one = /\[System\.Parent\] = (\d+)/.exec(query), many = /\[System\.Parent\] IN \(([\d,\s]+)\)/.exec(query)
    const parents = one ? [Number(one[1])] : (many?.[1] ?? '').split(',').map(Number), after = Number(/\[System\.Id\] > (\d+)/.exec(query)?.[1] ?? 0)
    return json({ workItems: world.filter((item) => parents.includes(item.fields['System.Parent']) && item.id > after).map((item) => ({ id: item.id })) })
  }
  const single = /\/_apis\/wit\/workitems\/(\d+)$/.exec(path)
  if (single) return json(world.find((entry) => entry.id === Number(single[1])) ?? {}, world.some((entry) => entry.id === Number(single[1])) ? 200 : 404)
  return json({ value: [] })
}
const connection = { id: 'tw', url: 'https://dev.azure.com/example/Quality/_backlogs/backlog/Team%20A/Epics', token: 'x'.repeat(52), reason: 'Time Writing', role: 'time-tracking', showInMenu: true, creatorEmail: 'tool.owner@example.com' }
const files = () => ({
  'on-demand/hours-board.json': JSON.stringify({ schema: 1, kind: 'on-demand-page', id: 'hours-board', name: 'Hours board', description: 'Hours by stream', keyPrefix: 'HOURSB', columns: [], rows: [] }),
  'menu-layout.json': JSON.stringify({ schema: 1, kind: 'menu-layout', groups: {}, pages: { 'hours-board': { type: 'dashboard', group: 'on-demand', order: 1, icon: '◔', owners: [] } } }),
  'dashboards/hours-board.json': JSON.stringify({ schema: 1, kind: 'dashboard', id: 'hours-board', tabs: [], filters: [], blocks: [
    hours('h1', 'Planned hours', 'kpi', { value: 'tw-planned' }),
    hours('h4', 'DP planned hours', 'kpi', { value: 'tw-planned', filters: [{ column: 'tw-stream', values: ['DP stream'] }] }),
    hours('h2', 'Booked by month and stream', 'table', { category: 'tw-month', second: 'tw-stream' }),
    hours('h3', 'Booked hours by team member', 'table', { category: 'tw-person' }),
    hours('h5', 'Booked by stream', 'bar', { category: 'tw-stream' }),
  ] }),
})
const init = ({ email, list }) => {
  if (list) localStorage.setItem('demand-planning-azure-connection-profiles-v1', JSON.stringify(list))
  localStorage.setItem('demand-planning-git-storage-v1', JSON.stringify({ owner: 'example', repo: 'storage', branch: 'main', path: 'planning-data.json' }))
  localStorage.setItem('demand-planning-git-token-v1', 'test-token')
  localStorage.setItem('demand-planning-work-email-v1', email)
  window.__written = []
  window.showSaveFilePicker = async (options) => ({ kind: 'file', name: options.suggestedName, queryPermission: async () => 'granted', requestPermission: async () => 'granted',
    createWritable: async () => { const parts = []; return { write: async (data) => { parts.push(typeof data === 'string' ? data : await data.text()) }, close: async () => { window.__written.push(parts.join('')) } } } })
}
async function open({ azure = false } = {}) {
  const { page, context, errors } = await openPage(app, { init, initArg: { email: 'tool.owner@example.com', list: azure ? [connection] : null } })
  const data = files()
  if (azure) {
    await context.route('https://dev.azure.com/**', fakeAzure)
    const failed = page.getByRole('dialog').filter({ hasText: 'Could not fetch from Azure DevOps' })
    await page.addLocatorHandler(failed, () => failed.getByRole('button', { name: 'Close', exact: true }).last().click())
  } else await context.route('https://dev.azure.com/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }))
  await context.route('https://api.github.com/**', (route) => {
    const request = route.request(), url = new URL(request.url())
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (/^\/repos\/[^/]+\/[^/]+\/branches\/[^/]+$/.test(url.pathname)) return json({ name: 'main' }) // GIT-25: the branch can be read
    if (url.pathname === '/repos/example/storage') return json({ permissions: { push: true } })
    if (url.pathname === '/repos/example/storage/commits') return json([])
    if (request.method() !== 'GET') return json({ message: 'Invalid request' }, 422)
    const match = /^\/repos\/example\/storage\/contents\/(.*)$/.exec(url.pathname)
    if (!match) return json({ message: 'Not Found' }, 404)
    const path = decodeURIComponent(match[1])
    if (path === 'access.json') return json(rolesFile('Tool Owner'))
    const folder = Object.keys(data).filter((file) => file.startsWith(`${path}/`))
    if (folder.length) return json(folder.map((file) => ({ type: 'file', name: file.slice(path.length + 1), path: file, sha: `s${data[file].length}` })))
    if (data[path] != null) return json({ type: 'file', encoding: 'base64', content: Buffer.from(data[path]).toString('base64'), sha: `s${data[path].length}` })
    return json({ message: 'Not Found' }, 404)
  })
  await page.reload()
  await page.locator('.sidebar nav').waitFor()
  return { page, context, errors }
}
const tile = (root, title) => root.locator('.metric-grid article', { has: root.locator('span', { hasText: new RegExp(`^${title}$`) }) }).locator('strong')
const panel = (root, title) => root.locator('.dsh-block', { has: root.locator('h2', { hasText: title }) })
const dataOf = (html) => { const start = html.indexOf('id="dp-published">') + 'id="dp-published">'.length; return JSON.parse(html.slice(start, html.indexOf('</script>', start))) }
const leftOut = '1 block over the Time Writing hours per team member is not published: it shows, filters or averages hours by team member, region or role.'
const totalsNote = 'Time Writing hours are published as totals by stream, Feature and month, without names: no team member, region or role is in this file.'
const smallNote = `A figure of the Time Writing hours from fewer than 3 people shows “${hidden}” instead of the hours, and so does every total that includes one: those hours are not in this file.`
const sampleNote = '5 blocks over the Time Writing hours are not published: Sample data is shown for the Time Writing hours: load your Azure DevOps data to publish them.'

const cellsOf = (table) => table.locator('table tbody tr').evaluateAll((list) => list.map((entry) => [...entry.cells].map((cell) => cell.innerText.replace(/\s+/g, ' ').trim())))
const headsOf = (table) => table.locator('table thead th').evaluateAll((list) => list.map((entry) => entry.textContent.replace(/\s+/g, ' ').trim()))

test('TC-OND-144: a dashboard over the Time Writing hours is published as totals that match the app where 3 or more people booked them; a stream of 1 person and every total including it read “fewer than 3 people”; the block by team member is left out and no person’s name or withheld hours are in the file', async () => {
  const { page, context, errors } = await open({ azure: true })
  await page.locator('.sidebar nav button', { hasText: 'Hours board' }).click()
  await page.locator('header.topbar h1', { hasText: 'Hours board' }).waitFor()
  // The figures as the app draws them (the current year, nothing filtered): DP 3 people, CP 1 person.
  await tile(page, 'DP planned hours').filter({ hasText: /^44$/ }).waitFor()
  await tile(page, 'Planned hours').filter({ hasText: /^57\.27$/ }).waitFor()
  const appTable = panel(page, 'Booked by month and stream')
  await appTable.locator('table tbody tr.matrix-total').waitFor()
  const heads = await headsOf(appTable)
  const dp = heads.indexOf('DP stream'), cp = heads.indexOf('CP stream'), total = heads.length - 1
  assert.ok(dp > 0 && cp > 0, heads.join(' | '))
  const appRows = await cellsOf(appTable)
  assert.deepEqual(appRows.map((row) => [row[dp], row[cp], row[total]]), [['26', '37.83', '63.83'], ['26', '37.83', '63.83']])
  await panel(page, 'Booked hours by team member').getByRole('cell', { name: 'Diya Sharma', exact: true }).waitFor()

  // The pop-up says which block is left out, that the hours are totals without names, and the small-group rule.
  await (await menuOf(page, 'page Hours board')).getByRole('menuitem', { name: 'Publish interactive HTML…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Publish interactive HTML' })
  await dialog.getByText(leftOut).waitFor()
  await dialog.getByText(totalsNote).waitFor()
  await dialog.getByText(smallNote).waitFor()
  await dialog.getByRole('button', { name: 'Publish now' }).click()
  await dialog.waitFor({ state: 'detached' })
  await page.waitForFunction(() => window.__written.length === 1)
  const html = await page.evaluate(() => window.__written[0])
  for (const name of people) assert.ok(!html.includes(name), `${name} is not in the file`)
  const data = dataOf(html)
  // CP's hours (one person) and every total including them are not in the file.
  for (const value of ['37.83', '13.27', '57.27', '63.83']) assert.ok(!html.includes(value), `${value} is not in the file`)
  assert.deepEqual(data.dashboard.blocks.map((block) => block.title), ['Planned hours', 'DP planned hours', 'Booked by month and stream', 'Booked by stream'])
  assert.deepEqual(data.sources.map((source) => [source.name, source.columns.map((column) => column.name)]), [['Time Writing hours', ['Stream', 'Month', 'Planned hours', 'Booked hours']]])
  assert.deepEqual(data.sources[0].rows.map((row) => [row.cells['tw-stream'], row.cells['tw-planned'], row.cells['tw-booked']]).sort(), [['CP stream', hidden, hidden], ['DP stream', '44', '26']])

  // The file on its own, from file://, every other request refused and recorded.
  const dir = mkdtempSync(join(tmpdir(), 'dph-hours-'))
  const path = join(dir, 'Hours board.html')
  writeFileSync(path, html)
  const viewer = await app.browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const requests = [], problems = []
  await viewer.route(/^(?!file:)/, (route) => { requests.push(route.request().url()); return route.abort() })
  const file = await viewer.newPage()
  const slowdown = Number(process.env.E2E_CPU_SLOWDOWN ?? 1)
  if (slowdown > 1) await (await viewer.newCDPSession(file)).send('Emulation.setCPUThrottlingRate', { rate: slowdown })
  file.on('console', (message) => { if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text()) })
  file.on('pageerror', (error) => problems.push(error.message))
  await file.goto(pathToFileURL(path).href)
  await file.locator('.pv-header').waitFor()
  // The header: what was left out, that the hours are totals without names, and the small-group rule.
  await file.locator('.pv-note', { hasText: leftOut }).waitFor()
  await file.locator('.pv-note', { hasText: totalsNote }).waitFor()
  await file.locator('.pv-note', { hasText: smallNote }).waitFor()
  // The tiles: DP's as the app showed it; the one over every stream includes CP — withheld.
  await tile(file, 'DP planned hours').filter({ hasText: /^44$/ }).waitFor()
  await tile(file, 'Planned hours').filter({ hasText: hidden }).waitFor()
  // The table: DP as in the app; CP's cell and the Totals that include it withheld.
  const fileTable = panel(file, 'Booked by month and stream')
  await fileTable.locator('table tbody tr.matrix-total').waitFor()
  assert.deepEqual(await headsOf(fileTable), heads)
  const fileRows = await cellsOf(fileTable)
  assert.deepEqual(fileRows.map((row) => row[0]), appRows.map((row) => row[0]))
  assert.deepEqual(fileRows.map((row) => [row[dp], row[cp], row[total]]), [['26', hidden, hidden], ['26', hidden, hidden]])
  assert.equal(await panel(file, 'Booked hours by team member').count(), 0)
  // The bar chart: CP's bar is missing (not 0) and its label and the chart's title say "fewer than 3 people".
  const bars = panel(file, 'Booked by stream')
  await bars.locator('svg title', { hasText: `CP stream ${hidden}` }).waitFor({ state: 'attached' })
  await bars.locator('svg text.viz-end-label', { hasText: hidden }).waitFor()
  assert.match(await bars.locator('svg title').first().textContent(), /DP stream 26/)
  // The Rows tab: the totals, without a Team member, Region or Role column; CP's hours read "fewer than 3 people".
  await file.getByRole('tab', { name: /^Rows \(\d+\)$/ }).click()
  const rows = file.locator('.pv-rows')
  await rows.locator('tbody tr').first().waitFor()
  const columns = await rows.locator('thead th').evaluateAll((list) => list.map((entry) => entry.textContent.trim().toLowerCase()))
  assert.deepEqual(columns, ['id', 'key', 'stream', 'month', 'planned hours', 'booked hours', 'added by', 'added on'], 'no Team member, Region or Role column')
  const cpRow = await rows.locator('tbody tr', { hasText: 'CP stream' }).evaluate((row) => [...row.cells].map((cell) => cell.textContent.trim()))
  assert.deepEqual([cpRow[columns.indexOf('planned hours')], cpRow[columns.indexOf('booked hours')]], [hidden, hidden])
  assert.deepEqual(requests, [])
  assert.deepEqual(problems, [])
  await viewer.close()
  rmSync(dir, { recursive: true, force: true })
  assert.deepEqual(errors.filter((entry) => !/401|Unauthorized/.test(entry)), [])
  await context.close()
})

test('TC-OND-144: with the synthetic sample loaded, the blocks over the Time Writing hours are not published — the pop-up and the file say so', async () => {
  const { page, context, errors } = await open()
  await loadSample(page)
  await page.locator('.sidebar nav button', { hasText: 'Hours board' }).click()
  await page.locator('header.topbar h1', { hasText: 'Hours board' }).waitFor()
  await tile(page, 'Planned hours').filter({ hasText: /^[\d,.]+$/ }).waitFor()
  await (await menuOf(page, 'page Hours board')).getByRole('menuitem', { name: 'Publish interactive HTML…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Publish interactive HTML' })
  await dialog.getByText(sampleNote).waitFor()
  await dialog.getByRole('button', { name: 'Publish now' }).click()
  await dialog.waitFor({ state: 'detached' })
  await page.waitForFunction(() => window.__written.length === 1)
  const html = await page.evaluate(() => window.__written[0])
  const data = dataOf(html)
  assert.deepEqual(data.dashboard.blocks, [])
  assert.deepEqual(data.sources, [])
  assert.deepEqual(data.meta.notes, [sampleNote])
  for (const name of people) assert.ok(!html.includes(name), `${name} is not in the file`)
  assert.deepEqual(errors.filter((entry) => !/401|Unauthorized/.test(entry)), [])
  await context.close()
})
