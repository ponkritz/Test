import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMeetingHtml, meetingSlides, slideMakers } from '../src/piMeeting.ts'
import { maxToolRows, moreToolsText, noToolsText, nothingExpiringText, toolSlides, toolsNotRead, toolsReader, toolsSnapshot } from '../src/piMeetingTools.ts'
import { defaultSlideOrder, slideKindLabel, slideKindNote, completeOrder } from '../src/piMeetingSlides.ts'
import { emptyArrangement, scopedKinds } from '../src/piMeetingArrange.ts'
import { deckPlan } from '../src/piMeetingPptx.ts'
import { prepareMeeting } from '../src/piMeetingPrepare.ts'
import { builtInFormSetup } from '../src/piReviewSetup.ts'
import { defaultMeetingSettings } from '../src/piMeetingSettings.ts'
import { emptyFile, serializeToolValidations, toolKey } from '../src/toolValidations.ts'

// PIR-227, PIR-228 (product owner, 11 Dec 2026): the Tools slide of the PI Review Meeting — the status of the Tool
// Validations master list with the team default window and at most 8 expiring tools, overdue first (most days overdue
// first), then due soon (soonest first), "+ n more" for the rest; not read, empty and nothing expiring each one sentence.
// Synthetic data only: tools named "Tool A"… of a made-up lab.
const today = '2026-12-11'
const tool = (name, version, days) => ({ name, version, due: new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10), days })
const status = (expiring, extra = {}) => ({ today, days: 30, total: 40, overdue: expiring.filter((entry) => entry.days < 0).length, due: expiring.filter((entry) => entry.days >= 0).length, none: 3, expiring, ...extra })
const plain = (html) => html.replace(/\s+/g, ' ')
const rowsOf = (body) => [...body.matchAll(/<tr>(.*?)<\/tr>/g)].map((match) => [...match[1].matchAll(/<(?:td|th)[^>]*><div[^>]*>(.*?)<\/div><\/(?:td|th)>/g)].map((cell) => cell[1].replace(/<[^>]+>/g, ''))).filter((row) => row.length)
const meetingOf = (extra = {}) => ({ pi: 'PI 26.4', builtAt: '11 Dec 2026, 10:00 CET', builtBy: 'Rita Gomez', start: '2026-09-01', features: [], settings: defaultMeetingSettings(), ...extra })

test('PIR-227: the Tools slide — status tiles, the overdue tools first (most days overdue first), then due soon (soonest first), at most 8 with “+ n more” (TC-PIR-316)', () => {
  // Eleven expiring tools in no order: five overdue, six due soon.
  const expiring = [tool('Tool D', '1.0', 12), tool('Tool A', '2.1', -3), tool('Tool B', '', -40), tool('Tool E', '3', 0), tool('Tool C', '1.2', -15), tool('Tool F', '1', 29),
    tool('Tool G', '4', -1), tool('Tool H', '5', 5), tool('Tool I', '6', 20), tool('Tool J', '7', -200), tool('Tool K', '8', 2)]
  const slides = toolSlides({ tools: status(expiring) })
  assert.equal(slides.length, 1, 'one slide')
  const [slide] = slides
  assert.deepEqual([slide.kind, slide.eyebrow, slide.title], ['tools', 'TOOL VALIDATIONS', 'Tools'])
  const body = plain(slide.body)
  // The tiles: the Expiry list's counts with the team default window, and the total.
  assert.deepEqual([...body.matchAll(/<dt[^>]*>(.*?)<\/dt><dd><strong>(.*?)<\/strong>/g)].map((match) => `${match[1]}: ${match[2]}`), ['Overdue: 5', 'Due in the next 30 days: 6', 'No due date: 3', 'Total tools: 40'])
  assert.match(body, /Due by 10 Jan 2027 \(team default window\)/)
  // The table: overdue by days overdue, larger to smaller, then due soon, soonest first; 8 rows.
  assert.deepEqual([...body.matchAll(/<th scope="col"[^>]*><span[^>]*>(.*?)<\/span>/g)].map((match) => match[1]), ['Tool', 'Version', 'Due date', 'Days left', 'Status'])
  const rows = rowsOf(body)
  assert.equal(rows.length, maxToolRows)
  assert.deepEqual(rows.map((row) => `${row[0]} ${row[1]} | ${row[3]} | ${row[4]}`), [
    'Tool J 7 | 200 days overdue | Overdue', 'Tool B — | 40 days overdue | Overdue', 'Tool C 1.2 | 15 days overdue | Overdue', 'Tool A 2.1 | 3 days overdue | Overdue', 'Tool G 4 | 1 day overdue | Overdue',
    'Tool E 3 | Due today | Due soon', 'Tool K 8 | 2 days left | Due soon', 'Tool H 5 | 5 days left | Due soon',
  ])
  assert.equal(rows[0][2], '25 May 2026')
  assert.match(body, /<span class="pill overdue">Overdue<\/span>/)
  assert.match(body, /<span class="pill due">Due soon<\/span>/)
  // The rest named under the table.
  assert.equal(moreToolsText(3), '+ 3 more — see Tool Validations → Expiry list.')
  assert.ok(body.includes('+ 3 more — see Tool Validations → Expiry list.'))
  // Exactly 8: no "+ n more".
  assert.doesNotMatch(plain(toolSlides({ tools: status(expiring.slice(0, 8)) })[0].body), /more — see/)
  // A tool name is text, never markup.
  const hostile = toolSlides({ tools: status([tool('<img src=x onerror=alert(1)>', '1', -2)]) })[0].body
  assert.doesNotMatch(hostile, /<img/)
  assert.match(hostile, /&lt;img src=x onerror=alert\(1\)&gt;/)
})

test('PIR-227, PIR-228: not read, no tools and nothing expiring — one sentence each (TC-PIR-316)', () => {
  const sentence = (meeting) => { const slides = toolSlides(meeting); assert.equal(slides.length, 1); return plain(slides[0].body) }
  assert.equal(sentence({ tools: 'not-read', toolsNote: toolsNotRead.sample }), `<p class="muted">${toolsNotRead.sample}</p>`)
  assert.equal(sentence({ tools: 'not-read' }), `<p class="muted">${toolsNotRead.noGit}</p>`)
  assert.equal(sentence({}), `<p class="muted">${toolsNotRead.missing}</p>`, 'a meeting built without the read never says “nothing expiring”')
  assert.equal(sentence({ tools: status([], { total: 0, none: 0 }) }), `<p class="muted">${noToolsText}</p>`)
  // Nothing expiring: the tiles and a short positive sentence, no table.
  const none = sentence({ tools: status([], { total: 12, none: 2 }) })
  assert.ok(none.includes(nothingExpiringText(30)))
  assert.match(none, /Overdue<\/dt><dd><strong>0</)
  assert.doesNotMatch(none, /<table/)
})

test('PIR-228: the read — the master list with the team default window (never a personal one), names and dates only; sample, no Git, a failed read and an unusable file say why (TC-PIR-317)', async () => {
  const at = '2026-01-01T00:00:00Z'
  const entry = (name, version, extra) => ({ key: toolKey(name, version), name, version, manual: [], sources: {}, addedAt: at, notes: 'internal note', addedBy: 'Rita Gomez', ...extra })
  const file = { ...emptyFile(), defaultDays: 45, tools: [
    entry('Tool A', '1', { dueDate: '2026-12-01' }), entry('Tool B', '2', { dueDate: '2027-01-20' }), entry('Tool C', '', { dueDate: '2027-01-30' }),
    entry('Tool D', '1', { dueDate: '2027-06-01' }), entry('Tool E', '1', {}),
  ] }
  const git = (read) => ({ connected: true, isSample: false, readToolValidations: read })
  const read = await toolsReader(git(async () => ({ text: serializeToolValidations(file) })), false)(today)
  // 45 days ahead: B (40 days) is due, C (50 days) is later; E has no due date; D later.
  assert.deepEqual(read.tools, { today, days: 45, total: 5, overdue: 1, due: 1, none: 1, expiring: [{ name: 'Tool A', version: '1', due: '2026-12-01', days: -10 }, { name: 'Tool B', version: '2', due: '2027-01-20', days: 40 }] })
  assert.doesNotMatch(JSON.stringify(read), /internal note|Rita Gomez/, 'no notes or people in the snapshot')
  // No file yet: an empty master list.
  assert.deepEqual((await toolsReader(git(async () => ({ text: null })), false)(today)).tools.total, 0)
  // Not read, with the reason; a Git error never reaches the slide (it can name the repository).
  assert.deepEqual(await toolsReader(git(async () => ({ text: '' })), true)(today), { tools: 'not-read', note: toolsNotRead.sample })
  assert.deepEqual(await toolsReader({ ...git(async () => ({ text: '' })), isSample: true }, false)(today), { tools: 'not-read', note: toolsNotRead.sample })
  assert.deepEqual(await toolsReader(undefined, false)(today), { tools: 'not-read', note: toolsNotRead.noGit })
  assert.deepEqual(await toolsReader({ ...git(async () => ({ text: '' })), connected: false }, false)(today), { tools: 'not-read', note: toolsNotRead.noGit })
  assert.deepEqual(await toolsReader(git(async () => { throw new Error('example/storage: 404') }), false)(today), { tools: 'not-read', note: toolsNotRead.failed('the read failed') })
  assert.deepEqual(await toolsReader(git(async () => ({ text: '{"schema":2}' })), false)(today), { tools: 'not-read', note: toolsNotRead.failed('the file cannot be used') })
  // The snapshot rule on its own: overdue and due soon listed, sorted; "later" and "none" not listed.
  const snap = toolsSnapshot([{ entry: { name: 'X', version: '' }, due: '2026-12-20', days: 9, status: 'due' }, { entry: { name: 'Y', version: '' }, status: 'none' }, { entry: { name: 'Z', version: '' }, due: '2026-12-01', days: -10, status: 'overdue' }], 3, 30, today)
  assert.deepEqual(snap.expiring.map((entry) => entry.name), ['Z', 'X'])
})

test('PIR-227, PIR-228: the Tools slide before the Risks, arrangeable and hidable, in the HTML deck and the .pptx; read once per full build, not for a scoped Review (TC-PIR-317)', async () => {
  assert.deepEqual(defaultSlideOrder.slice(-3), ['struggles', 'tools', 'risks'])
  assert.equal(slideKindLabel.tools, 'Tools')
  assert.match(slideKindNote.tools, /at most 8/)
  assert.equal(typeof slideMakers.tools, 'function')
  assert.ok(!scopedKinds.includes('tools'), 'a scoped Review has no Tools slide')
  // A saved setup order or a PI's saved arrangement from before: the Tools slide right before the Risks.
  const older = completeOrder(['title', 'summary', 'learnings', 'struggles', 'risks'])
  assert.equal(older.indexOf('tools'), older.indexOf('risks') - 1)
  const tools = status([tool('Tool A', '1', -3)])
  const savedArrangement = { ...emptyArrangement(), sections: ['kind:title', 'kind:summary', 'kind:struggles', 'kind:risks', 'kind:learnings'] }
  const kinds = meetingSlides(meetingOf({ tools, arrangement: savedArrangement })).map((slide) => slide.kind)
  assert.equal(kinds.indexOf('tools'), kinds.indexOf('risks') - 1)
  // Hidden in the setup, or for one PI: left out.
  assert.ok(!meetingSlides(meetingOf({ tools, settings: { ...defaultMeetingSettings(), hiddenSlides: ['tools'] } })).some((slide) => slide.kind === 'tools'))
  assert.ok(!meetingSlides(meetingOf({ tools, arrangement: { ...emptyArrangement(), hidden: ['kind:tools'] } })).some((slide) => slide.kind === 'tools'))
  // The .pptx plan and the HTML file hold it.
  assert.ok(deckPlan(meetingOf({ tools })).some((entry) => entry.from === 'native' && entry.slide.kind === 'tools'))
  const html = await buildMeetingHtml(meetingOf({ tools }))
  assert.match(html, /TOOL VALIDATIONS/)
  assert.match(html, /\.pill\.overdue\{/)
  // prepareMeeting reads the master list on the build's UTC day for the full deck only.
  const days = []
  const reader = async (day) => { days.push(day); return { tools } }
  const input = { pi: 'p\\PI 26.4', rows: [], setup: builtInFormSetup(), start: '2026-09-01', config: null, pat: '', readBlocked: '', viewer: { env: { name: 'Rita Gomez' } }, scope: { full: true }, tools: reader }
  const full = await prepareMeeting(input, false, new Date('2026-12-11T23:30:00Z')).prepare(() => {})
  assert.deepEqual([days, full.meeting.tools], [['2026-12-11'], tools])
  const scoped = await prepareMeeting(input, true, new Date('2026-12-11T23:30:00Z')).prepare(() => {})
  assert.deepEqual([days.length, scoped.meeting.tools], [1, undefined])
})
