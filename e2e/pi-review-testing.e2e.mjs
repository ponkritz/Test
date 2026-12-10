import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { loadSample, navigate, openPage, startApp, text } from './helpers.mjs'
import { fakeGitHub } from './fakeGitHub.mjs'
import { azureWrites, openFor, policy, reload, tia, tom, until } from './recordFixture.mjs'
import { buildReviewComment } from '../src/piReviewPost.ts'

// PI Review Testing (preview; PRT-01…PRT-14, UC-53): against a mocked GitHub (access.json; no pi-review-testing file
// yet) and a fake dev.azure.com (the Features 205…207 in PI 2026.4, and their Discussions). Tom Owner (Tool Owner) opens
// the preview page from Data Insights, reads the Discussions (GETs only), steps through the nine slides, writes an
// Action, a focus area and an action list entry and saves them: pi-review-testing/PI-2026.4.json holds them with
// display names only, nothing else is written to Git or Azure DevOps. Tia Member (Team Member) does not see the page.
// With the synthetic sample the missing figures say why and nothing can be saved. Synthetic data only; every step waits
// for what it needs, never for a time. PI_TESTING_SHOTS=<folder>: screenshots of the page at device scale 2.
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })
const shots = process.env.PI_TESTING_SHOTS
const shot = async (page, name) => { if (!shots) return; mkdirSync(shots, { recursive: true }); await page.locator('section.content').screenshot({ path: `${shots}/pi-testing-${name}.png` }) }
const path = 'pi-review-testing/PI-2026.4.json'
const today = new Date().toISOString().slice(0, 10)
const review = (id, form) => ({ id, text: buildReviewComment({ struggles: 'None', move: 'No', moveReason: '', movePi: 'PI 2027.1', remarks: '', reviewedPi: 'PI 2026.4', mode: '', ...form }), createdBy: tom, createdDate: `${today}T09:00:00Z` })
const discussions = {
  205: [review(51, { learnings: 'Book the rig early', struggles: 'Vendor was late' })],
  206: [review(61, { learnings: 'Book the rig early\nPair on the audit pack', move: 'Yes', moveReason: 'Waiting for the vendor' })],
  207: [review(71, { learnings: 'Label printer works', struggles: 'Vendor was late' })],
}
const comments = (reads) => (route) => {
  const found = /\/_apis\/wit\/workItems\/(\d+)\/comments$/.exec(decodeURIComponent(new URL(route.request().url()).pathname))
  if (!found) return route.fallback()
  reads.push(Number(found[1]))
  const list = discussions[Number(found[1])] ?? []
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ comments: list, count: list.length }) })
}
const menu = (page) => page.locator('.sidebar nav button', { hasText: /^\W*PI Review Testing$/ })
async function openTesting(page) {
  await menu(page).click()
  await page.locator('header.topbar h1', { hasText: 'PI Review Testing' }).waitFor()
  const stage = page.locator('.prt-stage')
  await stage.waitFor()
  return stage
}
const slideTitle = (page) => text(page.locator('.prt-slide .prt-title'))
const next = (page) => page.locator('.prt-nav').getByRole('button', { name: 'Next →' }).click()
const tiles = async (page) => (await page.locator('.prt-tile').all()).map((tile) => tile)
async function tileOf(page, label) {
  const tile = page.locator('.prt-tile', { has: page.locator('.prt-tile-label', { hasText: label }) })
  return { value: await text(tile.locator('.prt-tile-value')), detail: await text(tile.locator('small')) }
}

test('TC-PRT-01: PI Review Testing (preview) — a Tool Owner reads the Discussions, steps through the nine slides, writes an Action, a focus area and an action and saves them to pi-review-testing/PI-2026.4.json; a Team Member does not see the page', async () => {
  const gh = fakeGitHub({ files: { 'access.json': policy() } })
  const scale = shots ? 2 : undefined
  const { page, context, errors, calls } = await openFor(app, gh, tom.uniqueName, { scale })
  const reads = []
  await context.route('https://dev.azure.com/**', comments(reads))
  // PRT-01: under Data Insights, right after PI Review; the title with the Preview pill; the intro says it is a trial.
  const names = (await page.locator('.sidebar nav button').allInnerTexts()).map((label) => label.replace(/^\W+/, '').trim())
  assert.equal(names[names.indexOf('PI Review') + 1], 'PI Review Testing')
  const stage = await openTesting(page)
  assert.equal(await text(page.locator('header.topbar h1')), 'PI Review Testing Preview')
  assert.match(await text(page.locator('.page-toolbar > p')), /^Preview\. A trial PI Review presentation beside the existing PI Review Meeting/)
  // PRT-02, PRT-03: the title slide of the current PI.
  assert.equal(await page.getByRole('combobox', { name: 'PI' }).inputValue().then((value) => value.endsWith('PI 2026.4')), true)
  assert.equal(await slideTitle(page), 'PI 2026.4 review — Quality')
  assert.match(await text(page.locator('.prt-cover')), /Meeting date: not set .* Team: Project/)
  assert.equal(await text(page.locator('.prt-counter')), '1 / 9')
  assert.match(await text(page.locator('.prt-footer')), /^1 PI 2026\.4 review — Quality Source:/)
  // PRT-13: the Discussions read — GETs only.
  await page.getByRole('button', { name: '↻ Read the Discussions' }).click()
  await until(async () => new Set(reads).size === 3 && (await page.getByRole('button', { name: '↻ Read the Discussions' }).isEnabled()), `the three Discussions read (${reads.join(',')})`)
  // PRT-04: Service and capacity — three tiles; the stream most over plan is Not available with why.
  await stage.press('ArrowRight')
  assert.equal(await slideTitle(page), 'Did we serve the teams, within our capacity?')
  assert.equal((await tiles(page)).length, 3)
  const over = await tileOf(page, 'Stream most over plan')
  assert.equal(over.value, 'Not available')
  assert.match(over.detail, /no planned hours per stream/)
  // PRT-05: Our objectives — from the reviews just read (205 and 207: Move = No; 206: Yes).
  await next(page)
  assert.equal(await slideTitle(page), 'Did we do what we committed to?')
  await until(async () => (await tileOf(page, 'Features achieved')).value === '2', 'the reviews counted')
  assert.equal((await tileOf(page, 'Features to move')).value, '1')
  await page.getByRole('textbox', { name: 'Action of our objectives' }).fill('Finish the audit pack before PI 2027.1 planning')
  await page.locator('.page-actions', { hasText: 'Changes not saved yet' }).waitFor()
  await shot(page, 'objectives')
  // PRT-06: Quality health — not in the tool yet, no figures.
  await next(page)
  assert.equal(await slideTitle(page), 'Is quality getting better or worse?')
  assert.match(await text(page.locator('.prt-body')), /^Not in the tool yet\./)
  assert.equal(await page.locator('.prt-tile').count(), 0)
  // PRT-07: Learnings — the themes, once per Feature, the most frequent first.
  await next(page)
  assert.deepEqual((await page.locator('.prt-columns > div').first().locator('li').allInnerTexts()).map((line) => line.trim()), ['Book the rig early (2 Features)', 'Pair on the audit pack (1 Feature)', 'Label printer works (1 Feature)'])
  assert.deepEqual((await page.locator('.prt-columns > div').nth(1).locator('li').allInnerTexts()).map((line) => line.trim()), ['Vendor was late (2 Features)'])
  await shot(page, 'learnings')
  // PRT-08: Risks — none yet; Record risk… opens the app's own pop-up.
  await next(page)
  assert.equal(await slideTitle(page), 'Which risks need a decision?')
  await page.locator('.prt-body', { hasText: 'No open risks.' }).waitFor()
  await page.getByRole('button', { name: 'Record risk…' }).click()
  const risk = page.getByRole('dialog', { name: 'Record risk', exact: true })
  await risk.waitFor()
  await risk.getByRole('button', { name: 'Cancel' }).click()
  await risk.waitFor({ state: 'detached' })
  // PRT-08: Improvements and AI initiatives — none yet; Record improvement… is offered.
  await next(page)
  await page.locator('.prt-body', { hasText: 'No open improvements.' }).waitFor()
  await page.getByRole('button', { name: 'Record improvement…' }).waitFor()
  // PRT-09: a focus area and an action of the action list (owner: me, a QMS-0025 item linked).
  await stage.press('ArrowRight')
  assert.equal(await slideTitle(page), 'Focus areas for the next PI')
  await page.getByRole('textbox', { name: 'Focus area 1' }).fill('Shorter rig bookings')
  await stage.press('End')
  assert.equal(await slideTitle(page), 'Action list')
  await page.getByRole('button', { name: '＋ Add action…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add action' })
  assert.equal(await text(dialog.locator('.modal-actions .write-blocked')), 'Write the action.')
  await dialog.getByRole('textbox', { name: 'Action' }).fill('Book the rig for PI 2027.1')
  await dialog.getByLabel('Due date (optional)').fill('2027-01-15')
  await dialog.getByRole('textbox', { name: 'QMS-0025 item ID (optional)' }).fill('206')
  await dialog.getByRole('button', { name: 'Add', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  const row = page.locator('.prt-table tbody tr')
  assert.match(await text(row), /^Book the rig for PI 2027\.1 Tom Owner .*2027.* #206 Change… Remove…$/)
  assert.equal(await row.getByRole('link', { name: 'Open #206 in Azure DevOps' }).getAttribute('href'), 'https://dev.azure.com/example/Project/_workitems/edit/206')
  await shot(page, 'actions')
  // PRT-10…PRT-12: Save to Git — its own file, display names only.
  await page.getByRole('button', { name: 'Save to Git' }).click()
  await until(() => Boolean(gh.files()[path]), `${path} written`)
  await page.locator('.page-actions', { hasText: 'Changes not saved yet' }).waitFor({ state: 'detached' })
  const saved = gh.files()[path], file = JSON.parse(saved)
  assert.deepEqual({ ...file, items: file.items.map(({ id, ...item }) => (assert.match(id, /^t-[a-z0-9]{12}$/), item)), changedAt: typeof file.changedAt }, { schema: 1, kind: 'pi-review-testing', pi: 'PI 2026.4', actions: { objectives: 'Finish the audit pack before PI 2027.1 planning' }, focus: ['Shorter rig bookings'], items: [{ action: 'Book the rig for PI 2027.1', owner: 'Tom Owner', due: '2027-01-15', feature: 206 }], changedBy: 'Tom Owner', changedAt: 'string' })
  assert.ok(!/@|test-token|x{52}/.test(saved), 'no e-mail address, no token')
  // PRT-14: nothing else is written by this page — no other Git file (the app's own weekly check of the PI reviews,
  // DSC-10, stores pi-review/discussions/ at app start on any page), nothing to Azure DevOps.
  assert.deepEqual(Object.keys(gh.files()).filter((file) => !file.startsWith('pi-review/discussions/')).sort(), ['access.json', path])
  assert.deepEqual(gh.writes.filter((write) => write.paths?.some((file) => !file.startsWith('pi-review/discussions/'))).map((write) => write.paths), [[path]])
  assert.deepEqual(azureWrites(calls), [])
  // Read back after a reload.
  await reload(page)
  await openTesting(page)
  await next(page); await next(page)
  await until(async () => (await page.getByRole('textbox', { name: 'Action of our objectives' }).inputValue()) === 'Finish the audit pack before PI 2027.1 planning', 'the saved Action read back')
  assert.deepEqual(errors, [])
  await context.close()

  // PRT-01: a Team Member does not see the page by default.
  const member = await openFor(app, gh, tia.uniqueName)
  // Until the roles file is read every menu area shows (CON-101); then only the Team Member's.
  await until(async () => (await menu(member.page).count()) === 0 && (await member.page.locator('.sidebar nav button', { hasText: /^\W*Team Capacity$/ }).count()) === 0, 'the Team Member menu')
  await member.page.locator('.sidebar nav button', { hasText: /^\W*Risks$/ }).waitFor()
  assert.deepEqual(member.errors, [])
  await member.context.close()
})

test('TC-PRT-02: PI Review Testing with the synthetic sample — figures not worked out say why, Quality health is not in the tool, nothing is saved', async () => {
  const { page, context, errors } = await openPage(app, { roles: true, width: 1440, height: 900, scale: shots ? 2 : undefined })
  await page.emulateMedia({ colorScheme: 'light' })
  await loadSample(page)
  await navigate(page, 'PI Review Testing')
  const stage = page.locator('.prt-stage')
  await stage.waitFor()
  assert.match(await slideTitle(page), / review — Quality$/)
  await shot(page, 'title')
  await stage.press('ArrowRight')
  // PRT-04: each figure has a value or Not available with why — never a made-up number.
  await page.locator('.prt-tile').nth(2).waitFor()
  for (const tile of await page.locator('.prt-tile').all()) {
    const value = await text(tile.locator('.prt-tile-value')), detail = await text(tile.locator('small'))
    assert.ok(detail.length > 0, 'a detail or a reason')
    if (value === 'Not available') assert.ok(detail.length > 10, detail)
  }
  await shot(page, 'service')
  await stage.press('ArrowRight')
  const achieved = await tileOf(page, 'Features achieved')
  if (achieved.value === 'Not available') assert.match(achieved.detail, /Synthetic sample data is loaded|No Features in this PI/)
  // PRT-12: an Action typed with the sample loaded cannot be saved, and says why.
  await page.getByRole('textbox', { name: 'Action of our objectives' }).fill('Try it out')
  assert.equal(await page.getByRole('button', { name: 'Save to Git' }).isDisabled(), true)
  assert.equal(await text(page.locator('.page-actions .write-blocked')), 'Synthetic sample data is loaded. Saving to Git is disabled.')
  // PRT-09: another PI with unsaved changes asks first.
  await stage.press('Home')
  const choices = await page.getByRole('combobox', { name: 'PI' }).locator('option').evaluateAll((options) => options.map((option) => option.value))
  if (choices.length > 1) {
    const now = await page.getByRole('combobox', { name: 'PI' }).inputValue()
    await page.getByRole('combobox', { name: 'PI' }).selectOption(choices.find((value) => value !== now))
    const asking = page.getByRole('dialog', { name: 'Discard the changes not saved?' })
    await asking.getByRole('button', { name: 'Keep editing' }).click()
    await asking.waitFor({ state: 'detached' })
    assert.equal(await page.getByRole('combobox', { name: 'PI' }).inputValue(), now)
  }
  await stage.press('ArrowRight'); await stage.press('ArrowRight'); await stage.press('ArrowRight')
  assert.match(await text(page.locator('.prt-body')), /^Not in the tool yet\./)
  assert.deepEqual(errors, [])
  await context.close()
})
