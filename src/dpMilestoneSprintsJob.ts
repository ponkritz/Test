import type { AzureWorkItem } from './domain.ts'
import { mergeAzureWorkItems, readAzureWorkItems, updateAzureWorkItem, type AzureConfig } from './azureDevOps.ts'
import { readAzureIterations, type AzureIteration } from './azureRead.ts'
import { runInBackground } from './backgroundJobs.ts'
import { dpBoardCandidates } from './dpBoardMatch.ts'
import { dayText, dpMilestonePlan, isDue, type MilestoneEntry, type ReleasePlan } from './dpMilestoneSprints.ts'
import { closeStates } from './myWork.ts'

// DMS-06, DMS-07, DMS-10, DMS-11, DMS-17, DMS-19: the background job "DP milestone Sprints". It gets the DP rows as
// plain data (already loaded — from the DP connection's server, which may be on-premises, or its Git copy) and the
// Time Writing connection's config and PAT only: it never holds the DP connection's config or PAT, so nothing can be
// written to, or a PAT sent to, the DP server (DMS-12). Every write is the existing State / Iteration Path change
// (updateAzureWorkItem → `update-work-item`), with all its guards: dev.azure.com only, rights, View as, sample.
export const dpMilestoneSprintsJobKey = 'dp:milestone-sprints'
export interface DueStep { plan: ReleasePlan; entry: MilestoneEntry }
// One key per User Story and target: what was tried is not tried again in the same page load (DMS-10).
export const stepKey = ({ entry }: DueStep) => `${entry.story!.key}|${(entry.moveTo ?? '').toLowerCase()}|${entry.close ? 'close' : ''}`
export const dueSteps = (plans: ReleasePlan[]): DueStep[] => plans.flatMap((plan) => plan.entries.filter(isDue).map((entry) => ({ plan, entry })))

export interface MilestoneAudit { item: AzureWorkItem; detail: string }
export interface MilestoneJobResult { changed: AzureWorkItem[]; audits: MilestoneAudit[]; allConfirmed: boolean }
export interface MilestoneJobInput {
  config: AzureConfig
  pat: string
  rows: AzureWorkItem[]
  board: AzureWorkItem[]
  iterations: AzureIteration[]
  epicIds: readonly number[]
  threshold: number
  from?: string
  // When the DP data was fetched, for the audit entry (DMS-17).
  dpFetchedAt: string
  today: string
  onDone: (result: MilestoneJobResult) => void
  filter?: (step: DueStep) => boolean
  onPlanned?: (steps: DueStep[]) => void
  readIterations?: typeof readAzureIterations
  read?: (config: AzureConfig, pat: string, ids: number[]) => Promise<AzureWorkItem[]>
  write?: typeof updateAzureWorkItem
  run?: typeof runInBackground
}
const sprintOf = (path: string) => path.split('\\').pop() ?? path
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error)

export function startDpMilestoneSprintsJob(input: MilestoneJobInput) {
  const planOf = (board: AzureWorkItem[], iterations: AzureIteration[]) => dueSteps(dpMilestonePlan({ rows: input.rows, board, candidates: dpBoardCandidates(board, input.epicIds), iterations, settings: { from: input.from }, today: input.today, threshold: input.threshold }))
  const first = planOf(input.board, input.iterations).filter(input.filter ?? (() => true))
  // DMS-10: no job when nothing is due.
  if (!first.length) return false
  const started = (input.run ?? runInBackground)(dpMilestoneSprintsJobKey, 'DP milestone Sprints', async (progress) => {
    // DMS-11: the Sprints and the planned stories (with their Tasks) are read again; only what was due on the loaded
    // copy and is still due on the current State and Iteration Path is written. A failed read writes nothing (DMS-05).
    progress('Reading the Sprints and the current States…')
    const iterations = await (input.readIterations ?? readAzureIterations)(input.config, input.pat)
    const storyIds = new Set(first.map((step) => step.entry.story!.id))
    const ids = [...storyIds, ...input.board.filter((item) => item.parentId != null && storyIds.has(item.parentId)).map((item) => item.id)]
    const fresh = await (input.read ?? readAzureWorkItems)(input.config, input.pat, ids)
    const wanted = new Set(first.map(stepKey))
    const steps = planOf(mergeAzureWorkItems(input.board, fresh), iterations).filter((step) => wanted.has(stepKey(step)))
    if (!steps.length) { input.onDone({ changed: fresh, audits: [], allConfirmed: true }); return { text: 'The milestone User Stories are up to date: nothing to change.' } }
    const write = input.write ?? updateAzureWorkItem
    const changed: AzureWorkItem[] = [], audits: MilestoneAudit[] = [], lines: string[] = []
    const counts = { closed: 0, iqoq: 0, moved: 0, failed: 0 }
    for (const [index, { plan, entry }] of steps.entries()) {
      const story = entry.story!, label = `${plan.name} · ${entry.milestone}${entry.day ? ` ${dayText(entry.day)}` : ''} · #${story.id}`
      progress(`${index + 1} of ${steps.length}: ${label}`)
      let current = story, moved = false
      try {
        if (entry.moveTo) { current = await write(input.config, input.pat, story.id, { iterationPath: entry.moveTo }); moved = true }
        if (entry.close) for (const state of closeStates(current)) current = await write(input.config, input.pat, story.id, { state })
        if (entry.milestone === 'IQOQ') counts.iqoq++; else if (entry.close) counts.closed++; else counts.moved++
        lines.push(`${label}: ${[moved ? `moved to ${sprintOf(current.iterationPath)}` : '', entry.close ? 'closed' : ''].filter(Boolean).join(' and ')}${entry.skipped ? `, ${entry.skipped}` : ''}`)
      } catch (error) {
        // DMS-19: this story failed; the others go on. A close that failed after the move is "moved, not closed".
        counts.failed++
        lines.push(`${label}: ${moved ? `moved to ${sprintOf(current.iterationPath)}, not closed` : 'not changed'} — ${errorText(error)}`)
      }
      if (current !== story) {
        changed.push(current)
        audits.push({ item: current, detail: `${plan.name}, ${entry.milestone}${entry.day ? ` done ${dayText(entry.day)}` : ''}: Sprint ${sprintOf(story.iterationPath)} → ${sprintOf(current.iterationPath)}, State ${story.state} → ${current.state}; DP data fetched ${input.dpFetchedAt || 'time not known'}.`.slice(0, 300) })
      }
    }
    input.onDone({ changed: [...fresh.filter((item) => !changed.some((done) => done.key === item.key)), ...changed], audits, allConfirmed: counts.failed === 0 })
    const totals = [counts.closed ? `${counts.closed} moved and closed` : '', counts.iqoq ? `${counts.iqoq} IQOQ moved` : '', counts.moved ? `${counts.moved} moved, not closed` : '', counts.failed ? `${counts.failed} failed` : ''].filter(Boolean).join(', ')
    return { text: `${totals}. ${lines.join(' · ')}`, failed: counts.failed > 0 }
  })
  if (started) input.onPlanned?.(first)
  return started
}

// DMS-13: why the job does not run now ('' when it may) — fail closed: never with the synthetic sample, in View as,
// for a read-only role, without all three rights, without a PAT, on an on-premises Time Writing server, switched Off,
// or before the fetches, the roles and the shared settings from Git are loaded.
export interface MilestoneGuard { on: boolean; isSample: boolean; viewingAs: boolean; readOnly: boolean; canState: boolean; canMove: boolean; canRun: boolean; hasConfig: boolean; pat: string; cloud: boolean; timeWritingFetched: string; dpLoaded: boolean; busy: boolean; settingsLoaded: boolean }
export function dpMilestoneSprintsBlocked(env: MilestoneGuard) {
  if (env.isSample) return 'sample'
  if (env.viewingAs) return 'view-as'
  if (env.readOnly || !env.canState || !env.canMove || !env.canRun) return 'no-right'
  if (!env.hasConfig || !env.pat.trim()) return 'not-connected'
  if (!env.cloud) return 'on-premises'
  if (!env.settingsLoaded || !env.timeWritingFetched || !env.dpLoaded || env.busy) return 'not-ready'
  if (!env.on) return 'off'
  return ''
}
