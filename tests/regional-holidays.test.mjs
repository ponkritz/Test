import test from 'node:test'
import assert from 'node:assert/strict'
import { holidayName, holidaysFor } from '../src/regionalHolidays.ts'
import { defaultCapacitySettings } from '../src/capacity.ts'

const base = { organization: 'org', project: 'Quality', state: 'Active', areaPath: 'Quality', iterationPath: 'Quality', tags: '', url: 'https://dev.azure.com/org/Quality/_workitems/edit/1', syncedAt: '' }
const item = (id, workItemType, title, parentId, extra = {}) => ({ ...base, key: `org/quality/${id}`, id, workItemType, title, parentId, ...extra })
const absence = defaultCapacitySettings.absenceEpicId

test('CAP-73: the holidays already added for a person — everyone’s and their region’s, by name, with hours; other regions not; no region: only everyone’s (TC-CAP-43)', () => {
  const items = [
    item(absence, 'Epic', 'Team Holidays and Training'),
    item(2, 'Feature', 'Public Holidays - India', absence), item(3, 'User Story', 'Public Holidays - India - Time Writing', 2),
    item(4, 'Task', 'December 2026 | Christmas', 3, { originalEstimate: 8 }), item(5, 'Task', 'November 2026 | Diwali', 3, { completedWork: 8 }),
    item(6, 'Feature', 'Public Holidays - Netherlands', absence), item(7, 'User Story', 'Public Holidays - Netherlands - Time Writing', 6),
    item(8, 'Task', 'December 2026 | Second Christmas Day', 7, { originalEstimate: 8 }),
    item(9, 'Epic', 'Company'), item(10, 'Feature', 'Company days', 9), item(11, 'Task', 'December 2026 | Year-end shutdown', 10, { originalEstimate: 16 }),
    item(12, 'Task', 'December 2026 | Removed day', 3, { state: 'Removed', originalEstimate: 8 }),
  ]
  const settings = { ...defaultCapacitySettings, sharedTime: [{ id: 10, kind: 'holiday', scope: 'everyone' }, { id: 2, kind: 'holiday', scope: 'India' }, { id: 6, kind: 'holiday', scope: 'Netherlands' }], profiles: { 'Ana Costa': { region: 'India' } } }
  const ana = holidaysFor(items, '2026-12', settings, ['Ana Costa'])
  assert.equal(ana.region, 'India')
  assert.deepEqual(ana.holidays.map((entry) => `${entry.name} ${entry.hours} ${entry.scope}`), ['Christmas 8 India', 'Year-end shutdown 16 everyone'])
  assert.equal(ana.hours, 24)
  assert.equal(ana.others, 1, 'the Dutch holiday is not hers')
  const nobody = holidaysFor(items, '2026-12', settings, ['Ben Okafor'])
  assert.equal(nobody.region, undefined)
  assert.deepEqual(nobody.holidays.map((entry) => entry.name), ['Year-end shutdown'])
  assert.equal(nobody.others, 2)
  assert.equal(holidayName('December 2026 | Christmas'), 'Christmas')
  assert.equal(holidayName('Christmas - December 2026'), 'Christmas')
})
