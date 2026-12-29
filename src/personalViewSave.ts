import { parseViews, serializeViews, type PersonalViews } from './personalViews.ts'
import { GitConflictError } from './gitStorage.ts'

// GIT-77 (M02-038): one save of a person's own views. When someone (the same person on another computer) saved them
// meanwhile, the changes made here are made again on the newer views, never the whole older file written over them.
export type ViewEdit = (views: PersonalViews) => PersonalViews
export const applyEdits = (views: PersonalViews, edits: readonly ViewEdit[]) => edits.reduce((now, edit) => edit(now), views)
export async function savePersonalViews(views: PersonalViews, edits: readonly ViewEdit[], sha: string | null, files: { read: () => Promise<{ text: string | null; sha: string | null }>; write: (text: string, sha: string | null) => Promise<{ sha: string | null }> }) {
  let next = views, version = sha
  for (let attempt = 0; ; attempt += 1) {
    try { return { views: next, sha: (await files.write(serializeViews(next), version)).sha } } catch (failure) {
      if (!(failure instanceof GitConflictError) || attempt >= 2) throw failure
      const fresh = await files.read()
      version = fresh.sha; next = applyEdits(fresh.text == null ? views : parseViews(fresh.text), edits)
    }
  }
}
