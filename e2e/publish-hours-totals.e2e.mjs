import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadSample, menuOf, openPage, rolesFile, startApp, text } from './helpers.mjs'

// OND-143 (TC-OND-144): an On-Demand Dashboard over the Time Writing hours of the synthetic sample (SMP-01), against a
// mocked GitHub and with showSaveFilePicker replaced by a stub that keeps what is written. Its block Month × Stream and
// its Planned hours tile are published as totals that match the app; its block by team member is left out, and the
// pop-up and the file's header say so; the file, opened from file:// with every request refused, draws the totals and
// holds no synthetic person's name.
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const people = ['Ana Costa', 'Ben Okafor', 'Chen Wei', 'Diya Sharma', 'Emil Novak', 'Fatima Zahra']
const hours = (id, title, type, extra = {}) => ({ id, title, type, source: 'hours:time-writing', measure: 'sum', value: 'tw-booked', sort: 'value', period: 'tw-month', ...extra })
const files = () => ({
  'on-demand/hours-board.json': JSON.stringify({ schema: 1, kind: 'on-demand-page', id: 'hours-board', name: 'Hours board', description: 'Hours by stream', keyPrefix: 'HOURSB', columns: [], rows: [] }),
  'menu-layout.json': JSON.stringify({ schema: 1, kind: 'menu-layout', groups: {}, pages: { 'hours-board': { type: 'dashboard', group: 'on-demand', order: 1, icon: '◔', owners: [] } } }),
  'dashboards/hours-board.json': JSON.stringify({ schema: 1, kind: 'dashboard', id: 'hours-board', tabs: [], filters: [], blocks: [
    hours('h1', 'Planned hours', 'kpi', { value: 'tw-planned' }),
    hours('h2', 'Booked by month and stream', 'table', { category: 'tw-month', second: 'tw-stream' }),
    hours('h3', 'Booked hours by team member', 'table', { category: 'tw-person' }),
  ] }),
})
const init = (email) => {
  localStorage.setItem('demand-planning-git-storage-v1', JSON.stringify({ owner: 'example', repo: 'storage', branch: 'main', path: 'planning-data.json' }))
  localStorage.setItem('demand-planning-git-token-v1', 'test-token')
  localStorage.setItem('demand-planning-work-email-v1', email)
  window.__written = []
  window.showSaveFilePicker = async (options) => ({ kind: 'file', name: options.suggestedName, queryPermission: async () => 'granted', requestPermission: async () => 'granted',
    createWritable: async () => { const parts = []; return { write: async (data) => { parts.push(typeof data === 'string' ? data : await data.text()) }, close: async () => { window.__written.push(parts.join('')) } } } })
}
async function open() {
  const { page, context, errors } = await openPage(app, { init, initArg: 'tool.owner@example.com' })
  const data = files()
  await context.route('https://dev.azure.com/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }))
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
const rowsOf = (table) => table.locator('table tbody tr').evaluateAll((list) => list.map((entry) => entry.innerText.replace(/\s+/g, ' ').trim()))
const dataOf = (html) => { const start = html.indexOf('id="dp-published">') + 'id="dp-published">'.length; return JSON.parse(html.slice(start, html.indexOf('</script>', start))) }
const leftOut = '1 block over the Time Writing hours per team member is not published: it shows, filters or averages hours by team member, region or role.'
const totalsNote = 'Time Writing hours are published as totals by stream, Feature and month, without names: no team member, region or role is in this file.'

test('TC-OND-144: a dashboard over the Time Writing hours is published with its Month × Stream block and Planned hours tile as totals that match the app; the block by team member is left out and no person’s name is in the file', async () => {
  const { page, context, errors } = await open()
  await loadSample(page)
  await page.locator('.sidebar nav button', { hasText: 'Hours board' }).click()
  await page.locator('header.topbar h1', { hasText: 'Hours board' }).waitFor()
  // The figures as the app draws them (the current year, nothing filtered).
  const planned = tile(page, 'Planned hours')
  await planned.filter({ hasText: /^[\d,.]+$/ }).waitFor()
  const appPlanned = await text(planned)
  const appTable = panel(page, 'Booked by month and stream')
  await appTable.locator('table tbody tr.matrix-total').waitFor()
  const appRows = await rowsOf(appTable)
  await panel(page, 'Booked hours by team member').getByRole('cell', { name: 'Chen Wei', exact: true }).waitFor()

  // The pop-up says which block is left out and that the hours are totals without names.
  await (await menuOf(page, 'page Hours board')).getByRole('menuitem', { name: 'Publish interactive HTML…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Publish interactive HTML' })
  await dialog.getByText(leftOut).waitFor()
  await dialog.getByText(totalsNote).waitFor()
  await dialog.getByRole('button', { name: 'Publish now' }).click()
  await dialog.waitFor({ state: 'detached' })
  await page.waitForFunction(() => window.__written.length === 1)
  const html = await page.evaluate(() => window.__written[0])
  for (const name of people) assert.ok(!html.includes(name), `${name} is not in the file`)
  const data = dataOf(html)
  assert.deepEqual(data.dashboard.blocks.map((block) => block.title), ['Planned hours', 'Booked by month and stream'])
  assert.deepEqual(data.sources.map((source) => [source.name, source.columns.map((column) => column.name)]), [['Time Writing hours', ['Stream', 'Month', 'Planned hours', 'Booked hours']]])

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
  // The header: what was left out and that the hours are totals without names.
  await file.locator('.pv-note', { hasText: leftOut }).waitFor()
  await file.locator('.pv-note', { hasText: totalsNote }).waitFor()
  // The totals as the app showed them.
  await tile(file, 'Planned hours').filter({ hasText: appPlanned }).waitFor()
  const fileTable = panel(file, 'Booked by month and stream')
  await fileTable.locator('table tbody tr.matrix-total').waitFor()
  assert.deepEqual(await rowsOf(fileTable), appRows)
  assert.equal(await panel(file, 'Booked hours by team member').count(), 0)
  // The Rows tab: the totals, without a Team member, Region or Role column.
  await file.getByRole('tab', { name: /^Rows \(\d+\)$/ }).click()
  const rows = file.locator('.pv-rows')
  await rows.locator('tbody tr').first().waitFor()
  const heads = await rows.locator('thead th').evaluateAll((list) => list.map((entry) => entry.textContent.trim().toLowerCase()))
  assert.deepEqual(heads, ['id', 'key', 'stream', 'month', 'planned hours', 'booked hours', 'added by', 'added on'], 'no Team member, Region or Role column')
  assert.deepEqual(requests, [])
  assert.deepEqual(problems, [])
  await viewer.close()
  rmSync(dir, { recursive: true, force: true })
  assert.deepEqual(errors.filter((entry) => !/401|Unauthorized/.test(entry)), [])
  await context.close()
})
