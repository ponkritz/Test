import {
  absenceKind, capacityModel, defaultTeamCapacityDeductions, employedDays, inScope, isNpraTask, datesKeyOf, profileKeyOf, profileOf,
  regions, resourceRoles, roleExclusion, sharedTimeOf,
  type CapacitySettings, type Region, type ResourceRole,
} from './capacity.ts'
import { isTrainingWorkBy, rulesOf } from './bucketRules.ts'
import type { AzureWorkItem } from './domain.ts'
import { keepsOwner, ownerOptions } from './epicOwners.ts'
import { productOwnerOf, type EpicSetupFile } from './epicSetup.ts'

export interface TeamCapacityInput {
  items: readonly AzureWorkItem[]
  month: string
  settings: CapacitySettings
  people?: readonly string[]
  epicFile?: EpicSetupFile | null
}

export interface TeamCapacityFilter {
  regions?: readonly Region[]
  roles?: readonly ResourceRole[]
  people?: readonly string[]
  streams?: readonly string[]
  owners?: readonly string[]
}

export interface TeamCapacityTask {
  id: number
  key: string
  title: string
  url: string
  parentId?: number
  storyId?: number
  featureId?: number
  epicId?: number
  originalEstimate?: number
  completedWork?: number
  kind: 'work' | 'pto' | 'holiday' | 'shared' | 'other'
}

const recordedHours = (value: number | undefined) => value != null && Number.isFinite(value) && value >= 0 ? value : undefined
const matches = <T>(values: readonly T[] | undefined, value: T | undefined) => !values?.length || (value !== undefined && values.includes(value))

function taskChain(task: AzureWorkItem, byId: ReadonlyMap<number, AzureWorkItem>) {
  const chain: AzureWorkItem[] = []
  const seen = new Set([task.id])
  let parentId = task.parentId
  while (parentId != null && !seen.has(parentId)) {
    const parent = byId.get(parentId)
    if (!parent) break
    chain.push(parent)
    seen.add(parent.id)
    parentId = parent.parentId
  }
  return chain
}

// CAP-69: the day a person's capacity is counted from — their own Time tracking started (found by CAP-68, and the name it
// is saved under when that is not the Azure DevOps name), else the default Time tracking started, else none.
export type CountedFromSource = 'own' | 'default' | 'none'
export function countedFromOf(name: string, settings: CapacitySettings): { countedFrom?: string; countedFromSource: CountedFromSource; profileName?: string } {
  const key = datesKeyOf(name, settings), own = key === undefined ? undefined : settings.profiles?.[key]?.joinedOn
  if (own) return { countedFrom: own, countedFromSource: 'own', ...(key !== name ? { profileName: key } : {}) }
  return settings.defaultJoinedOn ? { countedFrom: settings.defaultJoinedOn, countedFromSource: 'default' } : { countedFromSource: 'none' }
}

export function teamCapacity({ items, month, settings, people = [], epicFile }: TeamCapacityInput, filter: TeamCapacityFilter = {}) {
  // This view calculates the selected month's capacity from source data, independently of frozen utilization figures.
  const base = capacityModel([...items], month, { ...settings, figureLocks: undefined })
  const profiles = settings.profiles ?? {}
  const rules = rulesOf(settings)
  const deductions = settings.teamCapacityDeductions ?? defaultTeamCapacityDeductions
  const sharedHours = deductions.travel + deductions.breaks + deductions.meetings
  const holidays = base.sharedTime.filter((entry) => entry.kind === 'holiday')
  const live = new Map(base.people.map((person) => [person.name, person]))
  // CAP-68 (KB-235): a listed profile saved under another spelling of a person's Azure DevOps name (letter case, spaces,
  // or found by e-mail) is that person — one row, not a second one.
  const azureNames = [...new Set([...live.keys(), ...people])]
  // KB-238: a profile whose dates another spelling takes (datesKeyOf) is that person too — one row, not a second one.
  const keysOf = (name: string) => [profileKeyOf(name, settings), datesKeyOf(name, settings)].filter((key): key is string => key !== undefined && key !== name)
  const claimed = new Set(azureNames.flatMap(keysOf))
  const listed = Object.keys(profiles).filter((name) => profiles[name].listed && !claimed.has(name))
  const listedClaimed = new Set(listed.flatMap(keysOf))
  const names = new Set([...azureNames, ...listed.filter((name) => !listedClaimed.has(name))])
  const roster = [...names].sort((a, b) => a.localeCompare(b)).flatMap((name) => {
    const profile = profileOf(name, settings)
    if (!name.trim() || name === 'Unassigned' || profile?.removed || roleExclusion(name, settings)) return []
    const days = live.get(name)?.employedDays ?? employedDays(month, { joinedOn: profile?.joinedOn ?? (settings.defaultJoinedOn || undefined), leftOn: profile?.leftOn })
    return days ? [{ name, region: profile?.region, role: profile?.role, employedDays: days, ...countedFromOf(name, settings) }] : []
  })
  // CAP-70 (KB-236): profiles with a Time tracking started or Left on that no Azure DevOps name of the fetched data finds
  // (CAP-68) — their dates count for no one, so the person shown under their Azure DevOps name is counted from the default.
  const assignees = new Set(items.flatMap((entry) => entry.assignedTo?.trim() && entry.assignedTo !== 'Unassigned' ? [entry.assignedTo] : []))
  const found = new Set([...assignees, ...azureNames, ...names].flatMap((name) => [profileKeyOf(name, settings), datesKeyOf(name, settings)].filter((key): key is string => key !== undefined)))
  const unmatchedProfiles = Object.entries(profiles).filter(([name, profile]) => !profile.removed && (profile.joinedOn || profile.leftOn) && !found.has(name))
    .map(([name, profile]) => ({ name, joinedOn: profile.joinedOn, leftOn: profile.leftOn })).sort((a, b) => a.name.localeCompare(b.name))

  const keepsStream = (key: string, epicId?: number) => matches(filter.streams, key) && keepsOwner(filter.owners ?? [], [productOwnerOf(epicFile, epicId)])
  const taskGroups = new Map(roster.map((person) => [person.name, [] as TeamCapacityTask[]]))
  const active = new Map(items.filter((entry) => entry.state.trim().toLowerCase() !== 'removed').map((entry) => [entry.key, entry]))
  const byId = new Map([...active.values()].map((entry) => [entry.id, entry]))
  for (const task of base.monthlyTasks) {
    const chain = taskChain(task, byId)
    const story = chain.find((entry) => entry.workItemType === 'User Story')
    const feature = chain.find((entry) => entry.workItemType === 'Feature')
    const epic = chain.find((entry) => entry.workItemType === 'Epic')
    const tasks = taskGroups.get(task.assignedTo || feature?.assignedTo || 'Unassigned')
    if (!tasks) continue
    const historical = task.id < 0 && task.organization === 'history'
    if (historical && /(?:^|;)\s*Shared:\s*(everyone|India|Netherlands|US)\s*(?:;|$)/.test(task.tags)) continue
    const shared = sharedTimeOf(task, chain, settings)
    if (shared && !historical) continue

    const underAbsence = epic?.id === settings.absenceEpicId
    const training = underAbsence && isTrainingWorkBy(rules, task, chain)
    let kind: TeamCapacityTask['kind'] = 'work'
    if (shared) {
      kind = shared.kind === 'holiday' ? 'holiday' : 'shared'
    } else if (underAbsence && !training) {
      const absence = absenceKind([task.title, ...chain.filter((entry) => entry.workItemType !== 'Epic').map((entry) => entry.title)], rules)
      kind = absence === 'PTO' ? 'pto' : absence === 'Public holiday' ? 'holiday' : 'other'
    } else if (training || isNpraTask(task, chain, rules)) {
      kind = 'other'
    }
    if (kind === 'work' && !keepsStream(epic?.key ?? 'unmapped', epic?.id)) continue
    tasks.push({ id: task.id, key: task.key, title: task.title, url: task.url, parentId: task.parentId,
      storyId: story?.id, featureId: feature?.id, epicId: epic?.id, originalEstimate: recordedHours(task.originalEstimate),
      completedWork: recordedHours(task.completedWork), kind })
  }

  const rows = roster.filter(({ name, region, role }) => matches(filter.people, name) && matches(filter.regions, region) && matches(filter.roles, role)).map((person) => {
    const tasks = taskGroups.get(person.name) ?? []
    const streams = live.get(person.name)?.streams.filter((stream) => keepsStream(stream.key, stream.epic?.id)) ?? []
    const grossHours = person.employedDays * settings.hoursPerDay
    const holidayHours = live.get(person.name)?.absenceByKind['Public holiday'] ?? holidays.reduce((hours, rule) => hours + (inScope(rule.scope, person.region) ? rule.hours : 0), 0)
    const ptoHours = tasks.reduce((hours, task) => hours + (task.kind === 'pto' ? task.completedWork ?? task.originalEstimate ?? 0 : 0), 0)
    const plannedHours = streams.reduce((hours, stream) => hours + stream.planned, 0)
    const actualHours = streams.reduce((hours, stream) => hours + stream.work, 0)
    const capacityHours = Math.max(0, grossHours - holidayHours - ptoHours - sharedHours)
    return { ...person, grossHours, holidayHours, ptoHours, sharedHours, capacityHours, plannedHours, actualHours, remainingHours: capacityHours - plannedHours, tasks }
  })
  const sum = (key: 'employedDays' | 'grossHours' | 'holidayHours' | 'ptoHours' | 'sharedHours' | 'capacityHours' | 'plannedHours' | 'actualHours' | 'remainingHours') => rows.reduce((hours, person) => hours + person[key], 0)
  return {
    month, workingDays: base.workingDays, rows, deductions,
    totals: {
      people: rows.length, employedDays: sum('employedDays'), grossHours: sum('grossHours'), holidayHours: sum('holidayHours'),
      ptoHours: sum('ptoHours'), sharedHours: sum('sharedHours'), capacityHours: sum('capacityHours'),
      plannedHours: sum('plannedHours'), actualHours: sum('actualHours'), remainingHours: sum('remainingHours'),
    },
    options: {
      regions: regions.filter((region) => roster.some((person) => person.region === region)),
      roles: resourceRoles.filter((role) => roster.some((person) => person.role === role)),
      people: roster.map((person) => person.name),
      streams: base.streams.map((stream): [string, string] => [stream.key, stream.title]), owners: ownerOptions(epicFile),
    },
    // CAP-70: the saved dates no Azure DevOps name finds, and the people of the month who could be linked to one (no
    // Time tracking started of their own: counted from the default).
    unmatchedProfiles, linkTargets: roster.filter((person) => person.countedFromSource !== 'own' && azureNames.includes(person.name)).map((person) => person.name),
    mappings: {
      holidays: holidays.map(({ id, title, scope, hours }) => ({ id, title, scope, hours, people: rows.filter((person) => inScope(scope, person.region)).length })),
      unmappedPeople: rows.filter((person) => !person.region).map((person) => person.name),
    },
  }
}
