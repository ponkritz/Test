import { useState, type FormEvent } from 'react'
import type { SettingsEntry } from '../adminOverview'
import { answer, exampleQuestions, knowTheToolNote, noMatchText, type FeatureEntry } from '../knowTheTool'
import { settingKey, type KnowMessage } from '../knowWindow'
import type { Page as PageId } from '../pages/registry'
import { EmptyState, Notice, Page, Panel } from '../components/ui'

// Know the tool (proof of concept), in a window of its own: one question box answered from the app's own menu and
// descriptions — the pages the viewer may open and the settings they may change, as the app passed them in the address.
// Word matching only: no language model, no network, nothing stored. Enter asks; Open → asks the app window to go there
// (a message to the window that opened this one, checked there) and brings it to the front.
export function KnowTheToolWindow({ allowedPages, allowedSettings }: { allowedPages: Set<PageId> | null; allowedSettings: Set<string> }) {
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState('')
  const [lost, setLost] = useState(false)
  const result = answer(asked, (id) => allowedPages?.has(id) ?? false, (entry) => allowedSettings.has(settingKey(entry)))
  const ask = (text: string) => { setQuestion(text); setAsked(text) }
  const submit = (event: FormEvent) => { event.preventDefault(); setAsked(question) }
  const send = (message: KnowMessage) => {
    const app = window.opener as Window | null
    if (!app || app.closed) { setLost(true); return }
    setLost(false)
    app.postMessage(message, window.location.origin)
    app.focus()
  }
  const pageRow = (entry: FeatureEntry) => <li key={entry.id}>
    <span className="know-tool-icon" aria-hidden="true">{entry.icon}</span>
    <div><strong>{entry.label}</strong><small>{entry.detail}</small></div>
    <button type="button" className="text-button" aria-label={`Open ${entry.label}`} onClick={() => send({ type: 'know-the-tool:open-page', page: entry.id })}>Open →</button>
  </li>
  const settingRow = (entry: SettingsEntry) => <li key={settingKey(entry)}>
    <span className="know-tool-icon" aria-hidden="true">⚙</span>
    <div><strong>{entry.label}</strong><small>{entry.page}</small></div>
    <button type="button" className="text-button" aria-label={`Open ${entry.label} in ${entry.page}`} onClick={() => send({ type: 'know-the-tool:open-setting', key: settingKey(entry) })}>Open →</button>
  </li>
  const examples = <ul className="know-tool-examples" aria-label="Example questions">{exampleQuestions.map((text) => <li key={text}><button type="button" className="text-button" onClick={() => ask(text)}>{text}</button></li>)}</ul>
  return <Page className="know-tool-page" intro={knowTheToolNote}>
    <Panel eyebrow="KNOW THE TOOL" title="Ask about this app">
      <form className="know-tool-ask" onSubmit={submit}>
        <input className="search" aria-label="Your question" autoFocus placeholder="e.g. What are your capabilities?" value={question} onChange={(event) => setQuestion(event.target.value)} />
        <button type="submit" className="primary">Ask</button>
      </form>
      {!allowedPages && <Notice tone="warning">Open Know the tool from the app (profile menu → Know the tool) to see the pages you may open.</Notice>}
      {lost && <Notice tone="warning">Open the app window to go there.</Notice>}
    </Panel>
    <div className="know-tool-answer" aria-live="polite">
      {result.kind === 'empty' && <Panel title="Example questions" detail="Ask what the app can do, or where to find something.">{examples}</Panel>}
      {result.kind === 'overview' && <>
        <p className="know-tool-lead">{result.intro}</p>
        {result.groups.map((group) => <Panel key={group.group} title={group.group}><ul className="know-tool-results" role="list" aria-label={group.group}>{group.entries.map(pageRow)}</ul></Panel>)}
      </>}
      {result.kind === 'matches' && <>
        {result.pages.length > 0 && <Panel title="Pages" detail={`The best matches for “${asked.trim()}”.`}><ul className="know-tool-results" role="list" aria-label="Pages">{result.pages.map(pageRow)}</ul></Panel>}
        {result.settings.length > 0 && <Panel title="Settings" detail="Settings you may change that match these words."><ul className="know-tool-results" role="list" aria-label="Settings">{result.settings.map(settingRow)}</ul></Panel>}
      </>}
      {result.kind === 'none' && <Panel title="No match">
        <EmptyState title={noMatchText} detail="Try other words, or one of these questions:" />
        {examples}
      </Panel>}
    </div>
  </Page>
}
