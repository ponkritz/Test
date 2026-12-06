// The guided tour (TOUR-01…TOUR-09): its steps — the Quick start's (DOC-16) — the rule for when it starts by itself, and
// the one value it stores, the "tour seen" flag of this browser or desktop install.
import type { Page } from './pages/registry'

export const tourKey = 'demand-planning-tour-v1'

export interface TourStep {
  id: string
  title: string
  text: string
  // The page the step opens (TOUR-04); none: it stays on the page shown.
  page?: Page
  // The element the step highlights; when it is not shown the text is centred (TOUR-07).
  target: string
  // The menu step: at phone width it opens the menu behind ☰ (TOUR-07).
  menu?: boolean
}

export const tourSteps: TourStep[] = [
  { id: 'home', page: 'home', target: '.home', title: 'Home', text: 'Home has one tile per area. Click a tile, or one of its small buttons to go straight to a page. The search box filters tiles and pages as you type.' },
  { id: 'menu', target: '.sidebar nav', menu: true, title: 'The menu', text: 'The menu on the left groups the pages: Data Insights, My Work, Release Details, On-Demand, Data & governance and Admin. You see only what your roles may open.' },
  { id: 'topbar', target: '.topbar-actions', title: 'The top bar', text: 'The top bar shows the data status with ↻ Refresh, which fetches your data again, the month of the page and the theme button (Auto, Light, Dark).' },
  { id: 'jobs', target: '.jobs-indicator', title: 'Background jobs', text: 'Saves run in the background, so you can keep working. Once one has started, the top bar shows ⟳ n running, then the result; click it for the details of each job.' },
  { id: 'profile', target: '.profile-menu', title: 'Your profile and My settings', text: 'Your initial at the top right opens your profile. In My settings you set Your work email and, under Servers and PATs, your Azure DevOps PAT (one per server) and Git storage. Take the tour is there too.' },
  { id: 'reason', page: 'activities', target: '.write-blocked', title: 'A greyed-out button says why', text: 'A greyed-out button always comes with a short line that says why: your role, Git storage not connected, the sample loaded, or someone else editing the row.' },
  { id: 'activities', page: 'activities', target: 'main', title: 'Time Writing', text: 'My Work → Time Writing is your month: enter Planned and Actual hours for each activity, add one with ＋ Add a new activity, and Save. The last-day card shows until when the month can be changed.' },
  { id: 'mywork', page: 'mywork', target: 'main', title: 'My Tasks [Board]', text: 'My Work → My Tasks [Board] lists your open Features, User Stories, Bugs and Tasks. Edit changes an item in place; Close finishes it.' },
  { id: 'mydash', page: 'mydash', target: 'main', title: 'My dashboard', text: 'Data Insights → My dashboard shows your hours against your capacity, your open work and your releases. That is the tour: Take the tour in your profile shows it again.' },
]

// TOUR-08: read strictly — only "seen" counts as seen.
export const tourSeen = (value: string | null | undefined) => value === 'seen'

// TOUR-01: by itself only on the very first open — the flag not set, Get started not dismissed and no required setup
// step done.
export function tourStartsByItself({ flag, guide, requiredDone }: { flag: string | null; guide: string | null; requiredDone: number }) {
  return !tourSeen(flag) && guide !== 'dismissed' && requiredDone === 0
}

export function readTourFlag(storage: Pick<Storage, 'getItem'> = localStorage): string | null {
  try { return storage.getItem(tourKey) } catch { return null }
}

export function markTourSeen(storage: Pick<Storage, 'setItem'> = localStorage) {
  try { storage.setItem(tourKey, 'seen') } catch { /* this visit only (LIM-408) */ }
}
