import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { navigate, openPage, startApp } from './helpers.mjs'
import { fakeGitHub } from './fakeGitHub.mjs'
import { defaultPolicy, serializeAccess } from '../src/access.ts'
import { buildReviewComment } from '../src/piReviewPost.ts'
import { builtInFormSetup, serializePiFormSetup } from '../src/piReviewSetup.ts'
import { defaultMeetingSettings } from '../src/piMeetingSettings.ts'
import { emptyArrangement, serializeArrangement } from '../src/piMeetingArrange.ts'
import { emptyFile, serializeToolValidations, toolKey } from '../src/toolValidations.ts'
import { unzip } from '../src/xlsx.ts'

// PIR-227, PIR-228 (TC-PIR-318): the Scrum Master opens the PI Review Meeting with a Tool Validations master list in Git —
// the Tools slide right before the Risks (also with this PI's slide arrangement saved before the slide existed) shows the
// counts with the team default window and the 8 most urgent expiring tools, overdue first; Conduct PI Meeting (the HTML
// file) and Download .pptx hold it. Against a mocked GitHub (access.json, pi-review-form.json, tool-validations.json, the arrangement) and a
// fake dev.azure.com dated around today. Synthetic data only; every step waits for what it needs, never for a time.
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })
// PI_TOOLS_SHOT: a path — the Tools slide is saved there as a picture (deviceScaleFactor 2).
const shotPath = process.env.PI_TOOLS_SHOT

const dayFromToday = (offset) => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10) }
const start = dayFromToday(-65)
const rita = { displayName: 'Rita Gomez', uniqueName: 'rita.gomez@example.com' }
const raw = (id, type, title, iterationPath, parent) => ({ id, rev: 1, fields: { 'System.TeamProject': 'Project', 'System.WorkItemType': type, 'System.Title': title, 'System.State': 'Active', 'System.AreaPath': 'Project\\Quality', 'System.IterationPath': iterationPath, ...(parent ? { 'System.Parent': parent } : {}), 'System.AssignedTo': rita } })
const world = [raw(100, 'Epic', 'Lab tools', 'Project'), raw(201, 'Feature', 'Lab rig upgrade', 'Project\\PI 2026.4', 100)]
const span = (from, to) => ({ startDate: `${from}T00:00:00Z`, finishDate: `${to}T00:00:00Z` })
const node = (path, children = [], attributes) => ({ name: path.split('\\').at(-1) || 'Project', path: `\\Project\\Iteration${path ? `\\${path}` : ''}`, ...(attributes ? { attributes } : {}), children })
const tree = () => node('', [node('PI 2026.4', [], span(start, dayFromToday(25))), node('PI 2027.1', [], span(dayFromToday(26), dayFromToday(115)))])
const comments = { 201: [{ id: 12, text: buildReviewComment({ learnings: 'Calibrate first', struggles: 'Vendor late', move: 'No', moveReason: '', movePi: 'PI 2027.1', remarks: '', mode: 'Discuss during Meeting', reviewedPi: 'PI 2026.4' }), createdBy: rita, createdDate: `${dayFromToday(-5)}T10:00:00Z` }] }
function fakeAzure(route) {
  const request = route.request(), url = new URL(request.url()), path = decodeURIComponent(url.pathname)
  const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  if (path.endsWith('/_apis/work/teamsettings/teamfieldvalues')) return json({ field: { referenceName: 'System.AreaPath' }, values: [{ value: 'Project\\Quality', includeChildren: true }] })
  if (path.endsWith('/_apis/work/backlogs/Microsoft.EpicCategory/workItems')) return json({ workItems: [{ target: { id: 100 } }] })
  if (path.endsWith('/_apis/wit/workitemsbatch')) { const ids = JSON.parse(request.postData() ?? '{}').ids ?? []; return json({ value: world.filter((item) => ids.includes(item.id)) }) }
  if (path.endsWith('/_apis/wit/wiql')) {
    const query = JSON.parse(request.postData() ?? '{}').query ?? ''
    const parents = (/\[System\.Parent\] IN \(([\d,]+)\)/.exec(query)?.[1] ?? '').split(',').map(Number), after = Number(/\[System\.Id\] > (\d+)/.exec(query)?.[1] ?? 0)
    return json({ workItems: world.filter((item) => parents.includes(item.fields['System.Parent']) && item.id > after).map((item) => ({ id: item.id })) })
  }
  if (path.endsWith('/_apis/wit/classificationnodes/iterations')) return json(tree())
  const found = /\/_apis\/wit\/workItems\/(\d+)\/comments$/.exec(path)
  if (found) { const list = comments[Number(found[1])] ?? []; return json({ comments: list, count: list.length }) }
  return json({ value: [] })
}
const policy = () => { const value = defaultPolicy(); value.defaultRole = 'Team Member'; value.roles['Scrum Master'].areas.push('insights'); value.members = { 'rita.gomez@example.com': ['Scrum Master'] }; return serializeAccess(value) }
// The master list: team default window 30 days; four overdue, six due within 30 days, one without a due date, two later.
const entry = (name, version, offset) => ({ key: toolKey(name, version), name, version, manual: [], sources: {}, addedAt: '2026-01-01T00:00:00Z', ...(offset == null ? {} : { dueDate: dayFromToday(offset) }) })
const toolsFile = serializeToolValidations({ ...emptyFile(), defaultDays: 30, tools: [
  entry('Torque Analyzer', '2.0', -5), entry('Climate Chamber', '1.4', -60), entry('Label Printer', '3', -1), entry('Gauge Reader', '1.1', -20),
  entry('Leak Tester', '5.2', 3), entry('Scale Bridge', '1.0', 10), entry('Spectro Suite', '4.1', 25), entry('Vision Check', '2.3', 1), entry('Seal Inspector', '1.0', 30), entry('Data Logger', '7', 14),
  entry('Manual Caliper App', '1', null), entry('Barcode Verifier', '2', 31), entry('Report Builder', '9', 400),
] })
// This PI's slide arrangement saved before the Tools slide existed: Learnings moved after the Risks.
const savedArrangement = serializeArrangement('PI 2026.4', { ...emptyArrangement(), sections: ['kind:title', 'kind:summary', 'kind:struggles', 'kind:risks', 'kind:learnings'] }, 'Rita Gomez')
const until = async (check, what) => { for (const end = Date.now() + 60000; Date.now() < end;) { if (await check()) return; await new Promise((resolve) => setTimeout(resolve, 50)) } assert.fail(`timed out waiting for ${what}`) }
const slideText = (frame) => frame.evaluate((host) => host.shadowRoot.querySelector('section.slide').innerText.replace(/\s+/g, ' ').trim())

test('TC-PIR-318: the Scrum Master opens the PI meeting — the Tools slide before the Risks shows the master list’s status and the 8 most urgent expiring tools, overdue first, and the HTML file and the .pptx hold it', async () => {
  const gh = fakeGitHub({ files: { 'access.json': policy(), 'pi-review-form.json': serializePiFormSetup({ ...builtInFormSetup(), reviewStart: start, meeting: defaultMeetingSettings() }), 'tool-validations.json': toolsFile, 'pi-review/meetings/PI-2026.4/arrangement.json': savedArrangement } })
  const profile = { id: 'tw-tools', url: 'https://dev.azure.com/example/Project/_backlogs/backlog/Team%20A/Features', reason: 'Time Writing', token: 'x'.repeat(52), role: 'time-tracking', creatorEmail: 'rita.gomez@example.com' }
  const { page, context, errors } = await openPage(app, { width: 1440, height: 900, scale: 2, init: ({ connection }) => {
    localStorage.setItem('demand-planning-azure-connection-profiles-v1', JSON.stringify([connection]))
    localStorage.setItem('demand-planning-git-storage-v1', JSON.stringify({ owner: 'example', repo: 'storage', branch: 'main', path: 'planning-data.json' }))
    localStorage.setItem('demand-planning-git-token-v1', 'test-token')
    localStorage.setItem('demand-planning-work-email-v1', 'rita.gomez@example.com')
  }, initArg: { connection: profile } })
  await page.emulateMedia({ colorScheme: 'light' })
  await context.route('https://api.github.com/**', gh.route)
  await context.route('https://dev.azure.com/**', fakeAzure)
  const guide = page.getByRole('dialog').filter({ hasText: 'Could not fetch from Azure DevOps' })
  await page.addLocatorHandler(guide, () => guide.getByRole('button', { name: 'Close', exact: true }).last().click())
  await page.reload()
  await page.locator('.sidebar nav').waitFor()

  await navigate(page, 'PI Review')
  await page.locator('.pir-table tr[data-row-key="example/project/201"]').waitFor()
  const opener = page.getByRole('button', { name: 'Open PI Meeting', exact: true })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: /^PI Review Meeting — PI 2026\.4 · / })
  const counter = dialog.locator('.pir-deck-counter')
  await counter.filter({ hasText: /^1 \/ \d+$/ }).waitFor()
  const total = Number((await counter.innerText()).split(' / ')[1])
  // Every slide's label in order; the Tools slide's text when it is reached.
  const labels = []
  let tools = null
  for (let at = 1; at <= total; at += 1) {
    await counter.filter({ hasText: `${at} / ${total}` }).waitFor()
    const frame = dialog.locator(`.pir-deck-slide[aria-label^="${at} of ${total}: "]`)
    await frame.locator('section.slide').waitFor()
    const label = (await frame.getAttribute('aria-label')).replace(/^\d+ of \d+: /, '')
    labels.push(label)
    if (label === 'Tools') {
      const rows = await frame.evaluate((host) => [...host.shadowRoot.querySelectorAll('table.tools tbody tr')].map((row) => [...row.cells].map((cell) => cell.innerText.replace(/\s+/g, ' ').trim()).join(' | ')))
      tools = { text: await slideText(frame), rows }
      if (shotPath) { mkdirSync(dirname(shotPath), { recursive: true }); await frame.screenshot({ path: shotPath }) }
    }
    if (at < total) await dialog.getByRole('button', { name: 'Next', exact: true }).click()
  }
  // The saved arrangement opens; the Tools slide takes its default place, right before the Risks.
  assert.equal(labels.indexOf('Tools'), labels.indexOf('Risks') - 1, labels.join(' · '))
  assert.equal(labels.at(-1), 'Learnings', 'the saved arrangement kept')
  assert.ok(tools, 'the Tools slide is shown')
  for (const part of ['TOOL VALIDATIONS', 'Overdue 4 Due date passed', 'Due in the next 30 days 6', '(team default window)', 'No due date 1 Counted, not listed', 'Total tools 13 On the master list', '+ 2 more — see Tool Validations → Expiry list.']) assert.ok(tools.text.includes(part), `${part} in ${tools.text}`)
  // Overdue, most days overdue first; then due soon, soonest first; 8 rows; the tool without a due date and those due later not listed.
  assert.deepEqual(tools.rows.map((row) => row.split(' | ').filter((_, at) => at !== 2).join(' | ')), [
    'Climate Chamber | 1.4 | 60 days overdue | Overdue', 'Gauge Reader | 1.1 | 20 days overdue | Overdue', 'Torque Analyzer | 2.0 | 5 days overdue | Overdue', 'Label Printer | 3 | 1 day overdue | Overdue',
    'Vision Check | 2.3 | 1 day left | Due soon', 'Leak Tester | 5.2 | 3 days left | Due soon', 'Scale Bridge | 1.0 | 10 days left | Due soon', 'Data Logger | 7 | 14 days left | Due soon',
  ])
  assert.doesNotMatch(tools.text, /Manual Caliper App|Barcode Verifier|Report Builder|Spectro Suite|Seal Inspector/)

  // Conduct PI Meeting (the HTML file) and Download .pptx hold the slide.
  await dialog.locator('.modal-actions').getByRole('button', { name: 'Close', exact: true }).click()
  await dialog.waitFor({ state: 'hidden' })
  const [html] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Conduct PI Meeting', exact: true }).click()])
  const file = readFileSync(await html.path(), 'utf8')
  assert.match(file, /TOOL VALIDATIONS/)
  assert.match(file, /Climate Chamber/)
  const pptxButton = page.locator('.page-actions').getByRole('button', { name: 'Download .pptx', exact: true })
  await until(() => pptxButton.isEnabled(), 'Download .pptx enabled after the build')
  const [pptx] = await Promise.all([page.waitForEvent('download'), pptxButton.click()])
  const parts = await unzip(new Uint8Array(readFileSync(await pptx.path())))
  const slides = [...parts.keys()].filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).map((name) => new TextDecoder().decode(parts.get(name)))
  const toolsSlide = slides.find((xml) => xml.includes('Climate Chamber'))
  assert.ok(toolsSlide, 'a Tools slide in the .pptx')
  for (const part of ['Overdue', 'Total tools', 'Data Logger', '+ 2 more — see Tool Validations → Expiry list.']) assert.ok(toolsSlide.includes(part), part)
  // Read only: nothing was written to the master list.
  assert.equal(gh.read('tool-validations.json'), toolsFile)
  assert.equal(gh.writes.some((write) => write.paths.includes('tool-validations.json')), false)
  assert.deepEqual(errors, [])
  await context.close()
})
