import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actionKeys, deckTitle, emptyNotes, isNotesPath, itemLink, learningThemes, maxFocus, maxItems, mergeNotes, newItemId, noExec, notAvailable, notesPath, notesProblem, notesSaveBlock, objectiveFigures, overPlanWhy, parseNotes, sameNotes, saveNotes, serializeNotes, serviceFigures, slideKeys, slideTitles } from '../src/piReviewTesting.ts'
import { prepareMeeting } from '../src/piMeetingPrepare.ts'
import { setDiscussion } from '../src/piReview.ts'
import { builtInFormSetup } from '../src/piReviewSetup.ts'
import { defaultMeetingSettings } from '../src/piMeetingSettings.ts'
import { areas, defaultPolicy, parseAccess, serializeAccess } from '../src/access.ts'
import { pages } from '../src/pages/registry.ts'

// PRT-01…PRT-14 PI Review Testing (preview; TC-PRT-03…TC-PRT-11): the slides' figures and themes worked out from the PI
// Review Meeting's own build (read only), the file of the PI (pi-review-testing/PI-<pi>.json: strict read, stable write,
// merge, refusals), the menu area and its starting matrix. Synthetic data only.

const execOf = (extra = {}) => ({ releases: [], releasesWhy: '', utilization: { actual: 0, capacity: 0, percent: null, why: 'No Time Writing hours.' }, spanWhy: '', streaks: [], longInPi: [], ...extra })
const feature = (id, status, review) => ({ id, status, ...(review ? { review } : {}) })

test('PRT-02, PRT-03: nine slides in order, six with an Action, the deck title (TC-PRT-03)', () => {
  assert.deepEqual([...slideKeys], ['title', 'service', 'objectives', 'quality', 'learnings', 'risks', 'improvements', 'focus', 'actions'])
  assert.deepEqual([...actionKeys], ['service', 'objectives', 'quality', 'learnings', 'risks', 'improvements'])
  assert.equal(slideTitles.service.question, 'Did we serve the teams, within our capacity?')
  assert.equal(slideTitles.objectives.question, 'Did we do what we committed to?')
  assert.equal(slideTitles.quality.question, 'Is quality getting better or worse?')
  assert.equal(slideTitles.learnings.question, 'What do we keep, what do we change?')
  for (const key of slideKeys) assert.equal(slideTitles[key].eyebrow, slideTitles[key].eyebrow.toUpperCase(), key)
  assert.equal(deckTitle('PI 2026.4'), 'PI 2026.4 review — Quality')
})

test('PRT-04: Service and capacity — releases and utilization from the meeting; Not available with the reason, never invented (TC-PRT-04)', () => {
  // No build (no Time Writing data): all three Not available with why.
  const none = serviceFigures(null)
  assert.equal(none.length, 3)
  assert.ok(none.every((figure) => figure.value === null && figure.detail))
  assert.equal(none[0].detail, noExec)
  // The stream most over plan is never worked out by the meeting.
  const exec = execOf({ releases: [{ stream: 'DP', releases: 4, why: '' }, { stream: 'CP', releases: 2, why: '' }, { stream: 'IOCC', releases: null, why: 'not read' }], utilization: { actual: 1234.4, capacity: 1500, percent: 82.3, why: '' } })
  const [releases, capacity, over] = serviceFigures({ exec })
  assert.deepEqual(releases, { label: 'Releases supported in the PI', value: '6', detail: '2 streams: DP 4, CP 2 (1 not read)' })
  assert.deepEqual(capacity, { label: 'Hours used of capacity', value: '82 %', detail: '1,234 h actual ÷ 1,500 h available' })
  assert.deepEqual(over, { label: 'Stream most over plan', value: null, detail: overPlanWhy })
  // No release-based stream chosen, or none read; no capacity.
  const empty = serviceFigures({ exec: execOf({ releasesWhy: 'No streams ticked' }) })
  assert.equal(empty[0].value, null); assert.match(empty[0].detail, /^No streams ticked/)
  assert.equal(empty[1].value, null); assert.equal(empty[1].detail, 'No Time Writing hours.')
  const unread = serviceFigures({ exec: execOf({ releases: [{ stream: 'DP', releases: null, why: 'Release Details not loaded' }] }) })
  assert.equal(unread[0].value, null); assert.equal(unread[0].detail, 'Release Details not loaded')
})

test('PRT-05: Our objectives — achieved (Move = No), to move (Move = Yes) and the repeat carry-overs; Not available while no Discussion is read (TC-PRT-05)', () => {
  const settings = defaultMeetingSettings()
  const features = [feature(1, 'reviewed', { moveValue: 'No' }), feature(2, 'reviewed', { moveValue: 'Yes' }), feature(3, 'reviewed', { moveValue: 'No' }), feature(4, 'none'), feature(5, 'unread')]
  const exec = execOf({ streaks: [{ id: 9, title: 'Long one', epic: 'Tools', assignedTo: 'Rita Gomez', pis: ['PI 26.2', 'PI 26.3', 'PI 26.4'] }] })
  const [achieved, move, repeat] = objectiveFigures({ features, exec, settings }, 'why')
  assert.deepEqual(achieved, { label: 'Features achieved', value: '2', detail: 'Move to next PI = No of 5 Features · 3 reviewed · 1 not read' })
  assert.equal(move.value, '1')
  assert.equal(repeat.value, '1')
  const unread = objectiveFigures({ features: [feature(1, 'unread'), feature(2, 'error')], settings }, 'Synthetic sample data is loaded.')
  assert.equal(unread[0].value, null); assert.equal(unread[0].detail, 'None of the 2 Discussions is read: Synthetic sample data is loaded.')
  assert.equal(unread[2].value, null); assert.equal(unread[2].detail, noExec)
  assert.equal(objectiveFigures(null, 'x')[0].detail, 'No Features in this PI.')
})

test('PRT-07: Learnings — the top themes of Learnings and Struggles, once per Feature, None left out, no AI (TC-PRT-06)', () => {
  const features = [
    feature(1, 'reviewed', { learnings: '- Book the rig early.\n- Pair on audits', struggles: 'None' }),
    feature(2, 'reviewed', { learnings: '* book the rig  early\n* book the rig early', struggles: '1. Vendor late' }),
    feature(3, 'reviewed', { learnings: 'n/a', struggles: 'vendor late;' }),
    feature(4, 'unread'),
  ]
  const themes = learningThemes({ features })
  assert.deepEqual(themes.keep, [{ text: 'Book the rig early.', features: [1, 2] }, { text: 'Pair on audits', features: [1] }])
  assert.deepEqual(themes.change, [{ text: 'Vendor late', features: [2, 3] }])
  assert.deepEqual([themes.reviewed, themes.total, themes.unread], [3, 4, 1])
  assert.equal(learningThemes({ features: Array.from({ length: 8 }, (_, at) => feature(at + 1, 'reviewed', { learnings: `point ${at}` })) }).keep.length, 5, 'at most five')
})

test('PRT-04, PRT-05, PRT-07, PRT-13, PRT-14: built from the PI Review Meeting’s own build without any read — nothing is fetched (TC-PRT-07)', async () => {
  const base = { organization: 'o', project: 'p', areaPath: 'p', tags: '', url: '', syncedAt: '', state: 'Active', createdDate: '2026-08-01T00:00:00Z' }
  const wi = (id, workItemType, title, extra = {}) => ({ ...base, key: `o/prt/${id}`, id, workItemType, title, iterationPath: 'p', assignedTo: '', ...extra })
  const epic = wi(100, 'Epic', 'Tools')
  const inPi = [wi(301, 'Feature', 'Rig', { parentId: 100, iterationPath: 'p\\PI 26.4', assignedTo: 'Rita Gomez' }), wi(302, 'Feature', 'Audit', { parentId: 100, iterationPath: 'p\\PI 26.4', assignedTo: 'Ken Ito' })]
  const node = (path, start, end) => ({ name: path, path: `p\\${path}`, attributes: { startDate: `${start}T00:00:00Z`, finishDate: `${end}T00:00:00Z` } })
  const context = { items: [epic, ...inPi], iterations: [node('PI 26.4', '2026-09-07', '2026-11-29')], capacity: { absenceEpicId: 999, hoursPerDay: 8 }, absenceEpicId: 999, withStories: false, history: null, releaseState: { azureSources: [], releaseSource: { kind: 'none' } }, profiles: [], epicFile: null, team: 'Quality' }
  const text = (move, learn) => `Feature Review for PI 26.4\nLearnings of PI 26.4:\n- ${learn}\nStruggles of PI 26.4:\n- vendor late\nWhether the feature needs to be shifted to PI 27.1:\n${move}\nReview meeting:\nOffline Review`
  setDiscussion('o/prt/301', { state: 'done', comments: [{ id: 1, date: '2026-11-02T09:00:00Z', author: 'Rita Gomez', text: text('No', 'book the rig early') }], capped: false, readAt: '2026-11-26T10:00:00Z' })
  setDiscussion('o/prt/302', { state: 'done', comments: [{ id: 2, date: '2026-11-03T09:00:00Z', author: 'Ken Ito', text: text('Yes', 'book the rig early') }], capped: false, readAt: '2026-11-26T10:00:00Z' })
  const fetched = []
  const before = globalThis.fetch
  globalThis.fetch = async (url) => { fetched.push(String(url)); throw new Error('no network in this test') }
  try {
    const { meeting } = await prepareMeeting({ pi: 'p\\PI 26.4', rows: inPi.map((item) => ({ item, epic })), setup: builtInFormSetup(), start: '2026-09-01', config: null, pat: '', readBlocked: 'Read the Discussions on this page first', viewer: { env: { name: 'Rita Gomez' } }, context, scope: { full: true } }, false, new Date('2026-11-26T10:00:00Z')).prepare(() => {})
    const [achieved, move] = objectiveFigures(meeting, 'why')
    assert.equal(achieved.value, '1'); assert.equal(move.value, '1')
    assert.deepEqual(learningThemes(meeting).keep, [{ text: 'book the rig early', features: [301, 302] }])
    assert.equal(serviceFigures(meeting)[2].value, null)
  } finally { globalThis.fetch = before; setDiscussion('o/prt/301', undefined); setDiscussion('o/prt/302', undefined) }
  assert.deepEqual(fetched, [], 'nothing is read')
})

test('PRT-10, PRT-11: the file of the PI — its own path, strict read, stable write, display names only (TC-PRT-08)', () => {
  assert.equal(notesPath('PI 2026.4'), 'pi-review-testing/PI-2026.4.json')
  assert.ok(isNotesPath(notesPath('PI 26.4')))
  for (const bad of ['pi-review/meetings/PI-26.4.json', 'pi-review-testing/../access.json', 'pi-review-testing/PI-.json', 'risks.json']) assert.equal(isNotesPath(bad), false, bad)
  const notes = { ...emptyNotes('PI 26.4'), actions: { service: '  Ask for two more testers ', quality: '' }, focus: ['Audits', 'Rig time'], items: [{ id: 't-abcdefabcdef', action: 'Book the rig', owner: 'Rita Gomez', due: '2027-01-15', feature: 4711 }], changedBy: 'Ken Ito', changedAt: '2026-12-10T09:00:00Z' }
  const text = serializeNotes(notes)
  assert.equal(serializeNotes(parseNotes(text, 'PI 26.4')), text, 'round trip')
  assert.deepEqual(JSON.parse(text).actions, { service: 'Ask for two more testers' }, 'empty Actions left out, texts trimmed')
  assert.ok(!/@/.test(text))
  // Refused: not this kind, another PI, unknown keys, an e-mail address, a bad owner / date / ID, too many.
  const refuse = (value, why) => assert.throws(() => parseNotes(typeof value === 'string' ? value : JSON.stringify(value), 'PI 26.4'), why)
  refuse('not json', /not valid JSON/)
  refuse({ schema: 1, kind: 'records', pi: 'PI 26.4' }, /not a PI Review Testing file/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.3' }, /for PI 26.3, not PI 26.4/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', token: 'x' }, /unknown entry/)
  refuse('{"schema":1,"kind":"pi-review-testing","pi":"PI 26.4","actions":{"__proto__":"x"}}', /actions/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', actions: { risks: 'ask rita.gomez@example.com' } }, /e-mail address/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', items: [{ id: 't-abcdefabcdef', action: 'x', owner: 'rita.gomez@example.com' }] }, /display name/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', items: [{ id: 't-abcdefabcdef', action: 'x', owner: 'Rita', due: '2027-02-30' }] }, /not a date/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', items: [{ id: 't-abcdefabcdef', action: 'x', owner: 'Rita', feature: -1 }] }, /QMS-0025/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', items: [{ id: 't-abcdefabcdef', action: 'x', owner: 'Rita' }, { id: 't-abcdefabcdef', action: 'y', owner: 'Rita' }] }, /twice/)
  refuse({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', focus: ['a', 'b', 'c', 'd'] }, new RegExp(`at most ${maxFocus}`))
  refuse(JSON.stringify({ schema: 1, kind: 'pi-review-testing', pi: 'PI 26.4', focus: ['x'.repeat(250_000)] }), /larger than/)
  assert.match(notesProblem({ ...emptyNotes('PI 26.4'), items: Array.from({ length: maxItems + 1 }, () => ({ id: newItemId(), action: 'a', owner: 'Rita' })) }), /At most 50/)
  assert.match(newItemId(), /^t-[a-z0-9]{12}$/)
  assert.ok(sameNotes({ ...notes, changedBy: 'Someone' }, notes), 'who saved last is not a change')
})

test('PRT-12: a save merges with what someone else saved, retries once on a conflict, and refuses where nothing may be saved (TC-PRT-09)', async () => {
  const base = { ...emptyNotes('PI 26.4'), actions: { service: 'A' }, focus: ['F1'], items: [{ id: 't-aaaaaaaaaaaa', action: 'one', owner: 'Rita' }, { id: 't-bbbbbbbbbbbb', action: 'two', owner: 'Ken' }] }
  const mine = { ...base, actions: { service: 'A', risks: 'mine' }, items: [{ id: 't-aaaaaaaaaaaa', action: 'one changed', owner: 'Rita' }, { id: 't-cccccccccccc', action: 'three', owner: 'Ana' }] }
  const theirs = { ...base, actions: { service: 'B' }, focus: ['F1', 'F2'], items: [...base.items, { id: 't-dddddddddddd', action: 'four', owner: 'Lee' }] }
  const merged = mergeNotes(base, mine, theirs)
  assert.deepEqual(merged.actions, { service: 'B', risks: 'mine' })
  assert.deepEqual(merged.focus, ['F1', 'F2'])
  assert.deepEqual(merged.items.map((item) => item.action), ['one changed', 'four', 'three'], 'mine changed, mine removed taken out, theirs added kept')
  // The write: read, merged, written with the version read; a conflict is read and merged once more.
  const files = [{ text: serializeNotes(theirs), sha: 's1' }, { text: serializeNotes(theirs), sha: 's2' }]
  const writes = []
  class Conflict extends Error {}
  const io = { read: async () => files.shift(), write: async (text, sha, message) => { writes.push({ text, sha, message }); if (writes.length === 1) throw new Conflict('409') }, isConflict: (failure) => failure instanceof Conflict }
  const saved = await saveNotes(io, base, mine, 'Ken Ito', '2026-12-10T09:00:00Z')
  assert.deepEqual(writes.map((write) => write.sha), ['s1', 's2'])
  assert.equal(writes[1].message, 'PI Review Testing PI 26.4: actions saved by Ken Ito')
  assert.equal(saved.changedBy, 'Ken Ito')
  assert.deepEqual(parseNotes(writes[1].text, 'PI 26.4'), saved)
  await assert.rejects(saveNotes(io, base, mine, 'ken.ito@example.com', '2026-12-10T09:00:00Z'), /display name is not known/)
  await assert.rejects(saveNotes({ ...io, read: async () => ({ text: null, sha: null }) }, base, { ...mine, actions: { risks: 'mail ken.ito@example.com' } }, 'Ken Ito', '2026-12-10T09:00:00Z'), /^Error: Not saved: .*e-mail address/)
  // Refusals, in order.
  const ok = { isSample: false, viewingAs: false, connected: true, readOnly: false, rightWhy: '', fileError: '', loaded: true }
  assert.equal(notesSaveBlock(ok), '')
  assert.match(notesSaveBlock({ ...ok, viewingAs: true }), /^Viewing as/)
  assert.match(notesSaveBlock({ ...ok, isSample: true }), /sample/)
  assert.match(notesSaveBlock({ ...ok, connected: false }), /Connect Git storage/)
  assert.match(notesSaveBlock({ ...ok, readOnly: true }), /View only/)
  assert.equal(notesSaveBlock({ ...ok, rightWhy: 'You need PI Review Meeting: conduct.' }), 'You need PI Review Meeting: conduct.')
  assert.match(notesSaveBlock({ ...ok, fileError: 'the file is not valid JSON.' }), /cannot be used/)
  assert.match(notesSaveBlock({ ...ok, loaded: false }), /Reading/)
})

test('PRT-09: a QMS-0025 item links to its work item (TC-PRT-10)', () => {
  assert.equal(itemLink(7, [{ id: 7, url: 'https://dev.azure.com/o/p/_workitems/edit/7' }], ''), 'https://dev.azure.com/o/p/_workitems/edit/7')
  assert.equal(itemLink(8, [], 'https://dev.azure.com/o/QMS-0025/'), 'https://dev.azure.com/o/QMS-0025/_workitems/edit/8')
  assert.equal(itemLink(8, [{ id: 8, url: 'javascript:alert(1)' }], ''), '')
  assert.equal(itemLink(8, [], ''), '')
})

test('PRT-01, PRT-14: the menu area — Tool Owner, Admin and Scrum Master by default; an older access.json gives it to those it lists; the PI Review Meeting files are not touched (TC-PRT-11)', () => {
  assert.deepEqual(areas.find((area) => area.key === 'pitesting'), { key: 'pitesting', label: 'PI Review Testing (preview)', since: 15 })
  const policy = defaultPolicy()
  assert.deepEqual(Object.entries(policy.roles).filter(([, rights]) => rights.areas.includes('pitesting')).map(([role]) => role), ['Tool Owner', 'Admin', 'Scrum Master'])
  const v14 = JSON.parse(serializeAccess(policy)); v14.permissions = 14
  for (const rights of Object.values(v14.roles)) rights.areas = rights.areas.filter((area) => area !== 'pitesting')
  delete v14.roles.Admin
  const read = parseAccess(JSON.stringify(v14))
  assert.deepEqual(Object.entries(read.roles).filter(([, rights]) => rights.areas.includes('pitesting')).map(([role]) => role), ['Tool Owner', 'Scrum Master'], 'a role the file does not list gets nothing')
  // Saved again (permissions 15), a role it was taken from keeps that.
  read.roles['Scrum Master'].areas = read.roles['Scrum Master'].areas.filter((area) => area !== 'pitesting')
  assert.ok(!parseAccess(serializeAccess(read)).roles['Scrum Master'].areas.includes('pitesting'))
  // The page sits in Data Insights right after PI Review.
  const insights = pages.filter((page) => page.group === 'Data Insights').map((page) => page.id)
  assert.equal(insights[insights.indexOf('pireview') + 1], 'pitesting')
  // PRT-14: additive — the page imports the PI Review Meeting read only and writes only its own file.
  const page = readFileSync(new URL('../src/pages/PiReviewTestingPage.tsx', import.meta.url), 'utf8'), pure = readFileSync(new URL('../src/piReviewTesting.ts', import.meta.url), 'utf8')
  for (const write of ['writeMeeting', 'writeRecords', 'writeRisks', 'piReviewGit', 'usePiMeeting', 'addComment', 'requestAzure']) assert.ok(!page.includes(write) && !pure.includes(write), write)
  assert.equal((page.match(/writeTextFile\(/g) ?? []).length, 1, 'one write: the file of the PI')
  assert.match(page, /siblingConfig\(git\.config, notesPath\(/)
})
