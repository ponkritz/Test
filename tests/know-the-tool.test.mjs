import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { answer, isCapabilityQuestion, matchPages, overview } from '../src/knowTheTool.ts'
import { knowWindowSearch, readKnowMessage, readKnowWindowSearch } from '../src/knowWindow.ts'
import { pageGroups, pages } from '../src/pages/registry.ts'

// Know the tool (proof of concept): answers from the app's own menu and descriptions, by word matching only.
const everyone = () => true
const visible = pages.filter((page) => !page.hidden && pageGroups.includes(page.group))

test('Know the tool: capability questions give the overview with every allowed menu group', () => {
  for (const question of ['What are your capabilities?', 'what can you do', 'Features', 'overview', 'help', 'What is this tool?']) {
    assert.equal(isCapabilityQuestion(question), true, question)
    const result = answer(question, everyone)
    assert.equal(result.kind, 'overview', question)
    assert.ok(result.intro.length > 0)
    assert.deepEqual(result.groups.map((group) => group.group), pageGroups.filter((group) => visible.some((page) => page.group === group)))
    assert.deepEqual(result.groups.flatMap((group) => group.entries.map((entry) => entry.id)).sort(), visible.map((page) => page.id).sort())
  }
  // A feature named after "overview" is a search, not the overview.
  assert.equal(answer('team overview', everyone).kind, 'matches')
})

test('Know the tool: a page the viewer may not open is never listed; hidden pages and Home are left out', () => {
  const allowed = (id) => id !== 'teamcapacity'
  const listed = overview(allowed).flatMap((group) => group.entries.map((entry) => entry.id))
  assert.ok(!listed.includes('teamcapacity'))
  assert.ok(!matchPages('team capacity', allowed).some((entry) => entry.id === 'teamcapacity'))
  assert.ok(!listed.includes('kpitracker'), 'hidden')
  assert.ok(!matchPages('KPI tracker', everyone).some((entry) => entry.id === 'kpitracker'), 'hidden')
  assert.ok(!listed.includes('home'))
  assert.deepEqual(overview(() => false), [])
})

test('Know the tool: a feature question ranks the page by its label and words', () => {
  assert.equal(matchPages('time writing', everyone)[0].id, 'activities')
  assert.equal(matchPages('How do I write my hours?', everyone)[0].id, 'activities')
  assert.equal(matchPages('Where do I see team capacity?', everyone)[0].id, 'teamcapacity')
  assert.equal(matchPages('PI review', everyone)[0].id, 'pireview')
  assert.equal(matchPages('how do I close a feature', everyone)[0].id, 'mywork')
  assert.ok(matchPages('releases', everyone).length <= 5)
})

test('Know the tool: gibberish and empty questions match nothing', () => {
  assert.equal(answer('qwzx plorf', everyone, everyone).kind, 'none')
  assert.equal(answer('the', everyone, everyone).kind, 'none')
  assert.equal(answer('   ', everyone, everyone).kind, 'empty')
})

test('Know the tool window: ids only in its address; the app accepts only known pages and settings', () => {
  const search = knowWindowSearch(['mydash', 'activities'], ['capacity.capacity'])
  const read = readKnowWindowSearch(`${search.replace('activities', 'activities,nope')}`)
  assert.deepEqual([...read.pages], ['mydash', 'activities'])
  assert.deepEqual([...read.settings], ['capacity.capacity'])
  assert.equal(readKnowWindowSearch(''), null)
  assert.deepEqual(readKnowMessage({ type: 'know-the-tool:open-page', page: 'activities' }), { page: 'activities' })
  assert.equal(readKnowMessage({ type: 'know-the-tool:open-page', page: 'kpitracker' }), null, 'hidden')
  assert.equal(readKnowMessage({ type: 'know-the-tool:open-page', page: 'javascript:alert(1)' }), null)
  assert.equal(readKnowMessage({ type: 'other', page: 'activities' }), null)
  assert.equal(readKnowMessage('activities'), null)
  assert.equal(readKnowMessage({ type: 'know-the-tool:open-setting', key: 'capacity.capacity' }).setting.label, 'Capacity')
  assert.equal(readKnowMessage({ type: 'know-the-tool:open-setting', key: 'capacity.nope' }), null)
})

test('Know the tool window: built apart from the app — the app imports none of its code or text', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(app, /from '\.\/knowTheTool'|from '\.\/know\//)
  assert.match(readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8'), /entry: 'src\/know\/main\.tsx'/)
})
