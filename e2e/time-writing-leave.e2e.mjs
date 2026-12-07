import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { seedState } from '../src/seed.ts'
import { defaultCapacitySettings } from '../src/capacity.ts'
import { tourSteps } from '../src/guidedTour.ts'
import { navigate, openPage, profileItem, startApp, text } from './helpers.mjs'

// Time Writing — leaving with unsaved changes (ACT-45…ACT-51; TC-ACT-38 UAT, TC-ACT-40…TC-ACT-45). Against the mocked
// dev.azure.com of time-writing-row-lock.e2e.mjs (it records every POST and PATCH and can hold one write until the test
// lets it go, or refuse it): with the Unsaved changes tile shown, a menu click, the profile menu, Search settings, View
// as, the header's Month, the Person picker and Take the tour first ask "Discard the unsaved Time Writing changes?" —
// Keep editing, Escape and × change nothing, Discard changes clears what was typed and then does what was asked for;
// without the tile nothing is asked. Another month or person starts empty, and a save held in one month neither locks
// nor marks a row in another. A reload with unsaved hours raises the browser's own leave dialog. A write that fails
// after Discard changes leaves nothing typed and is named in Background jobs. Lea Lead has three work month Tasks, a
// PTO month Task, a suggestion (Audit trail — the same row key in every month) and leave rows to add; Sam Tester has
// one month Task. Synthetic data only; every step waits for a dialog, a row or a request, never on time. The Actual (h)
// fields are used throughout: Planned (h) is read-only after the month's planning lock.
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const now = new Date()
const label = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const me = 'lead@example.com', absence = defaultCapacitySettings.absenceEpicId
const done = 'Microsoft.VSTS.Scheduling.CompletedWork', planned = 'Microsoft.VSTS.Scheduling.OriginalEstimate'
const raw = (id, type, title, parent, who, fields = {}, state = 'Active') => ({ id, rev: 1, fields: { 'System.TeamProject': 'Quality', 'System.WorkItemType': type, 'System.Title': title, 'System.State': state, 'System.AreaPath': 'Quality', 'System.IterationPath': 'Quality\\PI 1', ...(parent ? { 'System.Parent': parent } : {}), ...(who ? { 'System.AssignedTo': { displayName: 'Lea Lead', uniqueName: who } } : {}), ...fields } })
const sam = { 'System.AssignedTo': { displayName: 'Sam Tester', uniqueName: 'sam@example.com' } }
const hours = (plan, actual) => ({ [planned]: plan, ...(actual != null ? { [done]: actual } : {}) })
// Every item is Active, so saving hours sets no State (ACT-24) and a save of hours is one PATCH for each Task.
const worldOf = () => [
  raw(100, 'Epic', 'Quality stream'),
  raw(200, 'Feature', 'Core platform', 100, me), raw(201, 'User Story', 'Core platform - Time Writing', 200, me), raw(202, 'Task', `${label} | Core platform`, 201, me, hours(40, 2)),
  raw(300, 'Feature', 'Lab tools', 100, me), raw(301, 'User Story', 'Lab tools - Time Writing', 300, me), raw(302, 'Task', `${label} | Lab tools`, 301, me, hours(16)),
  // A Feature of mine with its Time Writing story and no month Task: under Suggested missing items.
  raw(400, 'Feature', 'Audit trail', 100, me), raw(401, 'User Story', 'Audit trail - Time Writing', 400, me),
  raw(500, 'Feature', 'Data review', 100, me), raw(501, 'User Story', 'Data review - Time Writing', 500, me), raw(502, 'Task', `${label} | Data review`, 501, me, hours(8)),
  raw(absence, 'Epic', 'Team Holidays and Training'),
  // My leave: a PTO story with its month Task (a row of the block); Sick Leave, Unplanned Leave and Training are rows to add.
  raw(600, 'Feature', 'Lea Lead - Absence', absence, me), raw(601, 'User Story', 'Lea Lead | PTO | Time Writing', 600, me), raw(602, 'Task', `${label} | Lea Lead | PTO | Time Writing`, 601, me, hours(8)),
  // A public holiday of my region: one Task for everyone in the Netherlands, assigned to nobody.
  raw(700, 'Feature', 'Public Holidays - Netherlands', absence), raw(701, 'User Story', 'Public Holidays - Netherlands - Time Writing', 700), raw(703, 'Task', `${label} | Kings Day`, 701, undefined, hours(8)),
  // Another person with a month Task of their own (the Person picker's second name).
  raw(800, 'Feature', 'Sample store', 100, undefined, sam), raw(801, 'User Story', 'Sample store - Time Writing', 800, undefined, sam), raw(802, 'Task', `${label} | Sample store`, 801, undefined, { ...sam, ...hours(24, 3) }),
]
// A failure guard, not a wait: a held request that never arrives fails the test instead of hanging it.
const within = (promise, what) => { let timer; return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${what} did not happen within 60 s`)), 60000) })]).finally(() => clearTimeout(timer)) }
function fakeAzure() {
  const world = worldOf(), patches = [], posts = []
  let nextId = 900, held = null
  const state = { fail: null }
  const route = async (route) => {
    const request = route.request(), url = new URL(request.url()), path = decodeURIComponent(url.pathname), method = request.method()
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (path.endsWith('/_apis/work/teamsettings/teamfieldvalues')) return json({ field: { referenceName: 'System.AreaPath' }, values: [{ value: 'Quality', includeChildren: true }] })
    if (path.endsWith('/_apis/work/backlogs/Microsoft.EpicCategory/workItems')) return json({ workItems: [{ target: { id: 100 } }, { target: { id: absence } }] })
    if (path.endsWith('/_apis/wit/workitemsbatch')) { const ids = JSON.parse(request.postData() ?? '{}').ids ?? []; return json({ value: world.filter((item) => ids.includes(item.id)) }) }
    if (path.endsWith('/_apis/wit/wiql')) {
      const query = JSON.parse(request.postData() ?? '{}').query ?? ''
      const one = /\[System\.Parent\] = (\d+)/.exec(query), many = /\[System\.Parent\] IN \(([\d,\s]+)\)/.exec(query)
      const parents = one ? [Number(one[1])] : (many?.[1] ?? '').split(',').map(Number), after = Number(/\[System\.Id\] > (\d+)/.exec(query)?.[1] ?? 0)
      return json({ workItems: world.filter((item) => parents.includes(item.fields['System.Parent']) && item.id > after).map((item) => ({ id: item.id })) })
    }
    // A write: recorded when it arrives, held when the test asked for it, refused when the test said so.
    const write = async (entry) => {
      if (held?.match(entry)) { const gate = held; held = null; gate.arrive(); await gate.opened }
      const status = state.fail?.(entry)
      if (status) { await json({ message: 'TF401320: mocked refusal of this write.' }, status); return false }
      return true
    }
    const create = /\/_apis\/wit\/workitems\/\$(.+)$/.exec(path)
    if (create && method === 'POST') {
      const body = JSON.parse(request.postData() ?? '[]'), field = (name) => body.find((entry) => entry.path === `/fields/${name}`)?.value
      if (url.searchParams.get('validateOnly') === 'true') return json({ id: -1, fields: {} })
      const entry = { method, type: create[1], title: field('System.Title'), body }
      posts.push(entry)
      if (!await write(entry)) return
      const parent = Number(/\/workItems\/(\d+)$/.exec(body.find((item) => item.path === '/relations/-')?.value?.url ?? '')?.[1])
      const item = raw(nextId += 1, create[1], field('System.Title'), parent, field('System.AssignedTo'), { ...(field('System.Tags') ? { 'System.Tags': field('System.Tags') } : {}) }, 'New')
      world.push(item)
      return json(item)
    }
    const single = /\/_apis\/wit\/workitems\/(\d+)$/.exec(path)
    if (single && method === 'PATCH') {
      const item = world.find((entry) => entry.id === Number(single[1])), body = JSON.parse(request.postData() ?? '[]')
      const entry = { method, id: item.id, host: url.hostname, body }
      patches.push(entry)
      if (!await write(entry)) return
      for (const change of body) if (change.path?.startsWith('/fields/')) item.fields[change.path.slice(8)] = change.value
      item.rev += 1
      return json(item)
    }
    if (single) return json(world.find((entry) => entry.id === Number(single[1])) ?? {}, world.some((entry) => entry.id === Number(single[1])) ? 200 : 404)
    return json({ value: [] })
  }
  // Hold the next write that matches until release(); arrived() resolves once Azure DevOps has received it.
  const hold = (match) => {
    let arrive, open
    const arrived = new Promise((resolve) => { arrive = resolve }), opened = new Promise((resolve) => { open = resolve })
    held = { match, arrive, opened }
    return { arrived: () => within(arrived, 'the held request'), release: open }
  }
  return { route, patches, posts, world, hold, state, item: (id) => world.find((entry) => entry.id === id) }
}
// The hours a PATCH wrote, as { CompletedWork, OriginalEstimate }, and whether a write sets hours or a State.
const hoursOf = (patch) => Object.fromEntries(patch.body.filter((entry) => entry.path.startsWith('/fields/Microsoft.VSTS.Scheduling.')).map((entry) => [entry.path.slice(34), entry.value]))
const writesHours = (id) => (entry) => entry.method === 'PATCH' && entry.id === id && entry.body.some((change) => change.path === `/fields/${done}`)
const hourPatches = (azure) => azure.patches.filter((patch) => patch.body.some((entry) => entry.path.startsWith('/fields/Microsoft.VSTS.Scheduling.'))).map((patch) => [patch.id, hoursOf(patch)])
// The next month, as the header's Month control holds it and as the page names it.
const monthKey = (offset) => { const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)); return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}` }
const monthLabel = (offset) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const thisMonth = monthKey(0), nextMonth = monthKey(1), nextLabel = monthLabel(1)

const data = { ...seedState, resourceProfiles: { 'Lea Lead': { listed: true, region: 'Netherlands' }, 'Sam Tester': { listed: true, region: 'Netherlands' } }, capacitySettings: { ...defaultCapacitySettings } }
const cloud = { id: 'tw', url: 'https://dev.azure.com/example/Quality/_backlogs/backlog/Team%20A/Epics', token: 'x'.repeat(52), reason: 'Time Writing', role: 'time-tracking', showInMenu: true, creatorEmail: me }

async function openTimeWriting({ width = 1440, height = 1000 } = {}) {
  const azure = fakeAzure()
  const opened = await openPage(app, { width, height, roles: true, init: ({ list, email, data }) => {
    localStorage.setItem('demand-planning-theme', 'light')
    localStorage.setItem('demand-planning-work-email-v1', email)
    localStorage.setItem('demand-planning-azure-connection-profiles-v1', JSON.stringify(list))
    if (!sessionStorage.getItem('time-writing-leave-fixture')) { localStorage.setItem('demand-planning-mvp-v1', JSON.stringify(data)); sessionStorage.setItem('time-writing-leave-fixture', 'loaded') }
  }, initArg: { list: [cloud], email: me, data } })
  const { page, context } = opened
  await context.route('https://dev.azure.com/**', azure.route)
  const failed = page.getByRole('dialog').filter({ hasText: 'Could not fetch from Azure DevOps' })
  await page.addLocatorHandler(failed, () => failed.getByRole('button', { name: 'Close', exact: true }).last().click())
  await page.reload()
  await page.locator('.sidebar nav').waitFor()
  await navigate(page, 'Time Writing')
  return { ...opened, azure, ...parts(page) }
}
// The parts of the page the scenarios read: the top row with Save, the table, a row by its Task ID or by something in it.
function parts(page) {
  const bar = page.locator('.act-bar'), table = page.locator('.data-table.act-table')
  const rowWith = (inner) => table.locator('tbody tr', { has: inner })
  const taskRow = (id) => rowWith(page.getByRole('link', { name: `#${id}`, exact: true }))
  return {
    bar, table, rowWith, taskRow,
    save: bar.locator('.act-save-top'),
    saveNamed: (name) => bar.getByRole('button', { name, exact: true }),
    line: bar.getByText('A save is running: what you change now is kept and saved with the next Save.', { exact: true }),
    addActivity: bar.getByRole('button', { name: '＋ Add a new activity', exact: true }),
    closeFeatures: bar.getByRole('checkbox', { name: 'Close Features', exact: true }),
    closeTasks: bar.getByRole('checkbox', { name: 'Close Tasks', exact: true }),
    editHoliday: table.getByRole('button', { name: 'Edit the hours of Kings Day', exact: true }),
    tile: page.locator('.metric-grid article', { has: page.locator('span', { hasText: /^Unsaved changes$/ }) }),
    marked: table.locator('tbody tr.act-changed'),
    states: table.locator('tbody .act-row-state'),
    message: page.locator('.content > .act-message, .activities-page > .act-message').first(),
  }
}
const actual = (row) => row.getByRole('textbox', { name: /^Actual hours for / })
const word = (row, state) => row.locator('.act-row-state', { hasText: new RegExp(`^${state}$`) })
// What a row shows of its mark: the class, the word in its small line, and the backgrounds of the cells shown.
const look = (row) => row.evaluate((tr) => ({ marked: tr.classList.contains('act-changed'), word: tr.querySelector('.act-row-state')?.textContent ?? '', backgrounds: [...new Set([...tr.cells].filter((cell) => getComputedStyle(cell).display !== 'none').map((cell) => getComputedStyle(cell).backgroundColor))] }))
