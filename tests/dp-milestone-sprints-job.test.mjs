import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dpMilestoneSprintsBlocked, dpMilestoneSprintsJobKey, dueSteps, startDpMilestoneSprintsJob, stepKey } from '../src/dpMilestoneSprintsJob.ts'
import { dpMilestoneSprintsOf, dpMilestoneSprintsOff, normalizeDpMilestoneSprints } from '../src/dpMilestoneSprintSettings.ts'

// DMS-06, DMS-07, DMS-10…DMS-14, DMS-16, DMS-17, DMS-19 (TC-DMS-…): the background job of DP milestone Sprints and its
// guard. Azure DevOps is a fake handed in (read, write, the Sprints, the job runner); all data is synthetic.
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const item = (id, type, title, state, extra = {}) => ({ key: `o/p/${id}`, id, organization: 'o', project: 'p', title, workItemType: type, state, assignedTo: '', areaPath: 'p', iterationPath: 'p', fields: {}, ...extra })
const row = item(1, 'Release', 'Sample Service 3.1', 'Active', { fields: { 'Custom.PsName': 'Sample Service', 'Custom.Release': '3.1', 'Custom.SourceProgram': 'Art-X', 'Custom.DRPCDate': '2026-12-04T00:00:00Z', 'Custom.DRPCStatus': 'Done', 'Custom.DRfHDate': '2026-12-20', 'Custom.DRfHStatus': 'Planned', 'Custom.DDTDate': '2026-11-10', 'Custom.DDTStatus': 'Done' } })
const sprint = (name, start, finish) => ({ name, path: `p\\2026\\${name}`, attributes: { startDate: `${start}T00:00:00Z`, finishDate: `${finish}T00:00:00Z` }, teamConfigured: true })
const iterations = [sprint('S23', '2026-11-02', '2026-11-15'), sprint('S24', '2026-11-30', '2026-12-13')]
const story = (id, title, state = 'Active', extra = {}) => item(id, 'User Story', title, state, { parentId: 100, ...extra })
const board = () => [item(100, 'Feature', 'Art-X | Sample Service | 3.1', 'Active'), story(101, 'PRD : Review'), story(102, 'SFV : Review'), story(103, 'DT : Review', 'New'), story(104, 'IQOQ : Review', 'New'), item(106, 'Task', 'task', 'Closed', { parentId: 103 })]
const config = { organization: 'o', project: 'p', team: 'T' }, pat = 'time-writing-pat'

// Azure DevOps as the job sees it: the items as they are now (changed by a write), every read and write recorded.
function fakeAzure(items = board(), { failWrite = () => null, failRead = false, sprints = iterations } = {}) {
  const now = new Map(items.map((entry) => [entry.id, entry])), calls = { reads: [], writes: [], iterations: 0, configs: new Set(), pats: new Set() }
  const seen = (usedConfig, usedPat) => { calls.configs.add(usedConfig); calls.pats.add(usedPat) }
  return {
    calls, now,
    readIterations: async (usedConfig, usedPat) => { seen(usedConfig, usedPat); calls.iterations += 1; return sprints },
    read: async (usedConfig, usedPat, ids) => { seen(usedConfig, usedPat); calls.reads.push(ids); if (failRead) throw new Error('503'); return ids.map((id) => now.get(id)).filter(Boolean) },
    write: async (usedConfig, usedPat, id, change) => {
      seen(usedConfig, usedPat); calls.writes.push([id, change])
      const refused = failWrite(id, change); if (refused) throw new Error(refused)
      const next = { ...now.get(id), ...change }; now.set(id, next); return next
    },
  }
}
// The job runner: runs the work at once and keeps its result.
function runner() {
  const jobs = []
  const run = (key, label, work) => { const progress = []; jobs.push({ key, label, progress, result: work((text) => progress.push(text)) }); return true }
  return { run, jobs }
}
async function start({ azure = fakeAzure(), loaded = board(), extra = {} } = {}) {
  const { run, jobs } = runner(), done = [], planned = []
  const started = startDpMilestoneSprintsJob({ config, pat, rows: [row], board: loaded, iterations, epicIds: [], threshold: 80, dpFetchedAt: '2026-12-07T06:00:00.000Z', today: '2026-12-07', onDone: (result) => done.push(result), onPlanned: (steps) => planned.push(steps), readIterations: azure.readIterations, read: azure.read, write: azure.write, run, ...extra })
  const result = jobs[0] ? await jobs[0].result.then((value) => ({ value }), (error) => ({ error })) : null
  return { started, jobs, done, planned, result, azure }
}

test('DMS-06, DMS-07: the job moves, then closes by the staged states, the stories of done PRD and DT; an IQOQ story is only moved; only Iteration Path and State are written', async () => {
  const { started, jobs, result, azure, done } = await start()
  assert.equal(started, true)
  assert.deepEqual([jobs[0].key, jobs[0].label], [dpMilestoneSprintsJobKey, 'DP milestone Sprints'])
  assert.deepEqual(azure.calls.writes, [
    [101, { iterationPath: 'p\\2026\\S24' }], [101, { state: 'Closed' }],
    [103, { iterationPath: 'p\\2026\\S23' }], [103, { state: 'Active' }], [103, { state: 'Closed' }],
    [104, { iterationPath: 'p\\2026\\S24' }],
  ])
  for (const [, change] of azure.calls.writes) assert.ok(Object.keys(change).every((key) => ['iterationPath', 'state'].includes(key)))
  assert.deepEqual([101, 102, 103, 104].map((id) => [azure.now.get(id).state, azure.now.get(id).iterationPath.split('\\').pop()]), [['Closed', 'S24'], ['Active', 'p'], ['Closed', 'S23'], ['New', 'S24']])
  assert.equal(result.value.failed, false)
  assert.deepEqual(done[0].changed.map((entry) => entry.id).sort(), [101, 103, 104, 106]); assert.equal(done[0].allConfirmed, true)
})

test('DMS-10: no job is started when nothing is due, and a step already tried in this page load is not planned again', async () => {
  const upToDate = [item(100, 'Feature', 'Art-X | Sample Service | 3.1', 'Active'), story(101, 'PRD : Review', 'Closed'), story(103, 'DT : Review', 'Closed'), story(104, 'IQOQ : Review', 'Active', { iterationPath: 'p\\2026\\S24' })]
  const none = await start({ loaded: upToDate, azure: fakeAzure(upToDate) })
  assert.deepEqual([none.started, none.jobs.length, none.azure.calls.reads.length, none.azure.calls.writes.length, none.planned.length], [false, 0, 0, 0, 0])
  // What was tried: the caller remembers the keys of the steps planned and filters them out next time.
  const first = await start()
  const tried = new Set(first.planned[0].map(stepKey))
  assert.deepEqual([...tried].sort(), ['o/p/101|p\\2026\\s24|close', 'o/p/103|p\\2026\\s23|close', 'o/p/104|p\\2026\\s24|'])
  const again = await start({ extra: { filter: (step) => !tried.has(stepKey(step)) } })
  assert.deepEqual([again.started, again.jobs.length, again.azure.calls.writes.length], [false, 0, 0])
  // A job that could not be started (one is running) plans nothing as tried.
  const done = [], planned = []
  const busy = startDpMilestoneSprintsJob({ config, pat, rows: [row], board: board(), iterations, epicIds: [], threshold: 80, dpFetchedAt: '', today: '2026-12-07', onDone: (result) => done.push(result), onPlanned: (steps) => planned.push(steps), run: () => false })
  assert.deepEqual([busy, planned.length, done.length], [false, 0, 0])
  assert.equal(dueSteps([]).length, 0)
})

test('DMS-11: the Sprints and the planned stories are read again first; only what was due and still is due is written; run again, nothing is written', async () => {
  // Since the data was loaded, someone closed the PRD story and moved the IQOQ story on.
  const current = board().map((entry) => entry.id === 101 ? { ...entry, state: 'Closed' } : entry.id === 104 ? { ...entry, iterationPath: 'p\\2026\\S24' } : entry)
  const { azure, jobs, result, done } = await start({ azure: fakeAzure(current) })
  assert.equal(azure.calls.iterations, 1)
  assert.deepEqual(azure.calls.reads, [[101, 103, 104, 106]], 'the planned stories and their Tasks, in one read')
  assert.deepEqual(jobs[0].progress[0], 'Reading the Sprints and the current States…')
  assert.deepEqual(azure.calls.writes.map(([id]) => id), [103, 103, 103], 'only the DT story is still due')
  assert.match(result.value.text, /^1 moved and closed\. /)
  assert.deepEqual(done[0].changed.map((entry) => [entry.id, entry.state]).sort(), [[101, 'Closed'], [103, 'Closed'], [104, 'New'], [106, 'Closed']], 'what was read is handed back too')
  // The same loaded copy again, Azure DevOps as the first run left it: nothing is written.
  const second = await start({ azure: fakeAzure([...azure.now.values()]) })
  assert.equal(second.azure.calls.writes.length, 0)
  assert.equal(second.result.value.text, 'The milestone User Stories are up to date: nothing to change.')
  assert.deepEqual([second.done[0].audits, second.done[0].allConfirmed], [[], true])
  // A Task opened since: moved, not closed. A read that fails: nothing is written.
  const withTask = await start({ azure: fakeAzure(board().map((entry) => entry.id === 106 ? { ...entry, state: 'Active' } : entry)) })
  assert.deepEqual(withTask.azure.calls.writes.filter(([id]) => id === 103), [], 'due as move-only now, which was not planned on the loaded copy')
  const failed = await start({ azure: fakeAzure(board(), { failRead: true }) })
  assert.equal(failed.result.error.message, '503'); assert.equal(failed.azure.calls.writes.length, 0); assert.equal(failed.done.length, 0)
})

test('DMS-12: the job holds only the Time Writing connection’s config and PAT — every read and write uses them, and the DP rows are plain data', async () => {
  const { azure } = await start()
  assert.deepEqual([...azure.calls.configs], [config]); assert.deepEqual([...azure.calls.pats], [pat])
  const job = source('src/dpMilestoneSprintsJob.ts')
  assert.doesNotMatch(job, /azureCredentials|loadAzureConnectionProfile|localStorage|fetch\(/, 'no connection profile, storage or request of its own')
  assert.match(job, /import \{ mergeAzureWorkItems, readAzureWorkItems, updateAzureWorkItem, type AzureConfig \} from '\.\/azureDevOps\.ts'/)
  assert.equal(job.split('write(input.config, input.pat,').length - 1, 2, 'the two writes: the move and the states')
  // The plan itself reads and writes nothing.
  assert.doesNotMatch(source('src/dpMilestoneSprints.ts'), /azureDevOps|azureClient|fetch\(|updateAzureWorkItem|localStorage/)
})

test('DMS-13: the job runs only for a signed-in person with all three rights, a PAT and the Time Writing connection on dev.azure.com, once everything is loaded and the switch is On', () => {
  const ok = { on: true, isSample: false, viewingAs: false, readOnly: false, canState: true, canMove: true, canRun: true, hasConfig: true, pat: 'x', cloud: true, timeWritingFetched: '2026-12-07T06:00:00Z', dpLoaded: true, busy: false, settingsLoaded: true }
  assert.equal(dpMilestoneSprintsBlocked(ok), '')
  for (const [change, why] of [[{ isSample: true }, 'sample'], [{ viewingAs: true }, 'view-as'], [{ readOnly: true }, 'no-right'], [{ canState: false }, 'no-right'], [{ canMove: false }, 'no-right'], [{ canRun: false }, 'no-right'],
    [{ hasConfig: false }, 'not-connected'], [{ pat: '  ' }, 'not-connected'], [{ cloud: false }, 'on-premises'], [{ settingsLoaded: false }, 'not-ready'], [{ timeWritingFetched: '' }, 'not-ready'], [{ dpLoaded: false }, 'not-ready'], [{ busy: true }, 'not-ready'], [{ on: false }, 'off']]) assert.equal(dpMilestoneSprintsBlocked({ ...ok, ...change }), why, JSON.stringify(change))
  // The first that applies: the sample and View as before anything else; Off is said last.
  assert.equal(dpMilestoneSprintsBlocked({ ...ok, isSample: true, viewingAs: true, on: false }), 'sample')
  assert.equal(dpMilestoneSprintsBlocked({ ...ok, canRun: false, on: false }), 'no-right')
  // The right is its own action, new with roles-file version 13.
  const access = source('src/access.ts')
  assert.match(access, /'work\.milestoneSprints'/); assert.match(access, /DP milestone Sprints: move and close the milestone User Stories of DP releases automatically/)
})

test('DMS-14, DMS-16: the shared setting is read strictly — On only when exactly true, the from-day only when a real YYYY-MM-DD day; anything else is Off, and the default stores nothing', () => {
  assert.deepEqual(dpMilestoneSprintsOff, { on: false })
  for (const value of [undefined, null, '', 'on', true, 1, [], [{ on: true }], {}, { on: false }, { on: 'true' }, { on: 1 }, { on: 'yes' }, { from: '' }, { from: '2026-02-30' }, { from: '07.12.2026' }, { from: '2026-12-7' }, { from: 20261207 }, { on: false, from: 'x' }]) assert.equal(normalizeDpMilestoneSprints(value), undefined, JSON.stringify(value))
  assert.deepEqual(normalizeDpMilestoneSprints({ on: true }), { on: true })
  assert.deepEqual(normalizeDpMilestoneSprints({ on: true, from: '2026-12-01', other: 'x' }), { on: true, from: '2026-12-01' })
  assert.deepEqual(normalizeDpMilestoneSprints({ on: false, from: '2026-12-01' }), { on: false, from: '2026-12-01' })
  assert.deepEqual(normalizeDpMilestoneSprints({ on: true, from: 'soon' }), { on: true })
  assert.deepEqual(dpMilestoneSprintsOf(undefined), { on: false }); assert.deepEqual(dpMilestoneSprintsOf({ on: true }), { on: true })
})

test('DMS-17: the result gives the totals and names every item, and each changed story gets an audit detail with the release, milestone, done day, Sprints, States and when the DP data was fetched', async () => {
  const { result, done } = await start()
  assert.equal(result.value.text, '2 moved and closed, 1 IQOQ moved. Sample Service 3.1 · PRD 4 Dec 2026 · #101: moved to S24 and closed · Sample Service 3.1 · DT 10 Nov 2026 · #103: moved to S23 and closed · Sample Service 3.1 · IQOQ 4 Dec 2026 · #104: moved to S24')
  assert.deepEqual(done[0].audits.map((audit) => [audit.item.id, audit.detail]), [
    [101, 'Sample Service 3.1, PRD done 4 Dec 2026: Sprint p → S24, State Active → Closed; DP data fetched 2026-12-07T06:00:00.000Z.'],
    [103, 'Sample Service 3.1, DT done 10 Nov 2026: Sprint p → S23, State New → Closed; DP data fetched 2026-12-07T06:00:00.000Z.'],
    [104, 'Sample Service 3.1, IQOQ done 4 Dec 2026: Sprint p → S24, State New → New; DP data fetched 2026-12-07T06:00:00.000Z.'],
  ])
  for (const audit of done[0].audits) assert.ok(audit.detail.length <= 300)
  const unknown = await start({ extra: { dpFetchedAt: '' } })
  assert.match(unknown.done[0].audits[0].detail, /DP data fetched time not known\.$/)
})

test('DMS-19: one story failing does not stop the others — a failed move leaves it unclosed, a close that fails after the move is “moved, not closed”, and the job counts as failed', async () => {
  // The move of PRD #101 is refused; the close of DT #103 is refused after its move.
  const azure = fakeAzure(board(), { failWrite: (id, change) => id === 101 ? 'TF401347: Invalid tree name' : id === 103 && change.state === 'Closed' ? 'A rule requires a Reason' : null })
  const { result, done } = await start({ azure })
  assert.deepEqual(azure.calls.writes.map(([id, change]) => [id, Object.keys(change)[0]]), [[101, 'iterationPath'], [103, 'iterationPath'], [103, 'state'], [103, 'state'], [104, 'iterationPath']], 'no close is tried after a failed move; the others go on')
  assert.equal(result.value.failed, true)
  assert.equal(result.value.text, '1 IQOQ moved, 2 failed. Sample Service 3.1 · PRD 4 Dec 2026 · #101: not changed — TF401347: Invalid tree name · Sample Service 3.1 · DT 10 Nov 2026 · #103: moved to S23, not closed — A rule requires a Reason · Sample Service 3.1 · IQOQ 4 Dec 2026 · #104: moved to S24')
  assert.equal(done[0].allConfirmed, false, 'the Time Writing connection is fetched again')
  assert.deepEqual(done[0].audits.map((audit) => audit.item.id), [103, 104], 'what was changed is recorded, also when its close failed')
  assert.match(done[0].audits[0].detail, /Sprint p → S23, State New → Active/)
  assert.deepEqual([azure.now.get(101).state, azure.now.get(101).iterationPath], ['Active', 'p'])
})
