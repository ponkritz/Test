// Know the tool (proof of concept): a question box that answers from the app's own menu and descriptions. It is not an
// AI: it matches words of the question against each page's label, group and description (and the Settings search index),
// in this browser, with no network request and nothing stored.
import { settingsIndex, type SettingsEntry } from './adminOverview.ts'
import { pageGroups, pages, type Page, type PageGroup, type PageMeta } from './pages/registry.ts'

export const knowTheToolIntro = 'I&D Quality Demand Planning is where the team plans and tracks its work, read from Azure DevOps: time writing and capacity, backlogs, PI reviews, release details and snapshots, with what the team shares kept in Git.'
export const knowTheToolNote = "Answers come from this app's own menu and descriptions. It is not an AI: it matches words, and nothing leaves your browser."
export const noMatchText = "I couldn't match that to a feature."
export const exampleQuestions = ['What are your capabilities?', 'How do I write my hours?', 'Where do I see team capacity?']

// Words that say nothing about a feature.
const stopWords = new Set(('a an the and or but of to in on at for from by with about into over under as is are was were be been being am '
  + 'i me my mine we us our you your yours it its this that these those there here which who whom whose what when where why how '
  + 'do does did doing done can could should would will shall may might must have has had having get gets got '
  + 'see show find look go open use using want need please tell know let some any all each every more most much many '
  + 'not no yes so if then than just also only very really thing things way page pages app tool there s t').split(' '))

// A question about the tool as a whole: one of these words, and nothing but stop words or these words besides.
const capabilityWords = new Set(['capability', 'capabilities', 'feature', 'features', 'function', 'functions', 'functionality', 'overview', 'help', 'tool', 'app', 'application', 'can', 'do', 'offer', 'offers', 'everything', 'list', 'menu', 'about', 'what', 'this', 'you', 'your', 'is', 'are', 'the', 'a', 'of', 'me', 'all', 'show', 'tell', 'give', 'an', 'main'])
const capabilityKeys = new Set(['capability', 'capabilities', 'feature', 'features', 'function', 'functions', 'functionality', 'overview', 'help', 'tool', 'app', 'application', 'can', 'do', 'offer', 'offers', 'everything'])

// A light stem, so "writing", "write" and "writes" (or "closed" and "close") meet.
export function stem(word: string): string {
  let w = word
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3)
  else if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2)
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1)
  // "writing" → "writ", "write" → "writ"; "planning" → "plann" → "plan".
  if (w.length > 3 && w.at(-1) === w.at(-2)) w = w.slice(0, -1)
  return w
}
const rawWords = (text: string) => text.toLowerCase().replace(/[’']/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
// The content words of a text, stemmed, once each.
export const wordsOf = (text: string) => [...new Set(rawWords(text).filter((word) => !stopWords.has(word)).map(stem))]

// A few everyday words that the descriptions say otherwise.
const synonyms = new Map(Object.entries({ timesheet: 'time writing', hours: 'time writing', book: 'writing', log: 'writing', workload: 'capacity', availability: 'capacity', absence: 'capacity', todo: 'tasks', ticket: 'tasks', docs: 'documentation', documents: 'documentation' }).map(([word, means]) => [stem(word), wordsOf(means)]))
const expand = (words: string[]) => [...new Set(words.flatMap((word) => [word, ...(synonyms.get(word) ?? [])]))]

export const isCapabilityQuestion = (question: string) => {
  const words = rawWords(question)
  return words.length > 0 && words.some((word) => capabilityKeys.has(word)) && words.every((word) => capabilityWords.has(word) || stopWords.has(word))
}

export interface FeatureEntry { id: Page; label: string; icon: string; group: PageGroup; detail: string }
export interface FeatureGroup { group: PageGroup; entries: FeatureEntry[] }
export type KnowAnswer =
  | { kind: 'empty' }
  | { kind: 'overview'; intro: string; groups: FeatureGroup[] }
  | { kind: 'matches'; pages: FeatureEntry[]; settings: SettingsEntry[] }
  | { kind: 'none' }

const entryOf = (page: PageMeta): FeatureEntry => ({ id: page.id, label: page.label, icon: page.icon, group: page.group, detail: page.detail })
// The pages the viewer may open, in menu order: hidden pages and Home (above the menu) are left out.
export const featurePages = (allowed: (id: Page) => boolean) => pageGroups.flatMap((group) => pages.filter((page) => page.group === group && !page.hidden && allowed(page.id)).map(entryOf))

export function overview(allowed: (id: Page) => boolean): FeatureGroup[] {
  const shown = featurePages(allowed)
  return pageGroups.map((group) => ({ group, entries: shown.filter((entry) => entry.group === group) })).filter((group) => group.entries.length > 0)
}

// Rank texts by the question's words: a word found in the label counts three times, in the rest once; a word found in
// few texts counts more than one found in many (so "close" outweighs "feature"); a label the question names in full
// ("PI Review", not "My PI Review") comes first among equals.
function rank<T>(question: string, items: T[], label: (item: T) => string, rest: (item: T) => string): T[] {
  const asked = expand(wordsOf(question))
  if (!asked.length) return []
  const said = new Set(expand(rawWords(question).map(stem)))
  const indexed = items.map((item) => ({ item, label: new Set(wordsOf(label(item))), whole: rawWords(label(item)).map(stem), rest: new Set(wordsOf(rest(item))) }))
  const weight = new Map(asked.map((word) => { const df = indexed.filter((entry) => entry.label.has(word) || entry.rest.has(word)).length; return [word, df ? Math.log(1 + indexed.length / df) : 0] }))
  const named = (entry: typeof indexed[number]) => entry.label.size > 0 && [...entry.label].some((word) => asked.includes(word)) && entry.whole.every((word) => said.has(word))
  return indexed.map((entry, at) => ({ entry, at, score: asked.reduce((sum, word) => sum + (weight.get(word) ?? 0) * ((entry.label.has(word) ? 3 : 0) + (entry.rest.has(word) ? 1 : 0)), 0) + (named(entry) ? 2 : 0) }))
    .filter((row) => row.score > 0).sort((a, b) => b.score - a.score || a.at - b.at).map((row) => row.entry.item)
}

export const matchPages = (question: string, allowed: (id: Page) => boolean, limit = 5) =>
  rank(question, featurePages(allowed), (entry) => entry.label, (entry) => `${entry.group} ${entry.detail}`).slice(0, limit)
export const matchSettings = (question: string, allowed: (entry: SettingsEntry) => boolean, limit = 3) =>
  rank(question, settingsIndex.filter(allowed), (entry) => entry.label, (entry) => `${entry.page} ${entry.words}`).slice(0, limit)

export function answer(question: string, allowed: (id: Page) => boolean, settingAllowed: (entry: SettingsEntry) => boolean = () => false): KnowAnswer {
  if (!question.trim()) return { kind: 'empty' }
  if (isCapabilityQuestion(question)) return { kind: 'overview', intro: knowTheToolIntro, groups: overview(allowed) }
  const found = matchPages(question, allowed)
  const settings = matchSettings(question, settingAllowed)
  return found.length || settings.length ? { kind: 'matches', pages: found, settings } : { kind: 'none' }
}


