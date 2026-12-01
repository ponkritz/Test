import { useMemo, useState } from 'react'
import { capacityContext, type Region, type ResourceRole } from '../capacity'
import { DataTable, type DataColumn } from '../components/DataTable'
import { MultiSelect } from '../components/MultiSelect'
import { EmptyState, Metric, Metrics, Page, TablePanel } from '../components/ui'
import type { EpicSetupFile } from '../epicSetup'
import { formatHours, monthName } from '../format'
import { teamCapacity, type TeamCapacityFilter, type TeamCapacityTask } from '../teamCapacity'
import type { AzureWorkspace } from '../useAzureWorkspace'
import type { PageProps } from './types'

// CAP-65…CAP-67: Team Capacity — the month of the top bar (UI-STANDARDS §7: one period control), the people's capacity
// after PTO, regional holidays and the shared monthly deductions, beside their planned and actual work.
type Props = { azure: AzureWorkspace; store: PageProps['store']; month: string; epicFile?: EpicSetupFile | null }
const pct = (hours: number, capacity: number) => capacity > 0 ? `${(hours / capacity * 100).toFixed(1)}%` : '—'
// A table cell: the unit is in the header (UI-STANDARDS §5) — the share with one decimal, '—' without capacity.
const share = (hours: number, capacity: number) => capacity > 0 ? Math.round(hours / capacity * 1000) / 10 : '—'
const hours = (value: number | undefined) => value == null ? '—' : formatHours(value)
const kindLabel: Record<TeamCapacityTask['kind'], string> = { work: 'Work', pto: 'PTO', holiday: 'Holiday', shared: 'Common activity', other: 'Other (NPRA, training)' }
type Row = ReturnType<typeof teamCapacity>['rows'][number]

export function TeamCapacityPage({ azure, store, month, epicFile }: Props) {
  const [filter, setFilter] = useState<TeamCapacityFilter>({})
  const settings = useMemo(() => capacityContext(store.state), [store.state])
  const model = useMemo(() => teamCapacity({ items: azure.items, month, settings, epicFile }, filter), [azure.items, month, settings, epicFile, filter])
  const columns: DataColumn<Row>[] = [
    { id: 'person', label: 'Team member', value: row => row.name },
    { id: 'role', label: 'Role', value: row => row.role ?? '—' },
    { id: 'region', label: 'Region', value: row => row.region ?? '—' },
    { id: 'gross', label: 'Full capacity (h)', value: row => row.grossHours, align: 'right' },
    { id: 'pto', label: 'PTO (h)', value: row => row.ptoHours, align: 'right' },
    { id: 'holiday', label: 'Holiday (h)', value: row => row.holidayHours, align: 'right' },
    { id: 'deductions', label: 'Standard deductions (h)', value: row => row.sharedHours, align: 'right' },
    { id: 'available', label: 'Available (h)', value: row => row.capacityHours, align: 'right' },
    { id: 'planned', label: 'Planned work (h)', value: row => row.plannedHours, align: 'right' },
    { id: 'planUtil', label: 'Plan utilization (%)', value: row => share(row.plannedHours, row.capacityHours), align: 'right' },
    { id: 'gap', label: 'Free / gap (h)', value: row => row.remainingHours, align: 'right' },
    { id: 'actual', label: 'Actual work (h)', value: row => row.actualHours, align: 'right' },
    { id: 'actualUtil', label: 'Actual utilization (%)', value: row => share(row.actualHours, row.capacityHours), align: 'right' },
    { id: 'actualFree', label: 'Actual free (h)', value: row => row.capacityHours - row.actualHours, align: 'right' },
    { id: 'status', label: 'Status', value: row => row.capacityHours <= 0 ? 'No capacity' : row.plannedHours > row.capacityHours ? 'Overloaded' : row.plannedHours / row.capacityHours >= settings.availableBelow / 100 ? 'Balanced' : 'Capacity' },
  ]
  const taskColumns: DataColumn<TeamCapacityTask>[] = [
    { id: 'task', label: 'Task', value: task => task.title, render: task => task.url ? <a href={task.url} target="_blank" rel="noreferrer">{task.title}</a> : task.title },
    { id: 'epic', label: 'Epic ID', value: task => task.epicId ?? '—' },
    { id: 'feature', label: 'Feature ID', value: task => task.featureId ?? '—' },
    { id: 'story', label: 'User Story ID', value: task => task.storyId ?? '—' },
    { id: 'type', label: 'Type', value: task => kindLabel[task.kind] },
    { id: 'plan', label: 'Original estimate (h)', value: task => task.originalEstimate ?? '', align: 'right' },
    { id: 'actual', label: 'Completed work (h)', value: task => task.completedWork ?? '', align: 'right' },
  ]
  if (!azure.items.length) return <Page><EmptyState title="No work items yet." detail="Fetch the Time Writing data from Azure DevOps to see the team's capacity." /></Page>
  const options = (values: readonly string[]): [string, string][] => values.map(value => [value, value])
  const selected = filter.people?.length === 1 ? model.rows.find(row => row.name === filter.people?.[0]) : undefined
  const { totals } = model
  return <Page intro={`Capacity in ${monthName(month)} after PTO, regional holidays and standard deductions, beside the planned and actual work.`}>
    <Metrics>
      <Metric label="Full capacity (h)" value={hours(totals.grossHours)} />
      <Metric label="PTO (h)" value={hours(totals.ptoHours)} hint="Actual when recorded, otherwise planned" />
      <Metric label="Holidays (h)" value={hours(totals.holidayHours)} />
      <Metric label="Standard deductions (h)" value={hours(totals.sharedHours)} />
      <Metric label="Available (h)" value={hours(totals.capacityHours)} />
      <Metric label="Planned work (h)" value={hours(totals.plannedHours)} hint={pct(totals.plannedHours, totals.capacityHours)} />
      <Metric label="Actual work (h)" value={hours(totals.actualHours)} hint={pct(totals.actualHours, totals.capacityHours)} />
    </Metrics>
    <TablePanel title="Team workload" count={`${model.rows.length} of ${model.options.people.length} people`} info="PTO uses completed work when recorded, including zero, otherwise the original estimate. Stream and Product Owner filters narrow work hours; capacity remains the person's own.">
      <div className="button-row" role="group" aria-label="Team capacity filters">
        <MultiSelect label="Region" options={options(model.options.regions)} value={[...(filter.regions ?? [])]} onChange={values => setFilter(current => ({ ...current, regions: values as Region[] }))} />
        <MultiSelect label="Role" options={options(model.options.roles)} value={[...(filter.roles ?? [])]} onChange={values => setFilter(current => ({ ...current, roles: values as ResourceRole[] }))} />
        <MultiSelect label="Team member" options={options(model.options.people)} value={[...(filter.people ?? [])]} onChange={values => setFilter(current => ({ ...current, people: values }))} search />
        <MultiSelect label="Stream" options={model.options.streams} value={[...(filter.streams ?? [])]} onChange={values => setFilter(current => ({ ...current, streams: values }))} search />
        <MultiSelect label="Product owner" options={model.options.owners} value={[...(filter.owners ?? [])]} onChange={values => setFilter(current => ({ ...current, owners: values }))} search />
        <button type="button" className="ghost" onClick={() => setFilter({})}>Reset filters</button>
      </div>
      <DataTable className="team-capacity-striped" id="team-capacity" columns={columns} rows={model.rows} rowKey={row => row.name} exportName="Team capacity" totals={{ label: 'Total / team', values: {
        gross: totals.grossHours, pto: totals.ptoHours, holiday: totals.holidayHours, deductions: totals.sharedHours,
        available: totals.capacityHours, planned: totals.plannedHours, planUtil: share(totals.plannedHours, totals.capacityHours),
        gap: totals.remainingHours, actual: totals.actualHours, actualUtil: share(totals.actualHours, totals.capacityHours),
        actualFree: totals.capacityHours - totals.actualHours,
      }, exportValues: {
        gross: totals.grossHours, pto: totals.ptoHours, holiday: totals.holidayHours, deductions: totals.sharedHours,
        available: totals.capacityHours, planned: totals.plannedHours, planUtil: share(totals.plannedHours, totals.capacityHours),
        gap: totals.remainingHours, actual: totals.actualHours, actualUtil: share(totals.actualHours, totals.capacityHours),
        actualFree: totals.capacityHours - totals.actualHours,
      } }} empty="No people match the selected filters." />
    </TablePanel>
    {selected && <TablePanel title={`${selected.name} · Time Writing`} count={`${selected.tasks.length} of ${selected.tasks.length} tasks`} info="Original Estimate and Completed Work from the selected month's Tasks.">
      <DataTable className="team-capacity-striped" id="team-capacity-person" columns={taskColumns} rows={selected.tasks} rowKey={task => task.key} exportName="Team member Time Writing" empty={`No Tasks in ${monthName(month)}.`} />
    </TablePanel>}
  </Page>
}
