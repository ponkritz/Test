import { useCallback, useEffect, useRef, useState } from 'react'
import type { GitStorage } from './useGitStorage'
import { emptyRisks, parseRisks, riskBlocked, riskCommitMessage, risksListNote, serializeRisks, type RiskSave, type RisksFile } from './risks'

// RSK-05…RSK-07: the project risks as the app holds them — the file read from Git storage (strictly: a file that cannot
// be used is not used, and nothing is saved over it), why a risk cannot be saved here, and the save itself (queued and
// merged, GIT-17). Loaded on demand with the Record risk pop-up (NFR-08): nothing of it is in the main script.
export interface RisksWho { name: string; viewingAs: boolean; isSample: boolean }
interface State { scope: string; loaded: boolean; file: RisksFile; error: string }

export function useRisks(git: GitStorage, who: RisksWho) {
  const { readRisks, connected, config } = git
  const scope = connected && config && !who.isSample ? `${config.owner}/${config.repo}@${config.branch}:${config.path}` : ''
  const [state, setState] = useState<State>({ scope: '', loaded: false, file: emptyRisks(), error: '' })
  const latest = useRef(state)
  const set = (next: State) => { latest.current = next; setState(next) }
  const run = useRef(0)
  // Reads the file again (when the pop-up opens, and at the start for the monthly question).
  const reload = useCallback(async () => {
    if (!scope) return
    const mine = ++run.current
    try {
      const read = await readRisks()
      if (mine !== run.current) return
      try { set({ scope, loaded: true, file: parseRisks(read.text), error: '' }) }
      catch (failure) { set({ scope, loaded: true, file: emptyRisks(), error: failure instanceof Error ? failure.message : String(failure) }) }
    } catch (failure) {
      if (mine === run.current) set({ scope, loaded: true, file: emptyRisks(), error: `it could not be read: ${failure instanceof Error ? failure.message : String(failure)}` })
    }
  }, [scope, readRisks])
  useEffect(() => { void reload() }, [reload])
  const current = state.scope === scope && Boolean(scope)
  const env = { viewingAs: who.viewingAs, isSample: who.isSample, connected, readOnly: git.readOnly, loaded: current && state.loaded, fileError: current ? state.error : '', name: who.name }
  const blocked = riskBlocked(env)
  // One save (RSK-06): the change applied to the file as read here, written through the save queue — which reads the
  // file again and merges by id — and the merged file taken over. Throws with the reason when nothing was written.
  async function save(kind: RiskSave, count: number, change: (file: RisksFile) => RisksFile): Promise<RisksFile> {
    if (blocked) throw new Error(blocked)
    const text = serializeRisks(change(latest.current.file))
    const result = await git.writeRisks(text, riskCommitMessage(kind, count, who.name))
    const file = parseRisks(result.text)
    set({ scope, loaded: true, file, error: '' })
    return file
  }
  return { file: current ? state.file : emptyRisks(), reading: Boolean(scope) && !env.loaded, ready: current && state.loaded && !state.error, blocked, listNote: risksListNote(env), reload, save }
}
export type RisksStore = ReturnType<typeof useRisks>
